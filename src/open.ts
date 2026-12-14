import { EnconvoResponse, FinderUtil, SmartBar } from "@enconvo/api";
import { launch } from "./projects";

export default async function main() {
  const paths = await FinderUtil.getSelectedItems().catch(() => {
    throw new Error("Cho phép Enconvo điều khiển Finder trong Privacy & Security → Automation.");
  });
  await launch(paths);
  await SmartBar.close({ clearAll: true }).catch(() => {});
  return EnconvoResponse.none();
}
