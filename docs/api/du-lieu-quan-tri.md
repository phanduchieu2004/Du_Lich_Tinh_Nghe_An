# API quản trị dữ liệu và tài khoản

Đặc tả request, response, quyền truy cập và mã lỗi của toàn bộ API nằm trong
[OpenAPI](../openapi.json), được phục vụ tại `/api/docs/openapi.json`.

## PostgreSQL tổng quát (chỉ phát triển)

Các route `/api/tables`, `/api/library` và `/api/import` chỉ hoạt động khi
`NODE_ENV` khác `production`; trong production chúng trả `404`. Dùng tên bảng,
tên cột và khóa PostgreSQL trong payload. Bảng cẩm nang điện tử được quản lý
riêng qua `/api/handbooks`, không qua `/api/tables`.

| Phương thức | Endpoint                        | Mô tả                                     |
| ----------- | ------------------------------- | ----------------------------------------- |
| `GET`       | `/api/tables`                   | Danh sách bảng quản lý được trong schema  |
| `GET`       | `/api/tables/{table}?q=&page=1` | Metadata cột và dữ liệu (50 dòng/trang)   |
| `POST`      | `/api/tables/{table}`           | Thêm dòng                                 |
| `PATCH`     | `/api/tables/{table}`           | Sửa dòng theo khóa chính                  |
| `DELETE`    | `/api/tables/{table}`           | Xóa dòng theo khóa chính                  |
| `GET`       | `/api/library?q=&type=&page=1`  | Thư viện điểm đến/sự kiện (12 dòng/trang) |
| `POST`      | `/api/import`                   | Nhập workbook `.xlsx`                     |

Các endpoint này cần cookie quản trị; thao tác ghi và nhập Excel cần thêm
header `x-admin-request: 1`.

Thêm dòng:

```json
{
  "values": { "ten_tieng_viet": "Tên điểm đến", "ten_tieng_anh": "Destination" }
}
```

Sửa hoặc xóa theo khóa chính đơn:

```json
{ "key": 42, "values": { "mo_ta_chung": "Nội dung mới" } }
```

Với khóa chính ghép, `key` là object ánh xạ tên cột khóa sang giá trị. Xóa chỉ
cần `{ "key": 42 }`. `POST /api/import` nhận multipart field `file`; chỉ nhận
`.xlsx`, tối đa 20 MB, 10.000 dòng và 100 sheet. Nhập lỗi sẽ rollback toàn bộ
giao dịch.

### Quy tắc ánh xạ workbook

- Tên sheet nên trùng tên bảng; có alias cho một số mẫu, trong đó
  `mau_1b_khu_vuc` được nhập vào `thuc_the_diem_den`. Nếu tên sheet không khớp,
  hệ thống chỉ tự chọn bảng khi có một bảng duy nhất khớp ít nhất hai tiêu đề.
- Tiêu đề được chuẩn hóa không phân biệt dấu tiếng Việt, chữ hoa/thường và dấu
  phân cách; hệ thống ánh xạ thêm một số tiêu đề mẫu sang tên cột hoặc bảng con
  liên quan. Ví dụ `Cấp độ` → `cap_do`; `Giá trị nổi bật` và `Giá trị du lịch`
  được lưu riêng khi các cột tương ứng có trong CSDL.
- Ngoài khóa ngoại CSDL, cột `ma_thuc_the` được dùng để nối bảng con với
  `thuc_the_diem_den.id` khi kiểu dữ liệu tương thích. Với `ma_cha` kiểu số,
  mã cha dạng chữ được tra cứu thành ID; mã số được lưu như giá trị ID.
- Nếu không tìm thấy mã cha dạng chữ, `ma_cha` được để mặc định/trống và có
  cảnh báo trong response.
- Tiêu đề không có cột đích được bỏ qua và đưa vào cảnh báo. Dòng trắng, dòng
  lặp tiêu đề và dòng không có dữ liệu cho bảng chính không được nhập. Nếu
  thiếu cột bắt buộc, bảng chính của dòng đó bị bỏ qua; bảng con thiếu cột bắt
  buộc chỉ bị bỏ qua riêng.
- Ô trống không ghi đè giá trị mặc định CSDL; nhập `\N` để ghi `NULL`. Công
  thức Excel không được hỗ trợ. Giá trị sai kiểu làm hủy toàn bộ giao dịch.
- Giới hạn tối đa 300 cột mỗi sheet/dòng; response chứa `totalRows`, số dòng
  theo từng bảng và `warnings`. `totalRows` đếm tổng bản ghi sẽ ghi vào các
  bảng, nên có thể lớn hơn số dòng dữ liệu nguồn khi một dòng tạo bản ghi ở
  nhiều bảng.

