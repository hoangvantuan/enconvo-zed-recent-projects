import { EnconvoResponse, SmartBar } from "@enconvo/api";
import { launch } from "./projects";

export default async function main() {
  await launch([], true);
  await SmartBar.close({ clearAll: true }).catch(() => {});
  return EnconvoResponse.none();
}
