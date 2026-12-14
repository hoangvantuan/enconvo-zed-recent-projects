import { EnconvoResponse, UserInteraction } from "@enconvo/api";
import { recent, filterProjects, launch } from "./projects";

export default async function main(request: Request) {
  const { input_text } = await request.json();
  const { items, skipped } = await recent();
  const warning = skipped ? ` Bỏ qua ${skipped} workspace không hỗ trợ.` : "";
  if (!items.length) return EnconvoResponse.text(`Hãy mở một thư mục trong Zed Stable trước.${warning}`);
  let query = String(input_text ?? "");
  while (true) {
    const results = filterProjects(items, query);
    const answer = await UserInteraction.selectOrInput({
      title: "Zed Recent Projects",
      message: (results.length ? "Chọn dự án hoặc nhập từ khóa để lọc." : "Không khớp. Nhập từ khác hoặc * để xem tất cả.") + warning,
      placeholder: "Tên, máy SSH, đường dẫn hoặc *",
      options: results.map(({ value, label, description }) => ({ id: value, value, label, description })),
      submitLabel: "Tiếp tục",
    });
    if (answer.action !== "accept" || answer.cancelled) return EnconvoResponse.text("Đã hủy.");
    if (answer.customInput) {
      query = (answer.text || answer.value).trim();
      if (query === "*") query = "";
      continue;
    }
    const choice = results.find(item => item.value === (answer.option?.value ?? answer.value));
    if (!choice) throw new Error("Không nhận được lựa chọn. Hãy chọn lại dự án.");
    await launch(choice.targets);
    return EnconvoResponse.text(`Đã gửi yêu cầu mở ${choice.label} tới Zed.`);
  }
}