Tên trong payload là định danh PostgreSQL; nhãn tiếng Việt trên `/test` chỉ là
hiển thị. Ví dụ `thuc_the_diem_den` là bảng **Khu vực và điểm đến**.

## Cổng quản trị

Đăng nhập tại `POST /api/admin/login` bằng JSON `{ "email", "password" }`.
Máy chủ trả `{ "ok": true }` và đặt cookie `admin_session` (HttpOnly, thời hạn
8 giờ). Gửi cookie trong các request tiếp theo.

| Phương thức    | Endpoint                                    | Quyền                                 |
| -------------- | ------------------------------------------- | ------------------------------------- |
| `GET`          | `/api/admin/session`                        | Cookie quản trị                       |
| `GET`          | `/api/admin/statistics`                      | Thống kê quản trị                     |
| `POST`         | `/api/admin/logout`                         | Cookie và header `x-admin-request: 1` |
| `GET/POST`     | `/api/admin/regions`                        | Cookie quản trị                       |
| `PATCH/DELETE` | `/api/admin/regions/{id}`                   | Cookie và header `x-admin-request: 1` |
| `GET/POST`     | `/api/admin/users`                          | Cookie quản trị                       |
| `PATCH/DELETE` | `/api/admin/users/{id}`                     | Cookie và header `x-admin-request: 1` |
| `GET`          | `/api/admin/database/tables`                | Cookie quản trị                       |
| `GET`          | `/api/admin/database/tables/{table}?page=1` | Cookie quản trị                       |
| `GET`          | `/api/admin/places/{id}/editor`             | Cookie quản trị                       |
| `PATCH`        | `/api/admin/places/{id}/editor`             | Cookie và header `x-admin-request: 1` |

`GET /api/admin/statistics?period=day|week|month|year` lọc tương tác theo kỳ:
30 ngày, 12 tuần, 12 tháng hoặc 5 năm gần nhất. Mặc định là `month`.

Các request thay đổi dữ liệu phải có header `x-admin-request: 1`. Khu vực dùng
các trường `code`, `parentRegionId` (mã `ma_thuc_the` của khu vực cha),
`level` (`zone`, `sub-zone`, `point`),
`category`, `categoryEn`, `name`, `nameEn`, `description`, `descriptionEn` và
`isActive`. Xóa khu vực là ngừng hoạt động mềm.

Tạo người dùng cần `fullName`, `email`, `password`; mật khẩu dài 8–128 ký tự.
Khi tạo, `phone` và `regionId` là tùy chọn, `isActive` mặc định `true`. Khi
cập nhật, vẫn phải gửi `fullName` và `email`; có thể bỏ qua `password` để giữ
mật khẩu cũ. Nếu bỏ `phone` hoặc `regionId`, chúng được đặt thành `null`;
`isActive` mặc định `true`.

API bảng quản trị trả danh sách bảng trong schema `public` hoặc tối đa 25 dòng
mỗi trang cùng metadata cột; giá trị nhạy cảm và nội dung nhị phân được ẩn.
`/api/admin/places/{id}/editor` nhóm các trường chỉnh sửa của địa điểm, nội
dung chi tiết, hiện vật, tiện ích, danh nhân và media liên quan. Mỗi field có
`name` (tên cột CSDL), `label` (nhãn tiếng Việt), `dataType`, `nullable`,
`editable` và `value`. Cột có hậu tố `_en` dùng nhãn tiếng Việt kèm
`(tiếng Anh)`.

Gửi cập nhật theo nhóm bản ghi; có thể gửi tối đa 100 cập nhật trong một yêu
cầu:

```json
{
  "updates": [
    {
      "tableName": "thuc_the_diem_den",
      "key": { "id": 42 },
      "values": { "gia_tri_noi_bat": "Giá trị nổi bật đã cập nhật" }
    }
  ]
}
```

Chỉ các bản ghi được trả về cho địa điểm đó và các trường có `editable: true`
mới được cập nhật. Toàn bộ cập nhật trong một yêu cầu chạy trong cùng giao dịch;
nếu một cập nhật lỗi, giao dịch bị hủy.

### Trình biên tập dữ liệu quản trị

Các endpoint `/api/admin/database-editor/*` phục vụ trình biên tập dữ liệu
trong cổng quản trị và vẫn dùng được ở production. Chúng khác với
`/api/tables/*`, `/api/library` và `/api/import` ở trên, vốn chỉ dành cho phát
triển.

