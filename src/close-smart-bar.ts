import { EnconvoResponse, SmartBar } from "@enconvo/api";

// Private: the MCP server calls it after Zed opened a project picked from the list.
export default async function main() {
  await SmartBar.close({ clearAll: true }).catch(() => {});
  return EnconvoResponse.none();
}
