import { supported } from "./languages";
import type { Module } from "./model";
import type { Snapshot } from "./model";

type Entry = {
  path: string;
  sha: string;
  size: number;
  type: string;
  mode: string;
};
type Revision = {
  sha: string;
  commit: { message: string; committer: { date: string } };
};
const limit = 80;

async function github(url: string) {
  const res = await fetch(url, {
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok)
    throw Error(
      res.status === 404
        ? "Public repository or revision not found."
        : [403, 429].includes(res.status)
          ? "GitHub request limit reached. Please try later."
          : "GitHub returned " +
            res.status +
            ". Check that the repository contains commits.",
    );
  return res;
}

export async function snapshot(
  req: Request,
  analyze: (files: Record<string, string>) => Promise<Module[]>,
) {
  const q = new URL(req.url).searchParams;
  const repo = q
    .get("repo")
    ?.trim()
    .match(/^(?:https:\/\/github\.com\/)?([\w-]+\/[\w.-]+)\/?$/i)?.[1]
    .replace(/\.git$/, "");
  const index = Number(q.get("index") || 0);
  const anchor = q.get("anchor");
  if (
    !repo ||
    /\/\.{0,2}$/.test(repo) ||
    !Number.isInteger(index) ||
    index < 0 ||
    index > 9 ||
    (anchor && !/^[a-f0-9]{40}$/.test(anchor))
  )
    return Response.json(
      { error: "Use a public GitHub URL or owner/repository." },
      { status: 400 },
    );
  try {
    const api = "https://api.github.com/repos/" + repo;
    const revisions: Revision[] = await (
      await github(
        api + "/commits?per_page=10" + (anchor ? "&sha=" + anchor : ""),
      )
    ).json();
    const commits = revisions.map((r) => ({
      sha: r.sha,
      title: r.commit.message.split("\n")[0].slice(0, 120),
      date: r.commit.committer.date.slice(0, 10),
    }));
    if (!commits[index]) throw Error("Revision unavailable.");
    const warnings: string[] = [];
    async function tree(sha: string) {
      const data: { tree: Entry[]; truncated: boolean } = await (
        await github(api + "/git/trees/" + sha + "?recursive=1")
      ).json();
      if (data.truncated) warnings.push("GitHub truncated the file list.");
      return data.tree.filter(
        (e) =>
          e.type === "blob" &&
          e.mode !== "120000" &&
          supported(e.path) &&
          !/(^|\/)(node_modules|dist|build|coverage|vendor|\.next)\/|\.d\.ts$|\.min\.js$/.test(
            e.path,
          ),
      );
    }
    const sha = commits[index].sha;
    const [all, previous] = await Promise.all([
      tree(sha),
      commits[index + 1] ? tree(commits[index + 1].sha) : Promise.resolve([]),
    ]);
    const chosen: Entry[] = [];
    const skipped = new Map<string, string[]>();
    function skip(reason: string, path: string) {
      if (!skipped.has(reason)) skipped.set(reason, []);
      skipped.get(reason)!.push(path);
    }
    let remaining = 8_000_000;
    for (const entry of all.sort((a, b) => rank(a.path) - rank(b.path))) {
      if (entry.size > 1_000_000) skip("Over 1 MB per file", entry.path);
      else if (chosen.length >= limit) skip("80-file limit", entry.path);
      else if (entry.size > remaining) skip("8 MB total limit", entry.path);
      else {
        chosen.push(entry);
        remaining -= entry.size;
      }
    }
    function rank(p: string) {
      return (/^src\//.test(p) ? 0 : 50) + p.split("/").length;
    }
    if (!chosen.length)
      throw Error(all.length ? "All supported files exceed 1 MB each." : "No supported source files found.");
    const files: Record<string, string> = Object.create(null);
    const queue = chosen.slice();
    let failure = "";
    await Promise.all(
      Array.from({ length: 6 }, async () => {
        while (queue.length) {
          const file = queue.shift()!;
          try {
            const url =
              "https://raw.githubusercontent.com/" +
              repo +
              "/" +
              sha +
              "/" +
              file.path.split("/").map(encodeURIComponent).join("/");
            files[file.path] = await (await github(url)).text();
          } catch (e) {
            failure = (e as Error).message;
            skip("Download failed", file.path);
          }
        }
      }),
    );
    const ordered = Object.fromEntries(
      chosen
        .filter((e) => files[e.path] != null)
        .map((e) => [e.path, files[e.path]]),
    );
    if (!Object.keys(ordered).length)
      throw Error(failure || "Unable to retrieve source files.");
    if (skipped.size) {
      warnings.push(`Mapped ${Object.keys(ordered).length} of ${all.length} files.`);
      for (const [reason, paths] of skipped) {
        const more = paths.length > 2 ? ` and ${paths.length - 2} more` : "";
        warnings.push(`${reason} (${paths.length}): ${paths.slice(0, 2).join(", ")}${more}.`);
      }
    }
    const changes: Record<string, string> = {};
    const old = new Map(previous.map((e) => [e.path, e.sha]));
    const current = new Set(all.map((e) => e.path));
    if (commits[index + 1])
      for (const e of chosen) {
        if (old.get(e.path) !== e.sha)
          changes[e.path] = old.has(e.path) ? "Modified" : "Added";
      }
    const removed = previous
      .filter((e) => !current.has(e.path))
      .map((e) => e.path);
    return Response.json({
      repo,
      commits,
      index,
      modules: await analyze(ordered),
      changes,
      removed,
      warnings,
    } satisfies Snapshot);
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 });
  }
}
