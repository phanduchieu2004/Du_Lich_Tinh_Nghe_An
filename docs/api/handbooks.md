# API cẩm nang

## Đọc cẩm nang đã xuất bản

- `GET /api/handbooks?lang=vi` trả danh sách cẩm nang đã xuất bản.
- `GET /api/handbooks/{id}/file` trả PDF `application/pdf` để xem nội tuyến.
- `lang` nhận `vi` hoặc `en`, mặc định `vi`; trường tiếng Anh chưa nhập có thể
  rỗng.

## Quản lý (chỉ phát triển)

Các route quản lý chỉ hoạt động khi `NODE_ENV` khác `production`.

| Phương thức | Endpoint | Nội dung |
| --- | --- | --- |
| `GET` | `/api/handbooks/manage` | Danh sách gồm cả bản chưa xuất bản |
| `GET` | `/api/handbooks/manage/{id}/file` | Xem PDF chưa xuất bản |
| `POST` | `/api/handbooks` | Tạo cẩm nang và tải PDF |
| `PATCH` | `/api/handbooks/{id}` | Cập nhật thông tin |
| `DELETE` | `/api/handbooks/{id}` | Xóa cẩm nang |

Tạo mới dùng `multipart/form-data`: trường `file` là PDF tối đa 50 MB; các
trường `title`, `category`, `is_published` bắt buộc. Có thể gửi thêm
`title_en`, `description`, `description_en`, `category_en`. Cập nhật dùng JSON
với cùng nhóm trường, không thay tệp PDF.
