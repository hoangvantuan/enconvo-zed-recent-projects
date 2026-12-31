// Zed Stable history and launching. Plain JavaScript with no dependencies, shared by the
// Enconvo commands (bundled from src/) and the MCP server (run as is by Enconvo).
import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { basename, join } from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);
const query = `SELECT w.workspace_id AS id, w.paths, w.paths_order, w.remote_connection_id,
  r.kind, r.host, r.user, r.port, w.timestamp FROM workspaces w
  LEFT JOIN remote_connections r ON r.id = w.remote_connection_id
  WHERE length(w.paths) > 0 ORDER BY w.timestamp DESC, w.workspace_id DESC`;

/** Read at call time so tests can point HOME elsewhere. */
export const database = () => join(homedir(), "Library/Application Support/Zed/db/0-stable/db.sqlite");

/**
 * @typedef {{ id: number, paths: string, paths_order?: string | null, remote_connection_id?: number | null,
 *   kind?: string | null, host?: string | null, user?: string | null, port?: number | null, timestamp?: string | null }} Row
 * @typedef {{ value: string, label: string, description: string, targets: string[], paths: string[],
 *   host: string | null, timestamp: string | null }} Project
 */

/** @param {Row} row @returns {Project | null} */
export function project(row) {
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
    paths,
    host: prefix ? /** @type {string} */ (row.host) : null,
    timestamp: row.timestamp ?? null,
  };
}

/** @param {Project[]} items @param {string} text */
export function filterProjects(items, text) {
  const terms = text.trim().toLowerCase().split(/\s+/);
  return items.filter(item => {
    const haystack = `${item.label} ${item.description}`.toLowerCase();
    return terms.every(term => haystack.includes(term));
  });
}

/** @param {string} [file] @returns {Promise<{ items: Project[], skipped: number }>} */
export async function recent(file = database()) {
  if (!existsSync(file)) throw new Error("No Zed history yet. Open a folder in Zed Stable first.");
  try {
    const { stdout } = await run("/usr/bin/sqlite3", ["-init", "/dev/null", "-readonly", "-json", file, query],
      { timeout: 5000, maxBuffer: 16 * 1024 * 1024 });
    /** @type {Row[]} */
    const rows = JSON.parse(String(stdout).trim() || "[]");
    const items = /** @type {Project[]} */ (rows.map(project).filter(item => item !== null));
    return { items, skipped: rows.length - items.length };
  } catch {
    throw new Error("Can't read Zed's history. Update Zed Stable, check that Enconvo can read its files, then try again.");
  }
}

/**
 * @param {string[]} targets
 * @param {boolean} [fresh] open in a new window
 * @param {(file: string, args: string[], options: object) => Promise<unknown>} [execute]
 */
export async function launch(targets, fresh = false, execute = run) {
  if (!targets.length && !fresh) throw new Error("Select a file or folder in Finder first.");
  if (targets.some(path => !(path.startsWith("ssh://") || (path.startsWith("/") && existsSync(path))))) {
    throw new Error("This path no longer exists. Open the folder again from Finder.");
  }
  const cli = ["/Applications", join(homedir(), "Applications")]
    .map(folder => join(folder, "Zed.app/Contents/MacOS/cli")).find(path => existsSync(path));
  if (!cli) throw new Error("Install Zed Stable in the Applications folder.");
  try {
    await execute(cli, [...(fresh ? ["-n"] : []), "--", ...targets], { timeout: 15000 });
  } catch {
    throw new Error("Zed didn't respond. Open Zed and check the path or the SSH connection.");
  }
}
