import { EnconvoResponse } from "@enconvo/api";
import { recent, filterProjects, choose, launch } from "./projects";

export default async function main(request: Request) {
  const { input_text } = await request.json();
  const { items, skipped } = await recent();
  const warning = skipped ? ` Bỏ qua ${skipped} workspace không hỗ trợ.` : "";
  if (!items.length) return EnconvoResponse.text(`Hãy mở một thư mục trong Zed Stable trước.${warning}`);
  const query = String(input_text ?? "").trim();
  const matches = query ? filterProjects(items, query) : items;
  const results = matches.length ? matches : items;
  const prompt = (matches.length ? "Chọn dự án để mở." : `Không có dự án khớp "${query}". Đang hiện tất cả.`) + warning;
  const choice = await choose(results, prompt);
  if (!choice) return EnconvoResponse.text("Đã hủy.");
  await launch(choice.targets);
  return EnconvoResponse.text(`Đã gửi yêu cầu mở ${choice.label} tới Zed.`);
}
