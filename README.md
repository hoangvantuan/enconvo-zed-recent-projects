# Zed Recent Projects for Enconvo

Search recent Zed workspaces by name, path, or SSH host. Reopen a project with its folders in the original order, open a Finder selection, or start a new window.

Unofficial plugin, not affiliated with Zed Industries.

## Install

Requires macOS, [Enconvo](https://enconvo.com) and [Zed Stable](https://zed.dev) in `/Applications` or `~/Applications`. The `release` branch is prebuilt. No npm install or local build is required.

```sh
enconvo plugin install hoangvantuan/enconvo-zed-recent-projects@release
```

Keep `@release` in the source; `main` contains TypeScript. To update, use **Check for updates** on the plugin page, then **Update**, or run `enconvo plugin update zed-recent-projects`.

## Usage

| Enconvo command | Action |
| --- | --- |
| **Zed: Recent Projects** | Show recent workspaces as a native list in the Smart Bar. Type to filter by name, path or SSH host. Enconvo makes this command from the plugin's MCP server. |
| **Open with Zed** | Open the files and folders selected in Finder, with no Enconvo window. macOS may request Automation access. |
| **Zed: Open New Window** | Start a blank Zed window, with no Enconvo window. |

In the list, `↵` opens the workspace in Zed and closes the Smart Bar, `⌘↵` opens it in a new window, and the action panel also has **Show in Finder** and **Copy Path** (`⌘⇧C`).

## Keyboard shortcuts

In **Settings → Plugins → Zed Recent Projects**, open **Open with Zed** or **Zed: Open New Window** and record its **Hotkey**. For the list, record a hotkey or an alias on **Zed: Recent Projects** in its command settings. No shortcuts are assigned by default.

Upgrading from 0.2.x: shortcuts recorded at the plugin level never fired and are not migrated. **Zed: Search Recent Projects** is replaced by **Zed: Recent Projects**; record its shortcut again there.

## Compatibility

The plugin reads the Zed Stable SQLite database in read-only mode and displays paths in Enconvo. Zed handles SSH connections. Preview, Dev, containers, WSL, and IPv6 hosts are not supported.

If the list is empty, open a folder in Zed first. The database must include the `remote_connections` table.

## Development

Use Node.js 22.18+ and Zed Stable on macOS.

```sh
git clone https://github.com/hoangvantuan/enconvo-zed-recent-projects.git
cd enconvo-zed-recent-projects
npm ci --include=dev
npm test
npm run typecheck
enconvo plugin validate --json
```

`npm run build` builds and installs a development copy into the running Enconvo app. It uses the CLI that comes with Enconvo when there is one: the `@enconvo/api` on npm is older, and its build doesn't fill the folder that publishing to the store packages. CI has no Enconvo app and uses the npm version.

To release on GitHub, bump the package version on `main`. GitHub Actions tests and builds the plugin, then updates `release` only if the package changed. Run **Prebuilt plugin** manually on `main` to rebuild without a version bump.

To release on the Enconvo store, check out that `main` commit, open the folder in **Plugins → Create plugin** and choose **Publish…**. Enconvo reviews every version.

## License

[MIT](LICENSE). Inspired by [Zed Recent Projects for Raycast](https://github.com/raycast/extensions/tree/4737bdda374d8272a31a286a1f56eef14779fef2/extensions/zed-recent-projects).
