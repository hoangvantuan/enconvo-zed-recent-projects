import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { basename, join } from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);
const db = join(homedir(), "Library/Application Support/Zed/db/0-stable/db.sqlite");
const query = `SELECT w.workspace_id AS id, w.paths, w.paths_order, w.remote_connection_id,
  r.kind, r.host, r.user, r.port FROM workspaces w
  LEFT JOIN remote_connections r ON r.id = w.remote_connection_id
  WHERE length(w.paths) > 0 ORDER BY w.timestamp DESC, w.workspace_id DESC`;

interface Row {
  id: number;
  paths: string;
  paths_order: string | null;
  remote_connection_id: number | null;
  kind: string | null;
  host: string | null;
  user: string | null;
  port: number | null;
}

export function project(row: Row) {
  const roots = row.paths.split("\n").filter(Boolean);
  if (!roots.length || roots.some(path => !path.startsWith("/"))) return null;
  const order = row.paths_order?.split(",").map(Number) ?? [];
  const valid = new Set(order).size === roots.length && order.length === roots.length
    && order.every(index => Number.isInteger(index) && index >= 0 && index < roots.length);
  const paths = valid ? order.map(index => roots[index]) : roots;
  let prefix = "";
  if (row.remote_connection_id != null) {
    if (row.kind !== "ssh" || !row.host || !/^[\w.][\w.-]*$/.test(row.host)) return null;
    if (row.user && !/^[\w.][\w.-]*$/.test(row.user)) return null;
    if (row.port != null && (!Number.isInteger(row.port) || row.port < 1 || row.port > 65535)) return null;
    prefix = `ssh://${row.user ? row.user + "@" : ""}${row.host}${row.port ? ":" + row.port : ""}`;
  }
  return {
    value: String(row.id),
    label: paths.map(path => basename(path) || "/").join(" + ") + (prefix ? ` · SSH ${row.host}` : ""),
    description: paths.map(path => prefix + path).join(" · "),
    targets: paths.map(path => prefix ? prefix + path.split("/").map(encodeURIComponent).join("/") : path),
  };
}

export type Project = NonNullable<ReturnType<typeof project>>;

export function filterProjects(items: Project[], text: string) {
  const terms = text.trim().toLowerCase().split(/\s+/);
  return items.filter(item => {
    const haystack = `${item.label} ${item.description}`.toLowerCase();
    return terms.every(term => haystack.includes(term));
  });
}

export async function recent(file = db) {
  if (!existsSync(file)) throw new Error("Chưa có lịch sử. Hãy mở một thư mục trong Zed Stable trước.");
  try {
    const { stdout } = await run("/usr/bin/sqlite3", ["-init", "/dev/null", "-readonly", "-json", file, query],
      { timeout: 5000, maxBuffer: 16 * 1024 * 1024 });
    const rows: Row[] = JSON.parse(stdout.trim() || "[]");
    const items = rows.map(project).filter((item): item is Project => item !== null);
    return { items, skipped: rows.length - items.length };
  } catch {
    throw new Error("Không đọc được lịch sử. Kiểm tra quyền đọc và phiên bản Zed Stable rồi thử lại.");
  }
}

// Native macOS picker. Enconvo's UserInteraction prompt is parked on the Dynamic Island
// when a command runs from a hotkey or the Smart Bar, so the list never appears.
const picker = [
  "on run argv",
  "set promptText to item 1 of argv",
  "set choices to rest of argv",
  "activate",
  'set answer to choose from list choices with title "Zed Recent Projects" with prompt promptText OK button name "Open"',
  'if answer is false then return ""',
  "return item 1 of answer",
  "end run",
];

export function choiceLabel(item: Project, index: number) {
  return `${index + 1}. ${item.label} — ${item.description}`;
}

export async function choose(items: Project[], prompt: string, execute = run) {
  if (!items.length) return null;
  let stdout: string;
  try {
    ({ stdout } = await execute("/usr/bin/osascript",
      [...picker.flatMap(line => ["-e", line]), "--", prompt, ...items.map(choiceLabel)],
      { timeout: 10 * 60 * 1000 }));
  } catch {
    throw new Error("Không mở được danh sách dự án. Hãy thử lại.");
  }
  const index = Number(/^(\d+)\. /.exec(String(stdout).trim())?.[1]) - 1;
  return items[index] ?? null;
}

export async function launch(targets: string[], fresh = false, execute = run) {
  if (!targets.length && !fresh) throw new Error("Hãy chọn tệp hoặc thư mục trong Finder trước.");
  if (targets.some(path => !(path.startsWith("ssh://") || (path.startsWith("/") && existsSync(path))))) {
    throw new Error("Đường dẫn không còn tồn tại. Hãy mở lại thư mục từ Finder.");
  }
  const cli = ["/Applications", join(homedir(), "Applications")]
    .map(folder => join(folder, "Zed.app/Contents/MacOS/cli")).find(path => existsSync(path));
  if (!cli) throw new Error("Hãy cài Zed Stable vào Applications.");
  try {
    await execute(cli, [...(fresh ? ["-n"] : []), "--", ...targets], { timeout: 15000 });
  } catch {
    throw new Error("Zed không nhận lệnh. Hãy mở Zed và kiểm tra đường dẫn hoặc kết nối SSH.");
  }
}