| Phương thức | Endpoint | Ghi chú |
| --- | --- | --- |
| `GET` | `/api/admin/database-editor/tables` | Liệt kê bảng được phép chỉnh sửa |
| `GET` | `/api/admin/database-editor/tables/{table}?q=&page=1&language=vi` | Tìm kiếm và phân trang; tối đa 50 dòng |
| `GET` | `/api/admin/session` | Trả email, tên hiển thị và ảnh đại diện của quản trị viên hiện tại |
| `GET` | `/api/admin/profile` | Đọc hồ sơ của quản trị viên hiện tại |
| `PATCH` | `/api/admin/profile` | Cập nhật tên, email, ảnh đại diện; có thể đổi mật khẩu khi gửi mật khẩu hiện tại và mật khẩu mới |
| `POST` | `/api/admin/database-editor/tables/{table}` | Tạo dòng bằng `{ "values": { ... } }` |
| `PATCH` | `/api/admin/database-editor/tables/{table}` | Cập nhật theo `{ "key": ..., "values": { ... } }` |
| `DELETE` | `/api/admin/database-editor/tables/{table}` | Xóa theo `{ "key": ... }` |
| `GET` | `/api/admin/tourism/{category}?q=&page=1` | Danh sách rút gọn; `category` là `destinations` hoặc `festivals` |
| `GET` | `/api/admin/tourism/excel/template` | Tải workbook mẫu cho điểm đến, nội dung, hiện vật, tiện ích và danh nhân |
| `GET` | `/api/admin/tourism/excel/export/{category}?ids=42,43` | Xuất bản ghi đã chọn theo đầy đủ cột; tối đa 500 mã. Điểm đến gồm các bản ghi con và các sheet nội dung, hiện vật, tiện ích, danh nhân, media liên quan |
| `GET` | `/api/admin/tourism/excel/export/{category}` | Xuất toàn bộ dữ liệu của danh mục `destinations`, `festivals` hoặc `best-times` |
| `POST` | `/api/admin/tourism/excel/import` | Nhập workbook `.xlsx` (multipart fields `file`, `mode=add|update`, tối đa 20 MB) |
| `GET` | `/api/admin/statistics/interactions?period=month&type=rating&page=1&scope=database&targetId=42` | Xem tài khoản, điểm đến, thời gian và nội dung tương tác; `type` là `like`, `rating`, `comment`, `visit` hoặc `uniqueVisitors`; tối đa 50 dòng mỗi trang. `scope` có thể là `database`, `festivals` hoặc `account`; khu vực hỗ trợ `includeDescendants=true` |
| `GET` | `/api/admin/statistics/excel/export?period=month` | Xuất workbook nhiều sheet theo số liệu thống kê và kỳ đã chọn |
| `GET` | `/api/admin/statistics/excel/export-record?period=month&type=destinations&id=42` | Xuất workbook báo cáo chi tiết cho một khu vực, điểm đến, lễ hội, mùa hoặc tài khoản |

Tất cả route trên cần cookie `admin_session`. Các phương thức ghi cần thêm
`x-admin-request: 1`. Tham số `language` nhận `vi`, `en` hoặc `lo`.
Workbook mẫu và workbook xuất hiển thị nhãn tiếng Việt có dấu trên nền trắng,
chữ đen. Nội dung ô hiển thị trên một dòng với chiều cao hàng cố định; chọn ô
dài vẫn xem được đầy đủ giá trị trong thanh công thức. Mã cột
được giữ trong sheet metadata ẩn để nhập lại đúng cột; các sheet
hỗ trợ gồm
`thuc_the_diem_den`, `noi_dung_chi_tiet`, `hien_vat`, `tien_ich`,
`chi_tiet_tien_ich`, `danh_nhan` và `chi_tiet_danh_nhan`. Nhập Excel quản trị
dùng schema `public` và chạy toàn bộ workbook trong một giao dịch. Media được
tải qua `/api/media/upload` rồi tạo metadata qua `POST /api/media`.

Chế độ `add` là mặc định và từ chối mã `ma_thuc_the` đã có trong bảng
`thuc_the_diem_den`. Chế độ `update` đối chiếu theo mã này: bản ghi đã có sẽ
được cập nhật bằng các ô có dữ liệu, ô trống được giữ nguyên; mã chưa có sẽ
được thêm mới. Nếu mã trong workbook lặp, thiếu hoặc không khớp với `id` được
cung cấp, toàn bộ workbook bị từ chối và trả danh sách lỗi để hiển thị trong
thông báo quản trị.

## Quản lý media

Các API quản lý media cần cookie `admin_session`. Mọi request thay đổi dữ liệu
phải kèm `x-admin-request: 1`.

