# Zed Recent Projects · Enconvo

Plugin macOS cho Zed Stable. Cần Enconvo, Zed.app trong Applications và lịch sử Zed có bảng `remote_connections`. Không cần cài riêng lệnh `zed`.

## Cài từ GitHub

Đặt nội dung thư mục này ở gốc repo, gồm `package.json`, `package-lock.json`, `assets/`, `src/`, `test/` và `tsconfig.json`. Không đưa `node_modules` lên Git. Sau khi đẩy mã, thay `OWNER/REPO` bằng tên thật và chạy `enconvo plugin install OWNER/REPO`. Nếu giữ thư mục con, dùng `enconvo plugin install OWNER/REPO/zed-recent-projects`.

## Dùng thử

- **Zed: Search Recent Projects**: chọn dự án hoặc nhập từ khóa rồi bấm Tiếp tục để lọc theo tên, đường dẫn hoặc máy SSH. Nhập `*` để bỏ lọc. Chỉ khi chọn một mục, plugin mới gọi Zed.
- **Open with Zed**: chọn tệp hoặc thư mục trong Finder rồi chạy lệnh. Nếu macOS hỏi, cấp quyền Automation cho Enconvo điều khiển Finder.
- **Zed: Open New Window**: yêu cầu Zed tạo cửa sổ trống.

Plugin đọc SQLite ở chế độ chỉ đọc. Đường dẫn được hiển thị trong bộ chọn Enconvo. Zed xử lý kết nối SSH. Không hỗ trợ container, WSL, IPv6, Preview/Dev, ghim, nhãn nhánh Git hay trạng thái cửa sổ của bản Raycast.

## Kiểm thử

Trên macOS với Node 22.18+ và Zed Stable: `npm ci --include=dev`, `npm test`, `npm run typecheck`, `enconvo plugin validate --json`. Lệnh `npm run build` sẽ cài bản phát triển vào Enconvo, không cần chạy nếu muốn chỉ cài từ Git.

Tham khảo [Raycast Zed Recent Projects](https://github.com/raycast/extensions/tree/4737bdda374d8272a31a286a1f56eef14779fef2/extensions/zed-recent-projects). Viết riêng cho Enconvo.
