#!/usr/bin/env node
// Zed Recent Projects MCP server. Enconvo starts it and talks JSON-RPC over stdin/stdout,
// one message per line, so log to stderr only. No dependencies.
//
// - recent_projects carries _meta["com.enconvo/list"], so Enconvo shows it as a native,
//   searchable list right in the Smart Bar.
// - open_project is what the list's actions call.
import fs from "node:fs";
import { homedir } from "node:os";
import { recent, launch } from "./zed.mjs";

const VERSION = (() => {
  try { return JSON.parse(fs.readFileSync(new URL("../package.json", import.meta.url), "utf8")).version; } catch { return "0.0.0"; }
})();
const SERVER = { name: "zed-recent-projects", title: "Zed Recent Projects", version: VERSION };
const PROTOCOL_VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
const HOME = homedir();
const READ = { readOnlyHint: true, destructiveHint: false, openWorldHint: false };

const tilde = (path) => path === HOME || path.startsWith(HOME + "/") ? "~" + path.slice(HOME.length) : path;

/** Enconvo's own route for a command of this plugin; closes the Smart Bar once Zed has the project. */
async function closeSmartBar() {
  const port = process.env.ENCONVO_API_PORT || "54535";
  await fetch(`http://localhost:${port}/api/zed-recent-projects/close-smart-bar`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: "{}", signal: AbortSignal.timeout(3000),
  }).catch(() => {});
}

export function listItem(item) {
  const local = !item.host;
  const shown = item.paths.map(path => local ? tilde(path) : path).join(" · ");
  const open = { type: "call_tool", title: "Open in Zed", tool: "open_project", arguments: { id: item.value } };
  const fresh = { type: "call_tool", title: "Open in New Window", tool: "open_project", arguments: { id: item.value, newWindow: true },
    shortcut: { modifiers: ["cmd"], key: "return" } };
  const actions = [open, fresh];
  if (local) actions.push({ type: "show_in_finder", title: "Show in Finder", path: item.paths[0] });
  actions.push({ type: "copy", title: "Copy Path", content: item.description, shortcut: { modifiers: ["cmd", "shift"], key: "c" } });
  return {
    id: item.value,
    title: item.label.replace(/ · SSH .*$/, ""),
    subtitle: local ? shown : `${item.host}:${shown}`,
    icon: local ? { fileIcon: item.paths[0] } : { name: "Globe" },
    keywords: [...item.paths, ...(item.host ? [item.host, "ssh"] : [])].slice(0, 10),
    accessories: item.host ? [{ tag: "SSH" }] : [],
    actions,
  };
}

const TOOLS = [
  {
    name: "recent_projects",
    title: "Zed: Recent Projects",
    description: "Recent Zed Stable workspaces, local and SSH, newest first. Pick one to open it in Zed.",
    inputSchema: { type: "object", properties: {} },
    annotations: READ,
    _meta: { "com.enconvo/list": { search: "filter" }, ui: { visibility: ["app"] } },
    run: async () => {
      const { items, skipped } = await recent();
      const list = {
        searchBarPlaceholder: "Search by name, path or SSH host",
        items: items.map(listItem),
        emptyView: { title: "No recent projects", description: "Open a folder in Zed Stable first." + (skipped ? ` Skipped ${skipped} unsupported workspace${skipped === 1 ? "" : "s"}.` : "") },
      };
      return { text: items.map(item => `${item.label}: ${item.description}`).join("\n") || "No recent projects.", data: list };
    },
  },
  {
    name: "open_project",
    title: "Open a recent Zed project",
    description: "Opens one recent Zed workspace by its id, optionally in a new window.",
    inputSchema: { type: "object", properties: { id: { type: "string" }, newWindow: { type: "boolean" } }, required: ["id"] },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    _meta: { ui: { visibility: ["app"] } },
    run: async (args) => {
      const { items } = await recent();
      const item = items.find(entry => entry.value === String(args?.id ?? ""));
      if (!item) throw new Error("This project is no longer in Zed's history.");
      await launch(item.targets, args?.newWindow === true);
      await closeSmartBar();
      return { text: `Opened ${item.label} in Zed.`, data: { opened: item.value } };
    },
  },
];

async function reply(method, params) {
  switch (method) {
    case "initialize": {
      const asked = params?.protocolVersion;
      return {
        protocolVersion: PROTOCOL_VERSIONS.includes(asked) ? asked : PROTOCOL_VERSIONS[0],
        capabilities: { tools: {} },
        serverInfo: SERVER,
      };
    }
    case "ping":
      return {};
    case "tools/list":
      return { tools: TOOLS.map(({ run, ...tool }) => tool) };
    case "tools/call": {
      const tool = TOOLS.find(entry => entry.name === params?.name);
      if (!tool) throw { code: -32602, message: "Unknown tool: " + params?.name };
      try {
        const result = await tool.run(params.arguments ?? {});
        return { content: [{ type: "text", text: result.text }], structuredContent: result.data };
      } catch (error) {
        return { content: [{ type: "text", text: String(error?.message ?? error) }], isError: true };
      }
    }
    default:
      throw { code: -32601, message: "Method not found: " + method };
  }
}

const send = (message) => process.stdout.write(JSON.stringify({ jsonrpc: "2.0", ...message }) + "\n");

async function handle(line) {
  let request;
  try { request = JSON.parse(line); } catch { return send({ id: null, error: { code: -32700, message: "Parse error" } }); }
  if (request.id === undefined || request.id === null) return;
  try {
    send({ id: request.id, result: await reply(request.method, request.params) });
  } catch (error) {
    send({ id: request.id, error: { code: error.code ?? -32603, message: error.message ?? String(error) } });
  }
}

if (process.argv[1] && import.meta.url === new URL(`file://${fs.realpathSync(process.argv[1])}`).href) {
  let pending = "";
  process.stdin.setEncoding("utf8");
  process.stdin.on("data", (chunk) => {
    pending += chunk;
    let end;
    while ((end = pending.indexOf("\n")) !== -1) {
      const line = pending.slice(0, end).trim();
      pending = pending.slice(end + 1);
      if (line) handle(line);
    }
  });
}
