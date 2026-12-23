# Tài liệu API

- Trang Swagger UI trong ứng dụng: [`/docs`](http://localhost:3000/docs).
- Đặc tả OpenAPI 3.1: [`/api/docs/openapi.json`](http://localhost:3000/api/docs/openapi.json), đồng thời được lưu tại `docs/openapi.json`.
- API công khai bật CORS cho các origin. Phiên cookie dành cho giao diện cùng origin; CORS hiện không bật credentialed cross-origin.
- Dùng URL gốc của máy chủ thay cho `localhost:3000` khi triển khai.

## Theo nhóm

- [`api/ban-do.md`](api/ban-do.md): catalog bản đồ, ngôn ngữ, định vị và tính tuyến.
- [`api/diem-den.md`](api/diem-den.md): cấu trúc điểm đến và thư viện dữ liệu.
- [`api/le-hoi-su-kien.md`](api/le-hoi-su-kien.md): tài nguyên, lễ hội và sự kiện.
- [`api/phuong-tien.md`](api/phuong-tien.md): media, gắn đối tượng và tải tệp.
- [`api/cam-nang.md`](api/cam-nang.md): cẩm nang công khai và quản lý.
- [`api/tro-ly.md`](api/tro-ly.md): trợ lý hỏi đáp du lịch.
- [`api/diem-den-tuong-tac.md`](api/diem-den-tuong-tac.md): lượt thích, ghim, đánh giá và bình luận.
- [`api/du-lieu-quan-tri.md`](api/du-lieu-quan-tri.md): API quản trị dữ liệu, tài khoản và import.

Đặc tả OpenAPI là danh mục chuẩn cho toàn bộ **99 phương thức API** được khai
báo trong NestJS controllers, bao gồm API công khai, tài khoản, quản trị media,
quản trị dữ liệu và API chỉ dành cho phát triển. Trang `/docs` hiển thị phương
thức, tham số, payload, response, cookie phiên và ghi chú môi trường. Các API
chỉ dùng phát triển được đánh dấu `x-development-only` và trả 404 khi chạy
`NODE_ENV=production`.

PWA trong `pwa/` mở website cùng origin ở chế độ toàn màn hình; các cổng người
dùng và quản trị dùng chính các route và API được liệt kê trong đặc tả này.
