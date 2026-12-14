# Zed Recent Projects for Enconvo

Search recent Zed workspaces by name, path, or SSH host. Reopen a project with its folders in the original order, open a Finder selection, or start a new window.

## Install

Requires macOS, [Enconvo](https://enconvo.com), [Zed Stable](https://zed.dev) in `/Applications` or `~/Applications`, and Node.js with npm. The plugin uses the CLI bundled with Zed.

```sh
npx -p @enconvo/api@0.1.174 -p tsup@8.5.1 -p typescript@5.9.3 enconvo plugin install hoangvantuan/enconvo-zed-recent-projects
```

Look for `built extension successfully`. If the CLI reports `tsup is not installed`, the build failed even if the last line says `Installed`. Run the full command above so `npx` provides the build tools alongside the CLI.

## Usage

| Enconvo command | Action |
| --- | --- |
| **Zed: Search Recent Projects** | Select a workspace or enter keywords to filter the list. Enter `*` to reset. |
| **Open with Zed** | Open the files and folders selected in Finder. macOS may request Automation access. |
| **Zed: Open New Window** | Start a blank Zed window. |

For example, enter `box api` to find a workspace matching both terms, such as `/projects/api` on SSH host `box`. Select the result to open it.

## Keyboard shortcuts

In **Settings → Plugins → Zed Recent Projects**, record a global shortcut for each command you want to use. No shortcuts are assigned by default.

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
npm run validate -- --json
```

`npm run build` builds and installs a development copy into the running Enconvo app.

## License

MIT. Inspired by [Zed Recent Projects for Raycast](https://github.com/raycast/extensions/tree/4737bdda374d8272a31a286a1f56eef14779fef2/extensions/zed-recent-projects).
