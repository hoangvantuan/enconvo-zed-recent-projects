import { EnconvoResponse, FinderUtil } from "@enconvo/api";
import { launch } from "./projects";

export default async function main() {
  const paths = await FinderUtil.getSelectedItems().catch(() => {
    throw new Error("Cho phép Enconvo điều khiển Finder trong Privacy & Security → Automation.");
  });
  await launch(paths);
  return EnconvoResponse.text("Đã gửi lựa chọn trong Finder tới Zed.");
}
