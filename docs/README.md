# Tài liệu API

- Trang Swagger UI trong ứng dụng: [`/docs`](http://localhost:3000/docs).
- Đặc tả OpenAPI 3.1: [`/api/docs/openapi.json`](http://localhost:3000/api/docs/openapi.json), đồng thời được lưu tại `docs/openapi.json`.
- API công khai bật CORS cho các origin. Phiên cookie dành cho giao diện cùng origin; CORS hiện không bật credentialed cross-origin.
- Dùng URL gốc của máy chủ thay cho `localhost:3000` khi triển khai.

## Theo nhóm

- [`api/map.md`](api/map.md): catalog bản đồ, ngôn ngữ, định vị và tính tuyến.
- [`api/destinations.md`](api/destinations.md): cấu trúc điểm đến và thư viện dữ liệu.
- [`api/festivals-events.md`](api/festivals-events.md): tài nguyên, lễ hội và sự kiện.
- [`api/media.md`](api/media.md): media, gắn đối tượng và tải tệp.
- [`api/handbooks.md`](api/handbooks.md): cẩm nang công khai và quản lý.
- [`api/assistant.md`](api/assistant.md): trợ lý hỏi đáp du lịch.
- [`api/destination-interactions.md`](api/destination-interactions.md): lượt thích, ghim, đánh giá và bình luận.
- [`api/data-admin.md`](api/data-admin.md): API quản trị dữ liệu, tài khoản và import.

Đặc tả OpenAPI là danh mục chuẩn cho toàn bộ **90 phương thức API** được khai
báo trong NestJS controllers, bao gồm API công khai, tài khoản, quản trị media,
quản trị dữ liệu và API chỉ dành cho phát triển. Trang `/docs` hiển thị phương
thức, tham số, payload, response, cookie phiên và ghi chú môi trường. Các API
chỉ dùng phát triển được đánh dấu `x-development-only` và trả 404 khi chạy
`NODE_ENV=production`.

PWA trong `pwa/` mở website cùng origin ở chế độ toàn màn hình; các cổng người
dùng và quản trị dùng chính các route và API được liệt kê trong đặc tả này.
