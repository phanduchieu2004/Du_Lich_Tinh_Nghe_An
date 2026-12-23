# API tài nguyên, lễ hội và sự kiện

Các endpoint bên dưới trả JSON và hỗ trợ `?lang=vi|en` ở những dòng có ghi
`lang`. Mặc định là tiếng Việt. Bản dịch chỉ được đọc từ các trường tiếng Anh
trong CSDL.

| Endpoint | Nguồn / trạng thái |
| --- | --- |
| `GET /api/tai-nguyen/diem-du-lich?lang=vi` | Điểm du lịch |
| `GET /api/tai-nguyen/le-hoi?lang=vi` | Bảng `vhttdl_le_hoi` |
| `GET /api/tai-nguyen/su-kien?lang=vi` | Bảng `vhttdl_su_kien_van_hoa` |
| `GET /api/tai-nguyen/cong-tac-gia-dinh?lang=vi` | Báo cáo công tác gia đình |
| `GET /api/tai-nguyen/the-thao-dan-toc?lang=vi` | Thể thao dân tộc |
| `GET /api/tai-nguyen/giai-the-thao?lang=vi` | Giải thể thao quần chúng |
| `GET /api/tai-nguyen/the-thao-thanh-tich?lang=vi` | Thành tích thể thao |
| `GET /api/tai-nguyen/tong-hop?lang=vi` | Bản tổng hợp tài nguyên |
| `GET /api/tai-nguyen/tour` | Hiện trả mảng rỗng |
| `GET /api/tai-nguyen/doanh-nghiep-lu-hanh` | Hiện trả mảng rỗng |
| `GET /api/tai-nguyen/luu-tru` | Hiện trả mảng rỗng |
| `GET /api/tai-nguyen/visit-events` | Hiện trả mảng rỗng |
| `GET /api/tai-nguyen/bai-viet` | Hiện trả mảng rỗng |
| `GET /api/tai-nguyen/video` | Hiện trả mảng rỗng |
| `GET /api/tai-nguyen/cam-nang` | Hiện trả mảng rỗng |
| `GET /api/tai-nguyen/faq` | Hiện trả mảng rỗng |

Lễ hội và sự kiện cũng nằm trong `GET /api/map/catalog?lang=vi`, ở nhóm
`events`. Dùng catalog khi cần điểm đến, sự kiện và media trong một lần tải;
dùng endpoint riêng khi chỉ cần một loại dữ liệu. Trường `imageUrl` có thể
`null`; kiểm tra trước khi hiển thị ảnh.
