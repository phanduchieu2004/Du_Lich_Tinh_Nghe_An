# API bản đồ

Các endpoint trả JSON. Thay `{BASE_URL}` bằng domain đang chạy ứng dụng.

| Phương thức | Endpoint | Ghi chú |
| --- | --- | --- |
| `GET` | `/api/map/catalog?lang=vi` | Danh mục hợp nhất và trạng thái nguồn |
| `GET` | `/api/map/destination-images` | ID, tên và URL ảnh điểm đến theo nguồn của catalog công khai |
| `GET` | `/api/map/places?lang=vi` | Chỉ mảng `places` |
| `GET` | `/api/map/places/{id}/records?lang=vi` | Hiện vật và tiện ích thuộc địa điểm cùng các khu vực con |
| `GET` | `/api/map/heritage?lang=vi` | Điểm thuộc nhóm di sản |
| `GET` | `/api/map/geocode?id={id}` | Lấy hoặc tra tọa độ của mục trong catalog |
| `POST` | `/api/map/route` | Tính đường đi ô tô/xe máy hoặc đi bộ |

`lang` nhận `vi` hoặc `en`, mặc định `vi`. Các tham số ngôn ngữ không hỗ trợ
giá trị khác.

## Catalog

```http
GET {BASE_URL}/api/map/catalog?lang=en
```

Kết quả có dạng `{ "places": [...], "failures": [...] }`. Mỗi mục có `id`,
`source`, `group`, `name`, `description`, `address`, `lat`, `lng`, `imageUrl`,
`media`, `type`, `status`, `details`, `contentSections` và `linkUrl`. Một số
trường có thể `null` hoặc không có giá trị. `contentSections` là mảng các
`{ "key", "title", "value" }`; `media` là mảng audio/video với `type`, `title`,
`url` và `thumbnail`.

## Ảnh điểm đến

```http
GET {BASE_URL}/api/map/destination-images
```

Kết quả là mảng `{ "id", "name", "imageUrl" }` dùng cùng quy tắc chọn và chuẩn
hóa URL ảnh với catalog công khai. `imageUrl` có thể `null` khi chưa có ảnh.
Endpoint này không yêu cầu đăng nhập.

Định vị yêu cầu mục đã được nạp trong catalog hiện tại. Nếu mục thiếu tọa độ,
máy chủ có thể tra theo địa chỉ; nếu không có địa chỉ, trả lỗi 400. Ví dụ:

```http
GET {BASE_URL}/api/map/geocode?id=854
```

Phản hồi thành công: `{ "lat": 18.8, "lng": 105.7, "displayName": "..." }`.

## Hiện vật và tiện ích của địa điểm

```http
GET {BASE_URL}/api/map/places/42/records?lang=vi
```

`id` là ID hoặc mã thực thể của địa điểm trong CSDL dự án. Kết quả gồm hai
mảng: `artifacts` (hiện vật) và `amenities` (tiện ích); mỗi mảng bao gồm dữ
liệu được liên kết trực tiếp với địa điểm hoặc các khu vực con của địa điểm.
Mỗi mục có thể có `imageUrl`, `imageCaption` và `imageAttribution`; ảnh minh họa
được ghi rõ trong `imageCaption`, còn `imageAttribution` có tác giả, giấy phép
và liên kết đến trang nguồn Wikimedia Commons. Các trường ảnh có thể `null`.

## Tính tuyến

```http
POST {BASE_URL}/api/map/route
Content-Type: application/json
```

```json
{
  "points": [
    { "lat": 18.6763, "lng": 105.6722 },
    { "lat": 18.8, "lng": 105.7 }
  ],
  "profile": "driving",
  "optimize": true
}
```

Cần từ 2 đến 26 điểm; tọa độ dùng độ thập phân (`lat` từ -90 đến 90, `lng`
từ -180 đến 180). `profile` là `driving` hoặc `walking`, mặc định `driving`.
Khi `optimize` là `true`, API trả `stopIndexes`, `distanceMeters` và
`durationSeconds` cho tuyến khép kín tối ưu theo quãng đường. Dùng `stopIndexes`
để sắp xếp lại các điểm đã chọn trước khi vẽ tuyến; tối đa 10 điểm dừng.
Kết quả gồm `coordinates` theo thứ tự `[longitude, latitude]`,
`distanceMeters`, `durationSeconds` và các bước chỉ đường `steps`.

## Nhúng

API cho phép CORS. Dùng `fetch(`${BASE_URL}/api/map/catalog?lang=vi`)` và ghép
`BASE_URL` với các URL media tương đối trước khi hiển thị.
