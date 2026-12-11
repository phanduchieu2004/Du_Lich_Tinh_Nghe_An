# Cổng quản lý khu vực

Luồng quản lý khu vực dùng `display_name` trong
`public.area_manager_accounts` để lưu họ tên cán bộ. Luồng đề xuất dùng bảng
`public.area_manager_content_proposals`; lịch sử khôi phục hiện được lưu trong
JSONB `payload` và có thể đọc dữ liệu cũ từ cột `restore_items`. Các cấu trúc
này đã được thêm trực tiếp vào PostgreSQL đang sử dụng; các file migration
tương ứng đã bị xóa theo yêu cầu. Khi cấu hình database khác, cần tạo các cấu
trúc tương đương trước khi bật luồng. Bảng đề xuất mới tách biệt; dữ liệu từ
quy trình cũ không bị xóa hay ghi đè. Quản trị viên trung
tâm đăng nhập tại `/admin`, chọn tab **Quản lý khu vực**, rồi tạo tài khoản
**Trưởng khu vực** và gán một khu vực đang hoạt động. Mật khẩu ban đầu cần tối
thiểu 8 ký tự.

Cán bộ đăng nhập tại `/khu-vuc/dang-nhap`. Mỗi tài khoản chỉ truy cập khu vực
được Trưởng khu vực giao và các dữ liệu con trong cây đó. Trưởng khu vực có thể
tạo tài khoản **Phó khu vực** hoặc **Cán bộ chuyên môn** trong cùng khu vực và
chọn quyền riêng cho từng tài khoản. Chỉ Trưởng khu vực được tạo/quản lý tài
khoản cấp dưới; Phó khu vực và Cán bộ chuyên môn không được cấp tài khoản khác.
Trang `/khu-vuc` là trang quản trị hệ thống trong phạm vi được giao; mục
**Thống kê** mở `/khu-vuc/thong-ke` và dùng chung giao diện phân tích của admin.

## Đề xuất chỉnh sửa nội dung

Cán bộ có quyền `content` hoặc `places` có thể mở trang chi tiết điểm đến trong
khu vực được giao và chỉnh sửa các trường nội dung theo từng bản ghi. Cán bộ có
quyền `media` có thể đề xuất gắn/gỡ ảnh, video ở từng đoạn hoặc sửa metadata
media. Lưu từ trang chi tiết chỉ tạo bản ghi chờ duyệt; không cập nhật nội dung
công khai. Chỉ khi admin duyệt trong tab **Duyệt đề xuất cán bộ**, nội dung và
media mới được áp dụng trong một transaction. Trong tab **Duyệt đề xuất cán bộ**, admin
mở trang chi tiết riêng của từng đề xuất; thay đổi và media được hiển thị dưới
nội dung liên quan. Admin chọn từng mục bằng checkbox rồi duyệt ở cuối trang.
Danh sách đề xuất hiển thị dạng bảng với điểm đến, tên và Gmail người yêu cầu,
thời gian gửi, trạng thái; ở danh sách đã duyệt có thêm người duyệt và thời
gian duyệt.
Chỉ mục được chọn mới được áp dụng; các mục bỏ chọn tiếp tục ở trạng thái chờ
duyệt. Khi admin xác nhận, giá trị đề xuất của mục được chọn sẽ thay thế giá
trị đang có trong CSDL. Các mục được cập nhật và trạng thái đề xuất được lưu
trong cùng một transaction. Các mục của những lần duyệt mới được lưu thành
lịch sử khôi phục; admin có thể mở đề xuất đã duyệt, chọn từng mục và khôi phục
giá trị trước khi duyệt. Đề xuất đã duyệt trước khi có lịch sử khôi phục
không có bản chụp giá trị cũ nên không thể khôi phục qua chức năng này. Từ chối
sẽ đóng toàn bộ đề xuất còn lại.

Các bản ghi của quy trình duyệt cũ được giữ nguyên và không được dùng làm hàng
chờ của luồng mới.

Các quyền hiện có được giới hạn vào dữ liệu thuộc khu vực:

| Quyền       | Phạm vi                                                  |
| ----------- | -------------------------------------------------------- |
| `areas`     | Xem cây khu vực được giao                                |
| `places`    | Xem điểm đến; đề xuất thông tin điểm đến                 |
| `content`   | Xem và đề xuất nội dung chi tiết của điểm đến            |
| `artifacts` | Xem hiện vật                                             |
| `amenities` | Xem tiện ích và nội dung tiện ích                        |
| `figures`   | Xem danh nhân và nội dung danh nhân                      |
| `media`     | Xem media; đề xuất chỉnh sửa hoặc gắn/gỡ media theo đoạn |

API từ chối quyền không được cấp và mọi thao tác vẫn kiểm tra khu vực ở phía
máy chủ. Tài khoản không được quản lý người dùng, dữ liệu ngoài khu vực hoặc
chức năng quản trị trung tâm. Danh sách tài khoản dùng phân trang 10 tài khoản
mỗi trang. Khóa Trưởng khu vực cũng khóa tài khoản cấp dưới và kết thúc các
phiên đăng nhập liên quan.

API thống kê lấy khu vực từ phiên cán bộ đã xác thực, không nhận `regionId` từ
trình duyệt. Số liệu khu vực, điểm đến, media, tài khoản và tương tác chỉ được
tính trong cây khu vực được giao. Hồ sơ lễ hội hiện chưa có liên kết địa lý
đáng tin cậy trong schema nên không hiển thị trong thống kê khu vực; chức năng
xuất Excel toàn tỉnh cũng không được bật ở cổng cán bộ.

