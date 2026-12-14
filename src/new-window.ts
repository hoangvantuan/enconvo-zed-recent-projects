import { EnconvoResponse } from "@enconvo/api";
import { launch } from "./projects";

export default async function main() {
  await launch([], true);
  return EnconvoResponse.text("Đã yêu cầu Zed mở cửa sổ mới.");
}
