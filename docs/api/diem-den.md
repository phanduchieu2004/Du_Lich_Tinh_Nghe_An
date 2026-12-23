# API điểm đến và thư viện

## Điểm đến trong catalog

`GET /api/map/catalog?lang=vi` trả danh sách các nguồn. Lọc điểm đến của CSDL
dự án bằng `place.group === "destinations"` và `place.source === "database"`.
Xem [đặc tả MapPlace](ban-do.md#catalog).

Các trường văn bản song ngữ lấy từ PostgreSQL. `lang=en` chọn các cột tiếng Anh
đã có; trường chưa có bản dịch có thể rỗng. API không tự dịch nội dung.

## Thư viện dữ liệu

`GET /api/library?q={từ-khóa}&type={danh-mục}&page=1` trả các điểm và sự kiện
đang hoạt động, sắp xếp theo tên. `page` là số nguyên dương, mặc định `1`;
`pageSize` cố định là `12`. Kết quả gồm:

```json
{
  "entries": [],
  "categories": [{ "value": "Di tích", "count": 1 }],
  "total": 1,
  "page": 1,
  "pageSize": 12
}
```

Mỗi entry có `id`, `code`, `name`, `englishName`, `parentName`, `category`,
`level`, `imageUrl`, `address`, `latitude`, `longitude`, `summary`, `history`,
`highlight`, `bestTime` và `eventDates`. Một số trường có thể `null`.

`/chi-tiet/:id` là trang HTML, không phải API JSON.
