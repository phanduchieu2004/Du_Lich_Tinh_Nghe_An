# Phần VR360 của dự án Du lịch Nghệ An

Gói này tập hợp giao diện, API, SDK, dữ liệu tour và ảnh panorama 360° liên quan đến VR360 để chia sẻ trong nhóm. Cấu trúc `du_lich/` giữ nguyên đường dẫn tương đối so với ứng dụng gốc.

## Nội dung

- `du_lich/src/vr360/`: NestJS module và API controller cho catalog, tour, resolve, upload, chỉnh sửa và embed.
- `du_lich/vr360-api/`: dịch vụ xử lý VR360, dữ liệu JSON/GeoJSON, SDK/studio cũ và ảnh panorama tùy chỉnh.
- `du_lich/src/views/vr360*.ejs` và `du_lich/src/public/vr360-*`: trang VR360, viewer nhúng, trang tích hợp và tài liệu API.
- `du_lich/src/public/vr360-assets/` và `du_lich/src/public/js/vr360-du-lich.js`: giao diện viewer/studio, SDK và kết nối với dữ liệu du lịch.
- `media/images360/` cùng `media/20261123_media_360_coordinates.sql`: ảnh panorama và migration tọa độ/đánh dấu panorama.
- `du_lich/src/main.ts`, `app.module.ts`, `app.controller.ts`, `site-navigation.ejs`: điểm tích hợp vào ứng dụng chính để tiện tra cứu.
- `du_lich/package.json`: danh sách thư viện ứng dụng.

## Cách dùng

Đây là phần trích từ ứng dụng NestJS hiện tại, chưa phải ứng dụng chạy độc lập. Để ghép vào một checkout của dự án:

1. Chép các thư mục `du_lich/src/vr360`, `du_lich/vr360-api`, các view/public VR360 và dữ liệu `media/` vào đúng vị trí tương ứng trong app.
2. Đăng ký `Vr360Module` trong `src/app.module.ts`; cấu hình static assets `/vr360-assets/vr360` và raw upload middleware trong `src/main.ts`; thêm route trang `/vr360` trong `src/app.controller.ts`.
3. Ứng dụng gốc cần `AdminModule`/`AdminAuthService`, cấu hình database và các module media hiện có. Phần API xử lý ảnh 360 trong thư viện media cũng dựa vào các bảng và migration của ứng dụng chính.
4. Cài dependencies theo `package.json` và thiết lập biến môi trường theo cấu hình của dự án. Gói này không chứa `.env` hay thông tin đăng nhập.

Các file `app.module.ts`, `app.controller.ts`, `main.ts` và `package.json` là bản tham khảo chụp từ ứng dụng gốc; khi ghép code, chỉ lấy các import/module/route/cấu hình VR360 cần thiết, tránh ghi đè thay đổi riêng của ứng dụng nhận.

## Ghi chú

Tour 3D bên thứ ba có thể tải tile từ nguồn URL bên ngoài và cần mạng để xem. Ảnh tùy chỉnh được lưu trong `du_lich/vr360-api/assets/vr360/custom/`. Trang API docs có endpoint seed SQL tham chiếu tới dữ liệu của ứng dụng gốc.
