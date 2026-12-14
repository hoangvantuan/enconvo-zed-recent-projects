# Zed Recent Projects for Enconvo

Search recent Zed workspaces by name, path, or SSH host. Reopen a project with its folders in the original order, open a Finder selection, or start a new window.

## Install

Requires macOS, [Enconvo](https://enconvo.com) and [Zed Stable](https://zed.dev) in `/Applications` or `~/Applications`. The `release` branch is prebuilt. No npm install or local build is required.

```sh
enconvo plugin install hoangvantuan/enconvo-zed-recent-projects@release
```

Keep `@release` in the source; `main` contains TypeScript. To update, use **Check for updates** on the plugin page, then **Update**, or run `enconvo plugin update zed-recent-projects`.

## Usage

| Enconvo command | Action |
| --- | --- |
| **Zed: Search Recent Projects** | Pick a workspace from a native macOS list. Text typed after the command filters the list first. |
| **Open with Zed** | Open the files and folders selected in Finder. macOS may request Automation access. |
| **Zed: Open New Window** | Start a blank Zed window. |

For example, run the command with `box api` to list only workspaces matching both terms, such as `/projects/api` on SSH host `box`. If nothing matches, the full list is shown.

## Keyboard shortcuts

In **Settings → Plugins → Zed Recent Projects**, open each command and record its **Hotkey**. No shortcuts are assigned by default.

Upgrading from 0.2.0: shortcuts recorded at the plugin level never fired and are not migrated. Record them again on each command.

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

`npm run build` builds and installs a development copy into the running Enconvo app.

To publish, bump the package version on `main`. GitHub Actions tests and builds the plugin, then updates `release` only if the package changed. Run **Prebuilt plugin** manually on `main` to rebuild without a version bump.

## License

MIT. Inspired by [Zed Recent Projects for Raycast](https://github.com/raycast/extensions/tree/4737bdda374d8272a31a286a1f56eef14779fef2/extensions/zed-recent-projects).
