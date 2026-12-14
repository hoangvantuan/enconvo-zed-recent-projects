import test from "node:test";
import assert from "node:assert/strict";
import { project, filterProjects, recent, launch } from "../src/projects.ts";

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
  await assert.rejects(recent("/nonexistent/zed-no-db"), /lịch sử/);
  await assert.rejects(launch([]), /Finder/);
  await assert.rejects(launch(["/nonexistent/zed-no-dir"]), /tồn tại/);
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
