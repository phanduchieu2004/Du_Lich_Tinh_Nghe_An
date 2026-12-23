# API media

Trang `/media` và API quản lý metadata hoạt động ngoài production; trong
production, chúng yêu cầu phiên đăng nhập quản trị. Proxy Drive vẫn hoạt động
để phát các tệp được liên kết trên website. Media được lưu trong bảng `media`.
Tên tệp có thể trùng; mỗi bản ghi được phân biệt bằng ID và đường dẫn.

| Phương thức | Endpoint | Mục đích |
| --- | --- | --- |
| `GET` | `/api/media?q=&page=1&loai=` | Tìm kiếm và phân trang (24 dòng/trang) |
| `GET` | `/api/media/local-files?page=1&loai=audio` | Danh mục audio/video local theo trang (60 file/trang) |
| `GET` | `/api/media/{id}` | Lấy một bản ghi để sửa |
| `GET` | `/api/media/targets` | Danh sách đối tượng gắn media |
| `GET` | `/api/media/panoramas?exclude={id}` | Danh sách ảnh đã đánh dấu là panorama 360° |
| `GET` | `/api/media/featured-panoramas` | Đọc danh sách ảnh nền 360° theo thứ tự |
| `PUT` | `/api/media/featured-panoramas` | Chọn, bỏ hoặc sắp xếp ảnh nền 360° |
| `GET` | `/api/media/featured-background` | Đọc danh sách ảnh, ảnh 360° và video nền theo thứ tự |
| `PUT` | `/api/media/featured-background` | Chọn, bỏ hoặc sắp xếp media nền |
| `GET` | `/api/media/{id}/hotspots` | Lấy điểm bấm chuyển panorama của ảnh nguồn |
| `PUT` | `/api/media/{id}/hotspots` | Thay toàn bộ điểm bấm chuyển panorama của ảnh nguồn |
| `GET` | `/api/public/destinations/{id}/image` | Ảnh thường của điểm đến công khai |
| `GET` | `/api/public/events/image?source={source}&id={id}` | Ảnh lễ hội/sự kiện công khai; `source` là `festivals` hoặc `cultural-events` |
| `GET` | `/api/public/panoramas/360` | Danh mục panorama đang hiển thị và hotspot cho tour |
| `GET` | `/api/public/panoramas/360/featured` | Danh sách ảnh nền 360° theo thứ tự; không cần đăng nhập |
| `GET` | `/api/public/media/featured-background` | Media nền đã chọn, kèm URL và loại media; không cần đăng nhập |
| `GET` | `/api/public/panoramas/360/{id}/image` | Ảnh panorama công khai |
| `GET` | `/api/public/media/drive/{fileId}` | Phát Drive; chỉ audio/video có thể dùng bản sao local khi Drive lỗi |
| `POST` | `/api/media/match-targets` | Ghép 1–100 đường dẫn với đối tượng |
| `POST` | `/api/media/upload?targetType=&targetId=&storageFolder=&storageProvider=` | Tải tệp lên; ảnh chỉ lưu Drive, audio/video có thể lưu local |
| `POST` | `/api/media/{id}/normalize` | Chuyển audio/video Drive sang định dạng phát web |
| `HEAD` | `/api/media/drive/{fileId}` | Xác minh MIME và kích thước tệp Drive |
| `GET` | `/api/media/drive/{fileId}` | Proxy ảnh, âm thanh hoặc video từ Drive |
| `POST` | `/api/media` | Tạo metadata |
| `PATCH` | `/api/media/{id}` | Cập nhật metadata |
| `DELETE` | `/api/media/section-media/{id}` | Gỡ ảnh/video khỏi đoạn nội dung; giữ nguyên media nguồn và tệp Drive |
| `DELETE` | `/api/media/section-images/{id}` | Tương thích ngược: ẩn ảnh khỏi đoạn nội dung, giữ nguyên tệp Drive |
| `DELETE` | `/api/media/{id}` | Xóa bản ghi metadata |
| `DELETE` | `/api/media/images` | Xóa mọi bản ghi ảnh và cấu hình panorama/hotspot; giữ nguyên audio/video và tệp Drive/local |

Ảnh/video được thêm vào đoạn nội dung có bản ghi liên kết riêng. Dùng endpoint
`DELETE /api/media/section-media/{id}` để gỡ khỏi đoạn đó; bản ghi media nguồn
và tệp Drive không bị xóa, nên có thể chọn thêm lại sau.

Ảnh chỉ được tải lên và quản lý trên Google Drive. Thư viện local chỉ phục vụ
audio/video; không có tab ảnh local, tự nhập ảnh local hoặc sao chép ảnh Drive
vào kho cục bộ. Các tệp và bản ghi ảnh cũ không bị xóa.

`PUT /api/media/featured-background` nhận JSON
`{ "mediaIds": ["123", "456"] }` để chọn và sắp thứ tự ảnh, ảnh 360° hoặc video
nền (tối đa 20 mục). Gửi mảng rỗng để trang tự dùng tất cả ảnh 360° khả dụng.
Quản trị viên có thể chọn media theo tab và đổi thứ tự trên trang chủ hoặc
`/kham-pha`; media được phát luân phiên trên trang chủ. API cũ
`/api/media/featured-panoramas` vẫn hỗ trợ cấu hình ảnh 360° tương thích ngược.

