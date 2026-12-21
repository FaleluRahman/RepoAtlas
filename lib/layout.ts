import type { Module } from "./model";
export type Mode = "imports" | "calls";
export const colors = ["#7151d8", "#1677c6", "#078570", "#b26917", "#bd4683"];
export function folder(p: string) {
  return p.slice(0, p.lastIndexOf("/") + 1) || "./";
}
export function layout(files: Module[], mode: Mode) {
  const pending = new Map(files.map((m) => [m.path, m]));
  const targets = new Set(files.flatMap((m) => m[mode]));
  let row = files.filter((m) => !targets.has(m.path));
  const columns: Module[][] = [];
  while (pending.size) {
    if (!row.length) row = [pending.values().next().value!];
    columns.push(row);
    for (const m of row) pending.delete(m.path);
    const next = new Set(row.flatMap((m) => m[mode]));
    row = [];
    for (const path of next) {
      const target = pending.get(path);
      if (target) row.push(target);
    }
  }
  const groups = new Map<string, number>();
  for (const m of files) {
    const dir = folder(m.path);
    if (!groups.has(dir)) groups.set(dir, groups.size);
  }
  return columns.flatMap((col, i) =>
    col.map((m, j) => ({
      ...m,
      x: i * 266,
      y: (j - (col.length - 1) / 2) * 128,
      color: colors[groups.get(folder(m.path))! % colors.length],
    })),
  );
}

export function renderSVG(
  title: string,
  items: ReturnType<typeof layout>,
  mode: Mode,
) {
  const safe = (s: string) =>
    s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  const min = Math.min(...items.map((m) => m.y)) - 90;
  const w = Math.max(...items.map((m) => m.x)) + 264,
    h = Math.max(...items.map((m) => m.y)) + 124 - min;
  const byPath = new Map(items.map((m) => [m.path, m]));
  const lines = items
    .flatMap((a) =>
      a[mode].map((p) => {
        const b = byPath.get(p);
        if (!b) return "";
        const x = a.x + 192,
          y = a.y + 38,
          t = b.y + 38;
        return (
          '<path d="M' +
          x +
          " " +
          y +
          " C" +
          (x + 55) +
          " " +
          y +
          " " +
          (b.x - 55) +
          " " +
          t +
          " " +
          b.x +
          " " +
          t +
          '" stroke="#8d95aa" fill="none" marker-end="url(#arrow)"/>'
        );
      }),
    )
    .join("");
  const boxes = items
    .map(
      (m) =>
        '<g transform="translate(' +
        m.x +
        " " +
        m.y +
        ')"><title>' +
        safe(m.path) +
        '</title><rect width="192" height="76" rx="12" fill="white" stroke="' +
        m.color +
        '"/><text x="12" y="29" font-size="14" font-weight="bold">' +
        safe(m.path.split("/").pop()!.slice(0, 21)) +
        '</text><text x="12" y="53" font-size="12" fill="' +
        m.color +
        '">' +
        safe(folder(m.path).slice(-24)) +
        "</text></g>",
    )
    .join("");
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
    w +
    '" height="' +
    h +
    '" viewBox="-36 ' +
    min +
    " " +
    w +
    " " +
    h +
    '" font-family="Arial,sans-serif" fill="#182039"><defs><marker id="arrow" markerWidth="8" markerHeight="8" refX="8" refY="4" orient="auto"><path d="M0 0L8 4L0 8" fill="#8d95aa"/></marker></defs><rect x="-36" y="' +
    min +
    '" width="100%" height="100%" fill="#f7f8fc"/><text y="' +
    (min + 40) +
    '" font-size="16">' +
    safe(title) +
    " · " +
    mode +
    "</text>" +
    lines +
    boxes +
    "</svg>";
  return svg;
}
export function download(
  title: string,
  items: ReturnType<typeof layout>,
  mode: Mode,
) {
  const svg = renderSVG(title, items, mode);
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  link.download = "repoatlas-" + mode + ".svg";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