| Phương thức         | Endpoint                            | Mô tả                                          |
| ------------------- | ----------------------------------- | ---------------------------------------------- |
| `GET`               | `/api/media?q=&page=1&loai=`        | Tìm và phân trang media                        |
| `GET`               | `/api/media/{id}`                   | Lấy một bản ghi                                |
| `GET`               | `/api/media/targets`                | Danh sách thực thể có thể gắn media            |
| `GET`               | `/api/media/panoramas?exclude=`     | Chọn ảnh panorama làm đích hotspot             |
| `GET/PUT`           | `/api/media/{id}/hotspots`          | Đọc/thay các điểm chuyển cảnh 360°             |
| `POST`              | `/api/media/match-targets`          | Ghép các đường dẫn media với thực thể           |
| `POST`              | `/api/media/check-existing`         | Kiểm tra tên tệp đã có                         |
| `POST`              | `/api/media/{id}/replace-url`       | Thay tệp bằng URL HTTP/HTTPS hoặc Google Drive |
| `POST`              | `/api/media/{id}/normalize`         | Chuẩn hóa audio/video Google Drive             |
| `POST`              | `/api/media/upload`                 | Tải hình ảnh, âm thanh hoặc video lên          |
| `POST/PATCH`        | `/api/media` hoặc `/api/media/{id}` | Tạo hoặc sửa bản ghi                           |
| `DELETE`            | `/api/media/{id}`                   | Xóa một bản ghi media                          |
| `DELETE`            | `/api/media/images`                 | Xóa mọi bản ghi ảnh, giữ audio/video và tệp nguồn |

`POST /api/media/check-existing` nhận `{ "names": ["ten-tep.jpg"] }`, tối đa
942 tên và trả `{ "existingNames": [...] }`. Có thể gửi thêm
`"exactOnly": true` để chỉ so khớp đường dẫn đã lưu chính xác, tránh tạo trùng
tệp khi quét thư viện. `POST /api/media/{id}/replace-url`
nhận `{ "url": "https://..." }`. Chuẩn hóa chỉ áp dụng cho bản ghi audio/video
đang lưu trên Google Drive. Tải tệp dùng multipart field `file`; có thể truyền
`targetType`, `targetId`, `publicName` và `storageFolder` qua query.

Các route `/api/media/drive/{fileId}` hỗ trợ `GET` và `HEAD`, cần cookie người
dùng hoặc quản trị; `GET` hỗ trợ yêu cầu byte-range.
Các endpoint `/api/public/` lấy ảnh điểm đến, ảnh lễ hội/sự kiện và panorama
không cần cookie đăng nhập; chi tiết xem [API media](phuong-tien.md).

## Cổng người dùng

| Phương thức | Endpoint             | Mô tả                                                    |
| ----------- | -------------------- | -------------------------------------------------------- |
| `POST`      | `/api/user/register` | Tạo tài khoản bằng `{ "fullName", "email", "password", "nationalityCode" }` |
| `POST`      | `/api/user/login`    | Đăng nhập bằng `{ "email", "password" }` |
| `GET`       | `/api/user/session`  | Trả hồ sơ người dùng hiện tại |
| `GET`       | `/api/user/profile`  | Đọc hồ sơ người dùng hiện tại |
| `PATCH`     | `/api/user/profile`  | Cập nhật tên, email, số điện thoại, quốc tịch và ảnh; có thể đổi mật khẩu khi gửi mật khẩu hiện tại và mật khẩu mới |
| `POST`      | `/api/user/logout`   | Đăng xuất; cần `x-user-request: 1` |

Đăng nhập đặt cookie HttpOnly `user_session`; gửi cookie với
`credentials: 'include'`. Trang đăng nhập là `/dang-nhap`; sau đăng nhập hoặc
đăng ký, người dùng được chuyển về `/`. Trang `/tai-khoan` cho phép người dùng
cập nhật hồ sơ; quản trị viên dùng `/admin/account`. Các API cập nhật hồ sơ cần
`x-user-request: 1` hoặc `x-admin-request: 1` tương ứng. Ảnh đại diện nhận
JPEG, PNG hoặc WebP, tối đa 5 MB; ảnh được lưu dưới `database/images/profile-avatars`
và phục vụ qua `/media-files/profile-avatars/`. Khi khởi động với `DB_PASSWORD`,
ứng dụng tự thêm các cột hồ sơ còn thiếu; cũng có thể chạy
`database/migrations/2026-12-07-add-account-profile-fields.sql` trước khi triển khai.
Lỗi đăng nhập hoặc phiên hết hạn trả HTTP 401.

## Lỗi

Lỗi validation thường trả HTTP 400 với JSON có `statusCode`, `message` và
`error`. Các endpoint có phiên trả 401 nếu chưa đăng nhập; lỗi quyền mutation
trả 403; route chỉ dành cho phát triển trong production trả 404. Một số API phụ
thuộc CSDL/dịch vụ ngoài trả 502 hoặc 503 khi dịch vụ không khả dụng.
