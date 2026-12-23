# API trợ lý du lịch

`POST /api/tro-ly-du-lich/chat` nhận JSON:

```json
{
  "question": "Khu di tích Kim Liên ở đâu?",
  "length": "standard",
  "language": "vi"
}
```

- `question`: bắt buộc, sau khi trim dài 1–500 ký tự.
- `length`: `short`, `standard` hoặc `detailed`; mặc định `standard`.
- `language`: `vi` hoặc `en`; mặc định `vi`.

Phản hồi:

```json
{
  "answer": "Nội dung câu trả lời",
  "sources": [
    {
      "id": "854",
      "name": "Khu di tích Kim Liên",
      "type": "Di tích",
      "address": "Nam Đàn, Nghệ An",
      "url": "/chi-tiet/854"
    }
  ]
}
```

Thông tin được tìm trong catalog du lịch hiện có; endpoint không nhận lịch sử
hội thoại. `sources` có thể rỗng nếu không tìm thấy kết quả phù hợp.