`loai` nhận `image`, `image360`, `audio` hoặc `video`; `image360` chỉ trả về
ảnh có `anh_360 = true`. Upload dùng `multipart/form-data`,
trường tệp `file`; MIME phải thuộc `image/*`, `audio/*` hoặc `video/*`. Ứng
dụng phân loại tệp vào các thư mục Drive tương ứng: `GOOGLE_DRIVE_IMAGES_FOLDER_ID`,
`GOOGLE_DRIVE_FIGURES_FOLDER_ID`, `GOOGLE_DRIVE_IMAGES360_FOLDER_ID`,
`GOOGLE_DRIVE_VIDEO_FOLDER_ID` và
`GOOGLE_DRIVE_AUDIO_FOLDER_ID`. `GOOGLE_DRIVE_FOLDER_ID` là thư mục dự án tổng.
Khi có `targetType` và `targetId`, ứng dụng tạo/tham chiếu thư mục con theo địa
điểm. Ảnh danh nhân có thể truyền `storageFolder=figures`; ảnh 360° dùng
`storageFolder=images360`.
Trong hộp thoại nhập media tự động, ảnh được lưu theo thư mục nguồn tương đối
nếu một thư mục cha có tên `danh-nhan`/`figures`, `tien-ich`/`amenities` hoặc
`hien-vat`/`artifacts`; tên tiếng Việt có dấu cũng được nhận diện. Lựa chọn
Ảnh 360° được ưu tiên; nếu không có thư mục phân loại, mục tiêu Hiện vật vẫn
được lưu vào thư mục `artifacts`, còn ảnh khác dùng thư mục `images`.
Video tải mới được chuyển sang MP4 H.264/AAC và audio sang MP3 bằng FFmpeg.
Tại trang `/media`, nút **Tối ưu phát** chuyển đổi các bản ghi audio/video Drive
đã có; bản ghi sẽ trỏ sang tệp mới, còn tệp nguồn vẫn được giữ trên Drive.
Môi trường chạy cần cài được gói `ffmpeg-static`.

Các ID thư mục mặc định lấy từ cấu hình dự án. Cần cấu hình thêm
`GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET` và
`GOOGLE_OAUTH_REFRESH_TOKEN`. Token cần scope
`https://www.googleapis.com/auth/drive`; scope này cấp quyền Drive cho tài
khoản được ủy quyền và có thể cần xác minh OAuth khi phát hành ứng dụng public.
Tài khoản OAuth phải có quyền truy cập các thư mục đã cấu hình.

Khi tạo hoặc sửa media ảnh, âm thanh hoặc video, có thể dán link chia sẻ của
tệp Drive vào `duong_dan_file`. Ứng dụng xác minh MIME và quyền truy cập, sau
đó lưu đường dẫn proxy `/api/media/drive/{fileId}` để website phát được tệp
riêng tư. Audio/video có thể dùng bản local liên kết cùng đối tượng khi Drive
không tải được; ảnh không có dự phòng local. Link thư mục Drive bị từ chối.

`targetType` tùy chọn là `destination`, `artifact`, `festival` hoặc
`cultural-event`. Khi gắn đối tượng, cần truyền cả `targetType` và `targetId`.
Trong production, mọi API quản lý media cần phiên admin; các request
`POST`/`PATCH`/`DELETE` phải gửi header `x-admin-request: 1`.
Các endpoint `/api/public/` trong bảng không cần cookie đăng nhập; endpoint
trả ảnh hỗ trợ header `Range`.

Ví dụ tạo metadata:

```json
{
  "targetType": "destination",
  "targetId": 854,
  "loai_media": "image",
  "tieu_de": "Khu di tích Kim Liên",
  "duong_dan_file": "/api/media/drive/AbCdEf1234567890",
  "trang_thai": true
}
```

Cập nhật cũng cần gửi `targetType`, `targetId` và `duong_dan_file`, cùng các
trường cần lưu.

## Ảnh 360° và tọa độ

Trước khi dùng các trường mới, chạy một lần
[`20261123_media_360_coordinates.sql`](../../database/migrations/20261123_media_360_coordinates.sql)
trên PostgreSQL hiện có. Tệp mặc định dùng schema `public`; nếu ứng dụng dùng
schema khác, thay `public` trong migration bằng schema cấu hình của ứng dụng.

`anh_360` đánh dấu ảnh panorama; `vi_do` và `kinh_do` lưu tọa độ GPS của vị trí
chụp (cả hai cùng có giá trị hoặc cả hai để trống). Trang `/media` cho phép
quản lý các trường này. Điểm chuyển ảnh được lưu riêng trong
`media_360_hotspots`, để một panorama có thể có nhiều điểm bấm. Mỗi điểm lưu
ảnh nguồn, ảnh đích, `yaw` (−180° đến 180°), `pitch` (−90° đến 90°), nhãn và
thứ tự hiển thị. Ảnh nguồn và ảnh đích phải được đánh dấu `anh_360`.

Request thay điểm bấm:

```json
{
  "hotspots": [
    {
      "targetMediaId": 84,
      "yaw": 35,
      "pitch": -4,
      "title": "Sang gian trưng bày"
    }
  ]
}
```

Gửi mảng rỗng sẽ xóa toàn bộ điểm bấm của ảnh nguồn. Tọa độ GPS là vị trí địa
lý; `yaw`/`pitch` là vị trí điểm bấm bên trong ảnh panorama, không thay thế cho
nhau. Trang `/vr360` đọc danh mục công khai, hiển thị ảnh 360° đang bật và
chuyển cảnh khi người dùng bấm hotspot. Mỗi mục danh mục kèm `target_type` và
`target_id`; trang chi tiết có thể mở `/vr360` với `targetType`/`targetId` hoặc
`targetTitle` để chỉ hiển thị ảnh của đối tượng tương ứng.