Các API quản trị tài khoản yêu cầu phiên quản trị viên:

| Phương thức | Endpoint                          | Mô tả                                                    |
| ----------- | --------------------------------- | -------------------------------------------------------- |
| `GET`       | `/api/admin/area-managers?page=1` | Danh sách tài khoản có phân trang                        |
| `POST`      | `/api/admin/area-managers`        | Tạo tài khoản bằng `{ "displayName", "email", "password", "regionId" }` |
| `PATCH`     | `/api/admin/area-managers/:id/display-name` | Cập nhật họ tên cán bộ |
| `DELETE`    | `/api/admin/area-managers/:id`    | Khóa tài khoản và kết thúc các phiên                     |

API cổng cán bộ dùng cookie HttpOnly `area_manager_session`. Các yêu cầu thay đổi
dữ liệu cần header `x-area-manager-request: 1`; session chỉ được truy cập theo
cookie của cán bộ, không dùng chung với phiên quản trị viên hoặc người dùng.

| Phương thức | Endpoint                                              | Mô tả                                                                                        |
| ----------- | ----------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `POST`      | `/api/area-manager/login`                             | Đăng nhập bằng `{ "email", "password" }`                                                     |
| `GET`       | `/api/area-manager/session`                           | Thông tin cán bộ và khu vực được giao                                                        |
| `POST`      | `/api/area-manager/logout`                            | Đăng xuất                                                                                    |
| `GET`       | `/api/area-manager/areas`                             | Khu vực được giao và các khu vực con                                                         |
| `GET`       | `/api/area-manager/statistics?period=month`           | Thống kê trong cây khu vực của phiên đăng nhập                                               |
| `GET`       | `/api/area-manager/statistics/interactions?...`       | Chi tiết tương tác, luôn giao cắt với cây khu vực của phiên                                  |
| `GET`       | `/api/area-manager/places?q=&page=&areaId=`           | Danh sách điểm đến có phân trang; `areaId` lọc theo khu vực được chọn và các cấp dưới        |
| `GET`       | `/api/area-manager/places/:id/editor`                 | Tải các trường nội dung và media có thể đề xuất chỉnh sửa                                    |
| `GET`       | `/api/area-manager/places/:id/proposals`              | Lịch sử đề xuất của cán bộ cho điểm đến đó                                                   |
| `POST`      | `/api/area-manager/places/:id/proposals`              | Gửi nội dung/media vào hàng chờ; không ghi nội dung công khai                                |
| `POST`      | `/api/area-manager/places/:id/proposals/media-upload` | Tải tệp vào kho media để đính kèm đề xuất; chưa tạo bản ghi media công khai                  |
| `GET`       | `/api/area-manager/accounts?page=1`                   | (Trưởng khu vực) Danh sách tài khoản cấp dưới có phân trang                                  |
| `POST`      | `/api/area-manager/accounts`                          | (Trưởng khu vực) Tạo `{ "email", "password", "position", "permissions" }` trong cùng khu vực |
| `DELETE`    | `/api/area-manager/accounts/:id`                      | (Trưởng khu vực) Khóa tài khoản cấp dưới                                                     |

`position` của tài khoản cấp dưới nhận `deputy` hoặc `specialist`.
`permissions` là mảng các khóa quyền ở bảng trên; API chỉ chấp nhận quyền thuộc
phạm vi của Trưởng khu vực đang đăng nhập.

Các route quản lý tài khoản cấp dưới vẫn được giữ. Các route duyệt đề xuất cũ
không còn được phục vụ; luồng mới dùng bảng và API riêng.

Trang chi tiết duyệt và API mới yêu cầu phiên admin:

| Phương thức | Endpoint                                                         | Mô tả                                                              |
| ----------- | ---------------------------------------------------------------- | ------------------------------------------------------------------ |
| `GET`       | `/admin/area-manager-content-proposals/:id`                      | Trang chi tiết riêng để xem và duyệt đề xuất                       |
| `GET`       | `/api/admin/area-manager-content-proposals?status=pending`       | Danh sách đề xuất theo trạng thái                                  |
| `GET`       | `/api/admin/area-manager-content-proposals/:id`                  | Chi tiết đề xuất                                                   |
| `POST`      | `/api/admin/area-manager-content-proposals/:id/approve-selected` | Duyệt `{ "selections": ["u:0:noi_dung"] }`; mục khác vẫn chờ duyệt |
| `POST`      | `/api/admin/area-manager-content-proposals/:id/approve`          | Duyệt toàn bộ đề xuất (API tương thích)                            |
| `POST`      | `/api/admin/area-manager-content-proposals/:id/restore-selected` | Khôi phục `{ "selections": [0] }`; các mục khác giữ nguyên         |
| `POST`      | `/api/admin/area-manager-content-proposals/:id/reject`           | Từ chối; nhận `{ "note" }` tùy chọn                                |

Khóa chọn nội dung có dạng `u:<chỉ số cập nhật>:<tên trường>`,
`a:<chỉ số media thêm>` hoặc `r:<chỉ số media gỡ>`; chỉ khóa đang có trong
payload đề xuất mới được chấp nhận.
