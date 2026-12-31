import test from "node:test";
import assert from "node:assert/strict";
import { project, filterProjects, recent, launch } from "../src/projects.ts";
import { listItem } from "../mcp/server.mjs";

const row = { id: 1, paths: "/one\n/two words", paths_order: "1,0" };
test("restore multi-root order and preserve spaces", () => {
  assert.deepEqual(project(row).targets, ["/two words", "/one"]);
  assert.deepEqual(project({ ...row, paths_order: "0,0" }).targets, ["/one", "/two words"]);
});
test("SSH address, escaping and multi-term search", () => {
  const ssh = project({ ...row, remote_connection_id: 2, kind: "ssh", user: "dev", host: "box", port: 2222 });
  assert.equal(ssh.targets[0], "ssh://dev@box:2222/two%20words");
  assert.deepEqual(filterProjects([project(row), ssh], "BOX words"), [ssh]);
  assert.deepEqual(filterProjects([ssh], "missing"), []);
});
test("never treat unknown remote as local", () => {
  assert.equal(project({ ...row, remote_connection_id: 7 }), null);
  assert.equal(project({ ...row, paths: "--help" }), null);
});
test("missing database and empty or stale selection", async () => {
  await assert.rejects(recent("/nonexistent/zed-no-db"), /No Zed history/);
  await assert.rejects(launch([]), /Finder/);
  await assert.rejects(launch(["/nonexistent/zed-no-dir"]), /no longer exists/);
});
test("Smart Bar list rows open in Zed and keep SSH apart", () => {
  const local = listItem(project({ ...row, paths: "/tmp", paths_order: "0" }));
  assert.equal(local.title, "tmp");
  assert.deepEqual(local.icon, { fileIcon: "/tmp" });
  assert.deepEqual(local.actions[0], { type: "call_tool", title: "Open in Zed", tool: "open_project", arguments: { id: "1" } });
  assert.ok(local.actions.some(action => action.type === "show_in_finder"));
  const ssh = listItem(project({ ...row, paths: "/srv/app", paths_order: "0", remote_connection_id: 2, kind: "ssh", host: "box" }));
  assert.equal(ssh.title, "app");
  assert.equal(ssh.subtitle, "box:/srv/app");
  assert.deepEqual(ssh.accessories, [{ tag: "SSH" }]);
  assert.equal(ssh.actions.some(action => action.type === "show_in_finder"), false);
});
test("MCP server declares a native list tool", async () => {
  const { spawn } = await import("node:child_process");
  const child = spawn(process.execPath, [new URL("../mcp/server.mjs", import.meta.url).pathname]);
  const lines = [];
  child.stdout.on("data", chunk => lines.push(...String(chunk).split("\n").filter(Boolean)));
  child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }) + "\n");
  while (!lines.length) await new Promise(resolve => setTimeout(resolve, 20));
  child.kill();
  const tools = JSON.parse(lines[0]).result.tools;
  const list = tools.find(tool => tool.name === "recent_projects");
  assert.deepEqual(list._meta["com.enconvo/list"], { search: "filter" });
  assert.ok(tools.some(tool => tool.name === "open_project"));
});
test("every command declares its own hotkey preference", async () => {
  const { readFileSync } = await import("node:fs");
  const manifest = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  assert.equal(JSON.stringify(manifest).includes("hotkeyAction"), false);
  for (const command of manifest.commands.filter(command => !command.private)) {
    assert.ok(command.preferences.some(p => p.name === "hotkey" && p.type === "hotkey"), command.name);
  }
});
test("new window and Finder pass separate arguments", async (context) => {
  const { mkdtempSync, mkdirSync, rmSync } = await import("node:fs");
  const home = mkdtempSync(`${process.cwd()}/.zed-test-`);
  const previousHome = process.env.HOME;
  context.after(() => {
    if (previousHome === undefined) delete process.env.HOME;
    else process.env.HOME = previousHome;
    rmSync(home, { recursive: true });
  });
  process.env.HOME = home;
  mkdirSync(`${home}/Applications/Zed.app/Contents/MacOS/cli`, { recursive: true });
  const calls = [];
  const stub = async (_, args) => calls.push(args);
  await launch([], true, stub);
  await launch([process.cwd()], false, stub);
  assert.deepEqual(calls, [["-n", "--"], ["--", process.cwd()]]);
});
