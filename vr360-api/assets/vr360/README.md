# Thư mục Ảnh Panorama 360° Tự Bổ Sung (`assets/vr360/`)

Bạn có thể tự chụp ảnh Panorama 360° (tỷ lệ `2:1` Equirectangular bằng điện thoại hoặc camera 360) và bỏ trực tiếp vào thư mục này theo mã `uid` của địa điểm trên CSDL VHTTDL:

- Ví dụ:
  - `CSDL-1-143.jpg` → Đền thờ Hoàng đế Quang Trung và di tích Phượng Hoàng Trung Đô
  - `CSDL-2-141.jpg` → Thành cổ Vinh

Hệ thống `server.js` (`/api/vr360-catalog`) sẽ **tự động phát hiện tệp mới** khi tải trang và kích hoạt ngay trình xem **WebGL 360° nội bộ** mà không cần sửa mã nguồn.
