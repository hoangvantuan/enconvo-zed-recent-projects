// Checks the plugin in PLUGIN_DIR (a built package), or this repo when it is not set.
// The build once left mcp.json out of the package, which removed the recent projects list.
import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(process.env.PLUGIN_DIR || fileURLToPath(new URL("..", import.meta.url)));

test("package.json declares an MCP server that starts and lists the tools", async (context) => {
  const manifest = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  const server = manifest.mcpServers?.["zed-recent-projects"];
  assert.ok(server, "mcpServers is missing from package.json");
  // Enconvo runs `node` with its bundled Node; it doesn't expand ${ENCONVO_NODE} here
  assert.equal(server.command, "node");
  assert.ok(existsSync(join(root, server.args[0])), `${server.args[0]} is missing`);
  const child = spawn(process.execPath, server.args, { cwd: root, timeout: 10000 });
  context.after(() => child.kill());
  child.stdin.end(JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }) + "\n");
  let output = "";
  for await (const chunk of child.stdout) output += chunk;
  assert.deepEqual(JSON.parse(output).result.tools.map(tool => tool.name), ["recent_projects", "open_project"]);
});
