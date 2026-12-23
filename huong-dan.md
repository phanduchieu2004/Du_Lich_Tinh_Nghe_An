<<<<<<< HEAD
<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

[circleci-image]: https://img.shields.io/circleci/build/github/nestjs/nest/master?token=abc123def456
[circleci-url]: https://circleci.com/gh/nestjs/nest

  <p align="center">A progressive <a href="http://nodejs.org" target="_blank">Node.js</a> framework for building efficient and scalable server-side applications.</p>
    <p align="center">
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/v/@nestjs/core.svg" alt="NPM Version" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/l/@nestjs/core.svg" alt="Package License" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/dm/@nestjs/common.svg" alt="NPM Downloads" /></a>
<a href="https://circleci.com/gh/nestjs/nest" target="_blank"><img src="https://img.shields.io/circleci/build/github/nestjs/nest/master" alt="CircleCI" /></a>
<a href="https://discord.gg/G7Qnnhy" target="_blank"><img src="https://img.shields.io/badge/discord-online-brightgreen.svg" alt="Discord"/></a>
<a href="https://opencollective.com/nest#backer" target="_blank"><img src="https://opencollective.com/nest/backers/badge.svg" alt="Backers on Open Collective" /></a>
<a href="https://opencollective.com/nest#sponsor" target="_blank"><img src="https://opencollective.com/nest/sponsors/badge.svg" alt="Sponsors on Open Collective" /></a>
  <a href="https://paypal.me/kamilmysliwiec" target="_blank"><img src="https://img.shields.io/badge/Donate-PayPal-ff3f59.svg" alt="Donate us"/></a>
    <a href="https://opencollective.com/nest#sponsor"  target="_blank"><img src="https://img.shields.io/badge/Support%20us-Open%20Collective-41B883.svg" alt="Support us"></a>
  <a href="https://twitter.com/nestframework" target="_blank"><img src="https://img.shields.io/twitter/follow/nestframework.svg?style=social&label=Follow" alt="Follow us on Twitter"></a>
