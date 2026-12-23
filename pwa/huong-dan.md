# Du lịch Nghệ An PWA

PWA này là một vỏ ứng dụng riêng, hiển thị website NestJS hiện tại ở chế độ
toàn màn hình. Vì toàn bộ trang, điều hướng, dữ liệu và chức năng đăng nhập
được phục vụ trực tiếp từ website chính, giao diện công khai, người dùng và
quản trị luôn dùng cùng một phiên bản; không có bộ giao diện thứ hai cần đồng
bộ thủ công.

## Chạy cục bộ

1. Từ thư mục gốc repository, cài dependencies bằng `npm install` và
   `npm install --prefix pwa` (nếu chưa cài).
2. Chạy `npm run start:dev`; lệnh này khởi động cả NestJS và Vite.
3. Mở `http://127.0.0.1:5173`.

Nếu chỉ cần backend, chạy `npm run start:dev:server`; sau đó khởi động riêng
PWA bằng `npm run dev --prefix pwa`.

Trong chế độ phát triển, PWA mở website ở `http://127.0.0.1:3000`. Nếu backend
dùng địa chỉ khác, đặt `VITE_MAIN_SITE_URL` trong `pwa/.env.local`.
Nút **Web App** trên menu trang chủ mở PWA tại `http://127.0.0.1:5173/`.

Các lối tắt điểm đến, bản đồ, sự kiện, VR 360° và bắt đầu hành trình trong
manifest mở đúng trang tương ứng của website chính.

## Build và triển khai

Chạy `npm run build --prefix pwa`; nội dung tĩnh được tạo trong `pwa/dist`.
Phục vụ thư mục này dưới một đường dẫn riêng trên **cùng origin** với website,
ví dụ `https://example.com/app/`, đồng thời cấu hình web server trả
`pwa/dist/index.html` cho đường dẫn `/app/`.

PWA phải cùng origin vì đăng nhập người dùng/quản trị và các API dùng cookie
phiên HttpOnly của website hiện tại. Không triển khai `pwa/dist` trên domain
khác nếu chưa cấu hình lại CORS credential và chính sách cookie của backend.
Mặc định menu trang chủ mở `/app/` trong production; đặt `PWA_APP_URL` trong
`.env` của website nếu đường dẫn triển khai khác.

Service worker cache vỏ PWA để mở trang offline và hiển thị thông báo kết nối.
Các trang, API, đăng nhập và dữ liệu website chính cần kết nối tới server.

## Tài liệu API

Danh mục đầy đủ API của website, gồm API công khai, tài khoản, quản trị và các
API chỉ dành cho phát triển, nằm trong [`../docs/huong-dan.md`](../docs/huong-dan.md)
và đặc tả [`../docs/openapi.json`](../docs/openapi.json).
