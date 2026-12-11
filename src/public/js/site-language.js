(() => {
  const supportedLanguages = new Set(['vi', 'en', 'lo']);
  const requestedLanguage = new URLSearchParams(window.location.search).get(
    'lang',
  );
  const language = supportedLanguages.has(requestedLanguage)
    ? requestedLanguage
    : 'vi';
  const translations = {
    en: {
      keys: {
        'admin.title-prefix': 'System',
        'admin.title-accent': 'Administration',
        'nav.services': 'Tours & Services',
        'nav.destinations': 'Destinations',
        'nav.events': 'Events',
        'nav.library': 'Library',
        'nav.open-map': 'Open map',
        'nav.explore': 'Explore',
        'account.sign-in': 'Sign in',
        'account.sign-out': 'Sign out',
        'account.edit': 'Edit account',
        'account.language': 'Language',
        'account.open-menu': 'Open account menu',
        'account.choose-language': 'Choose language',
        'profile.eyebrow': 'MY ACCOUNT',
        'profile.title': 'Edit account',
        'profile.description':
          'Update your personal details and avatar. Your password changes only when you enter a new one.',
        'profile.avatar': 'Profile photo',
        'profile.avatar-help': 'JPEG, PNG, or WebP; up to 5 MB.',
        'profile.display-name': 'Display name',
        'profile.full-name': 'Full name',
        'profile.email': 'Email',
        'profile.phone': 'Phone number',
        'profile.nationality': 'Nationality',
        'profile.password-title': 'Change password (optional)',
        'profile.password-help': 'Leave blank if you do not want to change your password.',
        'profile.current-password': 'Current password',
        'profile.new-password': 'New password',
        'profile.close': 'Close page',
        'profile.cancel': 'Cancel',
        'profile.save': 'Save changes',
        'map.title': 'Nghe An Tourism — Interactive Map',
        'map.province-view': 'All of Nghe An',
        'map.database-label': 'PROJECT DATABASE',
        'map.panel-title': 'Explore Nghe An.',
        'map.description':
          'Explore destinations, coordinates, descriptions, and images from the project database.',
        'map.filter-label': 'Filter by category',
        'map.filter-all': 'All data',
        'map.filter-destinations': 'Destinations & heritage',
        'map.filter-events': 'Festivals & events',
        'map.itinerary': 'Travel itinerary',
        'map.manual-route': '🧭 Choose stops',
        'map.suggested-route': '✨ Suggested route',
        'map.itinerary-empty':
          'Choose “Add to itinerary” on map markers to add up to 10 stops.',
        'map.route-hint':
          'Suggestions use destinations with coordinates in the current database.',
        'map.driving': 'Car / motorbike · roads',
        'map.walking': 'Walking · footpaths',
        'map.clear-route': 'Clear itinerary',
        'map.draw-route': 'Show route on map',
        'map.optimize-route': 'Optimize order',
        'map.save-route': '💾 Save itinerary',
        'map.hide-route': 'Hide route',
        'map.legend': 'Map legend',
        'map.place-list-label': 'DESTINATIONS IN THE DATABASE',
        'map.zoom-hint': 'Select a destination to view its information and location.',
        'map.tip':
          'Map data © OpenStreetMap · Drag to pan and scroll to zoom',
        'map.layers': 'Map layers',
        'detail.quick-facts': 'Quick facts',
        'detail.introduction': 'INTRODUCTION',
        'detail.history': 'HISTORY & SIGNIFICANCE',
        'detail.video': 'VIDEO',
        'detail.audio': 'AUDIO GUIDE',
        'explore.breadcrumb': 'Destinations',
        'explore.eyebrow': 'DESTINATIONS & HERITAGE',
        'explore.festival-breadcrumb': 'Festivals',
        'explore.festival-eyebrow': 'FESTIVALS & EVENTS',
        'explore.festival-title': 'Festivals & events',
        'explore.festival-description':
          'Traditional festivals and cultural, sports, and tourism events from Nghe An.',
        'explore.page-title': 'Destinations & heritage | Nghe An Tourism',
        'explore.festival-page-title': 'Festivals & events | Nghe An Tourism',
        'explore.title': 'Destinations & heritage',
        'explore.description':
          'Explore destinations and heritage sites using data from the project database.',
        'explore.search-placeholder': 'Search destinations...',
        'functions.eyebrow': 'FEATURES',
        'functions.title': 'Features',
      },
      text: {
        'Trang chủ': 'Home',
        'Mùa tham quan': 'Best time to visit',
        'Bắt đầu hành trình': 'Plan your journey',
        'Các chức năng': 'Features',
        'Quản trị hệ thống': 'Administration',
        'Thống kê': 'Statistics',
        'Bảng CSDL': 'Database',
        'Điều hướng chính': 'Main navigation',
        'Du lịch Nghệ An | Khám phá xứ Nghệ':
          'Nghe An Tourism | Discover Nghe An',
        'Thông tin địa điểm | Du lịch Nghệ An':
          'Destination information | Nghe An Tourism',
        'Đăng nhập | Du lịch Nghệ An': 'Sign in | Nghe An Tourism',
        'Tạo tài khoản | Du lịch Nghệ An': 'Create account | Nghe An Tourism',
        'Du lịch Nghệ An - Trang chủ': 'Nghe An Tourism - Home',
        'Mở Web App Du lịch Nghệ An': 'Open Nghe An Tourism web app',
        'Quản lý dữ liệu du lịch và tài khoản người dùng trên nền tảng Du lịch Nghệ An.':
          'Manage tourism data and user accounts on the Nghe An Tourism platform.',
        'Quản trị hệ thống | Du lịch Nghệ An':
          'System administration | Nghe An Tourism',
        'Mùa tham quan | Du lịch Nghệ An':
          'Best time to visit | Nghe An Tourism',
        'Thời điểm tham quan | Du lịch Nghệ An':
          'Best time to visit | Nghe An Tourism',
        'Quản lý hệ thống': 'System management',
        'Danh mục quản trị': 'Administration categories',
        'Chọn một danh mục để xem và cập nhật dữ liệu.':
          'Choose a category to view and update its data.',
        'Người dùng': 'Users',
        'Cơ sở dữ liệu': 'Database',
        'Quản lý khu du lịch': 'Manage destinations',
        'Quản lý điểm đến': 'Manage destinations',
        'Quản lý lễ hội': 'Manage festivals',
        'Quản lý media': 'Manage media',
        'Quản lý cẩm nang': 'Manage handbooks',
        'TRUNG TÂM QUẢN TRỊ': 'ADMINISTRATION CENTER',
        'Quản trị tập trung': 'Centralized administration',
        'Dữ liệu du lịch · Người dùng': 'Tourism data · Users',
        'Nội dung có kiểm soát': 'Controlled content',
        'Cập nhật theo phân cấp rõ ràng': 'Updates follow clear access levels',
        'Tổng quan quản trị': 'Administration overview',
        'Tài khoản': 'Accounts',
        'Quản lý người dùng': 'Manage users',
        'Xem thống kê': 'View statistics',
        'QUẢN LÝ NỘI DUNG': 'CONTENT MANAGEMENT',
        'TÀI KHOẢN & PHÂN QUYỀN': 'ACCOUNTS & PERMISSIONS',
        'DỮ LIỆU DU LỊCH': 'TOURISM DATA',
        'Thêm khu du lịch': 'Add destination',
        '+ Thêm khu du lịch': '+ Add destination',
        'Mẫu Excel chuẩn': 'Excel template',
        'Xuất Excel': 'Export Excel',
        'Nhập bằng Excel': 'Import from Excel',
        'Lễ hội': 'Festivals',
        'Mùa tham quan theo địa điểm': 'Visit seasons by destination',
        'Danh sách điểm đến': 'Destination list',
        'Danh sách lễ hội': 'Festival list',
        'Tên điểm đến': 'Destination name',
        'Xã, phường': 'Commune or ward',
        'Địa điểm': 'Location',
        'Từ ngày': 'Start date',
        'Đến ngày': 'End date',
        'Xếp hạng': 'Ranking',
        'Loại hình': 'Category',
        'Ngừng hoạt động': 'Inactive',
        'Hoạt động': 'Active',
        'Lượt tham quan': 'Visits',
        'Đã khóa': 'Locked',
        'Sửa': 'Edit',
        'Thêm': 'Add',
        'Chi tiết': 'Details',
        'Mã': 'Code',
        'Địa chỉ': 'Address',
        'Xem chi tiết →': 'View details →',
        'Chưa cập nhật': 'Not updated',
        'Không tìm thấy bản ghi phù hợp.': 'No matching records found.',
        'Danh mục này chưa có bản ghi.': 'There are no records in this category yet.',
        'Đang tải dữ liệu...': 'Loading data...',
        'Đã lưu người dùng.': 'User saved.',
        'Đã xóa người dùng.': 'User deleted.',
        'Xóa tài khoản người dùng này?': 'Delete this user account?',
        'Phiên đăng nhập đã hết hạn.': 'Your session has expired.',
        'Thao tác thất bại.': 'The operation failed.',
        'Không thể mở hộp thoại media.': 'Unable to open the media dialog.',
        'Sửa gợi ý mùa tham quan': 'Edit visit-season recommendation',
        'Hãy nhập thời điểm tham quan đẹp nhất.':
          'Enter the best time to visit.',
        'Không thể cập nhật mùa tham quan.':
          'Unable to update the visit season.',
        'Đã lưu gợi ý mùa tham quan.':
          'Visit-season recommendation saved.',
        'Không thể lưu gợi ý mùa tham quan.':
          'Unable to save the visit-season recommendation.',
        'Đã xóa gợi ý mùa tham quan. Địa điểm vẫn được giữ nguyên.':
          'Visit-season recommendation deleted. The destination was kept.',
        'Không thể xóa gợi ý mùa tham quan.':
          'Unable to delete the visit-season recommendation.',
        'Không thể nhập dữ liệu Excel.': 'Unable to import the Excel file.',
        'CHI TIẾT LỄ HỘI': 'FESTIVAL DETAILS',
        'Thông tin lễ hội': 'Festival information',
        'THỜI ĐIỂM THAM QUAN': 'BEST TIME TO VISIT',
        'Thêm gợi ý mùa tham quan': 'Add a seasonal recommendation',
        'Thời điểm tham quan đẹp nhất *': 'Best time to visit *',
        'Mô tả cảnh quan và trải nghiệm': 'Scenery and experience description',
        'Các điểm chụp ảnh đẹp': 'Best photo spots',
        'Hoạt động và cảnh quan theo mùa': 'Seasonal activities and scenery',
        'Lưu ý thời tiết và chuẩn bị': 'Weather and preparation notes',
        'PHIẾU KHẢO SÁT ĐIỂM ĐẾN': 'DESTINATION SURVEY',
        'Thêm phiếu hiện vật': 'Add artifact form',
        'Thêm phiếu tiện ích': 'Add amenities form',
        'Thêm phiếu danh nhân': 'Add historical figure form',
        'Google Drive': 'Google Drive',
        'Sự kiện địa phương': 'Local event',
        'Khám phá thêm thông tin và trải nghiệm tại Nghệ An.':
          'Discover more information and experiences in Nghe An.',
        'Họ tên': 'Name',
        'Email': 'Email',
        'Điện thoại': 'Phone',
        'BẢN GHI': 'RECORD',
        'Quy mô': 'Scale',
        'Nội dung chính': 'Main content',
        'Tên lễ hội': 'Festival name',
        'LỊCH VĂN HÓA': 'CULTURAL CALENDAR',
        'Khám phá lễ hội và sự kiện': 'Explore festivals and events',
        'Lễ hội truyền thống và sự kiện văn hóa, thể thao, du lịch Nghệ An.':
          'Traditional festivals and cultural, sports, and tourism events in Nghe An.',
        'Lễ hội truyền thống và lịch sự kiện văn hóa, thể thao, du lịch.':
          'Traditional festivals and a calendar of cultural, sports, and tourism events.',
        'Chờ tải dữ liệu': 'Waiting for data',
        'Lễ hội và sự kiện đã ghim': 'Pinned festivals and events',
        'Danh sách riêng của bạn': 'Your personal list',
        'Hiện danh sách': 'Show list',
        'Lọc sự kiện theo tháng': 'Filter events by month',
        'Dòng thời gian 12 tháng': '12-month timeline',
        'Lễ hội văn hóa truyền thống': 'Traditional cultural festivals',
        'CSDL PostgreSQL · Lễ hội': 'PostgreSQL database · Festivals',
        'Sự kiện văn hóa – thể thao – du lịch':
          'Cultural, sports, and tourism events',
        'CSDL PostgreSQL · Sự kiện': 'PostgreSQL database · Events',
        'Tạo tài khoản, cập nhật thông tin hoặc khóa tài khoản.':
          'Create accounts, update user information, or disable accounts.',
        'Họ và tên': 'Full name',
        'Nhập họ và tên': 'Enter full name',
        'Mật khẩu': 'Password',
        'Nhập mật khẩu': 'Enter password',
        'Tối thiểu 8 ký tự': 'At least 8 characters',
        'Ít nhất 8 ký tự; để trống khi sửa nếu không đổi.':
          'Use at least 8 characters. Leave blank when editing to keep the current password.',
        'Số điện thoại': 'Phone number',
        'Nhập số điện thoại': 'Enter phone number',
        'Khu vực': 'Area',
        'Chưa phân khu': 'No area assigned',
        'Lưu người dùng': 'Save user',
        'Làm mới': 'Reset',
        'Dữ liệu du lịch': 'Tourism data',
        'Quản lý điểm đến và các bảng nội dung du lịch; tìm kiếm, thêm, sửa hoặc xóa từng bản ghi.':
          'Manage destinations and tourism content tables. Search, add, edit, or delete records.',
        'Thêm bản ghi': 'Add record',
        'Ngôn ngữ dữ liệu bảng': 'Table data language',
        'Tiếng Việt: hiển thị các trường tiếng Việt và trường dùng chung.':
          'Vietnamese: show Vietnamese and shared fields.',
        'Danh sách bảng': 'Table list',
        'Lọc bảng': 'Filter tables',
        'Tên bảng...': 'Table name...',
        'Tìm kiếm bản ghi': 'Search records',
        'Tìm trong bảng...': 'Search this table...',
        'Tìm': 'Search',
        'Trước': 'Previous',
        'Sau': 'Next',
        'Lưu bản ghi': 'Save record',
        'ĐIỂM ĐẾN & LỄ HỘI': 'DESTINATIONS & FESTIVALS',
        'Chọn danh mục để xem danh sách. Bấm vào một điểm đến để mở trang chi tiết.':
          'Choose a category to view its records. Select a destination to open its details.',
        'Tìm kiếm điểm đến, lễ hội hoặc mùa tham quan':
          'Search destinations, festivals, or visit seasons',
        'Tìm kiếm...': 'Search...',
        'Lưu gợi ý': 'Save recommendation',
        'Ví dụ: Tháng 3–5, thời tiết mát và cây cối xanh tốt.':
          'Example: March–May, with mild weather and lush greenery.',
        'Mô tả thời tiết, cảnh sắc và trải nghiệm nổi bật vào mùa này.':
          'Describe the weather, scenery, and seasonal highlights.',
        'Mỗi điểm chụp ảnh trên một dòng.':
          'Enter one photo spot per line.',
        'Lễ hội, mùa hoa, mùa thu hoạch hoặc trải nghiệm đặc trưng.':
          'Festivals, flower or harvest seasons, and signature experiences.',
        'Thời tiết, đường đi, trang phục hoặc vật dụng nên chuẩn bị.':
          'Weather, road, clothing, or items to prepare for the trip.',
        'Nhập thông tin theo các trường dữ liệu điểm đến. Sau khi tạo, bạn có thể bổ sung nội dung chi tiết và media trong trang chi tiết.':
          'Complete the destination fields. After creating it, add detailed content and media from its detail page.',
        'Ngôn ngữ phiếu khảo sát': 'Survey language',
        'Loại phiếu khảo sát': 'Survey type',
        'Khu du lịch': 'Tourist destination',
        'Ảnh, video, audio': 'Images, video, audio',
        'Thêm hiện vật thuộc khu du lịch này. Mỗi phiếu hiện vật có thể thu gọn để dễ theo dõi.':
          'Add artifacts associated with this destination. Collapse each form to keep the page organized.',
        'Thêm tiện ích, dịch vụ và thông tin vận hành thuộc khu du lịch này.':
          'Add amenities, services, and operating information for this destination.',
        'Thêm danh nhân gắn với khu du lịch này.':
          'Add notable people associated with this destination.',
        'Chọn ảnh, video hoặc audio để tải lên và tự động gắn vào khu du lịch sau khi tạo.':
          'Choose images, video, or audio to upload and attach to the destination after it is created.',
        'Nơi lưu tệp': 'File storage',
        'Máy chủ ứng dụng': 'Application server',
        '+ Thêm tệp media': '+ Add media file',
        'Tạo khu du lịch': 'Create destination',
        'THƯ VIỆN NỘI DUNG SỐ': 'DIGITAL MEDIA LIBRARY',
        'Thêm, tìm kiếm, chỉnh sửa, tải lên hoặc xóa ảnh, âm thanh và video.':
          'Add, search, edit, upload, or delete images, audio, and video.',
        'KHO HỌC LIỆU': 'DIGITAL RESOURCE LIBRARY',
        'Tải PDF, chỉnh sửa thông tin, xem, xóa và quản lý trạng thái hiển thị cẩm nang.':
          'Upload PDFs, edit details, preview, delete, and manage handbook visibility.',
        'CỔNG NGƯỜI DÙNG': 'USER PORTAL',
        'Chào mừng trở lại': 'Welcome back',
        'Đăng nhập để xem bản đồ, khám phá địa điểm và sử dụng các chức năng dành cho người dùng.':
          'Sign in to view the map, explore destinations, and access user features.',
        'Ghi nhớ đăng nhập trong 30 ngày trên thiết bị này':
          'Keep me signed in on this device for 30 days',
        'Không chọn tùy chọn này trên thiết bị công cộng. Mật khẩu không được lưu dưới dạng văn bản trong trình duyệt.':
          'Do not select this option on a public device. Your password is not stored as plain text in the browser.',
        'Chưa có tài khoản?': 'No account yet?',
        'Tạo tài khoản mới': 'Create a new account',
        'Cổng quản trị': 'Admin portal',
        'Tạo tài khoản': 'Create account',
        'Tạo tài khoản để sử dụng bản đồ và các chức năng dành cho người dùng. Tài khoản này không cấp quyền quản trị.':
          'Create an account to use the map and user features. This account does not have administrative privileges.',
        'Tên của bạn': 'Your name',
        'Ít nhất 8 ký tự': 'At least 8 characters',
        'Nhập lại mật khẩu': 'Confirm password',
        'Đã có tài khoản?': 'Already have an account?',
        'Hành trình': 'Journey',
        'Hành trình của bạn': 'Your journey',
        'Thêm vào hành trình': 'Add to journey',
        'Bỏ khỏi danh sách hành trình': 'Remove from journey',
        'Đã xóa khỏi danh sách hành trình.': 'Removed from your journey.',
        'Không thể đọc danh sách hành trình. Vui lòng tải lại trang.':
          'Could not load your journey list. Please reload the page.',
        'Không thể cập nhật danh sách hành trình. Vui lòng thử lại.':
          'Could not update your journey list. Please try again.',
        'Không đọc được danh sách hành trình. Hãy tải lại trang hoặc kiểm tra bộ nhớ trình duyệt.':
          'Could not load your journey list. Refresh the page or check browser storage.',
        'Không thể cập nhật danh sách hành trình trên thiết bị này.':
          'Could not update your journey list on this device.',
        'Chưa có điểm nào trong danh sách hành trình. Hãy mở trang chi tiết và chọn “Thêm vào hành trình”.':
          'Your journey is empty. Open a destination page and select “Add to journey”.',
        'Đã thêm vào hành trình. Bạn có thể xem trong trang Bắt đầu hành trình.':
          'Added to your journey. View it on the Plan your journey page.',
        'Đăng nhập': 'Sign in',
        'Đăng xuất': 'Sign out',
        'Mở bản đồ': 'Open map',
        'Bản đồ': 'Map',
        'Tour & dịch vụ': 'Tours & services',
        'Điểm đến': 'Destinations',
        'Điểm đến & di sản': 'Destinations & heritage',
        'Lễ hội & sự kiện': 'Festivals & events',
        'Thư viện': 'Library',
        'Khám phá': 'Explore',
        'Chọn ngôn ngữ / Choose language': 'Choose language',
        'Chọn ngôn ngữ': 'Choose language',
        'Mùa tham quan đẹp nhất': 'Best time to visit',
        'GỢI Ý HÀNH TRÌNH': 'TRAVEL INSPIRATION',
        'Điểm đến có gợi ý mùa tham quan': 'Destinations with seasonal tips',
        'Tìm kiếm địa điểm': 'Search destinations',
        'Tìm tên địa điểm, khu vực...': 'Search destinations or areas...',
        'Tất cả loại địa điểm': 'All destination types',
        'Trang trước': 'Previous',
        'Trang sau': 'Next',
        'Khám phá tất cả điểm đến': 'Explore all destinations',
        'Chỉ đường': 'Get directions',
        'Mở trên bản đồ': 'Open in map',
        'Chỉnh sửa nội dung mùa': 'Edit seasonal information',
        'Giới thiệu địa điểm': 'About this destination',
        'Mô tả mùa tham quan': 'Seasonal visit description',
        'Thông tin tham quan': 'Visitor information',
        'Điểm chụp ảnh đẹp': 'Best photo spots',
        'Hoạt động theo mùa': 'Seasonal activities',
        'Lưu ý thời tiết': 'Weather notes',
        'Quản trị nội dung': 'CONTENT MANAGEMENT',
        'Chỉnh sửa mùa tham quan': 'Edit seasonal information',
        'Thời điểm tham quan đẹp nhất': 'Best time to visit',
        'Lưu thay đổi': 'Save changes',
        'Hủy': 'Cancel',
        'Đóng': 'Close',
        'Tìm điểm đến...': 'Search destinations...',
        'Tìm điểm đến': 'Search destinations',
        'Tìm kiếm điểm đến, di sản...': 'Search destinations and heritage...',
        'Xứ Nghệ đang chờ bạn': 'Nghe An is waiting for you',
        '— kết nối di sản, thiên nhiên và con người':
          '— connecting heritage, nature, and people',
        'Đang tải trang': 'Loading page',
        'Đang mở hành trình khám phá...': 'Preparing your journey...',
        'Không gian 360°': '360° experiences',
        'Tư liệu & Hiện vật': 'Archives & artifacts',
        'Thuyết minh số': 'Digital audio guides',
        'Quản lý ảnh nền 360°': 'Manage 360° background',
        'Đánh thức di sản xứ Nghệ': 'Discover the heritage of Nghe An',
        'Chạm từng bước chân số': 'Explore every step digitally',
        'Khám phá bản đồ số': 'Explore the digital map',
        'Thư viện số 360°': '360° digital library',
        'Một miền đất — muôn vàn câu chuyện':
          'One destination — countless stories',
        'Tìm dữ liệu điểm đến, sự kiện và media trên nền tảng.':
          'Find destination, event, and media information on the platform.',
        'Bắt đầu khám phá': 'Start exploring',
        'Lên đường thôi': 'Plan your trip',
        'Bạn muốn khám phá điều gì?': 'What would you like to explore?',
        'Tìm kiếm trong kho dữ liệu du lịch Nghệ An và chọn hành trình phù hợp.':
          'Search Nghe An tourism information and choose a journey that suits you.',
        'Từ khóa tìm kiếm': 'Search keywords',
        'Khám phá xứ Nghệ: Quê Bác, Cửa Lò, Đảo Chè, Pù Mát, súp lươn...':
          'Explore Nghe An: Kim Lien, Cua Lo, tea island, Pu Mat...',
        'Chủ đề khám phá': 'Explore by theme',
        'Chủ đề:': 'Themes:',
        'Cội Nguồn & Di Tích': 'Origins & heritage',
        'Biển Đảo Cửa Lò': 'Cua Lo coast and islands',
        'Non Xanh & Đại Ngàn': 'Mountains and forests',
        'Mỹ Vị & Làng Nghề': 'Local cuisine and crafts',
        'Gợi ý tìm kiếm': 'Search suggestions',
        'Gợi ý:': 'Suggestions:',
        'Biển Cửa Lò': 'Cua Lo Beach',
        'Lễ Hội Làng Sen': 'Sen Village Festival',
        'Miền di sản và trải nghiệm': 'A land of heritage and experiences',
        'Về miền xứ Nghệ': 'Discover Nghe An',
        'Mỗi điểm đến mở ra một câu chuyện':
          'Every destination tells a story',
        'Khám phá dữ liệu': 'Explore the collection',
        'Điểm đến nổi bật': 'Featured destinations',
        'Khám phá theo cách của bạn': 'Explore your way',
        'Các điểm đến được tải trực tiếp từ dữ liệu của nền tảng.':
          'Destinations are loaded directly from the platform database.',
        'Xem tất cả': 'View all',
        'Xem điểm đến trước': 'Previous destinations',
        'Xem thêm điểm đến': 'More destinations',
        'Thiên nhiên': 'Nature',
        'Di sản': 'Heritage',
        'Biển & lễ hội': 'Beaches & festivals',
        'Khám phá điểm đến →': 'Explore destination →',
        'Tìm hiểu di sản →': 'Discover heritage →',
        'Khám phá trải nghiệm →': 'Explore experiences →',
        'Một nền tảng — nhiều trải nghiệm':
          'One platform — many experiences',
        'Khám phá Nghệ An thuận tiện hơn':
          'Explore Nghe An with ease',
        'Bản đồ tương tác': 'Interactive map',
        'Trợ lý du lịch': 'Travel assistant',
        'Hỏi đáp và nhận gợi ý trải nghiệm từ trợ lý du lịch.':
          'Ask questions and get recommendations from the travel assistant.',
        'Khám phá tour, lưu trú và dịch vụ du lịch địa phương.':
          'Explore tours, accommodation, and local services.',
        'Tham quan điểm đến qua không gian ảnh 360°.':
          'Visit destinations through 360° imagery.',
        'Điểm đến trong dữ liệu': 'Destinations in the database',
        'Từ đại ngàn Pù Mát đến sóng biếc Cửa Lò, từ câu ví giặm quê hương đến không gian văn hóa Kim Liên — trải nghiệm trọn vẹn Nghệ An qua bản đồ tương tác, góc nhìn 360° và kho tư liệu số sống động.':
          'From Pu Mat National Park to Cua Lo Beach, and from vi giam folk songs to the Kim Lien cultural site, discover Nghe An through interactive maps, 360° views, and a rich digital archive.',
        'Nền tảng kết nối dữ liệu điểm đến, di sản, sự kiện và tư liệu số để bạn khám phá Nghệ An thuận tiện hơn — từ cảm hứng đầu tiên đến những điểm dừng trên bản đồ.':
          'This platform brings together destination, heritage, event, and digital archive data to help you explore Nghe An, from your first inspiration to each stop on the map.',
        'Rừng, thác và miền Tây': 'Forests, waterfalls, and the western region',
        'Di tích, làng nghề, văn hóa': 'Heritage sites, craft villages, and culture',
        'Biển, ẩm thực và cộng đồng': 'Beaches, cuisine, and local communities',
        'Ảnh, phim và âm thanh': 'Images, video, and audio',
        'Từ nội dung được quản lý đến công cụ khám phá và bản đồ tương tác, mọi hành trình đều bắt đầu từ dữ liệu đáng tin cậy.':
          'From curated content to discovery tools and interactive maps, every journey starts with reliable information.',
        'Tìm địa điểm, xem thông tin và lên lộ trình khám phá Nghệ An.':
          'Find destinations, view details, and plan a route through Nghe An.',
        'Một bản đồ. Nhiều câu chuyện.': 'One map. Many stories.',
        'Chọn địa điểm, xem thông tin và kết nối những điểm dừng bạn muốn ghé thăm.':
          'Choose destinations, view information, and connect the stops you want to visit.',
        'Từ cảm hứng đến điểm dừng': 'From inspiration to your next stop',
        'Ba bước đơn giản để lên kế hoạch khám phá xứ Nghệ.':
          'Three simple steps to plan your Nghe An journey.',
        '1. Tìm cảm hứng': '1. Find inspiration',
        '2. Chọn điểm dừng': '2. Choose your stops',
        '3. Trải nghiệm xứ Nghệ': '3. Experience Nghe An',
        'Tra cứu điểm đến, sự kiện và dịch vụ phù hợp.':
          'Find destinations, events, and services that suit you.',
        'Xem vị trí và thông tin trên bản đồ du lịch.':
          'View locations and details on the tourism map.',
        'Mở thư viện số, tour ảo và câu chuyện địa phương.':
          'Explore the digital library, virtual tours, and local stories.',
        'Sự kiện nổi bật': 'Featured events',
        'Thông tin được lấy từ dữ liệu sự kiện của dự án.':
          'Event information comes from the project database.',
        'Xem lịch sự kiện': 'View event calendar',
        'Khám phá lịch sự kiện văn hóa tại Nghệ An.':
          'Explore cultural events in Nghe An.',
        'Tra cứu sự kiện và trải nghiệm biển.':
          'Find events and seaside experiences.',
        'Khám phá thiên nhiên và văn hóa bản địa.':
          'Discover local nature and culture.',
        'Câu chuyện và hình ảnh Nghệ An': 'Stories and images of Nghe An',
        'Bài viết, phim và tư liệu được kết nối từ thư viện của dự án.':
          'Articles, films, and archives from the project library.',
        'Mở thư viện': 'Open library',
        'Câu chuyện, hình ảnh và tư liệu về vùng đất Nghệ An.':
          'Stories, images, and archives from Nghe An.',
        'Hành trình của riêng bạn': 'Your own journey',
        'Tìm đúng công cụ cho chuyến đi': 'Find the right tools for your trip',
        'Mở nhanh các khu vực chính của cổng du lịch Nghệ An.':
          'Quick access to the main areas of the Nghe An tourism portal.',
        'Tìm địa điểm và xây dựng lộ trình.':
          'Find destinations and build an itinerary.',
        'Tra cứu dịch vụ, lưu trú và trải nghiệm.':
          'Find services, accommodation, and experiences.',
        'Ngắm nhìn các điểm đến từ xa.':
          'Explore destinations remotely.',
        'Mở các công cụ theo quyền tài khoản.':
          'Open tools available to your account.',
        'Nền tảng số kết nối dữ liệu, di sản và trải nghiệm du lịch Nghệ An.':
          'A digital platform connecting data, heritage, and travel experiences in Nghe An.',
        'Góc nhìn trải nghiệm': 'Immersive views',
        'Nền tảng khám phá': 'Explore any time',
        'Thông tin địa điểm': 'Destination information',
        'Chỉnh sửa': 'Edit',
        'Chưa có dữ liệu ảnh': 'No image available',
        'Ảnh địa điểm': 'Destination images',
        'Ảnh trước': 'Previous image',
        'Ảnh tiếp theo': 'Next image',
        'CHẾ ĐỘ QUẢN TRỊ': 'ADMIN MODE',
        'Chỉnh sửa chi tiết địa điểm': 'Edit destination details',
        'Đóng danh sách': 'Close list',
        'NỘI DUNG LIÊN QUAN': 'RELATED CONTENT',
        'Nội dung liên quan': 'Related content',
        'Tiện ích': 'Amenities',
        'Hiện vật': 'Artifacts',
        'Danh nhân': 'Historical figures',
        'Xem ảnh 360°': 'View 360°',
        'DỮ LIỆU NỔI BẬT': 'HIGHLIGHTS',
        'KHÁM PHÁ NỘI DUNG': 'EXPLORE CONTENT',
        'Mục lục nội dung': 'Contents',
        'Đang tải dữ liệu': 'Loading data',
        'Đang tải thông tin...': 'Loading information...',
        'Đang tải địa điểm...': 'Loading destination...',
        'THỜI ĐIỂM THAM QUAN ĐẸP NHẤT': 'BEST TIME TO VISIT',
        'Đang tải dữ liệu nội dung...': 'Loading content...',
        'Chưa có dữ liệu để hiển thị': 'No information to display',
        'ÂM THANH THUYẾT MINH': 'AUDIO GUIDE',
        'Phát âm thanh thuyết minh': 'Play audio guide',
        'Nghe thuyết minh': 'Listen to audio guide',
        'ĐIỂM ĐẾN & DI SẢN': 'DESTINATIONS & HERITAGE',
        'LỄ HỘI & SỰ KIỆN': 'FESTIVALS & EVENTS',
        'Tìm trong danh mục đang mở': 'Search this section',
        'Quản lý ảnh nền': 'Manage background image',
        'Nguồn dữ liệu: PostgreSQL của dự án. Nội dung được lấy từ các bảng và trường song ngữ.':
          'Data source: the project PostgreSQL database. Content is loaded from localized database fields.',
        'Bình luận': 'Comments',
        'Đăng nhập để bình luận hoặc phản hồi.':
          'Sign in to comment or reply.',
        'Viết bình luận': 'Write a comment',
        'Hủy phản hồi': 'Cancel reply',
        'Gửi bình luận': 'Post comment',
        'Mở bản đồ du lịch': 'Open tourism map',
        'Quay lại trang chủ': 'Return to home page',
        'Mở menu': 'Open menu',
        'Đóng menu': 'Close menu',
        'Dữ liệu điểm đến, tọa độ, mô tả và hình ảnh được đọc từ CSDL PostgreSQL của dự án.':
          'Destination details, coordinates, descriptions, and images are loaded from the project database.',
        'Tìm kiếm': 'Search',
        'Lọc': 'Filter',
        'Lưu': 'Save',
        'Xóa': 'Delete',
        'Thêm mới': 'Add new',
        'Tải lên': 'Upload',
        'Tải xuống': 'Download',
        'Không có dữ liệu': 'No data available',
        'Đang tải...': 'Loading...',
        'Đang xử lý...': 'Processing...',
        'Trang': 'Page',
        'Tổng cộng': 'Total',
        'Trạng thái': 'Status',
        'Thao tác': 'Actions',
        'Tên': 'Name',
        'Mô tả': 'Description',
        'Loại': 'Type',
        'Ngày tạo': 'Created',
        'TỔNG QUAN DỮ LIỆU': 'DATA OVERVIEW',
        'Thống kê hệ thống': 'System statistics',
        'Theo dõi dữ liệu điểm đến, thư viện media và người dùng từ cơ sở dữ liệu.':
          'Track destination, media library, and user data from the database.',
        'Làm mới số liệu': 'Refresh statistics',
        'Đang tải số liệu...': 'Loading statistics...',
        'Danh mục thống kê': 'Statistics categories',
        'Tổng quan Nghệ An': 'Nghe An overview',
        'Điểm du lịch': 'Tourist destinations',
        'Các chỉ số tổng quan': 'Overview metrics',
        'Khu vực & điểm đến': 'Areas & destinations',
        'Tệp media': 'Media files',
        'Tài khoản người dùng': 'User accounts',
        'Đăng ký 12 tháng': 'Registrations in 12 months',
        'Người dùng mới': 'New users',
        'Tương tác du lịch toàn tỉnh': 'Province-wide tourism engagement',
        'Lượt thích': 'Likes',
        'Lượt đánh giá': 'Ratings',
        'Điểm đánh giá trung bình': 'Average rating',
        'Toàn hệ thống': 'All activity',
        'Đánh giá đã gửi': 'Ratings submitted',
        'Trên 5 sao': 'Out of 5 stars',
        'Bao gồm phản hồi': 'Includes replies',
        'Lượt tham quan đã ghi nhận': 'Recorded visits',
        'Tổng lượt': 'Total visits',
        'Du khách đã tham quan': 'Visitors',
        'Tài khoản khác nhau': 'Unique accounts',
        'Biểu đồ thống kê': 'Statistics charts',
        'TƯƠNG TÁC DU LỊCH': 'TOURISM ENGAGEMENT',
        'Thích, đánh giá, bình luận và tham quan':
          'Likes, ratings, comments, and visits',
        'Biểu đồ các lượt tương tác du lịch': 'Tourism engagement chart',
        'CHẤT LƯỢNG ĐÁNH GIÁ': 'RATING QUALITY',
        'Phân bố số sao': 'Rating distribution',
        'Biểu đồ phân bố đánh giá theo số sao':
          'Rating distribution by star count',
        'CẤU TRÚC ĐIỂM ĐẾN': 'DESTINATION STRUCTURE',
        'Phân bố theo cấp độ': 'Distribution by level',
        'Đang hoạt động': 'Active',
        'Biểu đồ tròn phân bố điểm đến': 'Destination distribution chart',
        'THƯ VIỆN NỘI DUNG': 'CONTENT LIBRARY',
        'Media theo loại': 'Media by type',
        'Biểu đồ cột số lượng media theo loại':
          'Media counts by type chart',
        'TĂNG TRƯỞNG NGƯỜI DÙNG': 'USER GROWTH',
        'Đăng ký mới theo tháng': 'New registrations by month',
        '12 tháng gần nhất': 'Last 12 months',
        'Biểu đồ đường số người dùng đăng ký theo tháng':
          'Monthly user registrations chart',
        'Biểu đồ được tổng hợp từ dữ liệu thực trong hệ thống; số đăng ký được tính theo thời điểm tạo tài khoản.':
          'Charts use live system data; registrations are counted by account creation date.',
        'PHÂN TÍCH THEO KHU VỰC': 'AREA ANALYSIS',
        'Khu vực và mức độ tương tác': 'Areas and engagement',
        'Số liệu tương tác được cộng từ các điểm du lịch thuộc khu vực.':
          'Engagement totals include tourist destinations within each area.',
        'MỨC ĐỘ QUAN TÂM': 'ENGAGEMENT',
        'Khu vực theo lượt tương tác': 'Areas by engagement',
        'Danh sách khu vực': 'Area list',
        'Tìm khu vực': 'Search areas',
        'Tìm khu vực...': 'Search areas...',
        'Cấp': 'Level',
        'Đánh giá': 'Ratings',
        'Điểm TB': 'Avg. rating',
        'Du khách': 'Visitors',
        'Biểu đồ tương tác theo khu vực': 'Engagement by area chart',
        'PHÂN TÍCH THEO ĐIỂM ĐẾN': 'DESTINATION ANALYSIS',
        'Thống kê từng điểm du lịch': 'Statistics by destination',
        'Trạng thái, lượt thích, đánh giá, bình luận và lượt tham quan theo từng địa điểm.':
          'Status, likes, ratings, comments, and visits for each destination.',
        'ĐIỂM DU LỊCH NỔI BẬT': 'TOP DESTINATIONS',
        'Top điểm đến theo lượt tương tác': 'Top destinations by engagement',
        'Danh sách điểm du lịch': 'Destination list',
        'Tìm điểm du lịch': 'Search destinations',
        'Tìm điểm du lịch...': 'Search destinations...',
        'Biểu đồ tương tác theo điểm du lịch':
          'Engagement by destination chart',
        'PHÂN TÍCH LỄ HỘI': 'FESTIVAL ANALYSIS',
        'Thống kê từng lễ hội': 'Statistics by festival',
        'Mức độ hoạt động và tương tác của các hồ sơ lễ hội trong hệ thống.':
          'Activity and engagement across festival records in the system.',
        'LỄ HỘI NỔI BẬT': 'TOP FESTIVALS',
        'Lượt tương tác theo lễ hội': 'Engagement by festival',
        'Tìm lễ hội': 'Search festivals',
        'Tìm lễ hội...': 'Search festivals...',
        'Biểu đồ tương tác theo lễ hội': 'Engagement by festival chart',
        'PHÂN TÍCH MÙA THAM QUAN': 'BEST TIME TO VISIT ANALYSIS',
        'Điểm đến theo mùa tham quan': 'Destinations by best time to visit',
        'Thống kê các điểm đến đã có gợi ý thời điểm tham quan và tương tác tương ứng.':
          'Statistics for destinations with best-time-to-visit guidance and related engagement.',
        'GỢI Ý ĐƯỢC QUAN TÂM': 'POPULAR GUIDANCE',
        'Điểm đến theo lượt tương tác': 'Destinations by engagement',
        'Danh sách gợi ý mùa tham quan': 'Best-time-to-visit guidance list',
        'Tìm mùa tham quan': 'Search best-time guidance',
        'Tìm địa điểm hoặc mùa...': 'Search destinations or seasons...',
        'Thời điểm đẹp nhất': 'Best time to visit',
        'Mô tả mùa': 'Season description',
        'Điểm chụp ảnh': 'Photo spots',
        'Biểu đồ tương tác với điểm đến theo mùa':
          'Seasonal destination engagement chart',
        'HOẠT ĐỘNG TÀI KHOẢN': 'ACCOUNT ACTIVITY',
        'Tương tác của từng tài khoản': 'Engagement by account',
        'Thống kê lượt thích, đánh giá, ghim, bình luận và lượt tham quan đã ghi nhận.':
          'Statistics for likes, ratings, pins, comments, and recorded visits.',
        'TÀI KHOẢN TÍCH CỰC': 'MOST ACTIVE ACCOUNTS',
        'Top tài khoản theo số tương tác': 'Top accounts by engagement',
        'Danh sách tài khoản': 'Account list',
        'Tìm tài khoản': 'Search accounts',
        'Tìm tài khoản...': 'Search accounts...',
        'Ghim': 'Pins',
        'Điểm đã đi': 'Destinations visited',
        'Tổng tương tác': 'Total engagement',
        'Biểu đồ tương tác theo tài khoản': 'Engagement by account chart',
        'Khu nhỏ': 'Sub-area',
        'Không hoạt động': 'Inactive',
        'Chưa có tên': 'Unnamed',
        'Chưa có dữ liệu tương tác': 'No engagement data available',
        'Chưa có dữ liệu điểm đến': 'No destination data available',
        'Chưa tìm thấy dữ liệu phù hợp.': 'No matching data found.',
        'Chưa có dữ liệu.': 'No data available.',
        'Du khách khác nhau': 'Unique visitors',
        'điểm hoạt động': 'active places',
        'đang hoạt động': 'active',
        'Hình ảnh': 'Images',
        'Video': 'Video',
        'Âm thanh': 'Audio',
        'Khác': 'Other',
        'sao': 'stars',
        'Số liệu đã được cập nhật từ cơ sở dữ liệu.':
          'Statistics have been updated from the database.',
        'Không thể tải số liệu thống kê.': 'Unable to load statistics.',
        'Không thể tải dữ liệu': 'Unable to load data',
        'Vui lòng thử lại.': 'Please try again.',
      },
    },
    lo: {
      keys: {
        'admin.title-prefix': 'ການຈັດການ',
        'admin.title-accent': 'ລະບົບ',
        'nav.services': 'ທົວ ແລະ ບໍລິການ',
        'nav.destinations': 'ຈຸດໝາຍປາຍທາງ',
        'nav.events': 'ງານບຸນ',
        'nav.library': 'ຄັງຂໍ້ມູນ',
        'nav.open-map': 'ເປີດແຜນທີ່',
        'nav.explore': 'ສຳຫຼວດ',
        'account.sign-in': 'ເຂົ້າລະບົບ',
        'account.sign-out': 'ອອກຈາກລະບົບ',
        'account.edit': 'ແກ້ໄຂບັນຊີ',
        'account.language': 'ພາສາ',
        'account.open-menu': 'ເປີດເມນູບັນຊີ',
        'account.choose-language': 'ເລືອກພາສາ',
        'profile.eyebrow': 'ບັນຊີຂອງຂ້ອຍ',
        'profile.title': 'ແກ້ໄຂບັນຊີ',
        'profile.description':
          'ອັບເດດຂໍ້ມູນສ່ວນຕົວ ແລະ ຮູບໂປຣໄຟລ໌. ລະຫັດຜ່ານຈະປ່ຽນເມື່ອທ່ານປ້ອນລະຫັດໃໝ່ເທົ່ານັ້ນ.',
        'profile.avatar': 'ຮູບໂປຣໄຟລ໌',
        'profile.avatar-help': 'JPEG, PNG ຫຼື WebP; ສູງສຸດ 5 MB.',
        'profile.display-name': 'ຊື່ສະແດງ',
        'profile.full-name': 'ຊື່ເຕັມ',
        'profile.email': 'ອີເມວ',
        'profile.phone': 'ເບີໂທລະສັບ',
        'profile.nationality': 'ສັນຊາດ',
        'profile.password-title': 'ປ່ຽນລະຫັດຜ່ານ (ບໍ່ບັງຄັບ)',
        'profile.password-help': 'ປ່ອຍຫວ່າງຖ້າບໍ່ຕ້ອງການປ່ຽນລະຫັດຜ່ານ.',
        'profile.current-password': 'ລະຫັດຜ່ານປັດຈຸບັນ',
        'profile.new-password': 'ລະຫັດຜ່ານໃໝ່',
        'profile.close': 'ປິດໜ້ານີ້',
        'profile.cancel': 'ຍົກເລີກ',
        'profile.save': 'ບັນທຶກການປ່ຽນແປງ',
        'map.title': 'ການທ່ອງທ່ຽວແຂວງເງະອານ — ແຜນທີ່',
        'map.province-view': 'ທົ່ວແຂວງເງະອານ',
        'map.database-label': 'ຂໍ້ມູນຈາກຖານຂໍ້ມູນໂຄງການ',
        'map.panel-title': 'ສຳຫຼວດແຂວງເງະອານ',
        'map.description':
          'ສຳຫຼວດຈຸດໝາຍ, ພິກັດ, ຄຳອະທິບາຍ ແລະ ຮູບພາບຈາກຖານຂໍ້ມູນໂຄງການ.',
        'map.filter-label': 'ກັ່ນຕອງຕາມໝວດໝູ່',
        'map.filter-all': 'ຂໍ້ມູນທັງໝົດ',
        'map.filter-destinations': 'ຈຸດໝາຍ ແລະ ມໍລະດົກ',
        'map.filter-events': 'ງານບຸນ ແລະ ກິດຈະກຳ',
        'map.itinerary': 'ແຜນການເດີນທາງ',
        'map.manual-route': '🧭 ເລືອກຈຸດແວະ',
        'map.suggested-route': '✨ ເສັ້ນທາງແນະນຳ',
        'map.itinerary-empty':
          'ເລືອກ “ເພີ່ມໃສ່ແຜນການ” ເພື່ອເພີ່ມຈຸດແວະໄດ້ສູງສຸດ 10 ຈຸດ.',
        'map.route-hint':
          'ຄຳແນະນຳອ້າງອີງຈາກຈຸດໝາຍທີ່ມີພິກັດໃນຖານຂໍ້ມູນ.',
        'map.driving': 'ລົດໃຫຍ່ / ລົດຈັກ · ທາງລົດ',
        'map.walking': 'ຍ່າງ · ທາງຍ່າງ',
        'map.clear-route': 'ລຶບແຜນການ',
        'map.draw-route': 'ສະແດງເສັ້ນທາງໃນແຜນທີ່',
        'map.optimize-route': 'ຈັດລຳດັບໃໝ່',
        'map.save-route': '💾 ບັນທຶກແຜນການ',
        'map.hide-route': 'ເຊື່ອງເສັ້ນທາງ',
        'map.legend': 'ຄຳອະທິບາຍສັນຍາລັກແຜນທີ່',
        'map.place-list-label': 'ຈຸດໝາຍໃນຖານຂໍ້ມູນ',
        'map.zoom-hint': 'ເລືອກຈຸດໝາຍເພື່ອເບິ່ງຂໍ້ມູນ ແລະ ທີ່ຕັ້ງ.',
        'map.tip':
          'ຂໍ້ມູນແຜນທີ່ © OpenStreetMap · ລາກເພື່ອເລື່ອນ ແລະ ເລື່ອນລໍ້ເພື່ອຊູມ',
        'map.layers': 'ຊັ້ນແຜນທີ່',
        'detail.quick-facts': 'ຂໍ້ມູນໂດຍຫຍໍ້',
        'detail.introduction': 'ແນະນຳ',
        'detail.history': 'ປະຫວັດ ແລະ ຄຸນຄ່າ',
        'detail.video': 'ວິດີໂອ',
        'detail.audio': 'ສຽງບັນຍາຍ',
        'explore.breadcrumb': 'ຈຸດໝາຍປາຍທາງ',
        'explore.eyebrow': 'ຈຸດໝາຍ ແລະ ມໍລະດົກ',
        'explore.festival-breadcrumb': 'ງານບຸນ',
        'explore.festival-eyebrow': 'ງານບຸນ ແລະ ກິດຈະກຳ',
        'explore.festival-title': 'ງານບຸນ ແລະ ກິດຈະກຳ',
        'explore.festival-description':
          'ງານບຸນປະເພນີ ແລະ ກິດຈະກຳດ້ານວັດທະນະທຳ, ກິລາ ແລະ ການທ່ອງທ່ຽວຂອງແຂວງເງະອານ.',
        'explore.page-title': 'ຈຸດໝາຍ ແລະ ມໍລະດົກ | ທ່ອງທ່ຽວແຂວງເງະອານ',
        'explore.festival-page-title': 'ງານບຸນ ແລະ ກິດຈະກຳ | ທ່ອງທ່ຽວແຂວງເງະອານ',
        'explore.title': 'ຈຸດໝາຍ ແລະ ມໍລະດົກ',
        'explore.description':
          'ສຳຫຼວດຈຸດໝາຍ ແລະ ສະຖານທີ່ມໍລະດົກຈາກຖານຂໍ້ມູນໂຄງການ.',
        'explore.search-placeholder': 'ຄົ້ນຫາຈຸດໝາຍ...',
        'functions.eyebrow': 'ຄັງຟັງຊັນ',
        'functions.title': 'ຟັງຊັນ',
      },
      text: {
        'Trang chủ': 'ໜ້າຫຼັກ',
        'Mùa tham quan': 'ລະດູການທ່ອງທ່ຽວ',
        'Bắt đầu hành trình': 'ເລີ່ມວາງແຜນການເດີນທາງ',
        'Các chức năng': 'ຟັງຊັນ',
        'Quản trị hệ thống': 'ຈັດການລະບົບ',
        'Thống kê': 'ສະຖິຕິ',
        'Bảng CSDL': 'ຖານຂໍ້ມູນ',
        'Điều hướng chính': 'ເມນູນຳທາງຫຼັກ',
        'Du lịch Nghệ An | Khám phá xứ Nghệ':
          'ທ່ອງທ່ຽວແຂວງເງະອານ | ສຳຫຼວດເງະອານ',
        'Thông tin địa điểm | Du lịch Nghệ An':
          'ຂໍ້ມູນຈຸດໝາຍ | ທ່ອງທ່ຽວແຂວງເງະອານ',
        'Đăng nhập | Du lịch Nghệ An':
          'ເຂົ້າລະບົບ | ທ່ອງທ່ຽວແຂວງເງະອານ',
        'Tạo tài khoản | Du lịch Nghệ An':
          'ສ້າງບັນຊີ | ທ່ອງທ່ຽວແຂວງເງະອານ',
        'Du lịch Nghệ An - Trang chủ':
          'ທ່ອງທ່ຽວແຂວງເງະອານ - ໜ້າຫຼັກ',
        'Mở Web App Du lịch Nghệ An':
          'ເປີດເວັບແອັບທ່ອງທ່ຽວແຂວງເງະອານ',
        'Đăng nhập': 'ເຂົ້າລະບົບ',
        'Đăng xuất': 'ອອກຈາກລະບົບ',
        'Mở bản đồ': 'ເປີດແຜນທີ່',
        'Bản đồ': 'ແຜນທີ່',
        'Tour & dịch vụ': 'ທົວ ແລະ ບໍລິການ',
        'Điểm đến': 'ຈຸດໝາຍປາຍທາງ',
        'Điểm đến & di sản': 'ຈຸດໝາຍ ແລະ ມໍລະດົກ',
        'Lễ hội & sự kiện': 'ງານບຸນ ແລະ ກິດຈະກຳ',
        'Thư viện': 'ຄັງຂໍ້ມູນ',
        'Khám phá': 'ສຳຫຼວດ',
        'Chọn ngôn ngữ / Choose language': 'ເລືອກພາສາ',
        'Chọn ngôn ngữ': 'ເລືອກພາສາ',
        'Mùa tham quan đẹp nhất': 'ລະດູທ່ຽວທີ່ເໝາະສົມ',
        'GỢI Ý HÀNH TRÌNH': 'ແນະນຳການເດີນທາງ',
        'Điểm đến có gợi ý mùa tham quan': 'ຈຸດໝາຍພ້ອມຄຳແນະນຳລະດູທ່ຽວ',
        'Tìm kiếm địa điểm': 'ຄົ້ນຫາຈຸດໝາຍ',
        'Tìm tên địa điểm, khu vực...': 'ຄົ້ນຫາຊື່ຈຸດໝາຍ ຫຼື ພື້ນທີ່...',
        'Tất cả loại địa điểm': 'ຈຸດໝາຍທຸກປະເພດ',
        'Trang trước': 'ກ່ອນໜ້າ',
        'Trang sau': 'ຖັດໄປ',
        'Khám phá tất cả điểm đến': 'ສຳຫຼວດຈຸດໝາຍທັງໝົດ',
        'Chỉ đường': 'ນຳທາງ',
        'Mở trên bản đồ': 'ເປີດໃນແຜນທີ່',
        'Chỉnh sửa nội dung mùa': 'ແກ້ໄຂຂໍ້ມູນລະດູທ່ຽວ',
        'Giới thiệu địa điểm': 'ກ່ຽວກັບຈຸດໝາຍນີ້',
        'Mô tả mùa tham quan': 'ລາຍລະອຽດລະດູທ່ຽວ',
        'Thông tin tham quan': 'ຂໍ້ມູນການຢ້ຽມຊົມ',
        'Điểm chụp ảnh đẹp': 'ຈຸດຖ່າຍຮູບງາມ',
        'Hoạt động theo mùa': 'ກິດຈະກຳຕາມລະດູການ',
        'Lưu ý thời tiết': 'ຂໍ້ຄວນລະວັງດ້ານອາກາດ',
        'Lưu thay đổi': 'ບັນທຶກການປ່ຽນແປງ',
        'Hủy': 'ຍົກເລີກ',
        'Đóng': 'ປິດ',
        'Tìm điểm đến...': 'ຄົ້ນຫາຈຸດໝາຍ...',
        'Tìm điểm đến': 'ຄົ້ນຫາຈຸດໝາຍ',
        'Tìm kiếm điểm đến, di sản...': 'ຄົ້ນຫາຈຸດໝາຍ ແລະ ມໍລະດົກ...',
        'Xứ Nghệ đang chờ bạn': 'ແຂວງເງະອານກຳລັງລໍຖ້າທ່ານ',
        'Đang tải trang': 'ກຳລັງໂຫຼດໜ້າ',
        'Đang mở hành trình khám phá...': 'ກຳລັງກຽມການເດີນທາງ...',
        'Không gian 360°': 'ປະສົບການ 360°',
        'Tư liệu & Hiện vật': 'ເອກະສານ ແລະ ວັດຖຸຈັດສະແດງ',
        'Thuyết minh số': 'ສຽງບັນຍາຍດິຈິຕອນ',
        'Quản lý ảnh nền 360°': 'ຈັດການພາບພື້ນຫຼັງ 360°',
        'Đánh thức di sản xứ Nghệ': 'ຄົ້ນພົບມໍລະດົກແຂວງເງະອານ',
        'Chạm từng bước chân số': 'ສຳຫຼວດທຸກບາດກ້າວຜ່ານດິຈິຕອນ',
        'Khám phá bản đồ số': 'ສຳຫຼວດແຜນທີ່ດິຈິຕອນ',
        'Thư viện số 360°': 'ຄັງຂໍ້ມູນດິຈິຕອນ 360°',
        'Một miền đất — muôn vàn câu chuyện': 'ໜຶ່ງດິນແດນ — ຫຼາຍເລື່ອງລາວ',
        'Bắt đầu khám phá': 'ເລີ່ມສຳຫຼວດ',
        'Lên đường thôi': 'ວາງແຜນການເດີນທາງ',
        'Bạn muốn khám phá điều gì?': 'ທ່ານຢາກສຳຫຼວດຫຍັງ?',
        'Từ khóa tìm kiếm': 'ຄຳຄົ້ນຫາ',
        'Chủ đề khám phá': 'ຫົວຂໍ້ການສຳຫຼວດ',
        'Chủ đề:': 'ຫົວຂໍ້:',
        'Cội Nguồn & Di Tích': 'ຮາກເຫງົ້າ ແລະ ສະຖານທີ່ປະຫວັດສາດ',
        'Biển Đảo Cửa Lò': 'ທະເລ ແລະ ເກາະເກືອກລໍ່',
        'Non Xanh & Đại Ngàn': 'ພູຂຽວ ແລະ ປ່າໃຫຍ່',
        'Mỹ Vị & Làng Nghề': 'ອາຫານແຊບ ແລະ ບ້ານຫັດຖະກຳ',
        'Gợi ý tìm kiếm': 'ຄຳຄົ້ນຫາແນະນຳ',
        'Gợi ý:': 'ແນະນຳ:',
        'Biển Cửa Lò': 'ຫາດເກືອກລໍ່',
        'Lễ Hội Làng Sen': 'ງານບຸນບ້ານແຊນ',
        'Miền di sản và trải nghiệm': 'ດິນແດນແຫ່ງມໍລະດົກ ແລະ ປະສົບການ',
        'Về miền xứ Nghệ': 'ຮູ້ຈັກແຂວງເງະອານ',
        'Mỗi điểm đến mở ra một câu chuyện': 'ທຸກຈຸດໝາຍມີເລື່ອງລາວ',
        'Khám phá dữ liệu': 'ສຳຫຼວດຂໍ້ມູນ',
        'Điểm đến nổi bật': 'ຈຸດໝາຍເດັ່ນ',
        'Khám phá theo cách của bạn': 'ສຳຫຼວດໃນແບບຂອງທ່ານ',
        'Xem tất cả': 'ເບິ່ງທັງໝົດ',
        'Xem điểm đến trước': 'ເບິ່ງຈຸດໝາຍກ່ອນໜ້າ',
        'Xem thêm điểm đến': 'ເບິ່ງຈຸດໝາຍເພີ່ມ',
        'Thiên nhiên': 'ທຳມະຊາດ',
        'Di sản': 'ມໍລະດົກ',
        'Biển & lễ hội': 'ທະເລ ແລະ ງານບຸນ',
        'Khám phá điểm đến →': 'ສຳຫຼວດຈຸດໝາຍ →',
        'Tìm hiểu di sản →': 'ຮຽນຮູ້ມໍລະດົກ →',
        'Khám phá trải nghiệm →': 'ສຳຫຼວດປະສົບການ →',
        'Một nền tảng — nhiều trải nghiệm': 'ໜຶ່ງແພລດຟອມ — ຫຼາຍປະສົບການ',
        'Khám phá Nghệ An thuận tiện hơn': 'ສຳຫຼວດແຂວງເງະອານໄດ້ສະດວກຂຶ້ນ',
        'Bản đồ tương tác': 'ແຜນທີ່ແບບໂຕ້ຕອບ',
        'Trợ lý du lịch': 'ຜູ້ຊ່ວຍການທ່ອງທ່ຽວ',
        'Hỏi đáp và nhận gợi ý trải nghiệm từ trợ lý du lịch.':
          'ສອບຖາມ ແລະ ຮັບຄຳແນະນຳປະສົບການຈາກຜູ້ຊ່ວຍການທ່ອງທ່ຽວ.',
        'Điểm đến trong dữ liệu': 'ຈຸດໝາຍໃນຖານຂໍ້ມູນ',
        'Từ đại ngàn Pù Mát đến sóng biếc Cửa Lò, từ câu ví giặm quê hương đến không gian văn hóa Kim Liên — trải nghiệm trọn vẹn Nghệ An qua bản đồ tương tác, góc nhìn 360° và kho tư liệu số sống động.':
          'ຈາກອຸທະຍານປູມາດເຖິງຫາດເກືອກລໍ່ ແລະ ຈາກເພງພື້ນບ້ານວີຢຳຈຳເຖິງແຫຼ່ງວັດທະນະທຳກິມລຽນ, ສຳຜັດກັບແຂວງເງະອານຜ່ານແຜນທີ່ໂຕ້ຕອບ, ພາບ 360° ແລະ ຄັງຂໍ້ມູນດິຈິຕອນ.',
        'Tìm kiếm trong kho dữ liệu du lịch Nghệ An và chọn hành trình phù hợp.':
          'ຄົ້ນຫາຂໍ້ມູນທ່ອງທ່ຽວແຂວງເງະອານ ແລະ ເລືອກການເດີນທາງທີ່ເໝາະສົມ.',
        'Nền tảng kết nối dữ liệu điểm đến, di sản, sự kiện và tư liệu số để bạn khám phá Nghệ An thuận tiện hơn — từ cảm hứng đầu tiên đến những điểm dừng trên bản đồ.':
          'ແພລດຟອມນີ້ເຊື່ອມໂຍງຂໍ້ມູນຈຸດໝາຍ, ມໍລະດົກ, ກິດຈະກຳ ແລະ ເອກະສານດິຈິຕອນ ເພື່ອໃຫ້ທ່ານສຳຫຼວດແຂວງເງະອານໄດ້ສະດວກຂຶ້ນ.',
        'Rừng, thác và miền Tây': 'ປ່າໄມ້, ນ້ຳຕົກ ແລະ ເຂດຕາເວັນຕົກ',
        'Di tích, làng nghề, văn hóa': 'ສະຖານທີ່ປະຫວັດສາດ, ບ້ານຫັດຖະກຳ ແລະ ວັດທະນະທຳ',
        'Biển, ẩm thực và cộng đồng': 'ທະເລ, ອາຫານ ແລະ ຊຸມຊົນ',
        'Ảnh, phim và âm thanh': 'ຮູບພາບ, ວິດີໂອ ແລະ ສຽງ',
        'Từ nội dung được quản lý đến công cụ khám phá và bản đồ tương tác, mọi hành trình đều bắt đầu từ dữ liệu đáng tin cậy.':
          'ຈາກເນື້ອຫາທີ່ຈັດການໄວ້ຈົນເຖິງເຄື່ອງມືສຳຫຼວດ ແລະ ແຜນທີ່ໂຕ້ຕອບ, ທຸກການເດີນທາງເລີ່ມຈາກຂໍ້ມູນທີ່ເຊື່ອຖືໄດ້.',
        'Tìm địa điểm, xem thông tin và lên lộ trình khám phá Nghệ An.':
          'ຄົ້ນຫາຈຸດໝາຍ, ເບິ່ງຂໍ້ມູນ ແລະ ວາງເສັ້ນທາງສຳຫຼວດແຂວງເງະອານ.',
        'Một bản đồ. Nhiều câu chuyện.': 'ໜຶ່ງແຜນທີ່. ຫຼາຍເລື່ອງລາວ.',
        'Chọn địa điểm, xem thông tin và kết nối những điểm dừng bạn muốn ghé thăm.':
          'ເລືອກຈຸດໝາຍ, ເບິ່ງຂໍ້ມູນ ແລະ ເຊື່ອມຕໍ່ຈຸດແວະທີ່ທ່ານຢາກໄປ.',
        'Từ cảm hứng đến điểm dừng': 'ຈາກແຮງບັນດານໃຈເຖິງຈຸດແວະ',
        'Ba bước đơn giản để lên kế hoạch khám phá xứ Nghệ.':
          'ສາມຂັ້ນຕອນງ່າຍໆເພື່ອວາງແຜນສຳຫຼວດແຂວງເງະອານ.',
        '1. Tìm cảm hứng': '1. ຊອກຫາແຮງບັນດານໃຈ',
        '2. Chọn điểm dừng': '2. ເລືອກຈຸດແວະ',
        '3. Trải nghiệm xứ Nghệ': '3. ສຳຜັດປະສົບການແຂວງເງະອານ',
        'Tra cứu điểm đến, sự kiện và dịch vụ phù hợp.':
          'ຄົ້ນຫາຈຸດໝາຍ, ກິດຈະກຳ ແລະ ບໍລິການທີ່ເໝາະສົມ.',
        'Xem vị trí và thông tin trên bản đồ du lịch.':
          'ເບິ່ງທີ່ຕັ້ງ ແລະ ຂໍ້ມູນໃນແຜນທີ່ທ່ອງທ່ຽວ.',
        'Mở thư viện số, tour ảo và câu chuyện địa phương.':
          'ເປີດຄັງຂໍ້ມູນດິຈິຕອນ, ທົວສະເໝືອນ ແລະ ເລື່ອງລາວທ້ອງຖິ່ນ.',
        'Sự kiện nổi bật': 'ກິດຈະກຳເດັ່ນ',
        'Thông tin được lấy từ dữ liệu sự kiện của dự án.':
          'ຂໍ້ມູນມາຈາກຖານຂໍ້ມູນກິດຈະກຳຂອງໂຄງການ.',
        'Xem lịch sự kiện': 'ເບິ່ງປະຕິທິນກິດຈະກຳ',
        'Khám phá lịch sự kiện văn hóa tại Nghệ An.':
          'ສຳຫຼວດປະຕິທິນກິດຈະກຳວັດທະນະທຳໃນແຂວງເງະອານ.',
        'Tra cứu sự kiện và trải nghiệm biển.': 'ຄົ້ນຫາກິດຈະກຳ ແລະ ປະສົບການທະເລ.',
        'Khám phá thiên nhiên và văn hóa bản địa.': 'ສຳຫຼວດທຳມະຊາດ ແລະ ວັດທະນະທຳທ້ອງຖິ່ນ.',
        'Câu chuyện và hình ảnh Nghệ An': 'ເລື່ອງລາວ ແລະ ຮູບພາບແຂວງເງະອານ',
        'Bài viết, phim và tư liệu được kết nối từ thư viện của dự án.':
          'ບົດຄວາມ, ຮູບເງົາ ແລະ ເອກະສານຈາກຄັງຂໍ້ມູນຂອງໂຄງການ.',
        'Mở thư viện': 'ເປີດຄັງຂໍ້ມູນ',
        'Hành trình của riêng bạn': 'ການເດີນທາງຂອງທ່ານ',
        'Tìm đúng công cụ cho chuyến đi': 'ເລືອກເຄື່ອງມືໃຫ້ເໝາະກັບການເດີນທາງ',
        'Mở nhanh các khu vực chính của cổng du lịch Nghệ An.':
          'ເຂົ້າເຖິງສ່ວນຫຼັກຂອງປະຕູທ່ອງທ່ຽວແຂວງເງະອານໄດ້ຢ່າງໄວ.',
        'Tìm địa điểm và xây dựng lộ trình.': 'ຄົ້ນຫາຈຸດໝາຍ ແລະ ສ້າງແຜນການເດີນທາງ.',
        'Tra cứu dịch vụ, lưu trú và trải nghiệm.': 'ຄົ້ນຫາບໍລິການ, ທີ່ພັກ ແລະ ປະສົບການ.',
        'Ngắm nhìn các điểm đến từ xa.': 'ຊົມຈຸດໝາຍຈາກທາງໄກ.',
        'Mở các công cụ theo quyền tài khoản.': 'ເປີດເຄື່ອງມືຕາມສິດຂອງບັນຊີ.',
        'Nền tảng số kết nối dữ liệu, di sản và trải nghiệm du lịch Nghệ An.':
          'ແພລດຟອມດິຈິຕອນທີ່ເຊື່ອມໂຍງຂໍ້ມູນ, ມໍລະດົກ ແລະ ປະສົບການທ່ອງທ່ຽວແຂວງເງະອານ.',
        'Góc nhìn trải nghiệm': 'ມຸມມອງປະສົບການ',
        'Nền tảng khám phá': 'ແພລດຟອມສຳຫຼວດ',
        'Thông tin địa điểm': 'ຂໍ້ມູນຈຸດໝາຍ',
        'Chỉnh sửa': 'ແກ້ໄຂ',
        'Chưa có dữ liệu ảnh': 'ຍັງບໍ່ມີຮູບພາບ',
        'Ảnh địa điểm': 'ຮູບພາບຈຸດໝາຍ',
        'Ảnh trước': 'ຮູບກ່ອນໜ້າ',
        'Ảnh tiếp theo': 'ຮູບຖັດໄປ',
        'CHẾ ĐỘ QUẢN TRỊ': 'ໂໝດຜູ້ດູແລ',
        'Chỉnh sửa chi tiết địa điểm': 'ແກ້ໄຂລາຍລະອຽດຈຸດໝາຍ',
        'Đóng danh sách': 'ປິດລາຍການ',
        'NỘI DUNG LIÊN QUAN': 'ເນື້ອຫາທີ່ກ່ຽວຂ້ອງ',
        'Nội dung liên quan': 'ເນື້ອຫາທີ່ກ່ຽວຂ້ອງ',
        'Tiện ích': 'ສິ່ງອຳນວຍຄວາມສະດວກ',
        'Hiện vật': 'ວັດຖຸຈັດສະແດງ',
        'Danh nhân': 'ບຸກຄົນສຳຄັນ',
        'Xem ảnh 360°': 'ເບິ່ງພາບ 360°',
        'DỮ LIỆU NỔI BẬT': 'ຂໍ້ມູນເດັ່ນ',
        'KHÁM PHÁ NỘI DUNG': 'ສຳຫຼວດເນື້ອຫາ',
        'Mục lục nội dung': 'ສາລະບານເນື້ອຫາ',
        'Đang tải dữ liệu': 'ກຳລັງໂຫຼດຂໍ້ມູນ',
        'Đang tải thông tin...': 'ກຳລັງໂຫຼດຂໍ້ມູນ...',
        'Đang tải địa điểm...': 'ກຳລັງໂຫຼດຈຸດໝາຍ...',
        'THỜI ĐIỂM THAM QUAN ĐẸP NHẤT': 'ເວລາທີ່ເໝາະສົມທີ່ສຸດ',
        'Đang tải dữ liệu nội dung...': 'ກຳລັງໂຫຼດເນື້ອຫາ...',
        'Chưa có dữ liệu để hiển thị': 'ບໍ່ມີຂໍ້ມູນສຳລັບສະແດງ',
        'ÂM THANH THUYẾT MINH': 'ສຽງບັນຍາຍ',
        'Phát âm thanh thuyết minh': 'ເປີດສຽງບັນຍາຍ',
        'Nghe thuyết minh': 'ຟັງສຽງບັນຍາຍ',
        'ĐIỂM ĐẾN & DI SẢN': 'ຈຸດໝາຍ ແລະ ມໍລະດົກ',
        'LỄ HỘI & SỰ KIỆN': 'ງານບຸນ ແລະ ກິດຈະກຳ',
        'Tìm trong danh mục đang mở': 'ຄົ້ນຫາໃນໝວດທີ່ເປີດ',
        'Quản lý ảnh nền': 'ຈັດການພາບພື້ນຫຼັງ',
        'Bình luận': 'ຄຳເຫັນ',
        'Đăng nhập để bình luận hoặc phản hồi.': 'ເຂົ້າລະບົບເພື່ອຂຽນ ຫຼື ຕອບຄຳເຫັນ.',
        'Viết bình luận': 'ຂຽນຄຳເຫັນ',
        'Hủy phản hồi': 'ຍົກເລີກການຕອບ',
        'Gửi bình luận': 'ສົ່ງຄຳເຫັນ',
        'Mở bản đồ du lịch': 'ເປີດແຜນທີ່ທ່ອງທ່ຽວ',
        'Quay lại trang chủ': 'ກັບໄປໜ້າຫຼັກ',
        'Mở menu': 'ເປີດເມນູ',
        'Đóng menu': 'ປິດເມນູ',
        'Đang tải...': 'ກຳລັງໂຫຼດ...',
        'Đang xử lý...': 'ກຳລັງປະມວນຜົນ...',
        'Không có dữ liệu': 'ບໍ່ມີຂໍ້ມູນ',
        'Trang': 'ໜ້າ',
        'Tổng cộng': 'ທັງໝົດ',
        'Trạng thái': 'ສະຖານະ',
        'Thao tác': 'ການດຳເນີນການ',
        'Tên': 'ຊື່',
        'Mô tả': 'ຄຳອະທິບາຍ',
        'Loại': 'ປະເພດ',
        'Ngày tạo': 'ວັນທີສ້າງ',
        'Quản lý dữ liệu du lịch và tài khoản người dùng trên nền tảng Du lịch Nghệ An.':
          'ຈັດການຂໍ້ມູນທ່ອງທ່ຽວ ແລະ ບັນຊີຜູ້ໃຊ້ໃນແພລດຟອມທ່ອງທ່ຽວແຂວງເງະອານ.',
        'Quản trị hệ thống | Du lịch Nghệ An':
          'ຈັດການລະບົບ | ທ່ອງທ່ຽວແຂວງເງະອານ',
        'Mùa tham quan | Du lịch Nghệ An':
          'ລະດູທ່ຽວ | ທ່ອງທ່ຽວແຂວງເງະອານ',
        'Thời điểm tham quan | Du lịch Nghệ An':
          'ເວລາທ່ຽວ | ທ່ອງທ່ຽວແຂວງເງະອານ',
        'Quản lý hệ thống': 'ຈັດການລະບົບ',
        'Danh mục quản trị': 'ໝວດໝູ່ການຈັດການ',
        'Chọn một danh mục để xem và cập nhật dữ liệu.':
          'ເລືອກໝວດໝູ່ເພື່ອເບິ່ງ ແລະ ປັບປຸງຂໍ້ມູນ.',
        'Người dùng': 'ຜູ້ໃຊ້',
        'Cơ sở dữ liệu': 'ຖານຂໍ້ມູນ',
        'Quản lý khu du lịch': 'ຈັດການຈຸດໝາຍທ່ອງທ່ຽວ',
        'Quản lý điểm đến': 'ຈັດການຈຸດໝາຍ',
        'Quản lý lễ hội': 'ຈັດການງານບຸນ',
        'Quản lý media': 'ຈັດການສື່',
        'Quản lý cẩm nang': 'ຈັດການຄູ່ມື',
        'TRUNG TÂM QUẢN TRỊ': 'ສູນບໍລິຫານ',
        'Quản trị tập trung': 'ການຈັດການແບບລວມສູນ',
        'Dữ liệu du lịch · Người dùng': 'ຂໍ້ມູນທ່ອງທ່ຽວ · ຜູ້ໃຊ້',
        'Nội dung có kiểm soát': 'ເນື້ອຫາມີການຄວບຄຸມ',
        'Cập nhật theo phân cấp rõ ràng': 'ອັບເດດຕາມລຳດັບສິດທີ່ຊັດເຈນ',
        'Tổng quan quản trị': 'ພາບລວມການຈັດການ',
        'Tài khoản': 'ບັນຊີ',
        'Quản lý người dùng': 'ຈັດການຜູ້ໃຊ້',
        'Xem thống kê': 'ເບິ່ງສະຖິຕິ',
        'QUẢN LÝ NỘI DUNG': 'ຈັດການເນື້ອຫາ',
        'TÀI KHOẢN & PHÂN QUYỀN': 'ບັນຊີ ແລະ ສິດການໃຊ້ງານ',
        'DỮ LIỆU DU LỊCH': 'ຂໍ້ມູນການທ່ອງທ່ຽວ',
        'Thêm khu du lịch': 'ເພີ່ມຈຸດໝາຍທ່ອງທ່ຽວ',
        '+ Thêm khu du lịch': '+ ເພີ່ມຈຸດໝາຍທ່ອງທ່ຽວ',
        'Mẫu Excel chuẩn': 'ແມ່ແບບ Excel',
        'Xuất Excel': 'ສົ່ງອອກ Excel',
        'Nhập bằng Excel': 'ນຳເຂົ້າດ້ວຍ Excel',
        'Lễ hội': 'ງານບຸນ',
        'Mùa tham quan theo địa điểm': 'ລະດູທ່ຽວຕາມຈຸດໝາຍ',
        'Danh sách điểm đến': 'ລາຍຊື່ຈຸດໝາຍ',
        'Danh sách lễ hội': 'ລາຍຊື່ງານບຸນ',
        'Tên điểm đến': 'ຊື່ຈຸດໝາຍ',
        'Xã, phường': 'ຕາແສງ ຫຼື ເມືອງ',
        'Địa điểm': 'ສະຖານທີ່',
        'Từ ngày': 'ວັນທີເລີ່ມ',
        'Đến ngày': 'ວັນທີສິ້ນສຸດ',
        'Xếp hạng': 'ລະດັບການຈັດອັນດັບ',
        'Loại hình': 'ປະເພດ',
        'Ngừng hoạt động': 'ຢຸດໃຊ້ງານ',
        'Hoạt động': 'ເປີດໃຊ້ງານ',
        'Đã khóa': 'ຖືກລັອກ',
        'Sửa': 'ແກ້ໄຂ',
        'Thêm': 'ເພີ່ມ',
        'Chi tiết': 'ລາຍລະອຽດ',
        'Mã': 'ລະຫັດ',
        'Địa chỉ': 'ທີ່ຢູ່',
        'Xem chi tiết →': 'ເບິ່ງລາຍລະອຽດ →',
        'Chưa cập nhật': 'ຍັງບໍ່ອັບເດດ',
        'Không tìm thấy bản ghi phù hợp.': 'ບໍ່ພົບລາຍການທີ່ກົງກັນ.',
        'Danh mục này chưa có bản ghi.': 'ໝວດໝູ່ນີ້ຍັງບໍ່ມີລາຍການ.',
        'Đang tải dữ liệu...': 'ກຳລັງໂຫຼດຂໍ້ມູນ...',
        'Đã lưu người dùng.': 'ບັນທຶກຜູ້ໃຊ້ແລ້ວ.',
        'Đã xóa người dùng.': 'ລຶບຜູ້ໃຊ້ແລ້ວ.',
        'Xóa tài khoản người dùng này?': 'ລຶບບັນຊີຜູ້ໃຊ້ນີ້ບໍ?',
        'Phiên đăng nhập đã hết hạn.': 'ເຊດຊັນເຂົ້າລະບົບໝົດອາຍຸແລ້ວ.',
        'Thao tác thất bại.': 'ການດຳເນີນການລົ້ມເຫຼວ.',
        'Không thể mở hộp thoại media.': 'ບໍ່ສາມາດເປີດກ່ອງສື່ໄດ້.',
        'Sửa gợi ý mùa tham quan': 'ແກ້ໄຂຄຳແນະນຳລະດູທ່ຽວ',
        'Hãy nhập thời điểm tham quan đẹp nhất.':
          'ກະລຸນາປ້ອນເວລາທ່ຽວທີ່ເໝາະສົມທີ່ສຸດ.',
        'Không thể cập nhật mùa tham quan.':
          'ບໍ່ສາມາດອັບເດດຂໍ້ມູນລະດູທ່ຽວໄດ້.',
        'Đã lưu gợi ý mùa tham quan.': 'ບັນທຶກຄຳແນະນຳລະດູທ່ຽວແລ້ວ.',
        'Không thể lưu gợi ý mùa tham quan.':
          'ບໍ່ສາມາດບັນທຶກຄຳແນະນຳລະດູທ່ຽວໄດ້.',
        'Đã xóa gợi ý mùa tham quan. Địa điểm vẫn được giữ nguyên.':
          'ລຶບຄຳແນະນຳລະດູທ່ຽວແລ້ວ. ຈຸດໝາຍຍັງຄົງຢູ່.',
        'Không thể xóa gợi ý mùa tham quan.':
          'ບໍ່ສາມາດລຶບຄຳແນະນຳລະດູທ່ຽວໄດ້.',
        'Không thể nhập dữ liệu Excel.': 'ບໍ່ສາມາດນຳເຂົ້າໄຟລ໌ Excel ໄດ້.',
        'CHI TIẾT LỄ HỘI': 'ລາຍລະອຽດງານບຸນ',
        'Thông tin lễ hội': 'ຂໍ້ມູນງານບຸນ',
        'THỜI ĐIỂM THAM QUAN': 'ເວລາທ່ອງທ່ຽວ',
        'Thêm gợi ý mùa tham quan': 'ເພີ່ມຄຳແນະນຳລະດູທ່ຽວ',
        'Thời điểm tham quan đẹp nhất *': 'ເວລາທ່ຽວທີ່ເໝາະສົມທີ່ສຸດ *',
        'Mô tả cảnh quan và trải nghiệm': 'ອະທິບາຍທິວທັດ ແລະ ປະສົບການ',
        'Các điểm chụp ảnh đẹp': 'ຈຸດຖ່າຍຮູບງາມ',
        'Hoạt động và cảnh quan theo mùa': 'ກິດຈະກຳ ແລະ ທິວທັດຕາມລະດູການ',
        'Lưu ý thời tiết và chuẩn bị': 'ໝາຍເຫດດ້ານອາກາດ ແລະ ການກຽມຕົວ',
        'PHIẾU KHẢO SÁT ĐIỂM ĐẾN': 'ແບບສຳຫຼວດຈຸດໝາຍ',
        'Thêm phiếu hiện vật': 'ເພີ່ມແບບຟອມວັດຖຸຈັດສະແດງ',
        'Thêm phiếu tiện ích': 'ເພີ່ມແບບຟອມສິ່ງອຳນວຍຄວາມສະດວກ',
        'Thêm phiếu danh nhân': 'ເພີ່ມແບບຟອມບຸກຄົນສຳຄັນ',
        'Google Drive': 'Google Drive',
        'Sự kiện địa phương': 'ກິດຈະກຳທ້ອງຖິ່ນ',
        'Khám phá thêm thông tin và trải nghiệm tại Nghệ An.':
          'ຄົ້ນພົບຂໍ້ມູນ ແລະ ປະສົບການເພີ່ມເຕີມໃນແຂວງເງະອານ.',
        'Họ tên': 'ຊື່',
        'Email': 'ອີເມວ',
        'BẢN GHI': 'ລາຍການ',
        'Quy mô': 'ຂະໜາດ',
        'Nội dung chính': 'ເນື້ອຫາຫຼັກ',
        'Tên lễ hội': 'ຊື່ງານບຸນ',
        'LỊCH VĂN HÓA': 'ປະຕິທິນວັດທະນະທຳ',
        'Khám phá lễ hội và sự kiện': 'ສຳຫຼວດງານບຸນ ແລະ ກິດຈະກຳ',
        'Lễ hội truyền thống và sự kiện văn hóa, thể thao, du lịch Nghệ An.':
          'ງານບຸນປະເພນີ ແລະ ກິດຈະກຳດ້ານວັດທະນະທຳ, ກິລາ ແລະ ທ່ອງທ່ຽວໃນແຂວງເງະອານ.',
        'Lễ hội truyền thống và lịch sự kiện văn hóa, thể thao, du lịch.':
          'ງານບຸນປະເພນີ ແລະ ປະຕິທິນກິດຈະກຳດ້ານວັດທະນະທຳ, ກິລາ ແລະ ທ່ອງທ່ຽວ.',
        'Chờ tải dữ liệu': 'ລໍຖ້າການໂຫຼດຂໍ້ມູນ',
        'Lễ hội và sự kiện đã ghim': 'ງານບຸນ ແລະ ກິດຈະກຳທີ່ປັກໝຸດ',
        'Danh sách riêng của bạn': 'ລາຍການສ່ວນຕົວຂອງທ່ານ',
        'Hiện danh sách': 'ສະແດງລາຍການ',
        'Lọc sự kiện theo tháng': 'ກັ່ນຕອງກິດຈະກຳຕາມເດືອນ',
        'Dòng thời gian 12 tháng': 'ເສັ້ນເວລາ 12 ເດືອນ',
        'Lễ hội văn hóa truyền thống': 'ງານບຸນວັດທະນະທຳປະເພນີ',
        'CSDL PostgreSQL · Lễ hội': 'ຖານຂໍ້ມູນ PostgreSQL · ງານບຸນ',
        'Sự kiện văn hóa – thể thao – du lịch':
          'ກິດຈະກຳດ້ານວັດທະນະທຳ – ກິລາ – ທ່ອງທ່ຽວ',
        'CSDL PostgreSQL · Sự kiện': 'ຖານຂໍ້ມູນ PostgreSQL · ກິດຈະກຳ',
        'Nguồn dữ liệu: PostgreSQL của dự án. Nội dung được lấy từ các bảng và trường song ngữ.':
          'ແຫຼ່ງຂໍ້ມູນ: PostgreSQL ຂອງໂຄງການ. ເນື້ອຫາມາຈາກຕາຕະລາງ ແລະ ຟິວສອງພາສາ.',
        'Tạo tài khoản, cập nhật thông tin hoặc khóa tài khoản.':
          'ສ້າງບັນຊີ, ປັບປຸງຂໍ້ມູນ ຫຼື ປິດໃຊ້ບັນຊີ.',
        'Họ và tên': 'ຊື່ ແລະ ນາມສະກຸນ',
        'Nhập họ và tên': 'ປ້ອນຊື່ ແລະ ນາມສະກຸນ',
        'Mật khẩu': 'ລະຫັດຜ່ານ',
        'Nhập mật khẩu': 'ປ້ອນລະຫັດຜ່ານ',
        'Tối thiểu 8 ký tự': 'ຢ່າງໜ້ອຍ 8 ຕົວອັກສອນ',
        'Ít nhất 8 ký tự; để trống khi sửa nếu không đổi.':
          'ຕ້ອງມີຢ່າງໜ້ອຍ 8 ຕົວອັກສອນ; ປ່ອຍຫວ່າງໄວ້ຖ້າບໍ່ປ່ຽນລະຫັດ.',
        'Số điện thoại': 'ເບີໂທລະສັບ',
        'Nhập số điện thoại': 'ປ້ອນເບີໂທລະສັບ',
        'Khu vực': 'ພື້ນທີ່',
        'Chưa phân khu': 'ຍັງບໍ່ໄດ້ກຳນົດພື້ນທີ່',
        'Đang hoạt động': 'ເປີດໃຊ້ງານ',
        'Lưu người dùng': 'ບັນທຶກຜູ້ໃຊ້',
        'Làm mới': 'ລ້າງຄ່າ',
        'Dữ liệu du lịch': 'ຂໍ້ມູນການທ່ອງທ່ຽວ',
        'Quản lý điểm đến và các bảng nội dung du lịch; tìm kiếm, thêm, sửa hoặc xóa từng bản ghi.':
          'ຈັດການຈຸດໝາຍ ແລະ ຕາຕະລາງເນື້ອຫາ; ຄົ້ນຫາ, ເພີ່ມ, ແກ້ໄຂ ຫຼື ລຶບລາຍການ.',
        'Thêm bản ghi': 'ເພີ່ມລາຍການ',
        'Ngôn ngữ dữ liệu bảng': 'ພາສາຂໍ້ມູນຕາຕະລາງ',
        'Tiếng Việt: hiển thị các trường tiếng Việt và trường dùng chung.':
          'ພາສາຫວຽດ: ສະແດງຟິວພາສາຫວຽດ ແລະ ຟິວທົ່ວໄປ.',
        'Danh sách bảng': 'ລາຍຊື່ຕາຕະລາງ',
        'Lọc bảng': 'ກັ່ນຕອງຕາຕະລາງ',
        'Tên bảng...': 'ຊື່ຕາຕະລາງ...',
        'Tìm kiếm bản ghi': 'ຄົ້ນຫາລາຍການ',
        'Tìm trong bảng...': 'ຄົ້ນຫາໃນຕາຕະລາງ...',
        'Tìm': 'ຄົ້ນຫາ',
        'Trước': 'ກ່ອນໜ້າ',
        'Sau': 'ຖັດໄປ',
        'Lưu bản ghi': 'ບັນທຶກລາຍການ',
        'ĐIỂM ĐẾN & LỄ HỘI': 'ຈຸດໝາຍ ແລະ ງານບຸນ',
        'Chọn danh mục để xem danh sách. Bấm vào một điểm đến để mở trang chi tiết.':
          'ເລືອກໝວດໝູ່ເພື່ອເບິ່ງລາຍການ. ເລືອກຈຸດໝາຍເພື່ອເປີດໜ້າລາຍລະອຽດ.',
        'Tìm kiếm điểm đến, lễ hội hoặc mùa tham quan':
          'ຄົ້ນຫາຈຸດໝາຍ, ງານບຸນ ຫຼື ລະດູທ່ຽວ',
        'Tìm kiếm...': 'ຄົ້ນຫາ...',
        'Lưu gợi ý': 'ບັນທຶກຄຳແນະນຳ',
        'Ví dụ: Tháng 3–5, thời tiết mát và cây cối xanh tốt.':
          'ຕົວຢ່າງ: ເດືອນ 3–5, ອາກາດເຢັນສະບາຍ ແລະ ພືດພັນຂຽວງາມ.',
        'Mô tả thời tiết, cảnh sắc và trải nghiệm nổi bật vào mùa này.':
          'ອະທິບາຍອາກາດ, ທິວທັດ ແລະ ປະສົບການເດັ່ນໃນລະດູນີ້.',
        'Mỗi điểm chụp ảnh trên một dòng.': 'ປ້ອນຈຸດຖ່າຍຮູບແຕ່ລະຈຸດໃນຄົນລະແຖວ.',
        'Lễ hội, mùa hoa, mùa thu hoạch hoặc trải nghiệm đặc trưng.':
          'ງານບຸນ, ລະດູດອກໄມ້, ລະດູເກັບກ່ຽວ ຫຼື ປະສົບການພິເສດ.',
        'Thời tiết, đường đi, trang phục hoặc vật dụng nên chuẩn bị.':
          'ອາກາດ, ເສັ້ນທາງ, ເຄື່ອງນຸ່ງ ຫຼື ສິ່ງຂອງທີ່ຄວນກຽມ.',
        'Nhập thông tin theo các trường dữ liệu điểm đến. Sau khi tạo, bạn có thể bổ sung nội dung chi tiết và media trong trang chi tiết.':
          'ປ້ອນຂໍ້ມູນຕາມຟິວຂອງຈຸດໝາຍ. ຫຼັງຈາກສ້າງແລ້ວ ສາມາດເພີ່ມເນື້ອຫາລະອຽດ ແລະ ສື່ໄດ້ໃນໜ້າລາຍລະອຽດ.',
        'Ngôn ngữ phiếu khảo sát': 'ພາສາແບບສຳຫຼວດ',
        'Loại phiếu khảo sát': 'ປະເພດແບບສຳຫຼວດ',
        'Khu du lịch': 'ຈຸດໝາຍທ່ອງທ່ຽວ',
        'Ảnh, video, audio': 'ຮູບພາບ, ວິດີໂອ, ສຽງ',
        'Thêm hiện vật thuộc khu du lịch này. Mỗi phiếu hiện vật có thể thu gọn để dễ theo dõi.':
          'ເພີ່ມວັດຖຸຈັດສະແດງທີ່ກ່ຽວຂ້ອງ. ແຕ່ລະແບບຟອມສາມາດພັບເພື່ອໃຫ້ຈັດການງ່າຍ.',
        'Thêm tiện ích, dịch vụ và thông tin vận hành thuộc khu du lịch này.':
          'ເພີ່ມສິ່ງອຳນວຍຄວາມສະດວກ, ບໍລິການ ແລະ ຂໍ້ມູນການດຳເນີນງານ.',
        'Thêm danh nhân gắn với khu du lịch này.':
          'ເພີ່ມບຸກຄົນສຳຄັນທີ່ກ່ຽວຂ້ອງກັບຈຸດໝາຍນີ້.',
        'Chọn ảnh, video hoặc audio để tải lên và tự động gắn vào khu du lịch sau khi tạo.':
          'ເລືອກຮູບພາບ, ວິດີໂອ ຫຼື ສຽງເພື່ອອັບໂຫຼດ ແລະ ແນບໃສ່ຈຸດໝາຍຫຼັງຈາກສ້າງ.',
        'Nơi lưu tệp': 'ບ່ອນເກັບໄຟລ໌',
        'Máy chủ ứng dụng': 'ເຊີບເວີແອັບ',
        '+ Thêm tệp media': '+ ເພີ່ມໄຟລ໌ສື່',
        'Tạo khu du lịch': 'ສ້າງຈຸດໝາຍທ່ອງທ່ຽວ',
        'THƯ VIỆN NỘI DUNG SỐ': 'ຄັງສື່ດິຈິຕອນ',
        'Thêm, tìm kiếm, chỉnh sửa, tải lên hoặc xóa ảnh, âm thanh và video.':
          'ເພີ່ມ, ຄົ້ນຫາ, ແກ້ໄຂ, ອັບໂຫຼດ ຫຼື ລຶບຮູບພາບ, ສຽງ ແລະ ວິດີໂອ.',
        'KHO HỌC LIỆU': 'ຄັງແຫຼ່ງຮຽນຮູ້',
        'Tải PDF, chỉnh sửa thông tin, xem, xóa và quản lý trạng thái hiển thị cẩm nang.':
          'ອັບໂຫຼດ PDF, ແກ້ໄຂຂໍ້ມູນ, ເບິ່ງ, ລຶບ ແລະ ຈັດການສະຖານະການສະແດງຄູ່ມື.',
        'CỔNG NGƯỜI DÙNG': 'ປະຕູຜູ້ໃຊ້',
        'Chào mừng trở lại': 'ຍິນດີຕ້ອນຮັບກັບຄືນ',
        'Đăng nhập để xem bản đồ, khám phá địa điểm và sử dụng các chức năng dành cho người dùng.':
          'ເຂົ້າລະບົບເພື່ອເບິ່ງແຜນທີ່, ສຳຫຼວດຈຸດໝາຍ ແລະ ໃຊ້ຟັງຊັນສຳລັບຜູ້ໃຊ້.',
        'Ghi nhớ đăng nhập trong 30 ngày trên thiết bị này':
          'ຈື່ການເຂົ້າລະບົບໃນອຸປະກອນນີ້ເປັນເວລາ 30 ມື້',
        'Không chọn tùy chọn này trên thiết bị công cộng. Mật khẩu không được lưu dưới dạng văn bản trong trình duyệt.':
          'ຢ່າເລືອກຕົວເລືອກນີ້ໃນອຸປະກອນສາທາລະນະ. ລະຫັດຜ່ານຈະບໍ່ຖືກບັນທຶກເປັນຂໍ້ຄວາມໃນເບຣາວເຊີ.',
        'Chưa có tài khoản?': 'ຍັງບໍ່ມີບັນຊີບໍ?',
        'Tạo tài khoản mới': 'ສ້າງບັນຊີໃໝ່',
        'Cổng quản trị': 'ປະຕູຜູ້ດູແລ',
        'Tạo tài khoản': 'ສ້າງບັນຊີ',
        'Tạo tài khoản để sử dụng bản đồ và các chức năng dành cho người dùng. Tài khoản này không cấp quyền quản trị.':
          'ສ້າງບັນຊີເພື່ອໃຊ້ແຜນທີ່ ແລະ ຟັງຊັນສຳລັບຜູ້ໃຊ້. ບັນຊີນີ້ບໍ່ມີສິດຜູ້ດູແລ.',
        'Tên của bạn': 'ຊື່ຂອງທ່ານ',
        'Nhập lại mật khẩu': 'ປ້ອນລະຫັດຜ່ານອີກຄັ້ງ',
        'Đã có tài khoản?': 'ມີບັນຊີແລ້ວບໍ?',
        'Hành trình': 'ແຜນການເດີນທາງ',
        'Hành trình của bạn': 'ແຜນການເດີນທາງຂອງທ່ານ',
        'Thêm vào hành trình': 'ເພີ່ມໃສ່ແຜນການເດີນທາງ',
        'Bỏ khỏi danh sách hành trình': 'ເອົາອອກຈາກແຜນການເດີນທາງ',
        'Đã xóa khỏi danh sách hành trình.': 'ໄດ້ເອົາອອກຈາກແຜນການແລ້ວ.',
        'Không thể đọc danh sách hành trình. Vui lòng tải lại trang.':
          'ບໍ່ສາມາດໂຫຼດແຜນການເດີນທາງໄດ້. ກະລຸນາໂຫຼດໜ້າຄືນໃໝ່.',
        'Không thể cập nhật danh sách hành trình. Vui lòng thử lại.':
          'ບໍ່ສາມາດອັບເດດແຜນການເດີນທາງໄດ້. ກະລຸນາລອງອີກຄັ້ງ.',
        'Không đọc được danh sách hành trình. Hãy tải lại trang hoặc kiểm tra bộ nhớ trình duyệt.':
          'ບໍ່ສາມາດໂຫຼດແຜນການເດີນທາງໄດ້. ກະລຸນາໂຫຼດໜ້າຄືນໃໝ່ ຫຼື ກວດເບິ່ງບ່ອນເກັບຂໍ້ມູນຂອງເບຣາວເຊີ.',
        'Không thể cập nhật danh sách hành trình trên thiết bị này.':
          'ບໍ່ສາມາດອັບເດດແຜນການເດີນທາງໃນອຸປະກອນນີ້ໄດ້.',
        'Chưa có điểm nào trong danh sách hành trình. Hãy mở trang chi tiết và chọn “Thêm vào hành trình”.':
          'ແຜນການເດີນທາງຍັງວ່າງ. ເປີດໜ້າລາຍລະອຽດຈຸດໝາຍ ແລະ ເລືອກ “ເພີ່ມໃສ່ແຜນການເດີນທາງ”.',
        'Đã thêm vào hành trình. Bạn có thể xem trong trang Bắt đầu hành trình.':
          'ເພີ່ມໃສ່ແຜນການແລ້ວ. ທ່ານສາມາດເບິ່ງໄດ້ໃນໜ້າເລີ່ມວາງແຜນການເດີນທາງ.',
        'Thông tin mùa tham quan': 'ຂໍ້ມູນລະດູທ່ຽວ',
        'Khám phá thời điểm phù hợp để ghé thăm các điểm đến ở Nghệ An. Chọn một địa điểm để xem thông tin, hình ảnh và nội dung chi tiết.':
          'ຊອກຫາເວລາທີ່ເໝາະສົມເພື່ອໄປຢ້ຽມຢາມຈຸດໝາຍໃນແຂວງເງະອານ. ເລືອກຈຸດໝາຍເພື່ອເບິ່ງຂໍ້ມູນ, ຮູບພາບ ແລະ ລາຍລະອຽດ.',
        'Đang tải gợi ý tham quan...': 'ກຳລັງໂຫຼດຄຳແນະນຳການຢ້ຽມຊົມ...',
        'Không thể tải danh sách gợi ý.': 'ບໍ່ສາມາດໂຫຼດລາຍການຄຳແນະນຳໄດ້.',
        'Tải lại': 'ໂຫຼດອີກຄັ້ງ',
        'Không có địa điểm phù hợp với nội dung tìm kiếm.':
          'ບໍ່ພົບຈຸດໝາຍທີ່ກົງກັບຄຳຄົ້ນຫາ.',
        'Chưa có gợi ý mùa tham quan được công bố.':
          'ຍັງບໍ່ມີຄຳແນະນຳລະດູທ່ຽວທີ່ເຜີຍແຜ່.',
        'Chưa có thông tin khu vực': 'ຍັງບໍ່ມີຂໍ້ມູນພື້ນທີ່',
        'Không thể tải thông tin mùa tham quan cho địa điểm này.':
          'ບໍ່ສາມາດໂຫຼດຂໍ້ມູນລະດູທ່ຽວຂອງຈຸດໝາຍນີ້ໄດ້.',
        'Địa điểm này chưa có gợi ý mùa tham quan.':
          'ຈຸດໝາຍນີ້ຍັງບໍ່ມີຄຳແນະນຳລະດູທ່ຽວ.',
        'Đang tải thông tin mùa tham quan...':
          'ກຳລັງໂຫຼດຂໍ້ມູນລະດູທ່ຽວ...',
        'Đang tải bản đồ nhỏ...': 'ກຳລັງໂຫຼດແຜນທີ່ຂະໜາດນ້ອຍ...',
        'Đang xác định vị trí của bạn...': 'ກຳລັງລະບຸທີ່ຕັ້ງຂອງທ່ານ...',
        'Đang tính tuyến đường...': 'ກຳລັງຄຳນວນເສັ້ນທາງ...',
        'Hãy cấp quyền vị trí để xem chỉ đường.':
          'ອະນຸຍາດການເຂົ້າເຖິງທີ່ຕັ້ງເພື່ອເບິ່ງການນຳທາງ.',
        'Không lấy được vị trí hiện tại.': 'ບໍ່ສາມາດຮັບທີ່ຕັ້ງປັດຈຸບັນໄດ້.',
        'Không thể tính tuyến đường.': 'ບໍ່ສາມາດຄຳນວນເສັ້ນທາງໄດ້.',
        'Thêm ảnh cuối đoạn': 'ເພີ່ມຮູບທ້າຍຫຍໍ້ໜ້າ',
        'Chọn ảnh trong thư viện của địa điểm': 'ເລືອກຮູບຈາກຄັງຂອງຈຸດໝາຍ',
        'Không còn ảnh chưa gắn trong thư viện địa điểm.':
          'ບໍ່ມີຮູບທີ່ຍັງບໍ່ໄດ້ແນບໃນຄັງຂອງຈຸດໝາຍ.',
        'Thêm ảnh đã chọn': 'ເພີ່ມຮູບທີ່ເລືອກ',
        'Gỡ ảnh khỏi đoạn này': 'ເອົາຮູບອອກຈາກຫຍໍ້ໜ້ານີ້',
        'Tìm ảnh...': 'ຄົ້ນຫາຮູບ...',
        'Không thể tải giọng đọc trên thiết bị này.':
          'ອຸປະກອນນີ້ບໍ່ຮອງຮັບການອ່ານອອກສຽງ.',
        'LƯU Ý THỜI TIẾT': 'ຂໍ້ຄວນລະວັງດ້ານອາກາດ',
        'CHUẨN BỊ CHO CHUYẾN ĐI': 'ກຽມພ້ອມສຳລັບການເດີນທາງ',
        'MÔ TẢ MÙA THAM QUAN': 'ຄຳອະທິບາຍລະດູທ່ຽວ',
        'THÔNG TIN THAM QUAN': 'ຂໍ້ມູນການຢ້ຽມຊົມ',
        'Mã hồ sơ': 'ລະຫັດບັນທຶກ',
        'Vĩ độ': 'ເສັ້ນຂະໜານ',
        'Kinh độ': 'ເສັ້ນແວງ',
        'Loại hiện vật': 'ປະເພດວັດຖຸຈັດສະແດງ',
        'Niên đại': 'ຍຸກສະໄໝ',
        'Chất liệu': 'ວັດສະດຸ',
        'Kích thước': 'ຂະໜາດ',
        'Tình trạng': 'ສະພາບ',
        'Vị trí': 'ທີ່ຕັ້ງ',
        'Giá trị lịch sử': 'ຄຸນຄ່າທາງປະຫວັດສາດ',
        'Giá trị văn hóa': 'ຄຸນຄ່າທາງວັດທະນະທຳ',
        'Giá trị nghệ thuật': 'ຄຸນຄ່າທາງສິລະປະ',
        'Nhân vật liên quan': 'ບຸກຄົນທີ່ກ່ຽວຂ້ອງ',
        'Sự kiện liên quan': 'ກິດຈະກຳທີ່ກ່ຽວຂ້ອງ',
        'Bảo quản': 'ການອະນຸລັກ',
        'Quy định chụp ảnh': 'ຂໍ້ກຳນົດການຖ່າຍຮູບ',
        'Quy định trưng bày': 'ຂໍ້ກຳນົດການຈັດສະແດງ',
        'Nguồn ghi trong CSDL': 'ແຫຼ່ງຂໍ້ມູນໃນຖານຂໍ້ມູນ',
        'Độ tin cậy ghi trong CSDL': 'ລະດັບຄວາມໜ້າເຊື່ອຖືໃນຖານຂໍ້ມູນ',
        'Tên khai sinh': 'ຊື່ເກີດ',
        'Tên khác': 'ຊື່ອື່ນ',
        'Loại nhân vật': 'ປະເພດບຸກຄົນ',
        'Danh hiệu': 'ຕຳແໜ່ງ',
        'Thời kỳ lịch sử': 'ຍຸກປະຫວັດສາດ',
        'Ngày sinh': 'ວັນເກີດ',
        'Ngày mất': 'ວັນເສຍຊີວິດ',
        'Quê quán': 'ບ້ານເກີດ',
        'Nơi sinh': 'ສະຖານທີ່ເກີດ',
        'Nơi an táng': 'ສະຖານທີ່ຝັງສົບ',
        'Công trạng nổi bật': 'ຜົນງານເດັ່ນ',
        'Đóng góp cho xứ Nghệ': 'ການປະກອບສ່ວນໃຫ້ແຂວງເງະອານ',
        'Tư tưởng, triết lý': 'ແນວຄິດ ແລະ ປັດຊະຍາ',
        'Tác phẩm': 'ຜົນງານ',
        'Gia đình, dòng họ': 'ຄອບຄົວ ແລະ ຕະກູນ',
        'Di tích thờ tưởng niệm': 'ສະຖານທີ່ສັກກາລະ ແລະ ລະນຶກ',
        'Loại tiện ích': 'ປະເພດສິ່ງອຳນວຍຄວາມສະດວກ',
        'Tình trạng hoạt động': 'ສະຖານະການດຳເນີນງານ',
        'Giờ phục vụ': 'ເວລາໃຫ້ບໍລິການ',
        'Miễn phí': 'ບໍ່ເສຍຄ່າ',
        'Mức giá': 'ລາຄາ',
        'Sức chứa': 'ຄວາມຈຸ',
        'Hỗ trợ tiếp cận': 'ການອຳນວຍຄວາມສະດວກ',
        'Đơn vị vận hành': 'ອົງການດຳເນີນງານ',
        'Điện thoại': 'ເບີໂທລະສັບ',
        'Trang thiết bị': 'ອຸປະກອນ',
        'Tiêu chuẩn chất lượng': 'ມາດຕະຖານຄຸນນະພາບ',
        'Đặc điểm kỹ thuật': 'ລັກສະນະດ້ານເຕັກນິກ',
        'Thanh toán': 'ການຊຳລະເງິນ',
        'Biển chỉ dẫn': 'ປ້າຍບອກທາງ',
        'Ghi chú đặc biệt': 'ໝາຍເຫດພິເສດ',
        'TỔNG QUAN DỮ LIỆU': 'ພາບລວມຂໍ້ມູນ',
        'Thống kê hệ thống': 'ສະຖິຕິລະບົບ',
        'Theo dõi dữ liệu điểm đến, thư viện media và người dùng từ cơ sở dữ liệu.':
          'ຕິດຕາມຂໍ້ມູນຈຸດໝາຍ, ຄັງສື່ ແລະ ຜູ້ໃຊ້ຈາກຖານຂໍ້ມູນ.',
        'Làm mới số liệu': 'ໂຫຼດສະຖິຕິໃໝ່',
        'Đang tải số liệu...': 'ກຳລັງໂຫຼດສະຖິຕິ...',
        'Danh mục thống kê': 'ໝວດໝູ່ສະຖິຕິ',
        'Tổng quan Nghệ An': 'ພາບລວມແຂວງເງະອານ',
        'Điểm du lịch': 'ຈຸດທ່ອງທ່ຽວ',
        'Các chỉ số tổng quan': 'ຕົວຊີ້ວັດພາບລວມ',
        'Khu vực & điểm đến': 'ເຂດພື້ນທີ່ ແລະ ຈຸດໝາຍ',
        'Tệp media': 'ໄຟລ໌ສື່',
        'Tài khoản người dùng': 'ບັນຊີຜູ້ໃຊ້',
        'Đăng ký 12 tháng': 'ການລົງທະບຽນໃນ 12 ເດືອນ',
        'Người dùng mới': 'ຜູ້ໃຊ້ໃໝ່',
        'Tương tác du lịch toàn tỉnh': 'ການມີສ່ວນຮ່ວມດ້ານການທ່ອງທ່ຽວທົ່ວແຂວງ',
        'Lượt thích': 'ຈຳນວນການກົດຖືກໃຈ',
        'Lượt đánh giá': 'ຈຳນວນການປະເມີນ',
        'Điểm đánh giá trung bình': 'ຄະແນນປະເມີນສະເລ່ຍ',
        'Toàn hệ thống': 'ທົ່ວລະບົບ',
        'Đánh giá đã gửi': 'ການປະເມີນທີ່ສົ່ງແລ້ວ',
        'Trên 5 sao': 'ຈາກ 5 ດາວ',
        'Bao gồm phản hồi': 'ລວມຄຳຕອບ',
        'Lượt tham quan đã ghi nhận': 'ຈຳນວນການເຂົ້າຊົມທີ່ບັນທຶກໄວ້',
        'Tổng lượt': 'ຈຳນວນທັງໝົດ',
        'Du khách đã tham quan': 'ນັກທ່ອງທ່ຽວທີ່ເຂົ້າຊົມ',
        'Tài khoản khác nhau': 'ຈຳນວນບັນຊີທີ່ແຕກຕ່າງກັນ',
        'Biểu đồ thống kê': 'ແຜນພູມສະຖິຕິ',
        'TƯƠNG TÁC DU LỊCH': 'ການມີສ່ວນຮ່ວມດ້ານການທ່ອງທ່ຽວ',
        'Thích, đánh giá, bình luận và tham quan':
          'ການກົດຖືກໃຈ, ປະເມີນ, ຄຳເຫັນ ແລະ ເຂົ້າຊົມ',
        'Biểu đồ các lượt tương tác du lịch':
          'ແຜນພູມການມີສ່ວນຮ່ວມດ້ານການທ່ອງທ່ຽວ',
        'CHẤT LƯỢNG ĐÁNH GIÁ': 'ຄຸນນະພາບການປະເມີນ',
        'Phân bố số sao': 'ການແຈກຢາຍຈຳນວນດາວ',
        'Biểu đồ phân bố đánh giá theo số sao':
          'ແຜນພູມການແຈກຢາຍຄະແນນຕາມຈຳນວນດາວ',
        'CẤU TRÚC ĐIỂM ĐẾN': 'ໂຄງສ້າງຈຸດໝາຍ',
        'Phân bố theo cấp độ': 'ການແຈກຢາຍຕາມລະດັບ',
        'Biểu đồ tròn phân bố điểm đến': 'ແຜນພູມວົງມົນການແຈກຢາຍຈຸດໝາຍ',
        'THƯ VIỆN NỘI DUNG': 'ຄັງເນື້ອຫາ',
        'Media theo loại': 'ສື່ຕາມປະເພດ',
        'Biểu đồ cột số lượng media theo loại':
          'ແຜນພູມແທ່ງຈຳນວນສື່ຕາມປະເພດ',
        'TĂNG TRƯỞNG NGƯỜI DÙNG': 'ການເຕີບໂຕຂອງຜູ້ໃຊ້',
        'Đăng ký mới theo tháng': 'ການລົງທະບຽນໃໝ່ຕາມເດືອນ',
        '12 tháng gần nhất': '12 ເດືອນຫຼ້າສຸດ',
        'Biểu đồ đường số người dùng đăng ký theo tháng':
          'ແຜນພູມເສັ້ນຈຳນວນຜູ້ໃຊ້ລົງທະບຽນຕາມເດືອນ',
        'Biểu đồ được tổng hợp từ dữ liệu thực trong hệ thống; số đăng ký được tính theo thời điểm tạo tài khoản.':
          'ແຜນພູມສັງລວມຈາກຂໍ້ມູນຈິງໃນລະບົບ; ການລົງທະບຽນນັບຕາມວັນທີສ້າງບັນຊີ.',
        'PHÂN TÍCH THEO KHU VỰC': 'ວິເຄາະຕາມເຂດພື້ນທີ່',
        'Khu vực và mức độ tương tác': 'ເຂດພື້ນທີ່ ແລະ ລະດັບການມີສ່ວນຮ່ວມ',
        'Số liệu tương tác được cộng từ các điểm du lịch thuộc khu vực.':
          'ສະຖິຕິການມີສ່ວນຮ່ວມລວມຈາກຈຸດທ່ອງທ່ຽວໃນແຕ່ລະເຂດ.',
        'MỨC ĐỘ QUAN TÂM': 'ລະດັບຄວາມສົນໃຈ',
        'Khu vực theo lượt tương tác': 'ເຂດພື້ນທີ່ຕາມຈຳນວນການມີສ່ວນຮ່ວມ',
        'Danh sách khu vực': 'ລາຍຊື່ເຂດພື້ນທີ່',
        'Tìm khu vực': 'ຄົ້ນຫາເຂດພື້ນທີ່',
        'Tìm khu vực...': 'ຄົ້ນຫາເຂດພື້ນທີ່...',
        'Cấp': 'ລະດັບ',
        'Đánh giá': 'ການປະເມີນ',
        'Điểm TB': 'ຄະແນນສະເລ່ຍ',
        'Du khách': 'ນັກທ່ອງທ່ຽວ',
        'Biểu đồ tương tác theo khu vực': 'ແຜນພູມການມີສ່ວນຮ່ວມຕາມເຂດ',
        'PHÂN TÍCH THEO ĐIỂM ĐẾN': 'ວິເຄາະຕາມຈຸດໝາຍ',
        'Thống kê từng điểm du lịch': 'ສະຖິຕິແຕ່ລະຈຸດທ່ອງທ່ຽວ',
        'Trạng thái, lượt thích, đánh giá, bình luận và lượt tham quan theo từng địa điểm.':
          'ສະຖານະ, ການກົດຖືກໃຈ, ການປະເມີນ, ຄຳເຫັນ ແລະ ການເຂົ້າຊົມແຕ່ລະສະຖານທີ່.',
        'ĐIỂM DU LỊCH NỔI BẬT': 'ຈຸດທ່ອງທ່ຽວຍອດນິຍົມ',
        'Top điểm đến theo lượt tương tác': 'ຈຸດໝາຍອັນດັບຕົ້ນຕາມການມີສ່ວນຮ່ວມ',
        'Danh sách điểm du lịch': 'ລາຍຊື່ຈຸດທ່ອງທ່ຽວ',
        'Tìm điểm du lịch': 'ຄົ້ນຫາຈຸດທ່ອງທ່ຽວ',
        'Tìm điểm du lịch...': 'ຄົ້ນຫາຈຸດທ່ອງທ່ຽວ...',
        'Biểu đồ tương tác theo điểm du lịch': 'ແຜນພູມການມີສ່ວນຮ່ວມຕາມຈຸດທ່ອງທ່ຽວ',
        'PHÂN TÍCH LỄ HỘI': 'ວິເຄາະງານບຸນ',
        'Thống kê từng lễ hội': 'ສະຖິຕິແຕ່ລະງານບຸນ',
        'Mức độ hoạt động và tương tác của các hồ sơ lễ hội trong hệ thống.':
          'ລະດັບການເຄື່ອນໄຫວ ແລະ ການມີສ່ວນຮ່ວມຂອງຂໍ້ມູນງານບຸນໃນລະບົບ.',
        'LỄ HỘI NỔI BẬT': 'ງານບຸນຍອດນິຍົມ',
        'Lượt tương tác theo lễ hội': 'ການມີສ່ວນຮ່ວມຕາມງານບຸນ',
        'Tìm lễ hội': 'ຄົ້ນຫາງານບຸນ',
        'Tìm lễ hội...': 'ຄົ້ນຫາງານບຸນ...',
        'Biểu đồ tương tác theo lễ hội': 'ແຜນພູມການມີສ່ວນຮ່ວມຕາມງານບຸນ',
        'PHÂN TÍCH MÙA THAM QUAN': 'ວິເຄາະລະດູການທ່ອງທ່ຽວ',
        'Điểm đến theo mùa tham quan': 'ຈຸດໝາຍຕາມລະດູການທ່ອງທ່ຽວ',
        'Thống kê các điểm đến đã có gợi ý thời điểm tham quan và tương tác tương ứng.':
          'ສະຖິຕິຈຸດໝາຍທີ່ມີຄຳແນະນຳເວລາເຂົ້າຊົມ ແລະ ການມີສ່ວນຮ່ວມທີ່ກ່ຽວຂ້ອງ.',
        'GỢI Ý ĐƯỢC QUAN TÂM': 'ຄຳແນະນຳທີ່ໄດ້ຮັບຄວາມສົນໃຈ',
        'Điểm đến theo lượt tương tác': 'ຈຸດໝາຍຕາມຈຳນວນການມີສ່ວນຮ່ວມ',
        'Danh sách gợi ý mùa tham quan': 'ລາຍການຄຳແນະນຳລະດູທ່ຽວ',
        'Tìm mùa tham quan': 'ຄົ້ນຫາລະດູທ່ຽວ',
        'Tìm địa điểm hoặc mùa...': 'ຄົ້ນຫາສະຖານທີ່ ຫຼື ລະດູ...',
        'Thời điểm đẹp nhất': 'ເວລາທີ່ເໝາະສົມທີ່ສຸດ',
        'Mô tả mùa': 'ລາຍລະອຽດລະດູການ',
        'Điểm chụp ảnh': 'ຈຸດຖ່າຍຮູບ',
        'Biểu đồ tương tác với điểm đến theo mùa': 'ແຜນພູມການມີສ່ວນຮ່ວມຕາມລະດູການ',
        'HOẠT ĐỘNG TÀI KHOẢN': 'ກິດຈະກຳບັນຊີ',
        'Tương tác của từng tài khoản': 'ການມີສ່ວນຮ່ວມຂອງແຕ່ລະບັນຊີ',
        'Thống kê lượt thích, đánh giá, ghim, bình luận và lượt tham quan đã ghi nhận.':
          'ສະຖິຕິການກົດຖືກໃຈ, ປະເມີນ, ປັກໝຸດ, ຄຳເຫັນ ແລະ ການເຂົ້າຊົມທີ່ບັນທຶກໄວ້.',
        'TÀI KHOẢN TÍCH CỰC': 'ບັນຊີທີ່ເຄື່ອນໄຫວຫຼາຍ',
        'Top tài khoản theo số tương tác': 'ບັນຊີອັນດັບຕົ້ນຕາມຈຳນວນການມີສ່ວນຮ່ວມ',
        'Danh sách tài khoản': 'ລາຍຊື່ບັນຊີ',
        'Tìm tài khoản': 'ຄົ້ນຫາບັນຊີ',
        'Tìm tài khoản...': 'ຄົ້ນຫາບັນຊີ...',
        'Ghim': 'ປັກໝຸດ',
        'Điểm đã đi': 'ຈຸດໝາຍທີ່ໄດ້ໄປແລ້ວ',
        'Tổng tương tác': 'ການມີສ່ວນຮ່ວມທັງໝົດ',
        'Biểu đồ tương tác theo tài khoản': 'ແຜນພູມການມີສ່ວນຮ່ວມຕາມບັນຊີ',
        'Khu nhỏ': 'ເຂດຍ່ອຍ',
        'Không hoạt động': 'ບໍ່ໄດ້ໃຊ້ງານ',
        'Lượt tham quan': 'ຈຳນວນການເຂົ້າຊົມ',
        'Chưa có tên': 'ບໍ່ມີຊື່',
        'Chưa có dữ liệu tương tác': 'ບໍ່ມີຂໍ້ມູນການມີສ່ວນຮ່ວມ',
        'Chưa có dữ liệu điểm đến': 'ບໍ່ມີຂໍ້ມູນຈຸດໝາຍ',
        'Chưa tìm thấy dữ liệu phù hợp.': 'ບໍ່ພົບຂໍ້ມູນທີ່ກົງກັນ.',
        'Chưa có dữ liệu.': 'ບໍ່ມີຂໍ້ມູນ.',
        'Du khách khác nhau': 'ນັກທ່ອງທ່ຽວທີ່ແຕກຕ່າງກັນ',
        'điểm hoạt động': 'ຈຸດທີ່ເຄື່ອນໄຫວ',
        'đang hoạt động': 'ກຳລັງໃຊ້ງານ',
        'Hình ảnh': 'ຮູບພາບ',
        'Video': 'ວິດີໂອ',
        'Âm thanh': 'ສຽງ',
        'Khác': 'ອື່ນໆ',
        'sao': 'ດາວ',
        'Số liệu đã được cập nhật từ cơ sở dữ liệu.':
          'ສະຖິຕິໄດ້ອັບເດດຈາກຖານຂໍ້ມູນແລ້ວ.',
        'Không thể tải số liệu thống kê.': 'ບໍ່ສາມາດໂຫຼດສະຖິຕິໄດ້.',
        'Không thể tải dữ liệu': 'ບໍ່ສາມາດໂຫຼດຂໍ້ມູນໄດ້',
        'Vui lòng thử lại.': 'ກະລຸນາລອງອີກຄັ້ງ.',
      },
    },
  };
  const normalize = (value) => value.replace(/\s+/gu, ' ').trim();
  const languageCatalog = translations[language];

  function translatedValue(value) {
    if (!languageCatalog) return null;
    const normalized = normalize(value);
    const exactTranslation = languageCatalog.text[normalized];
    if (exactTranslation) return exactTranslation;
    const recordCountMatch = /^([\d,.]+)\s+bản ghi$/u.exec(normalized);
    if (recordCountMatch) {
      return language === 'en'
        ? `${recordCountMatch[1]} records`
        : `${recordCountMatch[1]} ລາຍການ`;
    }
    const pageRecordsMatch =
      /^Trang\s+(\d+)\s+·\s+([\d,.]+)\s+bản ghi$/u.exec(normalized);
    if (pageRecordsMatch) {
      return language === 'en'
        ? `Page ${pageRecordsMatch[1]} · ${pageRecordsMatch[2]} records`
        : `ໜ້າ ${pageRecordsMatch[1]} · ${pageRecordsMatch[2]} ລາຍການ`;
    }
    const starCountMatch = /^([1-5])\s+sao$/u.exec(normalized);
    if (starCountMatch) {
      return language === 'en'
        ? `${starCountMatch[1]} stars`
        : `${starCountMatch[1]} ດາວ`;
    }
    const statisticsErrorMatch =
      /^Không thể tải thống kê \(HTTP (\d+)\)\.$/u.exec(normalized);
    if (statisticsErrorMatch) {
      return language === 'en'
        ? `Unable to load statistics (HTTP ${statisticsErrorMatch[1]}).`
        : `ບໍ່ສາມາດໂຫຼດສະຖິຕິ (HTTP ${statisticsErrorMatch[1]}).`;
    }
    const statusCountMatch =
      /^(—|[\d,.]+)\s+(không hoạt động|hoạt động)$/u.exec(normalized);
    if (statusCountMatch) {
      const count = statusCountMatch[1];
      const inactive = statusCountMatch[2] === 'không hoạt động';
      if (language === 'en') {
        return `${count} ${inactive ? 'inactive' : 'active'}`;
      }
      return `${count} ${inactive ? 'ບໍ່ໄດ້ໃຊ້ງານ' : 'ກຳລັງໃຊ້ງານ'}`;
    }
    const removedPlaceMatch =
      /^Đã bỏ (.+) khỏi danh sách hành trình\.$/u.exec(normalized);
    if (removedPlaceMatch && language === 'en') {
      return `${removedPlaceMatch[1]} was removed from your journey.`;
    }
    if (language === 'lo') {
      if (removedPlaceMatch) {
        return `ໄດ້ເອົາ ${removedPlaceMatch[1]} ອອກຈາກແຜນການແລ້ວ.`;
      }
      const pageMatch = /^Trang\s+(\d+)\s*\/\s*(\d+)$/u.exec(normalized);
      if (pageMatch) return `ໜ້າ ${pageMatch[1]} / ${pageMatch[2]}`;
      const countMatch = /^([\d,.]+)\s+điểm đến$/u.exec(normalized);
      if (countMatch) return `${countMatch[1]} ຈຸດໝາຍ`;
      const monthMatch = /^Tháng\s+(\d+)$/u.exec(normalized);
      if (monthMatch) return `ເດືອນ ${monthMatch[1]}`;
    }
    return null;
  }

  window.siteLanguage = language;
  window.siteApiUrl = (path) => {
    const url = new URL(path, window.location.origin);
    if (
      url.origin !== window.location.origin ||
      !url.pathname.startsWith('/api/')
    ) {
      return path;
    }
    url.searchParams.set('lang', language === 'lo' ? 'vi' : language);
    return `${url.pathname}${url.search}${url.hash}`;
  };
  document.documentElement.lang = language;

  function translateAttribute(element, attribute) {
    const original = element.getAttribute(attribute);
    if (!original || !languageCatalog) return;
    const translated = translatedValue(original);
    if (translated && translated !== original) {
      element.setAttribute(attribute, translated);
    }
  }

  function translateElement(element) {
    if (!(element instanceof Element)) return;
    const key = element.getAttribute('data-site-i18n');
    const keyedTranslation = key && languageCatalog?.keys[key];
    if (keyedTranslation && element.textContent !== keyedTranslation) {
      element.textContent = keyedTranslation;
    }

    for (const [attribute, dataAttribute] of [
      ['placeholder', 'data-site-i18n-placeholder'],
      ['title', 'data-site-i18n-title'],
      ['aria-label', 'data-site-i18n-aria-label'],
    ]) {
      const attributeKey = element.getAttribute(dataAttribute);
      const attributeTranslation =
        attributeKey && languageCatalog?.keys[attributeKey];
      if (attributeTranslation) {
        element.setAttribute(attribute, attributeTranslation);
      } else {
        translateAttribute(element, attribute);
      }
    }
    if (element instanceof HTMLOptionElement) {
      translateAttribute(element, 'label');
    }
  }

  function translateTextNode(node) {
    if (!languageCatalog || !node.parentElement) return;
    const parent = node.parentElement;
    if (
      parent.closest(
        'script, style, noscript, textarea, code, pre, [data-site-i18n]',
      )
    ) {
      return;
    }
    const original = normalize(node.nodeValue || '');
    const translated = translatedValue(original);
    if (!translated) return;
    const leadingSpace = /^\s*/u.exec(node.nodeValue || '')[0];
    const trailingSpace = /\s*$/u.exec(node.nodeValue || '')[0];
    node.nodeValue = `${leadingSpace}${translated}${trailingSpace}`;
  }

  function translateTree(root) {
    if (root instanceof Element) {
      translateElement(root);
      root.querySelectorAll('*').forEach(translateElement);
    } else if (root.nodeType === Node.TEXT_NODE) {
      translateTextNode(root);
    }
    const walker = document.createTreeWalker(
      root,
      NodeFilter.SHOW_TEXT,
    );
    let node;
    while ((node = walker.nextNode())) translateTextNode(node);
  }

  function initializeLanguage() {
    const selectors = document.querySelectorAll(
      'select#siteLanguageSwitcher, select[data-site-language-switcher]',
    );
    selectors.forEach((selector) => {
      selector.value = language;
      selector.setAttribute(
        'aria-label',
        language === 'lo'
          ? 'ເລືອກພາສາ'
          : language === 'en'
            ? 'Choose language'
            : 'Chọn ngôn ngữ',
      );
      selector.addEventListener('change', () => {
        const nextUrl = new URL(window.location.href);
        nextUrl.searchParams.set('lang', selector.value);
        window.location.assign(nextUrl);
      });
    });

    translateTree(document.documentElement);
    const observer = new MutationObserver((records) => {
      for (const record of records) {
        if (record.type === 'characterData') {
          translateTextNode(record.target);
        }
        if (record.type === 'attributes') {
          translateElement(record.target);
        }
        for (const node of record.addedNodes) {
          if (node instanceof Element || node.nodeType === Node.TEXT_NODE) {
            translateTree(node);
          }
        }
      }
    });
    observer.observe(document.documentElement, {
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['aria-label', 'title', 'placeholder'],
      subtree: true,
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeLanguage, {
      once: true,
    });
  } else {
    initializeLanguage();
  }

  document.addEventListener(
    'click',
    (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const link = target.closest('a[href]');
      if (!link || link.target === '_blank') return;
      const url = new URL(link.href, window.location.origin);
      if (url.origin !== window.location.origin) return;
      url.searchParams.set('lang', language);
      link.href = url.href;
    },
    true,
  );

  document.addEventListener(
    'submit',
    (event) => {
      const form = event.target;
      if (!(form instanceof HTMLFormElement) || form.method !== 'get') return;
      let languageInput = form.querySelector('input[name="lang"]');
      if (!languageInput) {
        languageInput = document.createElement('input');
        languageInput.type = 'hidden';
        languageInput.name = 'lang';
        form.append(languageInput);
      }
      languageInput.value = language;
    },
    true,
  );
})();