</p>
  <!--[![Backers on Open Collective](https://opencollective.com/nest/backers/badge.svg)](https://opencollective.com/nest#backer)
  [![Sponsors on Open Collective](https://opencollective.com/nest/sponsors/badge.svg)](https://opencollective.com/nest#sponsor)-->

## Cổng du lịch Nghệ An

Ứng dụng NestJS, EJS và PostgreSQL phục vụ bản đồ, khám phá điểm đến, quản trị
nội dung và API du lịch.

### Chạy và kiểm tra

```bash
npm install
npm run start:dev
```

Mặc định mở `http://localhost:3000`. Cấu hình PostgreSQL và các khóa dịch vụ
trong `.env` trước khi sử dụng các chức năng phụ thuộc.

Để trợ lý ảo dùng Gemini, sao chép `.env.example` thành `.env` và đặt
`GEMINI_API_KEY` (hoặc `GOOGLE_API_KEY`). Có thể đổi model bằng
`GEMINI_MODEL`; mặc định là `gemini-2.0-flash`. Gemini chỉ được phép diễn đạt
từ các bản ghi CSDL du lịch đã tải; khóa API và câu hỏi không được gửi sang
dịch vụ tìm kiếm ngoài.

Để đọc câu trả lời bằng giọng Việt Neural không phụ thuộc giọng Windows, đặt
`GOOGLE_TTS_API_KEY` và bật Google Cloud Text-to-Speech cho khóa đó. Có thể đổi
giọng bằng `GOOGLE_TTS_VOICE_NAME`; mặc định là `vi-VN-Chirp3-HD-Achernar`
(giọng HD có ngữ điệu tự nhiên và cảm xúc). Nếu giọng Chirp3-HD chưa khả dụng,
hệ thống tự thử `vi-VN-Neural2-A` và các giọng dự phòng Neural2/WaveNet. Nếu khóa
Text-to-Speech chưa được bật, trợ lý sẽ thử dịch vụ đọc dự phòng của máy chủ.

### Tài liệu API

- Trang tài liệu: [`/docs`](http://localhost:3000/docs).
- OpenAPI JSON: [`/api/docs/openapi.json`](http://localhost:3000/api/docs/openapi.json).
- Tài liệu Markdown: [`docs/huong-dan.md`](./docs/huong-dan.md).

Chạy kiểm tra bằng `npm run build` và `npm run test`.

Trang `/` là cổng khám phá, với liên kết tới điểm đến, sự kiện, tour/dịch vụ,
văn hóa, thư viện media, hỏi đáp và lộ trình trên bản đồ. Bản đồ tương tác
hiện tại được giữ tại `/ban-do`; danh mục dữ liệu có thể mở theo nhóm bằng
`/kham-pha?section=destinations|events|services|culture|media|faq`.

Tệp lưu trữ video/âm thanh nguồn nằm tại
`database/migrations/nghe-an-video-audio.zip`; đây là tệp lưu trữ nội bộ, không
phải endpoint tải xuống. Các media đang dùng trên ứng dụng lấy URL từ CSDL.

Trong danh mục điểm du lịch, nút **Xem tọa độ** mở bản đồ nội bộ tại
`/ban-do` và phóng tới vị trí từ dữ liệu của điểm đó. Bản đồ kiểm tra tọa độ
trong phạm vi Nghệ An trước khi đánh dấu.

Trang `/mua-tham-quan` liệt kê các địa điểm đã có gợi ý mùa tham quan; chọn một
thẻ để xem mô tả mùa, điểm chụp ảnh, hoạt động theo mùa, lưu ý thời tiết và ảnh
liên quan. Quản trị viên có thể sửa nội dung mùa ngay tại trang chi tiết, gắn
hoặc gỡ ảnh/video ở cuối từng đoạn bằng thư viện media của địa điểm và mở bản đồ
nhỏ để xem đường đi. Nội dung mùa được lưu ở các cột riêng của điểm đến. Trước
khi dùng các chức năng này, sao lưu CSDL và chạy
`database/migrations/2026-12-03-add-seasonal-visit-content.sql` trên PostgreSQL;
migration cũng điền nội dung mùa ban đầu cho Khu vực Giếng Cốc nếu bản ghi khớp
thời điểm tham quan đã có và các trường chi tiết vẫn còn trống.

## Trang kiểm thử dữ liệu

Trang `/test` liệt kê các bảng trong PostgreSQL schema `public` và hỗ trợ tìm kiếm,
thêm, sửa, xóa bản ghi. Trang này chỉ dành cho môi trường phát triển và ghi trực
tiếp vào CSDL được cấu hình; route tự ẩn khi `NODE_ENV=production`.

### Cổng quản trị

Trang `/admin/login` cung cấp đăng nhập quản trị; `/admin` cho phép tạo, sửa,
xóa/ngừng hoạt động khu vực phân cấp và tài khoản người dùng. Khu vực được lưu
trực tiếp trong bảng `thuc_the_diem_den` (các cấp `zone`, `sub-zone`, `point`),
không tạo bảng khu vực trùng lặp. Các API quản trị yêu cầu phiên
đăng nhập, cookie `HttpOnly` và mật khẩu được băm bằng `scrypt`.

1. Đảm bảo bảng `thuc_the_diem_den` đã được tạo/import. Chạy migration
   `database/migrations/20261121_admin_portal.sql` trên PostgreSQL đã cấu hình
   trong `.env` (tạo `admin_accounts`, `admin_sessions`, `users` và liên kết
   người dùng với khu vực hiện có).
2. Điền `ADMIN_EMAIL`, `ADMIN_PASSWORD` (tối thiểu 12 ký tự) và thông tin
   kết nối `DB_*` trong `.env`, sau đó chạy `npm run admin:create` từ thư mục
   `du_lich`. Lệnh chỉ tạo tài khoản nếu email đó chưa tồn tại.
3. Khởi động ứng dụng và truy cập `http://localhost:3000/admin/login`.

API được bảo vệ tại `/api/admin`: `GET/POST /regions`, `PATCH/DELETE
/regions/:id`, `GET/POST /users`, `PATCH/DELETE /users/:id`; đăng nhập và đăng
xuất dùng `POST /login` và `POST /logout`. Khu vực được ngừng hoạt động theo
cách mềm để giữ các liên kết dữ liệu hiện có.

### Cổng đăng nhập người dùng

Người dùng đăng nhập tại `/dang-nhap`; sau khi đăng nhập hoặc tạo tài khoản,
người dùng được chuyển về trang chủ. Đường dẫn tài khoản cũ `/tai-khoan` cũng
chuyển về trang chủ. Tài khoản được quản trị viên tạo trong `/admin`. Phiên
đăng nhập người dùng được lưu riêng trong `user_sessions`, có thời hạn 8 giờ và
tự khóa 15 phút sau 5 lần nhập sai liên tiếp.

Quốc tịch được lưu trong `public.users.nationality_code` theo mã ISO 3166-1
alpha-2. Khi khởi động với `DB_PASSWORD`, ứng dụng tự thêm cột này nếu chưa có;
có thể chạy thủ công migration
`database/migrations/2026-12-06-add-user-nationality.sql` trước khi triển khai.

Để tạo dữ liệu thử nghiệm trong môi trường phát triển, chạy lần lượt migration
`database/migrations/20261121_user_portal.sql`, sau đó chạy
`npm run demo:seed` từ thư mục `du_lich`. Lệnh tạo/cập nhật hai tài khoản mẫu
có mật khẩu `1`; chỉ dùng trong môi trường phát triển và tuyệt đối không dùng
hoặc triển khai mật khẩu này trên production. Email mẫu là
`demo.admin@dulich.local` và `demo.user@dulich.local`.

### Lịch sử tham quan người dùng

Tab **Lịch sử tham quan** trong `/bat-dau-hanh-trinh` hiển thị những điểm người
dùng đăng nhập tự đánh dấu đã ghé, gồm thứ tự, thời gian máy chủ ghi nhận, tọa
độ và ảnh; mỗi lần ghé lại được lưu thành một lượt riêng. Thêm điểm vào hành
trình rồi chọn **Đánh dấu đã đi** sau khi tham quan. Đây là nhật ký do người
dùng xác nhận, không phải tính năng theo dõi GPS liên tục. Đường dẫn cũ
`/lich-su-tham-quan` chuyển thẳng vào tab này.

Trước khi dùng, chạy migration
`database/migrations/2026-12-05-add-user-travel-history.sql` trên PostgreSQL.
Lịch sử và metadata ảnh nằm trong các bảng riêng liên kết với `public.users`;
không lưu danh sách hoặc tệp ảnh dạng mảng trên bảng người dùng. Ảnh JPEG, PNG
và WebP (tối đa 10 MB mỗi ảnh, 10 ảnh cho mỗi lượt ghé) được lưu trong thư mục
riêng tư `database/media/travel-history` mặc định, hoặc dưới
`MEDIA_STORAGE_DIRECTORY` nếu đã cấu hình. Ảnh chỉ được phục vụ qua API có xác
thực và kiểm tra quyền sở hữu.

### Tải ảnh và liên kết đa phương tiện

Trang `/media` hỗ trợ thêm, tìm kiếm, sửa và xóa bản ghi trong bảng `media`,
bao gồm liên kết tới khu/điểm du lịch, hiện vật, lễ hội hoặc sự kiện văn hóa.
Các liên kết được lưu theo cấu trúc hiện tại: `ma_thuc_the` chứa ID đối tượng
dạng chuỗi; `doi_tuong_loai` phân biệt loại đối tượng. Không cần thay đổi schema.
Nhiều bản ghi được phép dùng cùng tiêu đề hoặc tên tệp, kể cả khi cùng gắn với
một điểm; mỗi tệp có đường dẫn lưu riêng.

Trang và API quản lý media hoạt động trên localhost; trong production, trang
`/media` và API yêu cầu đăng nhập quản trị. Proxy Drive vẫn hoạt động để phục
vụ tệp trên website.
Với một tệp, chọn ảnh, âm thanh hoặc video để tải lên Google Drive hoặc máy
chủ cục bộ (chỉ áp dụng cho âm thanh/video); đường dẫn được điền vào biểu mẫu
để kiểm tra và lưu. Ảnh luôn được lưu trên Google Drive. Tệp Drive được xác
minh quyền truy cập và phát qua URL proxy của ứng dụng. Ảnh 360° khi tải lên
Drive có thể chọn thư mục riêng. Cũng có thể dán link chia sẻ từng tệp Drive
vào trường đường dẫn; link thư mục không phải link tệp.
Nút **Tự động quét media** quét các thư mục âm thanh/video local và các thư
mục Drive đã cấu hình; file chỉ được tự gắn khi khớp duy nhất một đối tượng.
File chưa khớp hoặc khớp nhiều đối tượng được bỏ qua để tránh tự xuất bản nhầm
nội dung. Media được gắn đúng đối tượng sẽ dùng được trên các trang chi tiết,
bản đồ và các danh sách công khai tương ứng.
Nút **Chọn file đã có trong thư viện cục bộ** chỉ liệt kê âm thanh/video. Ảnh
được chọn từ Google Drive. Âm thanh/video local dùng các thư mục
`database/audio`, `database/video` hoặc kho upload; đường dẫn lần lượt là
`/media-files/audio/...` và `/media-files/video/...`.
Để tải nhiều tệp hoặc cả thư mục, dùng **Nhập media tự động**, chọn đối tượng
dự phòng nếu cần rồi chọn các tệp/thư mục. Ứng dụng tự nhận diện địa điểm theo
tên tệp và cấu trúc thư mục; ảnh được tải vào thư mục con Drive theo địa điểm,
sau đó tạo một bản ghi cho mỗi tệp khớp. Tệp không khớp sẽ được bỏ qua nếu
không chọn đối tượng dự phòng. Loại media và định dạng được nhận diện tự động.
Âm thanh/video Drive mới có thể được lưu bản sao cục bộ trong
`database/media/video` hoặc `database/media/audio`; cột `media.duong_dan_local`
lưu đường dẫn tới bản sao. Nếu Drive không phát được âm thanh/video, ứng dụng
có thể dùng bản sao local đã gắn với cùng đối tượng. Ảnh không được lưu local
hoặc dự phòng từ bản local. Có thể đặt `MEDIA_STORAGE_DIRECTORY` để đổi thư
mục gốc.

Để bật lưu media Drive trong My Drive cá nhân:

1. Bật Google Drive API trong Google Cloud và tạo OAuth client. Với OAuth
   client loại Web application, thêm redirect URI
   `http://localhost:53682/oauth2callback`.
2. Điền `GOOGLE_OAUTH_CLIENT_ID` và `GOOGLE_OAUTH_CLIENT_SECRET` vào `.env`.
   Nếu màn hình đồng ý OAuth đang ở chế độ Testing, thêm tài khoản Google sẽ
   cấp quyền vào danh sách test users.
3. Chạy `npm run media:google-auth` từ thư mục `du_lich`, mở liên kết được in
   trong terminal, đăng nhập bằng tài khoản sở hữu các thư mục Drive và chấp
   thuận quyền Drive. Lệnh lưu refresh token trực tiếp vào `.env`, không in
   token ra terminal.
4. Điền các ID thư mục tổng, ảnh, ảnh 360°, video, âm thanh, hiện vật và tiện
   ích (`GOOGLE_DRIVE_ARTIFACTS_FOLDER_ID`,
   `GOOGLE_DRIVE_AMENITIES_FOLDER_ID`) trong `.env`. Không gửi hoặc commit
   khóa/token.

Scope `drive` cho phép ứng dụng truy cập Drive của tài khoản được ủy quyền và
Google có thể yêu cầu xác minh OAuth cho ứng dụng public. Tài khoản OAuth phải
có quyền truy cập các thư mục đã cấu hình. Refresh token của ứng dụng ở chế độ
Testing có thể hết hạn sau 7 ngày. File trên Drive không cần chia sẻ
công khai; ứng dụng proxy ảnh, âm thanh và video qua `/api/media/drive/{fileId}`.
Khi có cấu hình `DB_PASSWORD`, ứng dụng tự bổ sung cột `duong_dan_local` còn
thiếu lúc khởi động; có thể chạy thủ công
`database/migrations/20261202_media_local_storage.sql` nếu cần. Sau khi OAuth
hoạt động, chạy `npm run media:sync-local` từ thư mục `du_lich`. Lệnh chỉ đồng
bộ audio/video, có thể chạy lại an toàn; các tệp đã có bản sao sẽ được bỏ qua,
lỗi từng bản ghi được liệt kê ở cuối. Không chạy lệnh khi chưa sửa xong OAuth
vì việc tải từ Drive cần refresh token hợp lệ.
Tệp vẫn hiển thị trên website nếu trang đang hiển thị tệp đó. Tệp đã lưu trước
đây trên Cloudinary không tự động được di chuyển. Xóa bản ghi trong CSDL không
xóa tệp khỏi Drive hoặc Cloudinary.
Danh sách quản lý phát thử audio/video trực tiếp. Bản đồ cũng phát các media
audio/video đang bật được liên kết với địa điểm, lễ hội hoặc sự kiện. Tệp đặt
trong `database/video` và `database/audio` được phục vụ lần lượt tại
`/media-files/video/` và `/media-files/audio/`; các thư mục migration cũ vẫn
được phục vụ để tương thích.
Mục **Bài viết & học liệu** trên `/kham-pha?section=media` cũng hiển thị 5 video
đã tải với ảnh bìa theo video nguồn và 5 bản âm thanh M4A từ manifest. Trình phát
ưu tiên MP4 cục bộ, chuyển sang YouTube nếu trình duyệt không hỗ trợ codec; âm
thanh có thể phát/tạm dừng và tua ngay trên thẻ.

Cẩm nang do ứng dụng quản lý được lưu trong bảng PostgreSQL
`cam_nang_dien_tu`, gồm nội dung PDF dạng `bytea` và thông tin xuất bản. Trước
khi dùng, chạy migration `database/migrations/20261120_them_bang_cam_nang_dien_tu.sql`
trên cơ sở dữ liệu. Trang `/cam-nang/quan-ly` (môi trường không phải
`production`) hỗ trợ thêm, sửa thông tin, xuất bản/ẩn và xóa cẩm nang PDF tối đa
50 MB. Các cẩm nang đã xuất bản được đọc trực tiếp trên
`/kham-pha?section=media`, không phụ thuộc FlipHTML5.

### Bản đồ du lịch Nghệ An

Bản đồ tải toàn bộ danh mục CSDL VHTT&DL và Visit Nghệ An qua
`GET /api/map/catalog`, gồm điểm đến/di sản, lễ hội/sự kiện, tour/doanh nghiệp/
lưu trú, văn hóa/thể thao, bài viết/video/cẩm nang và FAQ. Bộ lọc và lớp bản đồ
chia theo nhóm nội dung; bảng lớp bản đồ cho phép bật/tắt riêng từng API nguồn,
hiển thị biểu tượng, tổng số bản ghi và số mục đã có vị trí. Chú giải bên danh
sách cũng đổi theo nhóm đang chọn. Marker được gom cụm khi thu nhỏ; phóng to thì
cụm tự tách dần thành icon riêng theo từng nguồn, còn các marker trùng tọa độ có
thể bấm để tách cụm. Chỉ tọa độ do API cung cấp được vẽ marker ban đầu; bản ghi
không có tọa độ vẫn xuất hiện trong danh sách và chi tiết, không tự gán vị trí.
Mỗi nguồn có trạng thái lỗi riêng để các nguồn còn hoạt động vẫn hiển thị. Ảnh
từ CSDL Nghệ An được tải qua proxy cùng miền.

Bản ghi có địa chỉ nhưng thiếu tọa độ được tra cứu qua
`GET /api/map/geocode?id=...` và OpenStreetMap Nominatim khi người dùng chọn.
Riêng lễ hội được tự động định vị theo địa danh xã/phường khi tải bản đồ để
hiển thị marker ước tính mà không cần chọn từng mục; vị trí này được ghi rõ là
ước tính theo địa phương trong chi tiết. Kết quả ngoài ranh giới tỉnh hoặc quá
rộng không được vẽ; các mục không có địa chỉ vẫn chỉ xuất hiện trong danh sách.
Yêu cầu Nominatim được tuần tự hóa, giới hạn ít nhất một giây giữa các lần gọi
và lưu cache trong tiến trình máy chủ.

### Nội dung song ngữ Việt - Anh

Các trang giữ lựa chọn `vi` hoặc `en` trong URL; API nội dung nhận `?lang=vi`
hoặc `?lang=en`, mặc định là tiếng Việt. Bản dịch được lưu cạnh nội dung gốc
trong cùng bảng bằng hậu tố `_en` (ví dụ `ten_tieng_viet` và
`ten_tieng_anh` là cặp tên có sẵn, `noi_dung` và `noi_dung_en`), không dùng
bảng dịch chung.

Trước khi chạy migration, sao lưu CSDL. Với các bảng hiện có trong schema
`public`, chạy `database/migrations/20261121_destination_bilingual_fields.sql`
và `database/migrations/20261121_all_tables_bilingual.sql`. Các migration có
thể chạy lại an toàn; chúng thêm cột `_en` kiểu `TEXT` cho trường văn bản ở
các bảng nội dung, đồng thời bỏ qua bảng tài khoản/phiên đăng nhập, mã định
danh, ngày giờ, đường dẫn/tệp và các cột tiếng Anh đã tồn tại. Không tạo bản
dịch cho trường số, tọa độ, trạng thái Boolean hay dữ liệu GeoJSON. Các giá trị
tiếng Anh mới để `NULL` cho tới khi được nhập; migration không dịch dữ liệu Việt.
Các trường `ten_tieng_anh` và `tu_khoa_en` có sẵn được giữ nguyên.

Trang quản lý cơ sở dữ liệu chia danh sách cột và biểu mẫu thêm/sửa thành hai
tab Tiếng Việt và English cho các bảng có cột song ngữ. Cẩm nang và biểu mẫu
quản lý khu vực cũng có tab ngôn ngữ riêng; các mã và trường dùng chung không
bị nhân đôi.

Khi chọn `lang=en`, API đọc trực tiếp cột `_en`. Trường chưa có tiếng Anh sẽ
để trống/null và được liệt kê trong `untranslatedFields`, không lấy nội dung
tiếng Việt thay thế. Ví dụ với `vhttdl_le_hoi`, nhập bản dịch vào
`ten_le_hoi_en`, `dia_diem_en`, `quy_mo_en` và `noi_dung_chinh_en`. Với
`noi_dung_chi_tiet`, nhập vào `noi_dung_en`; với media, dùng `tieu_de_en` và
`mo_ta_en` (có thể sửa ở trang quản lý media). Cẩm nang có các trường
`title_en`, `description_en` và `category_en` trên
cùng bảng `cam_nang_dien_tu`, có thể chỉnh trong trang quản lý cẩm nang.

Nút chuyển ngôn ngữ giữ ngôn ngữ khi chuyển trang và gửi `lang` tới các API
nội dung. Nhãn giao diện tĩnh trong template hiện vẫn là tiếng Việt; migration
này chỉ bổ sung song ngữ cho dữ liệu nội dung trong PostgreSQL. Hãy nhập và
biên tập tiếng Anh tại các cột `_en` trước khi sử dụng nội dung đó trên web.

### Trợ lý ảo du lịch

Nút **Hỏi trợ lý du lịch** có trên trang chủ, bản đồ, khám phá và trang chi tiết.
Trợ lý tra cứu danh mục từ PostgreSQL qua `MapCatalogService`, xếp hạng kết quả
theo tên, địa chỉ và nội dung rồi trả lời kèm liên kết đến hồ sơ nguồn. Dữ liệu
được cache trong bộ nhớ máy chủ tối đa 60 giây; câu hỏi không được gửi tới AI
provider bên ngoài. API là `POST /api/tro-ly-du-lich/chat` với JSON
`{ "question": "...", "length": "short|standard|detailed", "language": "vi|en" }`.
Trợ lý chỉ trả lời tiếng Anh dựa trên nội dung tiếng Anh đã duyệt trong CSDL.
Trình duyệt có
thể đọc câu trả lời thành tiếng; nhập bằng giọng nói dùng dịch vụ nhận diện của
trình duyệt nếu trình duyệt hỗ trợ. Phần phát âm thanh ưu tiên giọng nữ tiếng
Việt có sẵn trên thiết bị (ví dụ Microsoft HoaiMy), và báo rõ nếu phải dùng
giọng tiếng Việt dự phòng do thiết bị chưa có giọng nữ.

Bản đồ tải hình học tỉnh từ `src/public/ranh-gioi-nghe-an.geojson` và chỉ vẽ
đường viền đỏ, không tô màu bên trong. Ranh giới hành chính trên đất liền lấy từ
[quan hệ Nghệ An trên OpenStreetMap](https://www.openstreetmap.org/relation/1898509).
Đoạn ranh giới hành chính ngoài khơi được thay bằng đường bờ chi tiết
`natural=coastline` trên OpenStreetMap, bao gồm khu vực cửa sông Lam, để đường
viền chỉ theo đất liền và đảo, không bao gồm vùng biển. Các đảo và đảo nhỏ cũng
được lấy từ đường bờ OpenStreetMap, gồm [Hòn Ngư](https://www.openstreetmap.org/way/478393934),
[Hòn Mắt](https://www.openstreetmap.org/way/61815142) và đảo nhỏ phía đông
Hòn Mắt (way 1069888242); phần đất liền còn lại dùng lớp đất
[Natural Earth 10m](https://www.naturalearthdata.com/downloads/10m-physical-vectors/10m-land/).
Dữ liệu OpenStreetMap được cấp phép theo
[ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/); vui lòng ghi
công trạng © OpenStreetMap contributors. Dữ liệu Natural Earth thuộc phạm vi
công cộng.

### Danh mục dữ liệu Nghệ An

Trang `/kham-pha` chia nội dung thành các mục điểm đến, lễ hội/sự kiện,
tour/dịch vụ, văn hóa/thể thao, bài viết/học liệu và hỏi đáp. API được tách theo
nguồn tại `src/tai-nguyen/dich-vu/csdl-vhttdl-dich-vu.ts` và
`src/tai-nguyen/dich-vu/visit-nghean.service.ts`; giao diện của từng mục nằm
trong các partial `src/views/kham-pha/`, còn xử lý hiển thị ở
`src/public/js/kham-pha.js`.

| API của ứng dụng | Nguồn |
| --- | --- |
| `GET /api/tai-nguyen/diem-du-lich` | CSDL VHTT&DL `/api/v1/diem-du-lich/public` |
| `GET /api/tai-nguyen/le-hoi` | CSDL VHTT&DL `/api/v1/le-hoi-van-hoa/public` |
| `GET /api/tai-nguyen/su-kien` | CSDL VHTT&DL `/api/v1/su-kien-van-hoa/public` |
| `GET /api/tai-nguyen/cong-tac-gia-dinh` | CSDL VHTT&DL `/api/v1/cong-tac-gia-dinh/public` |
| `GET /api/tai-nguyen/the-thao-dan-toc` | CSDL VHTT&DL `/api/v1/public-the-thao-dan-toc/public` |
| `GET /api/tai-nguyen/giai-the-thao` | CSDL VHTT&DL `/api/v1/public-giai-the-thao-quan-chung/public` |
| `GET /api/tai-nguyen/the-thao-thanh-tich` | CSDL VHTT&DL `/api/v1/the-thao-thanh-tich-cao/public` |
| `GET /api/tai-nguyen/tong-hop` | CSDL VHTT&DL `/api/v1/public-tong-hop/public` |
| `GET /api/tai-nguyen/tour` | Visit Nghệ An `POST /backend/api/tour/list-tour` |
| `GET /api/tai-nguyen/doanh-nghiep-lu-hanh` | Visit Nghệ An `/backend/api/connects/branch/business_travels_website` |
| `GET /api/tai-nguyen/luu-tru` | Visit Nghệ An `/backend/api/hotels/website/list_stay` |
| `GET /api/tai-nguyen/visit-events` | Visit Nghệ An `/backend/api/events` |
| `GET /api/tai-nguyen/bai-viet` | Visit Nghệ An `/backend/api/blogs/list-in-home` |
| `GET /api/tai-nguyen/video` | Visit Nghệ An `/backend/api/galleries/list-video` |
| `GET /api/tai-nguyen/cam-nang` | Visit Nghệ An `/backend/api/fliphtml5s/list` |
| `GET /api/tai-nguyen/faq` | Visit Nghệ An `/backend/api/faqs/list` |

Trang chỉ tải dữ liệu khi mở mục tương ứng. Máy chủ tự phân trang tour và lấy
tối đa 100 doanh nghiệp/lưu trú mỗi lượt theo giới hạn API công khai. Nội dung
HTML từ nguồn ngoài chỉ hiển thị dưới dạng văn bản để tránh thực thi mã nhúng.

### API dữ liệu

Các API được tách khỏi controller của trang kiểm thử tại
`src/test/api-bo-dieu-khien.ts` và dùng tiền tố `/api`:

| Phương thức | Đường dẫn | Chức năng |
| --- | --- | --- |
| `GET` | `/api/tables` | Liệt kê bảng |
| `GET` | `/api/tables/:table?q=&page=` | Đọc và tìm kiếm dữ liệu (50 dòng/trang) |
| `POST` | `/api/tables/:table` | Tạo bản ghi, body `{ "values": { ... } }` |
| `PATCH` | `/api/tables/:table` | Sửa bản ghi, body `{ "key": { ... }, "values": { ... } }` |
| `DELETE` | `/api/tables/:table` | Xóa bản ghi, body `{ "key": { ... } }` |
| `POST` | `/api/import` | Nhập workbook `.xlsx` bằng multipart field `file` |
| `GET` | `/api/map/places` | Điểm đến nổi bật từ CSDL VHTT&DL Nghệ An |
| `GET` | `/api/map/heritage` | Di sản văn hóa vật thể và phi vật thể |
| `GET` | `/api/map/catalog` | Tổng hợp toàn bộ danh mục Nghệ An cho bản đồ |
| `GET` | `/api/map/image?path=...` | Proxy ảnh công khai từ CSDL Nghệ An |
| `GET` | `/api/media` | Tìm kiếm và phân trang bản ghi media |
| `GET` | `/api/media/targets` | Danh sách khu/điểm du lịch và hiện vật |
| `GET` | `/api/public/media/drive/:fileId` | Phát Drive; audio/video có thể dự phòng bằng bản local khi Drive lỗi |
| `POST` | `/api/media` | Tạo bản ghi media |
| `PATCH` | `/api/media/:id` | Cập nhật bản ghi media |
| `DELETE` | `/api/media/:id` | Xóa bản ghi media |
| `POST` | `/api/media/upload` | Tải ảnh, âm thanh hoặc video lên Google Drive |

Trang quản lý media thao tác trực tiếp trên CSDL. Ở production, cần đăng nhập
cổng quản trị; các request thay đổi dữ liệu còn phải có header
`x-admin-request: 1`. Không mở API quản trị cho ứng dụng bên ngoài.

`GET /api/map/places` lấy dữ liệu từ
`https://csdlvhttdl.nghean.gov.vn/api/v1/public-tong-hop/public/diem-noi-bat`;
`GET /api/map/heritage` lấy dữ liệu từ
`https://csdlvhttdl.nghean.gov.vn/api/v1/di-san/public`. Máy chủ chuẩn hóa tọa
độ, thông tin hiển thị và URL ảnh trước khi trả dữ liệu cho bản đồ. Hai endpoint
này chỉ đọc, không cần cấu hình kết nối PostgreSQL và không bị ẩn trong
production. Ảnh được proxy qua đường dẫn `/api/map/image` do nguồn ảnh chặn
tải trực tiếp từ trình duyệt; proxy chỉ chấp nhận ảnh trong thư mục
`/uploads/public/` trên cùng máy chủ nguồn và giới hạn dung lượng 12 MB. Nếu
nguồn dữ liệu không truy cập được, endpoint trả lỗi thay vì hiển thị dữ liệu
mẫu.

### Nút chức năng dùng chung

Các nút chức năng dùng chung được lưu trong `src/nut-chuc-nang/`, ngang hàng
với `src/test/`.
Mở trang `/chuc-nang` hoặc bấm **Các chức năng** trên trang chủ để xem danh sách
chức năng. Trang EJS gọi những nút cần hiển thị thông qua partial `danh-sach.ejs`,
ví dụ:

```ejs
<%- include('../nut-chuc-nang/danh-sach', {
  buttonIds: ['quan-ly-co-so-du-lieu', 'vi-tri-cua-toi']
}) %>
```

Để thêm nút mới, tạo partial `.ejs` có tên tiếng Việt không dấu trong thư mục
trên, đăng ký mã định danh trỏ tới partial đó trong `danh-sach.ejs`, rồi thêm
mã định danh vào `buttonIds`
ở trang cần dùng. Nút sẽ được render tại đúng vị trí của lời gọi registry.

### Thư mục model theo chức năng

Các model và phần xử lý dữ liệu theo từng phân hệ được tổ chức trong thư mục
`model/` ở gốc dự án, ngang hàng với `src/`. Mỗi phân hệ có thư mục riêng trùng
tên với thư mục chức năng tương ứng để dễ mở rộng và bảo trì.

Thông tin kết nối được đọc từ `du_lich/.env`: sao chép `.env.example` thành
`.env`, sau đó điền `DB_PASSWORD` và kiểm tra `DB_HOST`, `DB_PORT`,
`DB_USERNAME`, `DB_DATABASE` khớp với PostgreSQL đang chạy. Có thể đặt thêm
`TEST_DB_SCHEMA` để chọn schema khác (mặc định `public`). Nếu thiếu mật khẩu,
trang sẽ báo cấu hình cần bổ sung thay vì lỗi kết nối chung. Không đưa mật khẩu
vào mã nguồn hoặc commit file `.env`. Không cần chạy migration từ trang: bảng và
cột được đọc trực tiếp từ `information_schema`. Bảng không có khóa chính chỉ
xem và tìm kiếm được, không thể sửa hoặc xóa.

### Nhập dữ liệu từ Excel

Trong trang `/test`, chọn **Nhập Excel** để tải workbook lên và nhập ngay,
không phụ thuộc bảng đang xem. Tên sheet/alias xác định bảng chính. Các cột
khớp duy nhất với bảng chính hoặc bảng liên quan trực tiếp qua khóa ngoại được
tách và nhập vào từng bảng; khóa ngoại của bảng liên quan được nối tự động với
bản ghi chính cùng dòng. Với schema hiện tại chưa khai báo khóa ngoại, importer
cũng nhận diện cột `ma_thuc_the` trong bảng con khi kiểu dữ liệu khớp với
`thuc_the_diem_den.id`; chỉ tên cột và kiểu dữ liệu tương thích mới được dùng để
suy ra liên kết. Có thể nhập nhiều sheet trong một lần, kể cả nhiều
sheet cùng tên bảng; sheet không có dòng dữ liệu sẽ không tạo bản ghi. Dòng có
dữ liệu bảng con nhưng thiếu dữ liệu bảng chính được bỏ qua và cảnh báo. Bản
ghi thiếu trường bắt buộc ở một bảng cũng chỉ bị bỏ qua ở bảng đó; các bảng
khác đủ dữ liệu vẫn được nhập. Các tiêu đề tiếng Việt có dấu được chuẩn hóa và ánh xạ theo tên trường CSDL
hoặc alias đã cấu hình; tên cột trùng chính xác luôn được ưu tiên hơn alias.
Mỗi cột được ghi vào tất cả bảng liên quan trực tiếp có trường tương ứng; cột
không tồn tại ở các bảng này sẽ được bỏ qua và liệt kê trong
kết quả; hệ thống không tự thay đổi cấu trúc CSDL. Dữ liệu không hợp lệ sẽ làm
toàn bộ file bị từ chối, không ghi dữ liệu dở dang. Khi bổ sung cột vào CSDL sau này, có thể nhập
lại file; cột mới sẽ được nhận tự động nếu tiêu đề khớp tên cột CSDL hoặc alias
đã cấu hình. Nếu file cung cấp đủ khóa chính cho một bản ghi, nhập lại sẽ cập
nhật bản ghi đó; nếu không có khóa chính, hệ thống tạo bản ghi mới như thông
thường.

Mẫu `mau_1b_khu_vuc.xlsx` nhập sheet vào bảng `thuc_the_diem_den` và các bảng
con có cột `ma_thuc_the` tương thích với `thuc_the_diem_den.id`. **Cấp độ**
(ví dụ `zone`, `sub-zone`) được lưu vào cột văn bản `cap_do`. **Mã cha** là mã văn bản trong
Excel. Nếu `ma_cha` là cột văn bản, mã cha được lưu nguyên dạng; nếu là cột số,
hệ thống tìm theo **Mã thực thể** trong cùng workbook hoặc CSDL để lấy ID cha.
Nếu không tìm thấy thì để trống `ma_cha` và báo cảnh báo. Các tiêu đề được ánh
xạ tới cột hiện có trong
`thuc_the_diem_den`, `noi_dung_thuc_the`, `chi_tiet_tien_ich`, `thuyet_minh`,
`media` và `nguon_tu_lieu`; cột không có trường tương ứng trong schema hiện
tại sẽ được bỏ qua. “Giá trị nổi bật” và “Giá trị du lịch” được lưu riêng
trong `noi_dung_thuc_the`. Trường `gia_tri_du_lich` được thêm bởi migration
`database/migrations/20260711_add_gia_tri_du_lich.sql`. Các cột khác chưa có
trong schema vẫn được bỏ qua và liệt kê trong cảnh báo; importer không tự tạo
cột hoặc thay đổi schema. Các tiêu đề trong mẫu, gồm thời lượng tham quan,
cảnh báo/khuyến cáo, từ khóa, FAQ, chất lượng media, khảo sát và phiên bản dữ
liệu, được đối chiếu theo tên cột hoặc alias đã cấu hình với các bảng liên
quan. Ví dụ, thời gian mở cửa có thể ánh xạ sang `gio_hoat_dong`, thứ tự tham
quan sang `thu_tu_hien_thi`, và dữ liệu panorama sang cột media tương ứng.
Mô tả “Tiếp cận người khuyết tật” không được ép sang trường boolean
`ho_tro_nguoi_khuyet_tat`; nội dung này chỉ được nhập khi schema có trường văn
bản tương ứng.

Ô trống được bỏ qua để PostgreSQL dùng giá trị mặc định; ghi `\N` để nhập giá
trị `NULL`. Các bảng được sắp thứ tự khóa ngoại và nhập trong một giao dịch.
Giới hạn file là 20 MB và 10.000 dòng dữ liệu tổng cộng.

### Định tuyến dùng dịch vụ OSM công cộng

Trình duyệt gọi API của website (`/api/map/route`); NestJS trên máy chủ gửi yêu
cầu tới các router cộng đồng tại [routing.openstreetmap.de](https://routing.openstreetmap.de/).
Lái xe dùng `routed-car`, đi bộ dùng `routed-foot`. Không cần API key, cài OSRM
hay tải dữ liệu bản đồ về máy chủ website.

Đây là dịch vụ cộng đồng, không có cam kết SLA và có thể áp dụng giới hạn sử
dụng hoặc tạm ngừng. Máy chủ gửi tới dịch vụ này tọa độ các điểm dừng, bao gồm
vị trí hiện tại khi người dùng chọn **Chỉ đường**. Nếu lưu lượng tăng hoặc cần
độ ổn định cao, chuyển sang API có SLA hoặc tự host router.

Trên thiết bị, người dùng cần có kết nối Internet và cấp quyền vị trí cho trình
duyệt. Điện thoại yêu cầu website chạy qua HTTPS để lấy GPS. Trên bản đồ, người
dùng có thể tự thêm tối đa 10 điểm hoặc chọn gợi ý theo nhóm dữ liệu đang có tọa
độ, sắp xếp điểm dừng gần nhau, chọn ô tô/xe máy hoặc đi bộ, và lưu lộ trình cùng
phương tiện vào `localStorage` của trình duyệt. Tối ưu thứ tự dùng khoảng cách
đường chim bay làm gợi ý; router OSM tính chiều dài và chỉ dẫn theo đường thực
tế. Dữ liệu bản đồ từ OpenStreetMap, ghi công theo
[ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/):
© OpenStreetMap contributors.

## Deployment

When you're ready to deploy your NestJS application to production, there are some key steps you can take to ensure it runs as efficiently as possible. Check out the [deployment documentation](https://docs.nestjs.com/deployment) for more information.

If you are looking for a cloud-based platform to deploy your NestJS application, check out [Mau](https://mau.nestjs.com), our official platform for deploying NestJS applications on AWS. Mau makes deployment straightforward and fast, requiring just a few simple steps:

```bash
$ npm install -g @nestjs/mau
$ mau deploy
```

With Mau, you can deploy your application in just a few clicks, allowing you to focus on building features rather than managing infrastructure.

## Observability

In production applications, observability is essential for understanding how your system behaves, detecting issues early, and maintaining reliable performance.

[NestJS Observe](https://observe.nestjs.com) automatically instruments your NestJS application, giving you deep visibility into your system with minimal setup:

- **Distributed tracing:** Follow requests across services and understand how they flow through your system.
- **Waterfall analysis:** Visualize request execution and identify slow operations, bottlenecks, and unexpected delays.
- **Performance analysis:** Analyze application performance in real time and quickly pinpoint areas that need optimization.
- **Metrics:** Track key application and infrastructure metrics to understand system health and performance trends.
- **Logging:** Centralize and correlate logs with traces and other telemetry to make debugging easier.
- **Error tracking:** Detect errors quickly and investigate their root causes with the surrounding context.
- **SLA monitoring:** Track service-level objectives and identify when your application is approaching or exceeding defined thresholds.
- **Alarms and alerts:** Set up alerts for critical errors, performance degradation, SLA violations, and other anomalies so your team can react quickly.

This project is already instrumented. To connect it, run this and approve the code it prints at [observe.nestjs.com/link](https://observe.nestjs.com/link) - signing up for free if you have no account:

```bash
$ npx @nestjs/observe link
```

It writes the app key and secret into `.env` and makes every `nest start` script (`start`, `start:dev`, `start:debug`) load it. In production, set `OBSERVE_APP_KEY` and `OBSERVE_APP_SECRET` in the environment instead.

Or do it by hand: create an application and an API key at [observe.nestjs.com](https://observe.nestjs.com), and set the pair as `OBSERVE_APP_KEY` and `OBSERVE_APP_SECRET` in the environment the app runs in.

The free plan needs no payment details and covers 300,000 events a month. You can also browse the [live demo](https://www.observe-demo.nestjs.com/dashboard) first - the whole dashboard over a busy service's data, with nothing to install.

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Deploy your application to AWS with the help of [NestJS Mau](https://mau.nestjs.com) in just a few clicks.
- Auto-instrument your application with [NestJS Observe](https://observe.nestjs.com). Distributed tracing, metrics, and logging made easy. Error tracking and performance monitoring for your NestJS applications.
- Visualize your application graph and interact with the NestJS application in real-time using [NestJS Devtools](https://devtools.nestjs.com).
- Need help with your project (part-time to full-time)? Check out our official [enterprise support](https://enterprise.nestjs.com).
- To stay in the loop and get updates, follow us on [X](https://x.com/nestframework) and [LinkedIn](https://linkedin.com/company/nestjs).
- Looking for a job, or have a job to offer? Check out our official [Jobs board](https://jobs.nestjs.com).

## Support

Nest is an MIT-licensed open source project. It can grow thanks to the sponsors and support by the amazing backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

## Stay in touch

- Author - [Kamil Myśliwiec](https://twitter.com/kammysliwiec)
- Website - [https://nestjs.com](https://nestjs.com/)
- Twitter - [@nestframework](https://twitter.com/nestframework)

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).
=======
# Du_Lich_Tinh_Nghe_An
>>>>>>> a24cdd27c6665f6ec7fdf1cc40a440a0fbd6be69
