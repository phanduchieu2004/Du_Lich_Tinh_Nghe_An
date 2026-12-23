# API tương tác điểm đến

Các route dưới đây dùng định danh `{source,id}` để áp dụng tương tác cho điểm
đến từ catalog hoặc tài nguyên. `source` phải thuộc một trong các giá trị:

`database`, `featured`, `heritage`, `tourism`, `festivals`,
`cultural-events`, `family-culture`, `traditional-sports`, `public-sports`,
`elite-sports`, `industry`, `tours`, `travel-companies`, `accommodation`,
`visit-events`, `articles`, `videos`, `handbooks`, `faqs`.

`id` là chuỗi không rỗng, tối đa 200 ký tự và không chứa ký tự điều khiển.

## Đọc thống kê tương tác

```http
GET /api/destination-interactions?destinations=[{"source":"database","id":"42"}]
```

`destinations` là mảng JSON đã URL-encode, tối đa 500 địa điểm. Có thể bỏ tham
số để nhận danh sách rỗng. Endpoint không bắt buộc đăng nhập; nếu request có
cookie `user_session`, các trường `visited`, `liked`, `pinned` và `userRating`
phản ánh trạng thái của tài khoản đó.

Phản hồi gồm `authenticated` và `interactions[]`. Mỗi mục chứa `source`, `id`,
`likeCount`, `commentCount`, `visitCount`, `ratingCount`, `averageRating`,
`visited`, `userRating`, `liked` và `pinned`.

## Bình luận

| Phương thức | Endpoint | Quyền |
| --- | --- | --- |
| `GET` | `/api/destination-interactions/comments?source={source}&id={id}` | Công khai |
| `POST` | `/api/destination-interactions/comments` | Cookie người dùng |

GET trả tối đa 50 bình luận mới nhất và các bình luận gốc cần để hiển thị phản
hồi. Mỗi bình luận có `id`, `parentCommentId`, `author`, `content`,
`createdAt`.

POST nhận:

```json
{
  "source": "database",
  "id": "42",
  "content": "Một điểm đến đáng ghé thăm.",
  "parentCommentId": null
}
```

`content` dài từ 1 đến 1000 ký tự. `parentCommentId` có thể bỏ qua hoặc là
`null`; phản hồi chỉ được gắn vào bình luận gốc của cùng điểm đến. Request cần
cookie `user_session`; thành công trả `{ "ok": true }`.

## Thích, ghim và đánh giá

Các route sau yêu cầu cookie `user_session`; mỗi request có JSON chứa
`source` và `id`.

| Phương thức | Endpoint | Trường bổ sung |
| --- | --- | --- |
| `PUT` | `/api/destination-interactions/like` | `liked`: boolean |
| `PUT` | `/api/destination-interactions/pin` | `pinned`: boolean |
| `PUT` | `/api/destination-interactions/rating` | `rating`: số nguyên từ 1 đến 5 |

Ví dụ:

```json
{
  "source": "database",
  "id": "42",
  "liked": true
}
```

Mỗi thao tác ghi trả `{ "ok": true }`. Gửi `false` để bỏ thích/bỏ ghim; gửi
đánh giá mới sẽ cập nhật đánh giá hiện tại của tài khoản.

## Mã lỗi

- `400`: định danh, JSON, trạng thái thích/ghim/đánh giá hoặc nội dung bình
  luận không hợp lệ.
- `401`: thao tác cần đăng nhập nhưng chưa có phiên người dùng hợp lệ.
- `503`: CSDL tương tác chưa được cấu hình hoặc chưa sẵn sàng.
