"use client";
import { useState, useMemo } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  Handle,
  Position,
  MarkerType,
  ReactFlowProvider,
  useReactFlow,
  type NodeProps,
  type Node,
} from "@xyflow/react";
import {
  Waypoints,
  ArrowRight,
  Folder,
  Search,
  Download,
  GitCommitHorizontal,
  Boxes,
  Workflow,
  FileCode2,
  X,
  ExternalLink,
  PanelLeft,
  History,
  BookOpen,
  LoaderCircle,
  GitFork,
} from "lucide-react";
import { demo } from "../lib/demo";
import type { Snapshot } from "../lib/model";
import { layout, folder, download, type Mode } from "../lib/layout";
import { affectedModules } from "../lib/impact";

type CardData = {
  item: ReturnType<typeof layout>[number];
  change: string;
  active: boolean;
};
function Card({
  data: { item: m, change, active },
}: NodeProps<Node<CardData>>) {
  return (
    <div title={m.path} className={"card " + (active ? "active" : "")}>
      <Handle type="target" position={Position.Left} />
      <div>
        <b style={{ color: m.color, background: m.color + "14" }}>
          <FileCode2 size={17} />
        </b>
        <strong>{m.path.split("/").pop()}</strong>
      </div>
      <small>
        <span>{folder(m.path)}</span>
        {change ? <em>{change}</em> : m.lines + " lines"}
      </small>
      <Handle type="source" position={Position.Right} />
    </div>
  );
}
const nodeTypes = { card: Card };
export default function Page() {
  return (
    <ReactFlowProvider>
      <Explorer />
    </ReactFlowProvider>
  );
}
function Explorer() {
  const [map, setMap] = useState(() => demo(0));
  const [sample, setSample] = useState(true);
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");
  const [selected, select] = useState("");
  const [mode, setMode] = useState<Mode>("imports");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [toggle, setToggle] = useState(false);
  const flow = useReactFlow();
  const commit = map.commits[map.index];
  const items = useMemo(() => layout(map.modules, mode), [map, mode]);
  const affected = useMemo(
    () => selected ? affectedModules(map.modules, selected, mode) : [],
    [map.modules, selected, mode],
  );
  const { current, incoming, edges, nodes } = useMemo(() => {
    const current = items.find((m) => m.path === selected);
    const incoming = items.filter((m) => m[mode].includes(selected));
    const related = new Set([
      selected,
      ...(current?.[mode] ?? []),
      ...incoming.map((m) => m.path),
    ]);
    const edges = items.flatMap((m) =>
      m[mode].map((target) => {
        const hot = selected === m.path || selected === target;
        const color = hot ? "#7152e6" : "#99a3bb";
        return {
          id: JSON.stringify([m.path, target]),
          source: m.path,
          target,
          animated: hot || mode === "calls",
          style: {
            stroke: color,
            strokeWidth: hot ? 2.4 : 1.6,
            opacity: selected && !hot ? 0.22 : 1,
          },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color,
            width: 16,
            height: 16,
          },
        };
      }),
    );
    const nodes = items.map((m) => ({
      id: m.path,
      type: "card",
      position: { x: m.x, y: m.y },
      data: {
        item: m,
        change: map.changes[m.path],
        active: selected === m.path,
      },
      style: { opacity: selected && !related.has(m.path) ? 0.35 : 1 },
    }));
    return { current, incoming, edges, nodes };
  }, [items, selected, mode, map.changes]);
  const groups = new Map<string, typeof items>();
  for (const m of items) {
    if (!m.path.toLowerCase().includes(query.toLowerCase())) continue;
    const dir = folder(m.path);
    if (!groups.has(dir)) groups.set(dir, []);
    groups.get(dir)!.push(m);
  }
  function focus(id: string) {
    select(id);
    const item = items.find((m) => m.path === id);
    if (item)
      void flow.setCenter(item.x + 96, item.y + 38, {
        zoom: 1.05,
        duration: 350,
      });
    if (window.innerWidth <= 760) setToggle(false);
  }
  function show(data: Snapshot, isDemo: boolean) {
    setMap(data);
    setSample(isDemo);
    setQuery("");
    select("");
    setError("");
    setToggle(false);
  }
  async function load(repo: string, i = 0, anchor = "") {
    setBusy(true);
    setError("");
    try {
      const params = new URLSearchParams({ repo, index: String(i), anchor });
      const result =
        process.env.NEXT_PUBLIC_PAGES === "1"
          ? await (await import("../lib/browser")).loadMap(params)
          : await fetch("/api/map?" + params);
      const data = await result.json();
      if (!result.ok) throw Error(data.error);
      show(data, false);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function revision(i: number) {
    if (sample) show(demo(i), true);
    else void load(map.repo, i, map.commits[0].sha);
  }
  return (
    <main>
      <header>
        <div className="brand">
          <i>
            <Waypoints size={24} />
          </i>
          RepoAtlas
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void load(input);
          }}
        >
          <GitFork />
          <input
            aria-label="GitHub repository"
            placeholder="Paste a GitHub repository URL"
            required
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          <button disabled={busy} className="primary">
            {busy ? <LoaderCircle className="spin" /> : <ArrowRight />}
            {busy ? "Mapping" : "Analyze"}
          </button>
        </form>
        <button
          className="export"
          title="Download SVG"
          onClick={() =>
            download(map.repo + " @ " + commit.sha.slice(0, 7), items, mode)
          }
        >
          <Download />
          <span>Export SVG</span>
        </button>
      </header>
      <section className={toggle ? "toggle" : ""}>
        <aside>
          <div className="repo">
            <div>
              <BookOpen />
              {map.repo}
            </div>
            <small>
              {sample ? "Demo repository" : "Public repository"}
              <button
                disabled={busy}
                onClick={() => {
                  setInput("");
                  show(demo(0), true);
                }}
              >
                {sample ? "Reset demo" : "Open demo"}
              </button>
            </small>
          </div>
          <div className="stats">
            <div>
              <strong>{items.length}</strong>Files
            </div>
            <div>
              <strong>{edges.length}</strong>Links
            </div>
            <div>
              <strong>
                {items.reduce((n, m) => n + m.lines, 0).toLocaleString("en-US")}
              </strong>
              Lines
            </div>
          </div>
          <h3>File explorer</h3>
          <label>
            <Search />
            <input
              placeholder="Find a file…"
              aria-label="Find a file"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <article>
            {!groups.size && <p>No matching files</p>}
            {[...groups]
              .sort(([a], [b]) => a.localeCompare(b))
              .map(([dir, group]) => (
                <details open key={dir}>
                  <summary>
                    <Folder />
                    {dir}
                  </summary>
                  {group.map((m) => (
                    <button
                      key={m.path}
                      title={m.path}
                      className={selected === m.path ? "chosen" : ""}
                      onClick={() => focus(m.path)}
                    >
                      <FileCode2 style={{ color: m.color }} />
                      <span>{m.path.split("/").pop()}</span>
                      {map.changes[m.path] && <em>{map.changes[m.path][0]}</em>}
                    </button>
                  ))}
                </details>
              ))}
            {map.removed.length > 0 && (
              <details>
                <summary>Removed ({map.removed.length})</summary>
                {map.removed.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </details>
            )}
          </article>
        </aside>
        <div className="stage">
          <nav>
            <button
              aria-label="Toggle explorer"
              onClick={() => setToggle(!toggle)}
            >
              <PanelLeft />
            </button>
            <h2>Architecture</h2>
            <div className="modes">
              {(["imports", "calls"] as const).map((k) => (
                <button
                  key={k}
                  className={mode === k ? "on" : ""}
                  onClick={() => setMode(k)}
                >
                  {k === "imports" ? (
                    <>
                      <Boxes />
                      Imports
                    </>
                  ) : (
                    <>
                      <Workflow />
                      Calls
                    </>
                  )}
                </button>
              ))}
            </div>
          </nav>
          {(error || map.warnings.length > 0) && (
            <div role="alert">
              {error || map.warnings.join(" ")}
              {error && (
                <button onClick={() => setError("")}>
                  <X />
                </button>
              )}
            </div>
          )}
          <div className="canvas">
            <ReactFlow
              key={map.repo + commit.sha + mode}
              nodes={nodes}
              edges={edges}
              nodeTypes={nodeTypes}
              nodesDraggable={false}
              nodesConnectable={false}
              elementsSelectable={false}
              onNodeClick={(_, node) =>
                select(selected === node.id ? "" : node.id)
              }
              onPaneClick={() => select("")}
              fitView
              fitViewOptions={{ padding: 0.14, maxZoom: 1.15 }}
              minZoom={Math.min(0.025, 1 / items.length)}
              maxZoom={2.5}
            >
              <Background gap={19} color="#c8ccdc" size={1.2} />
              <Controls showInteractive={false} />
            </ReactFlow>
            <div className="key">
              <span />
              Added or modified {mode === "calls" ? " · Static calls" : ""}
            </div>
            {current && (
              <div className="info">
                <button
                  className="close"
                  aria-label="Close details"
                  onClick={() => select("")}
                >
                  <X />
                </button>
                <h3>Module details</h3>
                <strong>{current.path}</strong>
                <p>
                  {current.lines} lines · {map.changes[selected] || "Snapshot"}
                </p>
                {!sample && (
                  <a
                    target="_blank"
                    rel="noreferrer"
                    href={
                      "https://github.com/" +
                      map.repo +
                      "/blob/" +
                      commit.sha +
                      "/" +
                      selected.split("/").map(encodeURIComponent).join("/")
                    }
                  >
                    View source <ExternalLink />
                  </a>
                )}
                <div className="impact">
                  <h3>Change impact ({affected.length})</h3>
                  <p>Modules that depend on this file through one or more {mode === "imports" ? "imports" : "calls"}.</p>
                  {affected.length === 0 && <p>No dependent modules found in this map.</p>}
                  {affected.map(([path, depth]) => (
                    <button key={path} onClick={() => focus(path)}>
                      {path} <span>{depth === 1 ? "Direct" : depth + " steps"}</span>
                    </button>
                  ))}
                </div>
                {[
                  [mode === "imports" ? "Imports" : "Calls", current[mode]],
                  [
                    mode === "imports" ? "Imported by" : "Called by",
                    incoming.map((m) => m.path),
                  ],
                ].map(([name, paths]) => (
                  <div key={String(name)}>
                    <h3>
                      {name} ({paths.length})
                    </h3>
                    {(paths as string[]).map((p) => (
                      <button key={p} onClick={() => focus(p)}>
                        {p}
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            )}
            {busy && (
              <div className="loading">
                <LoaderCircle className="spin" />
                Reading GitHub source…
              </div>
            )}
          </div>
          <footer>
            <History />
            <div className="revision">
              <strong>{commit.title}</strong>
              <small>
                {commit.date} · {commit.sha.slice(0, 7)}
              </small>
            </div>
            <div className="timeline">
              {map.commits.map((c, i) => (
                <button
                  key={c.sha}
                  disabled={busy}
                  aria-label={c.title}
                  title={c.date + " · " + c.title}
                  className={i === map.index ? "now" : ""}
                  onClick={() => revision(i)}
                >
                  <GitCommitHorizontal />
                </button>
              ))}
            </div>
            <select
              aria-label="Choose commit"
              disabled={busy}
              value={map.index}
              onChange={(e) => revision(Number(e.target.value))}
            >
              {map.commits.map((c, i) => (
                <option key={c.sha} value={i}>
                  {i ? c.sha.slice(0, 7) : "Latest"}
                </option>
              ))}
            </select>
          </footer>
        </div>
      </section>
    </main>
  );
}
