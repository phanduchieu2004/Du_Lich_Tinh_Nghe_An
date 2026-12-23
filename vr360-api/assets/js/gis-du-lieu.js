/**
 * BỘ DỮ LIỆU KHÔNG GIAN GIS CHUẨN HÓA (WGS84 / GeoJSON)
 * Phân hệ Bản đồ số Du lịch Nghệ An (Nội dung 2 - CV 2.1 & CV 2.2)
 * Tích hợp Phiếu khảo sát thực địa (CV 1.1) & Chuẩn Metadata Dublin Core (CV 1.2)
 */

window.NGHE_AN_GIS_DATA = {
  metadata: {
    project: "Hệ thống Bản đồ số Du lịch Văn hóa Nghệ An (Smart Map GIS Service)",
    crs: "EPSG:4326 (WGS84)",
    standard: "GeoJSON & Dublin Core Metadata",
    center: [19.05, 105.25],
    defaultZoom: 9
  },

  // 1. Cấu hình 3 Tuyến khảo sát thực địa trọng điểm (CV 1.1 & CV 2.1)
  surveyRoutes: [
    {
      id: "ROUTE_01",
      code: "Tuyến 1 / Đợt 1",
      shortName: "Tuyến 1: Ven biển & Đồng bằng",
      name: "Hệ thống di tích, lễ hội vùng ven biển và đồng bằng",
      districts: ["TP. Vinh", "Nam Đàn", "Hưng Nguyên", "Nghi Lộc", "Cửa Lò", "Diễn Châu", "Yên Thành"],
      targetCount: 40,
      durationDays: 85,
      color: "#e11d48",
      description: "Tập trung hệ thống di tích quốc gia đặc biệt, đền chùa lịch sử và du lịch biển đồng bằng ven biển.",
      coordinates: [
        [18.8035, 105.7248], // Cửa Lò
        [18.6796, 105.6681], // Thành cổ Vinh
        [18.6592, 105.6975], // Đền Vua Quang Trung (Núi Quyết)
        [18.6345, 105.6391], // Đền Ông Hoàng Mười (Hưng Nguyên)
        [18.674738, 105.555484], // Khu di tích Quốc gia đặc biệt Kim Liên (Chuẩn hóa v3.0)
        [18.7185, 105.5124], // Chùa Đại Tuệ (Nam Đàn)
        [18.9214, 105.5961], // Đền Cuông (Diễn Châu)
        [19.0125, 105.4582]  // Chùa Gám (Yên Thành)
      ]
    },
    {
      id: "ROUTE_02",
      code: "Tuyến 2 / Đợt 2",
      shortName: "Tuyến 2: Tây Nam & Sinh thái",
      name: "Di sản văn hóa dân tộc thiểu số và du lịch sinh thái vùng Tây Nam",
      districts: ["Thanh Chương", "Đô Lương", "Anh Sơn", "Con Cuông", "Tương Dương", "Kỳ Sơn"],
      targetCount: 30,
      durationDays: 65,
      color: "#059669",
      description: "Hành trình dọc sông Lam và đại ngàn Pù Mát, kết nối du lịch sinh thái và văn hóa Thái, Đan Lai, Khơ Mú.",
      coordinates: [
        [18.7582, 105.3145], // Đảo chè Thanh Chương
        [18.8825, 105.3842], // Khu di tích Truông Bồn
        [18.9321, 105.0814], // Nghĩa trang Quốc tế Việt Lào (Anh Sơn)
        [19.0358, 104.8625], // Bản Khe Rạn (Con Cuông)
        [18.9667, 104.8056], // Vườn quốc gia Pù Mát & Thác Kèm
        [19.1842, 104.6215], // Rừng Săng Lẻ Tương Dương
        [19.4125, 104.1852]  // Cổng trời Mường Lống (Kỳ Sơn)
      ]
    },
    {
      id: "ROUTE_03",
      code: "Tuyến 3 / Đợt 3",
      shortName: "Tuyến 3: Tây Bắc & Phủ Quỳ",
      name: "Làng nghề và văn hóa cộng đồng vùng Tây Bắc và Phủ Quỳ",
      districts: ["Quỳnh Lưu", "Hoàng Mai", "Nghĩa Đàn", "Thái Hòa", "Quỳ Hợp", "Quỳ Châu", "Quế Phong"],
      targetCount: 30,
      durationDays: 65,
      color: "#7c3aed",
      description: "Khám phá làng nghề truyền thống, khảo cổ Làng Vạc, thảo nguyên hoa hướng dương và văn hóa Thái cổ Phủ Quỳ.",
      coordinates: [
        [19.2518, 105.7142], // Đền Cờn (Hoàng Mai)
        [19.1462, 105.6725], // Làng nghề Quỳnh Đôi / Quỳnh Lưu
        [19.3542, 105.4518], // Đồi hoa hướng dương Nghĩa Đàn
        [19.3385, 105.4126], // Di tích khảo cổ Làng Vạc (Thái Hòa)
        [19.5612, 105.1185], // Bản Hoa Tiến (Quỳ Châu)
        [19.5845, 105.0824], // Hang Bua (Quỳ Châu)
        [19.6318, 104.9215]  // Thác Sao Va (Quế Phong)
      ]
    }
  ],

  // 2. Lớp Điểm đến du lịch, lễ hội, làng nghề, nghệ thuật dân gian (POI Layer)
  destinations: [
    // ================= TUYẾN 1: VEN BIỂN & ĐỒNG BẰNG =================
    {
      id: "NA-T1-001",
      name: "Khu di tích Quốc gia đặc biệt Kim Liên (Khu lưu niệm Chủ tịch Hồ Chí Minh tại Kim Liên)",
      nameEn: "Kim Lien Special National Historical Relic Site",
      category: "DI_TICH",
      categoryLabel: "Di tích Quốc gia đặc biệt",
      routeId: "ROUTE_01",
      routeCode: "Tuyến 1",
      address: "Xóm Sen 2, xã Kim Liên, tỉnh Nghệ An",
      commune: "Xã Kim Liên & Xã Nam Giang",
      district: "Huyện Nam Đàn",
      lat: 18.674738,
      lng: 105.555484,
      mapCenter: [18.6760, 105.5620],
      defaultZoom: 13,
      clusterZoom: "16 - 18",
      bbox: [[18.6580, 105.5450], [18.7150, 105.5920]],
      openingHours: "Mùa hè: 07:00–11:30 & 13:30–17:00 | Mùa đông: 07:30–12:00 & 13:30–17:00",
      openingHoursSummer: "07:00-11:30, 13:30-17:00",
      openingHoursWinter: "07:30-12:00, 13:30-17:00",
      ticketPrice: "Miễn phí",
      entranceFee: "Miễn phí",
      isFree: true,
      phone: "0238 3824 929",
      website: "https://khuditichkimlien.com.vn/",
      legalBasis: "Quyết định số 1272/QĐ-TTg ngày 12/08/2009 của Thủ tướng Chính phủ (Di tích Quốc gia đặc biệt)",
      coreServices: ["Bãi đỗ xe", "Xe điện nội khu", "Hướng dẫn viên & Audio Guide", "Trưng bày ảo 3D/VR"],
      nearbyServices: ["Trạm xăng (<2km)", "ATM/Ngân hàng", "Trạm y tế/Bệnh viện", "Điểm mua sắm đặc sản OCOP"],
      tangibleValue: "Quần thể 4 cụm di tích chuẩn hóa v3.0 gồm 11 điểm POI (KL_01 → KL_11): Cụm Làng Sen (Quê nội), Cụm Hoàng Trù (Quê ngoại), Cụm Núi Chung & Đền Chung Sơn (xã Kim Liên) và Khu mộ bà Hoàng Thị Loan trên núi Động Tranh (xã Nam Giang).",
      intangibleValue: "Không gian văn hóa Làng Sen, Lễ hội Làng Sen (tháng 5 hằng năm), Dân ca Ví, Giặm Nghệ Tĩnh (Di sản UNESCO), hệ thống Thuyết minh tự động (Audio Guide), Trưng bày trực tuyến 3D/VR và Podcast Mỗi hiện vật là một câu chuyện.",
      historicalStory: "Khu di tích Quốc gia đặc biệt (theo Quyết định số 1272/QĐ-TTg ngày 12/08/2009) bảo tồn nguyên vẹn nơi Chủ tịch Hồ Chí Minh sinh ra tại quê ngoại Hoàng Trù (19/5/1890), sống thời niên thiếu tại quê nội Làng Sen (1901–1906) và hai lần về thăm quê (1957, 1961).",
      networkStatus: "Tốt (4G/5G mạnh)",
      smartInfra: ["Có mã QR thuyết minh", "Audio Guide tự động", "Trưng bày Online 3D/VR", "Podcast RSS"],
      degradationStatus: "Bình thường/Tốt",
      culturalRisk: "Thấp/An toàn",
      mediaStats: { photos: 45, videoRes: "4K", hasDocx: true, has360: true },
      tags: ["Di tích Quốc gia đặc biệt", "Chủ tịch Hồ Chí Minh", "Làng Sen", "Hoàng Trù", "Núi Chung", "Động Tranh", "Nam Đàn"],
      visitorTarget: "Nội địa & Quốc tế",
      season: "Quanh năm (Trọng điểm tháng 5)",
      rating: 4.9,
      annualVisitors: 1850000
    },
    {
      id: "NA-T1-002",
      name: "Khu du lịch biển Cửa Lò & Đảo Lan Châu",
      nameEn: "Cua Lo Beach & Lan Chau Island",
      category: "SINH_THAI",
      categoryLabel: "Du lịch Biển & Thắng cảnh",
      routeId: "ROUTE_01",
      routeCode: "Tuyến 1",
      address: "Đường Bình Minh",
      commune: "Phường Nghi Hương - Thu Thủy",
      district: "TP. Vinh (Cửa Lò)",
      lat: 18.8035,
      lng: 105.7248,
      openingHours: "Mở cửa 24/24",
      ticketPrice: "Miễn phí bãi tắm công cộng",
      phone: "0238 3952 114",
      website: "https://cualo.vn",
      coreServices: ["Bãi đỗ xe", "Nhà hàng/Ăn uống", "Cơ sở lưu trú", "Hướng dẫn viên tại điểm"],
      nearbyServices: ["Trạm xăng (<2km)", "ATM/Ngân hàng", "Trạm y tế/Bệnh viện", "Điểm mua sắm đặc sản"],
      tangibleValue: "Bãi biển cát trắng mịn dài hơn 10km, độ dốc thoai thoải; Đảo Lan Châu với Lầu Nghinh Phong của vua Bảo Đại, hải đăng và ghềnh đá tự nhiên hướng ra biển Đông.",
      intangibleValue: "Lễ hội sông nước Cửa Lò (tháng 4 âm lịch), Lễ hội Cầu ngư truyền thống và trải nghiệm câu mực đêm cùng ngư dân.",
      historicalStory: "Năm 1907 người Pháp đã xây dựng Cửa Lò thành khu nghỉ mát; năm 1936 vua Bảo Đại chọn đảo Lan Châu xây dựng hành cung nghỉ dưỡng nhờ thế đất như cánh buồm vươn khơi.",
      networkStatus: "Tốt (4G/5G mạnh)",
      smartInfra: ["Có mã QR thuyết minh", "Có màn hình tương tác"],
      degradationStatus: "Bình thường/Tốt",
      culturalRisk: "Thấp/An toàn",
      mediaStats: { photos: 60, videoRes: "4K", hasDocx: true, has360: true },
      tags: ["Du lịch biển", "Cửa Lò", "Đảo Lan Châu", "Nghỉ dưỡng", "Hải sản"],
      visitorTarget: "Nội địa & Quốc tế",
      season: "Tháng 4 - Tháng 9",
      rating: 4.8,
      annualVisitors: 3200000
    },
    {
      id: "NA-T1-003",
      name: "Đền Vua Quang Trung & Lâm viên Núi Quyết",
      nameEn: "King Quang Trung Temple & Quyet Mountain",
      category: "DI_TICH",
      categoryLabel: "Di tích / Thắng cảnh",
      routeId: "ROUTE_01",
      routeCode: "Tuyến 1",
      address: "Đường Dũng Quyết",
      commune: "Phường Trung Đô",
      district: "TP. Vinh",
      lat: 18.6592,
      lng: 105.6975,
      openingHours: "06:30 - 18:00 (Hằng ngày)",
      ticketPrice: "Miễn phí (Vé xe điện riêng)",
      phone: "0238 3556 789",
      website: "https://vinhcity.gov.vn",
      coreServices: ["Bãi đỗ xe", "Nhà hàng/Ăn uống", "Hướng dẫn viên tại điểm"],
      nearbyServices: ["Trạm xăng (<2km)", "ATM/Ngân hàng", "Trạm y tế/Bệnh viện"],
      tangibleValue: "Quần thể đền thờ uy nghi bằng gỗ lim trên đỉnh núi Dũng Quyết cao 100m, rừng thông hàng chục năm tuổi, tầm nhìn toàn cảnh sông Lam và cầu Bến Thủy.",
      intangibleValue: "Lễ hội Đền Vua Quang Trung kỷ niệm chiến thắng Ngọc Hồi - Đống Đa (mùng 5 Tết) và ngày sắc phong Phượng Hoàng Trung Đô (1/10 âm lịch).",
      historicalStory: "Năm 1788, Hoàng đế Quang Trung (Nguyễn Huệ) chọn vùng đất Vĩnh Doanh - Dũng Quyết dưới chân núi Quyết để xây dựng kinh đô Phượng Hoàng Trung Đô với thế 'Tứ linh' (Long, Ly, Quy, Phượng).",
      networkStatus: "Tốt (4G/5G mạnh)",
      smartInfra: ["Có mã QR thuyết minh", "Có màn hình tương tác"],
      degradationStatus: "Bình thường/Tốt",
      culturalRisk: "Thấp/An toàn",
      mediaStats: { photos: 32, videoRes: "4K", hasDocx: true, has360: true },
      tags: ["Phượng Hoàng Trung Đô", "Vua Quang Trung", "Núi Quyết", "TP. Vinh"],
      visitorTarget: "Nội địa & Quốc tế",
      season: "Quanh năm (Lễ hội mùa Xuân & Thu)",
      rating: 4.8,
      annualVisitors: 620000
    },
    {
      id: "NA-T1-004",
      name: "Đền Ông Hoàng Mười (Mỏ Hạc Linh Từ)",
      nameEn: "Ong Hoang Muoi Temple",
      category: "LE_HOI",
      categoryLabel: "Lễ hội / Tâm linh",
      routeId: "ROUTE_01",
      routeCode: "Tuyến 1",
      address: "Làng Xuân Am",
      commune: "Xã Hưng Thịnh",
      district: "Huyện Hưng Nguyên",
      lat: 18.6345,
      lng: 105.6391,
      openingHours: "06:00 - 21:00 (Hằng ngày)",
      ticketPrice: "Miễn phí",
      phone: "0238 3762 415",
      website: "https://hungnguyen.nghean.gov.vn",
      coreServices: ["Bãi đỗ xe", "Nhà hàng/Ăn uống", "Hướng dẫn viên tại điểm"],
      nearbyServices: ["Trạm xăng (<2km)", "ATM/Ngân hàng", "Điểm mua sắm đặc sản"],
      tangibleValue: "Ngôi đền cổ xây dựng từ thời Hậu Lê (1634) bên ngã ba sông Lam - sông Mộc, kiến trúc Tam tòa Thánh Mẫu chạm khắc long, lân, quy, phượng tinh xảo và 21 đạo sắc phong.",
      intangibleValue: "Lễ hội Đền Ông Hoàng Mười (10/10 âm lịch) gắn với tín ngưỡng thờ Mẫu Tam phủ của người Việt (Di sản UNESCO) và nghi lễ rước sắc trên sông.",
      historicalStory: "Đền thờ Đức Quan Hoàng Mười – vị quan văn võ song toàn trong tín ngưỡng Tứ Phủ, được nhân dân xứ Nghệ đồng nhất với các danh tướng Lê Khôi, Nguyễn Duy Lạc luôn che chở dân lành.",
      networkStatus: "Tốt (4G/5G mạnh)",
      smartInfra: ["Có mã QR thuyết minh"],
      degradationStatus: "Bình thường/Tốt",
      culturalRisk: "Thấp/An toàn",
      mediaStats: { photos: 28, videoRes: "4K", hasDocx: true, has360: false },
      tags: ["Lễ hội", "Đền Ông Hoàng Mười", "Hưng Nguyên", "Tâm linh", "Thờ Mẫu"],
      visitorTarget: "Khách nội địa",
      season: "Mùa xuân & Tháng 10 âm lịch",
      rating: 4.9,
      annualVisitors: 950000
    },
    {
      id: "NA-T1-005",
      name: "Thành cổ Vinh & Bảo tàng Xô Viết Nghệ Tĩnh",
      nameEn: "Vinh Ancient Citadel & Nghe Tinh Soviet Museum",
      category: "DI_TICH",
      categoryLabel: "Di tích / Thắng cảnh",
      routeId: "ROUTE_01",
      routeCode: "Tuyến 1",
      address: "Số 10 Đào Tấn",
      commune: "Phường Cửa Nam",
      district: "TP. Vinh",
      lat: 18.6796,
      lng: 105.6681,
      openingHours: "07:30 - 17:00 (Thứ 3 - Chủ Nhật)",
      ticketPrice: "20.000 VNĐ/lượt",
      phone: "0238 3844 651",
      website: "https://btxvnt.org.vn",
      coreServices: ["Bãi đỗ xe", "Hướng dẫn viên tại điểm"],
      nearbyServices: ["Trạm xăng (<2km)", "ATM/Ngân hàng", "Trạm y tế/Bệnh viện", "Điểm mua sắm đặc sản"],
      tangibleValue: "Ba cổng thành cổ hình lục giác bằng đá ong từ thời vua Gia Long (1804), hào thành cổ và hệ thống trưng bày hơn 16.000 hiện vật của phong trào Xô Viết Nghệ Tĩnh 1930-1931.",
      intangibleValue: "Hoạt động giáo dục truyền thống cách mạng, lễ tưởng niệm các chiến sĩ Xô Viết Nghệ Tĩnh ngày 12/9 hằng năm.",
      historicalStory: "Thành Nghệ An được xây dựng năm 1804 bằng đất và nâng cấp bằng đá ong năm 1831 dưới triều Minh Mạng; bên trong từng là Nhà lao Vinh – nơi giam giữ hàng nghìn chiến sĩ yêu nước.",
      networkStatus: "Tốt (4G/5G mạnh)",
      smartInfra: ["Có mã QR thuyết minh", "Có màn hình tương tác"],
      degradationStatus: "Xuống cấp nhẹ",
      culturalRisk: "Thấp/An toàn",
      mediaStats: { photos: 35, videoRes: "FHD", hasDocx: true, has360: true },
      tags: ["Thành cổ Vinh", "Bảo tàng", "Xô Viết Nghệ Tĩnh", "TP. Vinh"],
      visitorTarget: "Nội địa & Quốc tế",
      season: "Quanh năm",
      rating: 4.7,
      annualVisitors: 380000
    },
    {
      id: "NA-T1-006",
      name: "Đền Cuông & Lễ hội Đền Cuông",
      nameEn: "Cuong Temple Historical Relic",
      category: "LE_HOI",
      categoryLabel: "Lễ hội / Di tích",
      routeId: "ROUTE_01",
      routeCode: "Tuyến 1",
      address: "Núi Mộ Dạ, Quốc lộ 1A",
      commune: "Xã Diễn An",
      district: "Huyện Diễn Châu",
      lat: 18.9214,
      lng: 105.5961,
      openingHours: "06:30 - 18:00 (Hằng ngày)",
      ticketPrice: "Miễn phí",
      phone: "0238 3621 510",
      website: "https://dienchau.nghean.gov.vn",
      coreServices: ["Bãi đỗ xe", "Nhà hàng/Ăn uống", "Hướng dẫn viên tại điểm"],
      nearbyServices: ["Trạm xăng (<2km)", "ATM/Ngân hàng"],
      tangibleValue: "Kiến trúc Tam quan, Thượng - Trung - Hạ điện tựa lưng vào núi Mộ Dạ, nhìn ra biển Đông (Cửa Hiền), lưu giữ nhiều cổ vật đá và đồ thờ chạm lộng thời Nguyễn.",
      intangibleValue: "Lễ hội Đền Cuông (14-16 tháng 2 âm lịch) - Di sản văn hóa phi vật thể Quốc gia với nghi lễ rước kiệu Vua, múa lân và hát tuồng cổ.",
      historicalStory: "Gắn liền với truyền thuyết Thục Phán An Dương Vương cùng công chúa Mỵ Châu chạy về phía Nam đến núi Mộ Dạ và hóa thân xuống biển tại Cửa Hiền.",
      networkStatus: "Tốt (4G/5G mạnh)",
      smartInfra: ["Có mã QR thuyết minh"],
      degradationStatus: "Bình thường/Tốt",
      culturalRisk: "Thấp/An toàn",
      mediaStats: { photos: 24, videoRes: "FHD", hasDocx: true, has360: false },
      tags: ["Đền Cuông", "An Dương Vương", "Diễn Châu", "Lễ hội truyền thống"],
      visitorTarget: "Khách nội địa",
      season: "Tháng 2 âm lịch & Quanh năm",
      rating: 4.7,
      annualVisitors: 410000
    },
    {
      id: "NA-T1-007",
      name: "Chùa Đại Tuệ (Đỉnh núi Đại Huệ)",
      nameEn: "Dai Tue Pagoda",
      category: "DI_TICH",
      categoryLabel: "Di tích / Tâm linh",
      routeId: "ROUTE_01",
      routeCode: "Tuyến 1",
      address: "Đỉnh núi Đại Huệ",
      commune: "Xã Nam Anh",
      district: "Huyện Nam Đàn",
      lat: 18.7185,
      lng: 105.5124,
      openingHours: "06:00 - 18:00 (Hằng ngày)",
      ticketPrice: "Miễn phí",
      phone: "0238 3829 666",
      website: "https://chuadaitue.vn",
      coreServices: ["Bãi đỗ xe", "Nhà hàng/Ăn uống", "Hướng dẫn viên tại điểm"],
      nearbyServices: ["Điểm mua sắm đặc sản"],
      tangibleValue: "Ngôi chùa nằm ở độ cao gần 500m trên đỉnh núi Đại Huệ, sở hữu 4 kỷ lục Việt Nam: Hồ Tiên trên núi, hệ thống tượng Phật bằng hồng ngọc, tượng bằng gỗ dâu nguyên khối và câu đối thư pháp thuần Việt nhiều nhất.",
      intangibleValue: "Không gian thiền định Phật giáo Đại thừa và lễ hội Khai bút đầu xuân truyền thống thu hút đông đảo học sinh, du khách.",
      historicalStory: "Tương truyền chùa có từ thời Mai Hắc Đế (thế kỷ VIII); đến năm 1789 vua Quang Trung từng dừng chân làm lễ cầu Phật Đại Tuệ phù trợ cho cuộc hành quân thần tốc ra Thăng Long.",
      networkStatus: "Tốt (4G/5G mạnh)",
      smartInfra: ["Có mã QR thuyết minh"],
      degradationStatus: "Bình thường/Tốt",
      culturalRisk: "Thấp/An toàn",
      mediaStats: { photos: 38, videoRes: "4K", hasDocx: true, has360: true },
      tags: ["Chùa Đại Tuệ", "Nam Đàn", "Du lịch tâm linh", "Núi Đại Huệ"],
      visitorTarget: "Nội địa & Quốc tế",
      season: "Quanh năm (Đẹp nhất mùa Xuân)",
      rating: 4.8,
      annualVisitors: 540000
    },
    {
      id: "NA-T1-008",
      name: "Làng nghề Tương Nam Đàn & Trung tâm Dân ca Ví Giặm",
      nameEn: "Nam Dan Soy Sauce Craft Village & Vi Giam Folk Song Center",
      category: "NGHE_THUAT",
      categoryLabel: "Nghệ thuật dân gian & Làng nghề",
      routeId: "ROUTE_01",
      routeCode: "Tuyến 1",
      address: "Khối Phan Bội Châu",
      commune: "Thị trấn Nam Đàn",
      district: "Huyện Nam Đàn",
      lat: 18.6982,
      lng: 105.4926,
      openingHours: "07:30 - 17:30",
      ticketPrice: "Miễn phí trải nghiệm",
      phone: "0912 456 789",
      website: "https://dulichnghean.gov.vn",
      coreServices: ["Bãi đỗ xe", "Nhà hàng/Ăn uống", "Hướng dẫn viên tại điểm"],
      nearbyServices: ["Trạm xăng (<2km)", "ATM/Ngân hàng", "Điểm mua sắm đặc sản"],
      tangibleValue: "Không gian sân gạch chum tương cổ truyền của các hộ nghệ nhân và nhà trình diễn Dân ca Ví, Giặm bên dòng sông Lam.",
      intangibleValue: "Di sản văn hóa phi vật thể đại diện của nhân loại Dân ca Ví, Giặm Nghệ Tĩnh (UNESCO 2014) kết hợp quy trình ủ mốc tương nếp, đậu tương thủ công truyền thống.",
      historicalStory: "Từ xưa câu ca 'Tương Nam Đàn, nhút Thanh Chương' cùng điệu Ví phường vải Kim Liên đã hun đúc tâm hồn hào sảng, sâu lắng của người dân xứ Nghệ.",
      networkStatus: "Tốt (4G/5G mạnh)",
      smartInfra: ["Có mã QR thuyết minh"],
      degradationStatus: "Bình thường/Tốt",
      culturalRisk: "Trung bình (Cần bảo tồn)",
      mediaStats: { photos: 22, videoRes: "4K", hasDocx: true, has360: false },
      tags: ["Dân ca Ví Giặm", "Làng nghề", "Tương Nam Đàn", "UNESCO", "Đặc sản"],
      visitorTarget: "Nội địa & Quốc tế",
      season: "Quanh năm",
      rating: 4.7,
      annualVisitors: 210000
    },
    {
      id: "NA-T1-010",
      name: "Trường Đại học Vinh (Cơ sở 1)",
      nameEn: "Vinh University Main Campus",
      category: "CONG_DONG",
      categoryLabel: "Văn hóa & Giáo dục",
      routeId: "ROUTE_01",
      routeCode: "Tuyến 1",
      address: "182 Lê Duẩn",
      commune: "Phường Bến Thủy",
      district: "TP. Vinh",
      lat: 18.6584,
      lng: 105.6953,
      openingHours: "07:00 - 21:00 (Hằng ngày)",
      ticketPrice: "Miễn phí",
      phone: "0238 3855 452",
      website: "https://vinhuni.edu.vn",
      coreServices: ["Bãi đỗ xe", "Nhà hàng/Ăn uống", "Hướng dẫn viên tại điểm"],
      nearbyServices: ["Trạm xăng (<2km)", "ATM/Ngân hàng", "Trạm y tế/Bệnh viện", "Điểm mua sắm đặc sản"],
      tangibleValue: "Khuôn viên đại học trọng điểm quốc gia rộng 14 ha với Tháp truyền thống, Trung tâm Thư viện Nguyễn Thúc Hào 8 tầng hiện đại, Quảng trường sinh viên và khu liên hợp thể thao.",
      intangibleValue: "Truyền thống hiếu học xứ Nghệ, phong trào học sinh sinh viên kháng chiến và không gian giao lưu văn hóa quốc tế.",
      historicalStory: "Thành lập năm 1959, tiền thân là Trường Đại học Sư phạm Vinh - cái nôi đào tạo nhân tài, nhà giáo, nhà khoa học lớn cho cả nước. Trường được phong tặng danh hiệu Anh hùng Lao động thời kỳ đổi mới.",
      networkStatus: "Tốt (4G/5G mạnh)",
      smartInfra: ["Có mã QR thuyết minh", "Thư viện số"],
      degradationStatus: "Rất tốt/Hiện đại",
      culturalRisk: "Thấp/An toàn",
      mediaStats: { photos: 40, videoRes: "4K", hasDocx: true, has360: true },
      tags: ["Đại học Vinh", "TP. Vinh", "Giáo dục", "Bến Thủy", "Thư viện"],
      visitorTarget: "Nội địa & Quốc tế",
      season: "Quanh năm",
      rating: 4.8,
      annualVisitors: 450000
    },

    // ================= TUYẾN 2: TÂY NAM & DU LỊCH SINH THÁI =================
    {
      id: "NA-T2-001",
      name: "Vườn Quốc gia Pù Mát & Thác Kèm",
      nameEn: "Pu Mat National Park & Kem Waterfall",
      category: "SINH_THAI",
      categoryLabel: "Du lịch Sinh thái",
      routeId: "ROUTE_02",
      routeCode: "Tuyến 2",
      address: "Xã Chi Khê & Xã Yên Khê",
      commune: "Xã Chi Khê",
      district: "Huyện Con Cuông",
      lat: 18.9667,
      lng: 104.8056,
      openingHours: "07:00 - 17:30 (Hằng ngày)",
      ticketPrice: "60.000 VNĐ/lượt",
      phone: "0238 3873 374",
      website: "https://pumat.vn",
      coreServices: ["Bãi đỗ xe", "Nhà hàng/Ăn uống", "Cơ sở lưu trú", "Hướng dẫn viên tại điểm"],
      nearbyServices: ["Trạm y tế/Bệnh viện", "Điểm mua sắm đặc sản"],
      tangibleValue: "Vùng lõi Khu dự trữ sinh quyển thế giới miền Tây Nghệ An rộng 94.804 ha; Thác Kèm cao 150m đổ trắng xóa từ đại ngàn Trường Sơn; Bảo tàng thiên nhiên mở.",
      intangibleValue: "Tri thức sinh thái bản địa, nghề đan lát mây tre, văn hóa cồng chiêng, nhảy sạp và rượu cần của đồng bào Thái và tộc người Đan Lai.",
      historicalStory: "Trong tiếng Thái, 'Pù Mát' nghĩa là 'Đỉnh núi cao'; đây là nơi phát hiện loài thú quý hiếm Sao La (Pseudoryx nghetinhensis) năm 1992 gây chấn động giới sinh học quốc tế.",
      networkStatus: "Trung bình (Yếu)",
      smartInfra: ["Có mã QR thuyết minh"],
      degradationStatus: "Bình thường/Tốt",
      culturalRisk: "Thấp/An toàn",
      mediaStats: { photos: 55, videoRes: "4K", hasDocx: true, has360: true },
      tags: ["Vườn quốc gia Pù Mát", "Thác Kèm", "Con Cuông", "Sinh thái", "UNESCO"],
      visitorTarget: "Nội địa & Quốc tế",
      season: "Tháng 3 - Tháng 10",
      rating: 4.9,
      annualVisitors: 320000
    },
    {
      id: "NA-T2-002",
      name: "Đảo Chè Thanh Chương (Đập Cầu Cau)",
      nameEn: "Thanh Chuong Tea Islands",
      category: "SINH_THAI",
      categoryLabel: "Du lịch Sinh thái",
      routeId: "ROUTE_02",
      routeCode: "Tuyến 2",
      address: "Đường Hồ Chí Minh",
      commune: "Xã Thanh An",
      district: "Huyện Thanh Chương",
      lat: 18.7582,
      lng: 105.3145,
      openingHours: "06:30 - 18:00 (Hằng ngày)",
      ticketPrice: "Miễn phí vào cổng (Thuyền máy: 100.000 - 150.000 VNĐ/chuyến)",
      phone: "0978 234 567",
      website: "https://thanhchuong.nghean.gov.vn",
      coreServices: ["Bãi đỗ xe", "Nhà hàng/Ăn uống", "Cơ sở lưu trú", "Hướng dẫn viên tại điểm"],
      nearbyServices: ["Trạm xăng (<2km)", "Điểm mua sắm đặc sản"],
      tangibleValue: "Hơn 38 ốc đảo chè xanh mướt xếp tầng bậc như vân tay nổi giữa lòng hồ đập Cầu Cau rộng hơn 80ha.",
      intangibleValue: "Văn hóa thu hái, sao chế chè xanh xứ Nghệ kết hợp thưởng thức đặc sản gà đồi Thanh Chương, nhút mít truyền thống.",
      historicalStory: "Từ vùng đồi bán sơn địa khô cằn bên đập thủy lợi Cầu Cau, người dân Thanh Chương đã cải tạo thành những ốc đảo chè độc đáo bậc nhất miền Trung.",
      networkStatus: "Tốt (4G/5G mạnh)",
      smartInfra: ["Có mã QR thuyết minh"],
      degradationStatus: "Bình thường/Tốt",
      culturalRisk: "Thấp/An toàn",
      mediaStats: { photos: 48, videoRes: "4K", hasDocx: true, has360: true },
      tags: ["Đảo chè", "Thanh Chương", "Sinh thái", "Đường mòn Hồ Chí Minh"],
      visitorTarget: "Nội địa & Quốc tế",
      season: "Quanh năm",
      rating: 4.8,
      annualVisitors: 450000
    },
    {
      id: "NA-T2-003",
      name: "Khu di tích lịch sử Quốc gia Truông Bồn",
      nameEn: "Truong Bon National Historical Relic Site",
      category: "DI_TICH",
      categoryLabel: "Di tích / Lịch sử",
      routeId: "ROUTE_02",
      routeCode: "Tuyến 2",
      address: "Quốc lộ 15A",
      commune: "Xã Mỹ Sơn",
      district: "Huyện Đô Lương",
      lat: 18.8825,
      lng: 105.3842,
      openingHours: "07:00 - 17:30 (Hằng ngày)",
      ticketPrice: "Miễn phí",
      phone: "0238 3719 555",
      website: "https://truongbon.vn",
      coreServices: ["Bãi đỗ xe", "Hướng dẫn viên tại điểm"],
      nearbyServices: ["Trạm xăng (<2km)", "ATM/Ngân hàng", "Trạm y tế/Bệnh viện"],
      tangibleValue: "Khu mộ và Nhà tưởng niệm 13 chiến sĩ Thanh niên xung phong 'Tiểu đội cảm tử', quảng trường trung tâm, bức phù điêu đá quy mô lớn rộng 47ha.",
      intangibleValue: "Lễ tưởng niệm các Anh hùng liệt sĩ Truông Bồn (31/10 hằng năm) và hành trình 'Về nguồn' giáo dục lòng yêu nước.",
      historicalStory: "Rạng sáng ngày 31/10/1968, chỉ vài giờ trước khi Mỹ tuyên bố ngừng ném bom miền Bắc, 13 chiến sĩ TNXP Đại đội 317 đã anh dũng hy sinh khi đang san lấp hố bom thông đường ra tiền tuyến.",
      networkStatus: "Tốt (4G/5G mạnh)",
      smartInfra: ["Có mã QR thuyết minh", "Có màn hình tương tác"],
      degradationStatus: "Bình thường/Tốt",
      culturalRisk: "Thấp/An toàn",
      mediaStats: { photos: 40, videoRes: "4K", hasDocx: true, has360: true },
      tags: ["Truông Bồn", "Đô Lương", "Di tích lịch sử", "Thanh niên xung phong"],
      visitorTarget: "Nội địa & Quốc tế",
      season: "Quanh năm (Trọng điểm tháng 7 & tháng 10)",
      rating: 4.9,
      annualVisitors: 780000
    },
    {
      id: "NA-T2-004",
      name: "Bản Du lịch Cộng đồng Khe Rạn & Sông Giăng",
      nameEn: "Khe Ran Community Tourism Village & Giang River",
      category: "CONG_DONG",
      categoryLabel: "Du lịch Cộng đồng",
      routeId: "ROUTE_02",
      routeCode: "Tuyến 2",
      address: "Bản Khe Rạn",
      commune: "Xã Bồng Khê",
      district: "Huyện Con Cuông",
      lat: 19.0358,
      lng: 104.8625,
      openingHours: "Mở cửa 24/24",
      ticketPrice: "Miễn phí vào bản (Homestay từ 120.000 VNĐ/đêm)",
      phone: "0945 612 889",
      website: "https://concuong.nghean.gov.vn",
      coreServices: ["Bãi đỗ xe", "Nhà hàng/Ăn uống", "Cơ sở lưu trú", "Hướng dẫn viên tại điểm"],
      nearbyServices: ["Trạm xăng (<2km)", "ATM/Ngân hàng", "Trạm y tế/Bệnh viện", "Điểm mua sắm đặc sản"],
      tangibleValue: "Quần thể hơn 150 nhà sàn cổ của người Thái nằm bên dòng sông Lam và cầu treo Bồng Khê; bến thuyền du ngoạn đập Phà Lài - sông Giăng.",
      intangibleValue: "Lễ buộc chỉ cổ tay cầu may, múa khắc luống, hát xuối, nhảy sạp bên bếp lửa và ẩm thực truyền thống người Thái (mọc, cá mát nướng, cơm lam, rượu cần).",
      historicalStory: "Bản Khe Rạn là mô hình du lịch cộng đồng tiên phong của miền Tây Nghệ An, nơi đồng bào dân tộc Thái tự quản lý homestay và gìn giữ bản sắc văn hóa nguyên bản.",
      networkStatus: "Tốt (4G/5G mạnh)",
      smartInfra: ["Có mã QR thuyết minh"],
      degradationStatus: "Bình thường/Tốt",
      culturalRisk: "Trung bình (Cần bảo tồn)",
      mediaStats: { photos: 34, videoRes: "4K", hasDocx: true, has360: false },
      tags: ["Du lịch cộng đồng", "Bản Khe Rạn", "Con Cuông", "Văn hóa Thái", "Sông Giăng"],
      visitorTarget: "Nội địa & Quốc tế",
      season: "Quanh năm",
      rating: 4.8,
      annualVisitors: 195000
    },
    {
      id: "NA-T2-005",
      name: "Rừng Săng Lẻ Tương Dương",
      nameEn: "Tuong Duong Lagerstroemia Forest",
      category: "SINH_THAI",
      categoryLabel: "Du lịch Sinh thái",
      routeId: "ROUTE_02",
      routeCode: "Tuyến 2",
      address: "Quốc lộ 7A, Bản Quang Thịnh",
      commune: "Xã Tam Đình",
      district: "Huyện Tương Dương",
      lat: 19.1842,
      lng: 104.6215,
      openingHours: "Mở cửa 24/24",
      ticketPrice: "Miễn phí",
      phone: "0238 3874 115",
      website: "https://tuongduong.nghean.gov.vn",
      coreServices: ["Bãi đỗ xe", "Nhà hàng/Ăn uống"],
      nearbyServices: ["Điểm mua sắm đặc sản"],
      tangibleValue: "Khu rừng săng lẻ (bằng lăng rừng) nguyên sinh rộng hơn 70ha với hàng vạn cây cổ thụ cao 30-40m phủ bóng mát xuyên suốt Quốc lộ 7A.",
      intangibleValue: "Quy ước cộng đồng bảo vệ rừng thiêng của đồng bào Thái xã Tam Đình cùng văn hóa chợ phiên vùng cao.",
      historicalStory: "Được mệnh danh là 'Lá phổi xanh' của vùng Tây Nam Nghệ An, rừng săng lẻ thay lá bốn mùa từ xanh non, tím biếc hoa bằng lăng đến vàng rực mùa đông.",
      networkStatus: "Trung bình (Yếu)",
      smartInfra: ["Có mã QR thuyết minh"],
      degradationStatus: "Bình thường/Tốt",
      culturalRisk: "Thấp/An toàn",
      mediaStats: { photos: 30, videoRes: "4K", hasDocx: true, has360: true },
      tags: ["Rừng Săng Lẻ", "Tương Dương", "Sinh thái", "Quốc lộ 7"],
      visitorTarget: "Nội địa & Quốc tế",
      season: "Đẹp nhất mùa Xuân & mùa Hè",
      rating: 4.8,
      annualVisitors: 160000
    },
    {
      id: "NA-T2-006",
      name: "Bản Du lịch Cộng đồng Cổng trời Mường Lống",
      nameEn: "Muong Long Cloud Valley & Mong Community Village",
      category: "CONG_DONG",
      categoryLabel: "Du lịch Cộng đồng & Sinh thái",
      routeId: "ROUTE_02",
      routeCode: "Tuyến 2",
      address: "Xã Mường Lống",
      commune: "Xã Mường Lống",
      district: "Huyện Kỳ Sơn",
      lat: 19.4125,
      lng: 104.1852,
      openingHours: "Mở cửa 24/24",
      ticketPrice: "30.000 VNĐ/lượt (Điểm săn mây)",
      phone: "0963 888 912",
      website: "https://kyson.nghean.gov.vn",
      coreServices: ["Bãi đỗ xe", "Nhà hàng/Ăn uống", "Cơ sở lưu trú", "Hướng dẫn viên tại điểm"],
      nearbyServices: ["Trạm y tế/Bệnh viện", "Điểm mua sắm đặc sản"],
      tangibleValue: "Thung lũng trên độ cao 1.500m so với mực nước biển được mệnh danh là 'Sa Pa xứ Nghệ', biển mây bồng bềnh, vườn mận tam hoa, đào cổ thụ và nhà gỗ Pơ-mu của người Mông.",
      intangibleValue: "Nghệ thuật múa khèn Mông, thêu váy thổ cẩm sáp ong, lễ hội chọi bò và Tết độc lập của đồng bào Mông vùng biên viễn.",
      historicalStory: "Từ một thung lũng xa xôi trên đỉnh Trường Sơn, Mường Lống đã vươn lên thành điểm sáng du lịch sinh thái - cộng đồng với khí hậu mát lạnh quanh năm dưới 25 độ C.",
      networkStatus: "Trung bình (Yếu)",
      smartInfra: ["Có mã QR thuyết minh"],
      degradationStatus: "Bình thường/Tốt",
      culturalRisk: "Trung bình (Cần bảo tồn)",
      mediaStats: { photos: 42, videoRes: "4K", hasDocx: true, has360: true },
      tags: ["Mường Lống", "Kỳ Sơn", "Săn mây", "Văn hóa Mông", "Du lịch cộng đồng"],
      visitorTarget: "Nội địa & Quốc tế",
      season: "Tháng 10 - Tháng 4 (Mùa mây & Hoa đào, Hoa mận)",
      rating: 4.9,
      annualVisitors: 125000
    },

    // ================= TUYẾN 3: TÂY BẮC & PHỦ QUỲ =================
    {
      id: "NA-T3-001",
      name: "Làng nghề Thổ cẩm & Du lịch Cộng đồng Bản Hoa Tiến",
      nameEn: "Hoa Tien Brocade Craft & Community Village",
      category: "LANG_NGHE",
      categoryLabel: "Làng nghề / Cộng đồng",
      routeId: "ROUTE_03",
      routeCode: "Tuyến 3",
      address: "Bản Hoa Tiến",
      commune: "Xã Châu Tiến",
      district: "Huyện Quỳ Châu",
      lat: 19.5612,
      lng: 105.1185,
      openingHours: "07:00 - 18:00 (Hằng ngày)",
      ticketPrice: "Miễn phí tham quan làng nghề",
      phone: "0238 3884 112",
      website: "https://quychau.nghean.gov.vn",
      coreServices: ["Bãi đỗ xe", "Nhà hàng/Ăn uống", "Cơ sở lưu trú", "Hướng dẫn viên tại điểm"],
      nearbyServices: ["Trạm xăng (<2km)", "ATM/Ngân hàng", "Điểm mua sắm đặc sản"],
      tangibleValue: "Hơn 200 nếp nhà sàn truyền thống của người Thái cổ nằm bên bờ sông Hiếu; hệ thống guồng nước (cọn nước) tự nhiên và các khung cửi gỗ dệt tay.",
      intangibleValue: "Quy trình trồng dâu, nuôi tằm, ươm tơ, nhuộm màu tự nhiên từ vỏ cây, lá rừng và kỹ thuật dệt thổ cẩm hoa văn rồng, phượng, hươu sao tinh xảo của phụ nữ Thái.",
      historicalStory: "Bản Hoa Tiến (Mường Chiêng Ngam xưa) là cái nôi văn hóa Thái vùng Tây Bắc Nghệ An; sản phẩm thổ cẩm Hoa Tiến hiện đã xuất khẩu sang nhiều nước châu Âu và Nhật Bản.",
      networkStatus: "Tốt (4G/5G mạnh)",
      smartInfra: ["Có mã QR thuyết minh"],
      degradationStatus: "Bình thường/Tốt",
      culturalRisk: "Trung bình (Cần bảo tồn)",
      mediaStats: { photos: 36, videoRes: "4K", hasDocx: true, has360: true },
      tags: ["Làng nghề", "Thổ cẩm Hoa Tiến", "Quỳ Châu", "Du lịch cộng đồng", "Văn hóa Thái"],
      visitorTarget: "Nội địa & Quốc tế",
      season: "Quanh năm (Lễ hội tháng Giêng)",
      rating: 4.8,
      annualVisitors: 145000
    },
    {
      id: "NA-T3-002",
      name: "Danh thắng Hang Bua & Lễ hội Hang Bua",
      nameEn: "Hang Bua Grotto & Traditional Festival",
      category: "LE_HOI",
      categoryLabel: "Lễ hội / Danh thắng",
      routeId: "ROUTE_03",
      routeCode: "Tuyến 3",
      address: "Dãy núi Phá Én",
      commune: "Xã Châu Tiến",
      district: "Huyện Quỳ Châu",
      lat: 19.5845,
      lng: 105.0824,
      openingHours: "07:00 - 17:30",
      ticketPrice: "20.000 VNĐ/lượt",
      phone: "0238 3884 205",
      website: "https://quychau.nghean.gov.vn",
      coreServices: ["Bãi đỗ xe", "Nhà hàng/Ăn uống", "Hướng dẫn viên tại điểm"],
      nearbyServices: ["Điểm mua sắm đặc sản"],
      tangibleValue: "Hang động karst kỳ vĩ trong lòng núi đá vôi Phá Én với 3 cửa hang lớn và hàng trăm khối nhũ đá mang hình thù Ông Tiên đánh cờ, ruộng bậc thang, bó lúa, nhạc cụ cổ.",
      intangibleValue: "Lễ hội Hang Bua (20-22 tháng Giêng âm lịch) với các trò chơi dân gian người Thái: ném còn, nhảy sạp, đánh cồng chiêng, thi người đẹp Hang Bua, hát Nhuôn, Xuối, Lăm.",
      historicalStory: "Gắn với truyền thuyết tình yêu chung thủy của nàng Ni và chàng Ban cùng câu chuyện lịch sử chống giặc ngoại xâm vùng Chiêng Ngam của đồng bào Thái Phủ Quỳ.",
      networkStatus: "Tốt (4G/5G mạnh)",
      smartInfra: ["Có mã QR thuyết minh"],
      degradationStatus: "Bình thường/Tốt",
      culturalRisk: "Thấp/An toàn",
      mediaStats: { photos: 29, videoRes: "4K", hasDocx: true, has360: false },
      tags: ["Hang Bua", "Lễ hội Hang Bua", "Quỳ Châu", "Danh thắng"],
      visitorTarget: "Nội địa & Quốc tế",
      season: "Tháng Giêng âm lịch & Mùa hè",
      rating: 4.7,
      annualVisitors: 180000
    },
    {
      id: "NA-T3-003",
      name: "Đền Cờn & Lễ hội Đền Cờn",
      nameEn: "Con Temple National Relic",
      category: "LE_HOI",
      categoryLabel: "Lễ hội / Di tích",
      routeId: "ROUTE_03",
      routeCode: "Tuyến 3",
      address: "Gò Diệc, Cửa biển Lạch Cờn",
      commune: "Phường Quỳnh Phương",
      district: "TX. Hoàng Mai",
      lat: 19.2518,
      lng: 105.7142,
      openingHours: "06:00 - 20:00 (Hằng ngày)",
      ticketPrice: "Miễn phí",
      phone: "0238 3866 234",
      website: "https://hoangmai.nghean.gov.vn",
      coreServices: ["Bãi đỗ xe", "Nhà hàng/Ăn uống", "Cơ sở lưu trú", "Hướng dẫn viên tại điểm"],
      nearbyServices: ["Trạm xăng (<2km)", "ATM/Ngân hàng", "Trạm y tế/Bệnh viện", "Điểm mua sắm đặc sản"],
      tangibleValue: "Ngôi đền cổ linh thiêng nhất xứ Nghệ ('Nhất Cờn, nhì Quả, tam Bạch Mã, tứ Chiêu Trưng') xây dựng từ thời Trần bên cửa biển Lạch Cờn với 142 hiện vật đá chạm khắc tinh xảo.",
      intangibleValue: "Lễ hội Đền Cờn (19-21 tháng Giêng âm lịch) - Di sản văn hóa phi vật thể Quốc gia với tục 'chạy ói', lễ cầu ngư, đua thuyền trên sông Mai Giang.",
      historicalStory: "Đền thờ Tứ vị Thánh Nương (Thái hậu Dương Nguyệt Quả và hai công chúa triều Nam Tống cùng bảo mẫu) trôi dạt vào cửa Cờn, hiển linh phù trợ các triều đại Trần, Lê và ngư dân đi biển.",
      networkStatus: "Tốt (4G/5G mạnh)",
      smartInfra: ["Có mã QR thuyết minh", "Có màn hình tương tác"],
      degradationStatus: "Bình thường/Tốt",
      culturalRisk: "Thấp/An toàn",
      mediaStats: { photos: 38, videoRes: "4K", hasDocx: true, has360: true },
      tags: ["Đền Cờn", "Hoàng Mai", "Nhất Cờn Nhì Quả", "Lễ hội Cầu ngư"],
      visitorTarget: "Nội địa & Quốc tế",
      season: "Tháng Giêng âm lịch & Mùa du lịch biển",
      rating: 4.9,
      annualVisitors: 820000
    },
    {
      id: "NA-T3-004",
      name: "Cánh đồng Hoa Hướng Dương Nghĩa Đàn",
      nameEn: "Nghia Dan Sunflower Fields",
      category: "SINH_THAI",
      categoryLabel: "Du lịch Sinh thái & Nông nghiệp",
      routeId: "ROUTE_03",
      routeCode: "Tuyến 3",
      address: "Đường Hồ Chí Minh",
      commune: "Xã Nghĩa Sơn",
      district: "Huyện Nghĩa Đàn",
      lat: 19.3542,
      lng: 105.4518,
      openingHours: "06:30 - 17:30",
      ticketPrice: "Miễn phí",
      phone: "0238 3881 122",
      website: "https://nghiadan.nghean.gov.vn",
      coreServices: ["Bãi đỗ xe", "Nhà hàng/Ăn uống"],
      nearbyServices: ["Trạm xăng (<2km)", "ATM/Ngân hàng", "Điểm mua sắm đặc sản"],
      tangibleValue: "Cánh đồng hoa hướng dương rộng gần 100ha lớn nhất Việt Nam nằm dọc đường mòn Hồ Chí Minh bên dòng sông Sào và trang trại bò sữa công nghệ cao.",
      intangibleValue: "Ngày hội Hoa Hướng Dương Nghệ An (tháng 12 hằng năm) kết hợp trình diễn văn hóa cồng chiêng dân tộc Thổ, Thái vùng Phủ Quỳ.",
      historicalStory: "Từ vùng đất đỏ bazan Phủ Quỳ, nông trường công nghệ cao đã kiến tạo nên thảm hoa mặt trời rực rỡ thu hút hàng trăm nghìn du khách mỗi dịp cuối năm.",
      networkStatus: "Tốt (4G/5G mạnh)",
      smartInfra: ["Có mã QR thuyết minh"],
      degradationStatus: "Bình thường/Tốt",
      culturalRisk: "Thấp/An toàn",
      mediaStats: { photos: 50, videoRes: "4K", hasDocx: true, has360: true },
      tags: ["Hoa hướng dương", "Nghĩa Đàn", "Phủ Quỳ", "Lễ hội hoa"],
      visitorTarget: "Nội địa & Quốc tế",
      season: "Tháng 11 - Tháng 1 & Tháng 3 - Tháng 4",
      rating: 4.8,
      annualVisitors: 490000
    },
    {
      id: "NA-T3-005",
      name: "Quần thể Thác Sao Va & Đền Chín Gian",
      nameEn: "Sao Va Waterfall & Nine-Chamber Temple",
      category: "SINH_THAI",
      categoryLabel: "Du lịch Sinh thái & Văn hóa",
      routeId: "ROUTE_03",
      routeCode: "Tuyến 3",
      address: "Xã Tiền Phong & Xã Châu Kim",
      commune: "Xã Tiền Phong",
      district: "Huyện Quế Phong",
      lat: 19.6318,
      lng: 104.9215,
      openingHours: "07:00 - 17:30",
      ticketPrice: "Miễn phí",
      phone: "0238 3885 108",
      website: "https://quephong.nghean.gov.vn",
      coreServices: ["Bãi đỗ xe", "Nhà hàng/Ăn uống", "Cơ sở lưu trú", "Hướng dẫn viên tại điểm"],
      nearbyServices: ["Trạm y tế/Bệnh viện", "Điểm mua sắm đặc sản"],
      tangibleValue: "Thác Sao Va rộng 30m, cao hơn 20m đổ thành nhiều tầng bọt trắng xóa giữa rừng nguyên sinh; cách đó không xa là Đền Chín Gian kiến trúc nhà sàn 9 gian đại diện cho 9 mường cổ.",
      intangibleValue: "Lễ hội Đền Chín Gian (14-16 tháng 2 âm lịch) với lễ hiến trâu tế trời (Xăng Khan) của người Thái cổ vùng Mường Nọc.",
      historicalStory: "Đền Chín Gian được lập từ thế kỷ XIV tại Pú Quái để thờ Thẻn Phạ (Trời), Náng Xỉ Đả và Tạo Xuông – người có công dẫn dắt đồng bào Thái khai bản lập 9 mường vùng Tây Bắc Nghệ An.",
      networkStatus: "Trung bình (Yếu)",
      smartInfra: ["Có mã QR thuyết minh"],
      degradationStatus: "Xuống cấp nhẹ",
      culturalRisk: "Trung bình (Cần bảo tồn)",
      mediaStats: { photos: 31, videoRes: "4K", hasDocx: true, has360: false },
      tags: ["Thác Sao Va", "Đền Chín Gian", "Quế Phong", "Văn hóa 9 Mường"],
      visitorTarget: "Nội địa & Quốc tế",
      season: "Quanh năm (Lễ hội tháng 2 âm lịch)",
      rating: 4.8,
      annualVisitors: 165000
    },
    {
      id: "NA-T3-006",
      name: "Làng văn hóa Quỳnh Đôi & Làng nghề Hương trầm Quỳ Châu",
      nameEn: "Quynh Doi Cultural Scholar Village",
      category: "LANG_NGHE",
      categoryLabel: "Làng nghề & Văn hóa khoa bảng",
      routeId: "ROUTE_03",
      routeCode: "Tuyến 3",
      address: "Xã Quỳnh Đôi",
      commune: "Xã Quỳnh Đôi",
      district: "Huyện Quỳnh Lưu",
      lat: 19.1462,
      lng: 105.6725,
      openingHours: "07:00 - 17:30",
      ticketPrice: "Miễn phí",
      phone: "0238 3864 312",
      website: "https://quynhluu.nghean.gov.vn",
      coreServices: ["Bãi đỗ xe", "Nhà hàng/Ăn uống", "Hướng dẫn viên tại điểm"],
      nearbyServices: ["Trạm xăng (<2km)", "ATM/Ngân hàng", "Điểm mua sắm đặc sản"],
      tangibleValue: "Quần thể 8 di tích lịch sử cấp Quốc gia trong một làng quê: Bia tưởng niệm Nữ sĩ Hồ Xuân Hương, Đền Thần, Nhà thờ họ Hồ, họ Nguyễn, họ Hoàng, giếng cổ và nghề dệt lụa, làm bún bánh truyền thống.",
      intangibleValue: "Truyền thống hiếu học 'Làng Khoa bảng' với hơn 700 bậc đỗ đạt thời phong kiến cùng lễ hội Kỳ Phúc đầu xuân.",
      historicalStory: "Được lập từ năm 1378 dưới thời Trần, làng Quỳnh Đôi nổi danh cả nước với câu phương ngôn 'Bắc Hà Hành Thiện, Hoan Diễn Quỳnh Đôi' – quê hương của 'Bà Chúa Thơ Nôm' Hồ Xuân Hương và Anh hùng Cù Chính Lan.",
      networkStatus: "Tốt (4G/5G mạnh)",
      smartInfra: ["Có mã QR thuyết minh"],
      degradationStatus: "Bình thường/Tốt",
      culturalRisk: "Thấp/An toàn",
      mediaStats: { photos: 27, videoRes: "FHD", hasDocx: true, has360: true },
      tags: ["Làng Quỳnh Đôi", "Hồ Xuân Hương", "Quỳnh Lưu", "Làng khoa bảng", "Làng nghề"],
      visitorTarget: "Nội địa & Quốc tế",
      season: "Quanh năm",
      rating: 4.8,
      annualVisitors: 230000
    }
  ],

  // 3. Lớp Hạ tầng giao thông (Transport Layer - CV 2.1)
  transportNodes: [
    {
      id: "TRANS-01",
      name: "Cảng Hàng không Quốc tế Vinh (Vinh International Airport)",
      type: "SAN_BAY",
      typeLabel: "Sân bay Quốc tế",
      district: "TP. Vinh",
      address: "Xã Nghi Liên, TP. Vinh, Nghệ An",
      lat: 18.7376,
      lng: 105.6708,
      phone: "0238 3851 476",
      description: "Đầu mối hàng không cửa ngõ Bắc Trung Bộ, kết nối các đường bay nội địa (Hà Nội, TP.HCM, Đà Lạt, Buôn Ma Thuột...) và quốc tế."
    },
    {
      id: "TRANS-02",
      name: "Ga Đường sắt Vinh (Ga Vinh)",
      type: "GA_TAU",
      typeLabel: "Ga Đường sắt Bắc - Nam",
      district: "TP. Vinh",
      address: "Số 1 Lê Ninh, Phường Quán Bàu, TP. Vinh",
      lat: 18.6852,
      lng: 105.6642,
      phone: "0238 3853 426",
      description: "Ga chính hạng 1 trên tuyến đường sắt Thống Nhất Bắc - Nam, đón toàn bộ các đoàn tàu SE."
    },
    {
      id: "TRANS-03",
      name: "Bến xe Bắc Vinh",
      type: "BEN_XE",
      typeLabel: "Bến xe khách liên tỉnh",
      district: "TP. Vinh",
      address: "Đường Thăng Long, Xã Nghi Kim, TP. Vinh",
      lat: 18.7285,
      lng: 105.6624,
      phone: "0238 3844 927",
      description: "Trung tâm vận tải hành khách đường bộ kết nối các tuyến nội tỉnh đi Con Cuông, Quỳ Châu, Quế Phong, Kỳ Sơn và liên tỉnh."
    },
    {
      id: "TRANS-04",
      name: "Bến tàu Du lịch Đảo Ngư - Cửa Hội",
      type: "BEN_CANG",
      typeLabel: "Bến tàu du lịch đường thủy",
      district: "TP. Vinh (Cửa Lò)",
      address: "Phường Nghi Hải, Cửa Lò, Nghệ An",
      lat: 18.7654,
      lng: 105.7512,
      phone: "0238 3948 222",
      description: "Bến tàu cao tốc và cáp treo kết nối đất liền Cửa Hội ra đảo Song Ngư và du thuyền sông Lam."
    }
  ],

  // 4. Lớp Dịch vụ phụ trợ (Auxiliary Services Layer - CV 2.1 & Nearby Search CV 2.2)
  auxiliaryServices: [
    {
      id: "SVC-01",
      name: "Khách sạn Mường Thanh Luxury Sông Lam (5 Sao)",
      category: "KHACH_SAN",
      categoryLabel: "Cơ sở lưu trú",
      district: "TP. Vinh",
      address: "Số 13 Quang Trung, TP. Vinh",
      lat: 18.6762,
      lng: 105.6745,
      phone: "0238 3737 666",
      hours: "24/7",
      priceRange: "1.200.000 - 3.500.000 VNĐ/đêm",
      rating: 4.8
    },
    {
      id: "SVC-02",
      name: "Melia Vinpearl Cửa Hội Beach Resort",
      category: "KHACH_SAN",
      categoryLabel: "Cơ sở lưu trú",
      district: "TP. Vinh (Cửa Lò)",
      address: "Đường Bình Minh, Phường Nghi Hải, Cửa Lò",
      lat: 18.7745,
      lng: 105.7428,
      phone: "0238 3829 999",
      hours: "24/7",
      priceRange: "1.800.000 - 5.500.000 VNĐ/đêm",
      rating: 4.9
    },
    {
      id: "SVC-03",
      name: "Khu nghỉ dưỡng Sinh thái Mường Thanh Con Cuông",
      category: "KHACH_SAN",
      categoryLabel: "Cơ sở lưu trú",
      district: "Huyện Con Cuông",
      address: "Khối 2, Thị trấn Con Cuông",
      lat: 19.0485,
      lng: 104.8812,
      phone: "0238 3736 666",
      hours: "24/7",
      priceRange: "800.000 - 1.800.000 VNĐ/đêm",
      rating: 4.6
    },
    {
      id: "SVC-04",
      name: "Nhà hàng Ẩm thực Sen Quê Nam Đàn",
      category: "NHA_HANG",
      categoryLabel: "Nhà hàng / Ăn uống",
      district: "Huyện Nam Đàn",
      address: "Quốc lộ 46, Xóm Sen 2, Xã Kim Liên, Nam Đàn (Cách Cổng Làng Sen 250m)",
      lat: 18.6738,
      lng: 105.5568,
      phone: "0989 123 456",
      hours: "07:30 - 22:00",
      priceRange: "120.000 - 280.000 VNĐ/người",
      rating: 4.7
    },
    {
      id: "SVC-05",
      name: "Nhà hàng Đặc sản Lươn Xứ Nghệ Bà Lan",
      category: "NHA_HANG",
      categoryLabel: "Nhà hàng / Ăn uống",
      district: "TP. Vinh",
      address: "Số 2 Trần Hưng Đạo, Phường Đội Cung, TP. Vinh",
      lat: 18.6738,
      lng: 105.6695,
      phone: "0915 234 888",
      hours: "06:00 - 21:00",
      priceRange: "50.000 - 120.000 VNĐ/người",
      rating: 4.8
    },
    {
      id: "SVC-06",
      name: "Nhà hàng Phố Biển Hải sản Cửa Lò",
      category: "NHA_HANG",
      categoryLabel: "Nhà hàng / Ăn uống",
      district: "TP. Vinh (Cửa Lò)",
      address: "228 Bình Minh, Phường Nghi Hương, Cửa Lò",
      lat: 18.7985,
      lng: 105.7262,
      phone: "0238 3951 888",
      hours: "08:00 - 23:00",
      priceRange: "200.000 - 500.000 VNĐ/người",
      rating: 4.7
    },
    {
      id: "SVC-07",
      name: "Bệnh viện Hữu nghị Đa khoa Nghệ An",
      category: "TRAM_Y_TE",
      categoryLabel: "Bệnh viện / Trạm y tế",
      district: "TP. Vinh",
      address: "Km5 Đại lộ Lê Nin, Xã Nghi Phú, TP. Vinh",
      lat: 18.7115,
      lng: 105.6812,
      phone: "0238 3844 528",
      hours: "Cấp cứu 24/7",
      priceRange: "BHYT & Dịch vụ y tế",
      rating: 4.6
    },
    {
      id: "SVC-08",
      name: "Bệnh viện Đa khoa Khu vực Tây Nam Nghệ An",
      category: "TRAM_Y_TE",
      categoryLabel: "Bệnh viện / Trạm y tế",
      district: "Huyện Con Cuông",
      address: "Xã Bồng Khê, Huyện Con Cuông",
      lat: 19.0412,
      lng: 104.8745,
      phone: "0238 3873 115",
      hours: "Cấp cứu 24/7",
      priceRange: "BHYT & Cấp cứu du lịch",
      rating: 4.5
    },
    {
      id: "SVC-09",
      name: "Bệnh viện Đa khoa Khu vực Tây Bắc Nghệ An",
      category: "TRAM_Y_TE",
      categoryLabel: "Bệnh viện / Trạm y tế",
      district: "TX. Thái Hòa",
      address: "Xã Nghĩa Tiến, TX. Thái Hòa",
      lat: 19.3312,
      lng: 105.4285,
      phone: "0238 3881 335",
      hours: "Cấp cứu 24/7",
      priceRange: "BHYT & Cấp cứu du lịch",
      rating: 4.5
    },
    {
      id: "SVC-10",
      name: "Cụm ATM & Ngân hàng Vietcombank - BIDV Trung tâm Vinh",
      category: "ATM",
      categoryLabel: "ATM / Ngân hàng",
      district: "TP. Vinh",
      address: "Số 2 Nguyễn Thị Minh Khai, TP. Vinh",
      lat: 18.6712,
      lng: 105.6784,
      phone: "1900 545413",
      hours: "ATM 24/7",
      priceRange: "Đổi ngoại tệ & Rút tiền 24/7",
      rating: 4.7
    },
    {
      id: "SVC-11",
      name: "ATM Agribank Khu di tích Kim Liên - Nam Đàn",
      category: "ATM",
      categoryLabel: "ATM / Ngân hàng",
      district: "Huyện Nam Đàn",
      address: "Cổng đón tiếp Làng Sen, Xóm Sen 2, Xã Kim Liên, Nam Đàn",
      lat: 18.6749,
      lng: 105.5561,
      phone: "1900 558818",
      hours: "ATM 24/7",
      priceRange: "Rút tiền & Thanh toán QR",
      rating: 4.6
    },
    {
      id: "SVC-12",
      name: "Trạm xăng dầu Petrolimex Số 01 Quốc lộ 46 (Nam Đàn)",
      category: "TRAM_XANG",
      categoryLabel: "Trạm xăng & Trạm sạc điện",
      district: "Huyện Nam Đàn",
      address: "Quốc lộ 46, trục Làng Sen – Hoàng Trù, Xã Kim Liên, Nam Đàn",
      lat: 18.6761,
      lng: 105.5625,
      phone: "0238 3824 111",
      hours: "05:00 - 23:00",
      priceRange: "Xăng RON95, DO & Trạm sạc xe điện",
      rating: 4.7
    },
    {
      id: "SVC-13",
      name: "Trạm xăng dầu Petrolimex Đường mòn Hồ Chí Minh (Nghĩa Đàn)",
      category: "TRAM_XANG",
      categoryLabel: "Trạm xăng & Trạm sạc điện",
      district: "Huyện Nghĩa Đàn",
      address: "Đường Hồ Chí Minh, Xã Nghĩa Sơn, Nghĩa Đàn",
      lat: 19.3485,
      lng: 105.4465,
      phone: "0238 3881 456",
      hours: "24/7",
      priceRange: "Xăng RON95, DO & Trạm dừng nghỉ",
      rating: 4.6
    },
    {
      id: "SVC-14",
      name: "Trung tâm Đặc sản OCOP Nghệ An & Quà lưu niệm Sen Quê Bác",
      category: "DAC_SAN",
      categoryLabel: "Điểm mua sắm Đặc sản",
      district: "Huyện Nam Đàn",
      address: "Khu vực Cổng Làng Sen, Xóm Sen 2, Xã Kim Liên, Nam Đàn",
      lat: 18.6744,
      lng: 105.5552,
      phone: "0948 555 688",
      hours: "07:00 - 20:00",
      priceRange: "Trà sen, Tương Nam Đàn, Kẹo cu đơ, Thổ cẩm",
      rating: 4.8
    }
  ]
};

// ============================================================================
// 5. DỮ LIỆU KHOANH VÙNG RANH GIỚI (POLYGON ZONING) & ĐỊA DANH THÀNH PHẦN BÊN TRONG
// Khi người dùng tìm kiếm hoặc chọn 1 Khu di tích / Quần thể du lịch (đặc biệt là
// Khu di tích Kim Liên), hệ thống sẽ khoanh vùng toàn bộ ranh giới các phân khu
// và hiển thị chi tiết từng địa danh con bên trong.
// ============================================================================
(function enrichComplexSpatialData() {
  const COMPLEX_DATA = {
    // 1. QUẦN THỂ KHU DI TÍCH LỊCH SỬ QUỐC GIA ĐẶC BIỆT KIM LIÊN (NAM ĐÀN)
    "NA-T1-001": {
          "areaHa": "205 ha (4 cụm di tích chuẩn hóa v3.0: Làng Sen, Hoàng Trù, Núi Chung & Động Tranh)",
          "mapCenter": [
                18.676,
                105.562
          ],
          "bbox": [
                [
                      18.658,
                      105.545
                ],
                [
                      18.715,
                      105.592
                ]
          ],
          "openingHoursSummer": "07:00-11:30, 13:30-17:00",
          "openingHoursWinter": "07:30-12:00, 13:30-17:00",
          "entranceFee": "Miễn phí",
          "isFree": true,
          "boundaryPolygon": [
                [
                      18.673996,
                      105.55329
                ],
                [
                      18.674115,
                      105.553281
                ],
                [
                      18.674984,
                      105.553375
                ],
                [
                      18.675143,
                      105.55339
                ],
                [
                      18.676184,
                      105.553235
                ],
                [
                      18.676861,
                      105.553144
                ],
                [
                      18.676862,
                      105.553319
                ],
                [
                      18.676849,
                      105.553422
                ],
                [
                      18.676809,
                      105.553679
                ],
                [
                      18.676795,
                      105.55377
                ],
                [
                      18.676772,
                      105.554114
                ],
                [
                      18.676673,
                      105.554986
                ],
                [
                      18.6766,
                      105.555557
                ],
                [
                      18.67657,
                      105.555881
                ],
                [
                      18.676551,
                      105.556034
                ],
                [
                      18.676408,
                      105.5573
                ],
                [
                      18.67634,
                      105.557958
                ],
                [
                      18.676334,
                      105.558009
                ],
                [
                      18.67396,
                      105.556684
                ],
                [
                      18.673599,
                      105.55644
                ],
                [
                      18.673584,
                      105.556418
                ],
                [
                      18.673572,
                      105.556401
                ],
                [
                      18.673538,
                      105.55637
                ],
                [
                      18.673498,
                      105.556346
                ],
                [
                      18.673455,
                      105.556332
                ],
                [
                      18.67341,
                      105.556327
                ],
                [
                      18.673365,
                      105.556333
                ],
                [
                      18.672977,
                      105.555726
                ],
                [
                      18.672938,
                      105.555611
                ],
                [
                      18.672925,
                      105.555487
                ],
                [
                      18.672922,
                      105.555453
                ],
                [
                      18.672922,
                      105.555425
                ],
                [
                      18.673063,
                      105.555369
                ],
                [
                      18.673113,
                      105.555438
                ],
                [
                      18.673203,
                      105.555501
                ],
                [
                      18.673541,
                      105.554961
                ],
                [
                      18.673549,
                      105.554936
                ],
                [
                      18.67355,
                      105.554911
                ],
                [
                      18.673544,
                      105.554889
                ],
                [
                      18.673533,
                      105.554867
                ],
                [
                      18.673603,
                      105.554752
                ],
                [
                      18.673912,
                      105.554278
                ],
                [
                      18.673571,
                      105.554057
                ],
                [
                      18.673534,
                      105.554026
                ],
                [
                      18.673609,
                      105.553783
                ],
                [
                      18.673692,
                      105.553537
                ],
                [
                      18.673735,
                      105.553454
                ],
                [
                      18.673808,
                      105.553375
                ],
                [
                      18.67387,
                      105.553334
                ],
                [
                      18.673939,
                      105.553306
                ],
                [
                      18.673996,
                      105.55329
                ]
          ],
          "subZones": [
                {
                      "zoneId": "KL-ZONE-1",
                      "name": "Cụm di tích Làng Sen (Quê nội Chủ tịch Hồ Chí Minh)",
                      "color": "#dc2626",
                      "area": "13.02 ha (ô đường thực tế)",
                      "description": "Xóm Sen 2, xã Kim Liên (gồm 6 điểm di tích KL_01 → KL_06: Cổng đón tiếp Làng Sen, Khu tưởng niệm Chủ tịch Hồ Chí Minh, Di tích Nhà cụ Phó bảng Nguyễn Sinh Sắc, Giếng Cốc, Lò rèn Cố Điền, Cây đa & Sân vận động Làng Sen).",
                      "polygon": [
                            [
                                  18.673996,
                                  105.55329
                            ],
                            [
                                  18.674115,
                                  105.553281
                            ],
                            [
                                  18.674984,
                                  105.553375
                            ],
                            [
                                  18.675143,
                                  105.55339
                            ],
                            [
                                  18.676184,
                                  105.553235
                            ],
                            [
                                  18.676861,
                                  105.553144
                            ],
                            [
                                  18.676862,
                                  105.553319
                            ],
                            [
                                  18.676849,
                                  105.553422
                            ],
                            [
                                  18.676809,
                                  105.553679
                            ],
                            [
                                  18.676795,
                                  105.55377
                            ],
                            [
                                  18.676772,
                                  105.554114
                            ],
                            [
                                  18.676673,
                                  105.554986
                            ],
                            [
                                  18.6766,
                                  105.555557
                            ],
                            [
                                  18.67657,
                                  105.555881
                            ],
                            [
                                  18.676551,
                                  105.556034
                            ],
                            [
                                  18.676408,
                                  105.5573
                            ],
                            [
                                  18.67634,
                                  105.557958
                            ],
                            [
                                  18.676334,
                                  105.558009
                            ],
                            [
                                  18.67396,
                                  105.556684
                            ],
                            [
                                  18.673599,
                                  105.55644
                            ],
                            [
                                  18.673584,
                                  105.556418
                            ],
                            [
                                  18.673572,
                                  105.556401
                            ],
                            [
                                  18.673538,
                                  105.55637
                            ],
                            [
                                  18.673498,
                                  105.556346
                            ],
                            [
                                  18.673455,
                                  105.556332
                            ],
                            [
                                  18.67341,
                                  105.556327
                            ],
                            [
                                  18.673365,
                                  105.556333
                            ],
                            [
                                  18.672977,
                                  105.555726
                            ],
                            [
                                  18.672938,
                                  105.555611
                            ],
                            [
                                  18.672925,
                                  105.555487
                            ],
                            [
                                  18.672922,
                                  105.555453
                            ],
                            [
                                  18.672922,
                                  105.555425
                            ],
                            [
                                  18.673063,
                                  105.555369
                            ],
                            [
                                  18.673113,
                                  105.555438
                            ],
                            [
                                  18.673203,
                                  105.555501
                            ],
                            [
                                  18.673541,
                                  105.554961
                            ],
                            [
                                  18.673549,
                                  105.554936
                            ],
                            [
                                  18.67355,
                                  105.554911
                            ],
                            [
                                  18.673544,
                                  105.554889
                            ],
                            [
                                  18.673533,
                                  105.554867
                            ],
                            [
                                  18.673603,
                                  105.554752
                            ],
                            [
                                  18.673912,
                                  105.554278
                            ],
                            [
                                  18.673571,
                                  105.554057
                            ],
                            [
                                  18.673534,
                                  105.554026
                            ],
                            [
                                  18.673609,
                                  105.553783
                            ],
                            [
                                  18.673692,
                                  105.553537
                            ],
                            [
                                  18.673735,
                                  105.553454
                            ],
                            [
                                  18.673808,
                                  105.553375
                            ],
                            [
                                  18.67387,
                                  105.553334
                            ],
                            [
                                  18.673939,
                                  105.553306
                            ],
                            [
                                  18.673996,
                                  105.55329
                            ]
                      ]
                },
                {
                      "zoneId": "KL-ZONE-2",
                      "name": "Cụm di tích Hoàng Trù (Quê ngoại Chủ tịch Hồ Chí Minh)",
                      "color": "#d97706",
                      "area": "3.1 ha (ô đường thực tế)",
                      "description": "Làng Hoàng Trù, xã Kim Liên (gồm 2 điểm di tích KL_07 → KL_08: Cổng đón tiếp Cụm di tích Hoàng Trù và Cụm di tích Nhà cụ Hoàng Xuân Đường nơi Bác Hồ cất tiếng khóc chào đời ngày 19/5/1890).",
                      "polygon": [
                            [
                                  18.676534,
                                  105.567648
                            ],
                            [
                                  18.676828,
                                  105.567664
                            ],
                            [
                                  18.677177,
                                  105.567726
                            ],
                            [
                                  18.677058,
                                  105.568635
                            ],
                            [
                                  18.677049,
                                  105.568704
                            ],
                            [
                                  18.678052,
                                  105.56878
                            ],
                            [
                                  18.678027,
                                  105.569117
                            ],
                            [
                                  18.677984,
                                  105.56924
                            ],
                            [
                                  18.677901,
                                  105.569391
                            ],
                            [
                                  18.677585,
                                  105.569836
                            ],
                            [
                                  18.677035,
                                  105.569437
                            ],
                            [
                                  18.676885,
                                  105.569343
                            ],
                            [
                                  18.676872,
                                  105.569394
                            ],
                            [
                                  18.67679,
                                  105.569694
                            ],
                            [
                                  18.676126,
                                  105.569331
                            ],
                            [
                                  18.676159,
                                  105.569074
                            ],
                            [
                                  18.676205,
                                  105.569077
                            ],
                            [
                                  18.676225,
                                  105.569074
                            ],
                            [
                                  18.676242,
                                  105.569066
                            ],
                            [
                                  18.676257,
                                  105.569051
                            ],
                            [
                                  18.67628,
                                  105.569015
                            ],
                            [
                                  18.676456,
                                  105.568677
                            ],
                            [
                                  18.676484,
                                  105.568588
                            ],
                            [
                                  18.676487,
                                  105.568571
                            ],
                            [
                                  18.676005,
                                  105.568573
                            ],
                            [
                                  18.675916,
                                  105.568147
                            ],
                            [
                                  18.675898,
                                  105.568039
                            ],
                            [
                                  18.675893,
                                  105.567984
                            ],
                            [
                                  18.675896,
                                  105.567861
                            ],
                            [
                                  18.675918,
                                  105.567597
                            ],
                            [
                                  18.676414,
                                  105.567641
                            ],
                            [
                                  18.676534,
                                  105.567648
                            ]
                      ]
                },
                {
                      "zoneId": "KL-ZONE-3",
                      "name": "Cụm di tích Núi Chung & Đền Chung Sơn",
                      "color": "#7c3aed",
                      "area": "39.24 ha (ô đường thực tế)",
                      "description": "Núi Chung, xã Kim Liên (gồm 2 điểm di tích KL_09 → KL_10: Đền Chung Sơn thờ gia tiên Chủ tịch Hồ Chí Minh và Cụm di tích và cảnh quan Núi Chung).",
                      "polygon": [
                            [
                                  18.66451,
                                  105.561484
                            ],
                            [
                                  18.665121,
                                  105.561658
                            ],
                            [
                                  18.666055,
                                  105.561924
                            ],
                            [
                                  18.666266,
                                  105.561975
                            ],
                            [
                                  18.666372,
                                  105.561989
                            ],
                            [
                                  18.666428,
                                  105.561996
                            ],
                            [
                                  18.666619,
                                  105.561989
                            ],
                            [
                                  18.666686,
                                  105.562298
                            ],
                            [
                                  18.666741,
                                  105.562686
                            ],
                            [
                                  18.666866,
                                  105.563158
                            ],
                            [
                                  18.666985,
                                  105.563349
                            ],
                            [
                                  18.667123,
                                  105.563599
                            ],
                            [
                                  18.667177,
                                  105.563879
                            ],
                            [
                                  18.667212,
                                  105.564216
                            ],
                            [
                                  18.667193,
                                  105.564532
                            ],
                            [
                                  18.666964,
                                  105.56546
                            ],
                            [
                                  18.666865,
                                  105.566013
                            ],
                            [
                                  18.666872,
                                  105.566174
                            ],
                            [
                                  18.666782,
                                  105.566654
                            ],
                            [
                                  18.66669,
                                  105.566966
                            ],
                            [
                                  18.66646,
                                  105.5675
                            ],
                            [
                                  18.666116,
                                  105.568107
                            ],
                            [
                                  18.665947,
                                  105.56832
                            ],
                            [
                                  18.665906,
                                  105.568411
                            ],
                            [
                                  18.665877,
                                  105.568686
                            ],
                            [
                                  18.665805,
                                  105.569065
                            ],
                            [
                                  18.665704,
                                  105.569455
                            ],
                            [
                                  18.6654,
                                  105.569971
                            ],
                            [
                                  18.664905,
                                  105.570446
                            ],
                            [
                                  18.664571,
                                  105.570582
                            ],
                            [
                                  18.664555,
                                  105.57055
                            ],
                            [
                                  18.664535,
                                  105.570522
                            ],
                            [
                                  18.664514,
                                  105.570504
                            ],
                            [
                                  18.664488,
                                  105.570489
                            ],
                            [
                                  18.664424,
                                  105.570461
                            ],
                            [
                                  18.663884,
                                  105.570324
                            ],
                            [
                                  18.663218,
                                  105.570167
                            ],
                            [
                                  18.662906,
                                  105.570073
                            ],
                            [
                                  18.662325,
                                  105.569877
                            ],
                            [
                                  18.662104,
                                  105.569793
                            ],
                            [
                                  18.662072,
                                  105.569771
                            ],
                            [
                                  18.662017,
                                  105.569717
                            ],
                            [
                                  18.661996,
                                  105.569682
                            ],
                            [
                                  18.661806,
                                  105.569207
                            ],
                            [
                                  18.661719,
                                  105.568979
                            ],
                            [
                                  18.661789,
                                  105.568906
                            ],
                            [
                                  18.66184,
                                  105.568824
                            ],
                            [
                                  18.661864,
                                  105.568774
                            ],
                            [
                                  18.661878,
                                  105.568709
                            ],
                            [
                                  18.661897,
                                  105.568504
                            ],
                            [
                                  18.661886,
                                  105.568324
                            ],
                            [
                                  18.661853,
                                  105.568204
                            ],
                            [
                                  18.661833,
                                  105.568166
                            ],
                            [
                                  18.661794,
                                  105.56809
                            ],
                            [
                                  18.6617,
                                  105.567975
                            ],
                            [
                                  18.66159,
                                  105.567876
                            ],
                            [
                                  18.661828,
                                  105.567591
                            ],
                            [
                                  18.661831,
                                  105.567585
                            ],
                            [
                                  18.661832,
                                  105.567576
                            ],
                            [
                                  18.661831,
                                  105.567564
                            ],
                            [
                                  18.661828,
                                  105.56755
                            ],
                            [
                                  18.661818,
                                  105.567526
                            ],
                            [
                                  18.66117,
                                  105.56667
                            ],
                            [
                                  18.660973,
                                  105.566421
                            ],
                            [
                                  18.661338,
                                  105.566157
                            ],
                            [
                                  18.661633,
                                  105.565942
                            ],
                            [
                                  18.661724,
                                  105.565876
                            ],
                            [
                                  18.661985,
                                  105.565666
                            ],
                            [
                                  18.662187,
                                  105.565496
                            ],
                            [
                                  18.662366,
                                  105.565332
                            ],
                            [
                                  18.662468,
                                  105.565231
                            ],
                            [
                                  18.662594,
                                  105.565086
                            ],
                            [
                                  18.662699,
                                  105.564977
                            ],
                            [
                                  18.662842,
                                  105.564846
                            ],
                            [
                                  18.662874,
                                  105.564821
                            ],
                            [
                                  18.66297,
                                  105.564744
                            ],
                            [
                                  18.66307,
                                  105.564664
                            ],
                            [
                                  18.663203,
                                  105.564544
                            ],
                            [
                                  18.663347,
                                  105.5644
                            ],
                            [
                                  18.663617,
                                  105.563998
                            ],
                            [
                                  18.663872,
                                  105.56362
                            ],
                            [
                                  18.664009,
                                  105.563335
                            ],
                            [
                                  18.664094,
                                  105.563104
                            ],
                            [
                                  18.664203,
                                  105.562731
                            ],
                            [
                                  18.664273,
                                  105.562492
                            ],
                            [
                                  18.664387,
                                  105.562061
                            ],
                            [
                                  18.66451,
                                  105.561484
                            ]
                      ]
                },
                {
                      "zoneId": "KL-ZONE-4",
                      "name": "Cụm Động Tranh – Khu mộ bà Hoàng Thị Loan",
                      "color": "#059669",
                      "area": "37.94 ha (ô đường thực tế)",
                      "description": "Núi Động Tranh, xã Nam Giang, huyện Nam Đàn (điểm di tích KL_11: Khu mộ bà Hoàng Thị Loan - thân mẫu Chủ tịch Hồ Chí Minh với mái che cách điệu hình khung cửi và 269 bậc đá).",
                      "polygon": [
                            [
                                  18.707814,
                                  105.579808
                            ],
                            [
                                  18.707964,
                                  105.579824
                            ],
                            [
                                  18.70805,
                                  105.579844
                            ],
                            [
                                  18.708086,
                                  105.57986
                            ],
                            [
                                  18.708119,
                                  105.579878
                            ],
                            [
                                  18.708185,
                                  105.579929
                            ],
                            [
                                  18.708258,
                                  105.580004
                            ],
                            [
                                  18.708354,
                                  105.58012
                            ],
                            [
                                  18.708398,
                                  105.580168
                            ],
                            [
                                  18.708443,
                                  105.580206
                            ],
                            [
                                  18.708479,
                                  105.580227
                            ],
                            [
                                  18.708551,
                                  105.580259
                            ],
                            [
                                  18.708815,
                                  105.580336
                            ],
                            [
                                  18.708874,
                                  105.580357
                            ],
                            [
                                  18.708915,
                                  105.580376
                            ],
                            [
                                  18.708995,
                                  105.580419
                            ],
                            [
                                  18.709388,
                                  105.580616
                            ],
                            [
                                  18.70948,
                                  105.580666
                            ],
                            [
                                  18.709532,
                                  105.580702
                            ],
                            [
                                  18.709577,
                                  105.58075
                            ],
                            [
                                  18.70978,
                                  105.581076
                            ],
                            [
                                  18.709888,
                                  105.581231
                            ],
                            [
                                  18.709968,
                                  105.581357
                            ],
                            [
                                  18.709993,
                                  105.581414
                            ],
                            [
                                  18.71,
                                  105.58144
                            ],
                            [
                                  18.710004,
                                  105.581475
                            ],
                            [
                                  18.710002,
                                  105.581506
                            ],
                            [
                                  18.709995,
                                  105.581537
                            ],
                            [
                                  18.709982,
                                  105.581565
                            ],
                            [
                                  18.709962,
                                  105.581597
                            ],
                            [
                                  18.70991,
                                  105.581663
                            ],
                            [
                                  18.709771,
                                  105.581811
                            ],
                            [
                                  18.709752,
                                  105.58184
                            ],
                            [
                                  18.709722,
                                  105.581906
                            ],
                            [
                                  18.709718,
                                  105.581936
                            ],
                            [
                                  18.709717,
                                  105.581972
                            ],
                            [
                                  18.709722,
                                  105.582009
                            ],
                            [
                                  18.709734,
                                  105.58207
                            ],
                            [
                                  18.709764,
                                  105.582168
                            ],
                            [
                                  18.709806,
                                  105.582276
                            ],
                            [
                                  18.709836,
                                  105.582338
                            ],
                            [
                                  18.709868,
                                  105.58239
                            ],
                            [
                                  18.709907,
                                  105.582446
                            ],
                            [
                                  18.710017,
                                  105.582575
                            ],
                            [
                                  18.710128,
                                  105.582711
                            ],
                            [
                                  18.710168,
                                  105.582769
                            ],
                            [
                                  18.710211,
                                  105.582836
                            ],
                            [
                                  18.710426,
                                  105.583205
                            ],
                            [
                                  18.710546,
                                  105.583402
                            ],
                            [
                                  18.710751,
                                  105.583721
                            ],
                            [
                                  18.710833,
                                  105.583838
                            ],
                            [
                                  18.710907,
                                  105.583934
                            ],
                            [
                                  18.711028,
                                  105.584055
                            ],
                            [
                                  18.71113,
                                  105.58413
                            ],
                            [
                                  18.711264,
                                  105.584222
                            ],
                            [
                                  18.7114,
                                  105.584334
                            ],
                            [
                                  18.711444,
                                  105.584373
                            ],
                            [
                                  18.711501,
                                  105.584435
                            ],
                            [
                                  18.711522,
                                  105.584466
                            ],
                            [
                                  18.711537,
                                  105.58449
                            ],
                            [
                                  18.711552,
                                  105.584533
                            ],
                            [
                                  18.711556,
                                  105.584561
                            ],
                            [
                                  18.711554,
                                  105.584593
                            ],
                            [
                                  18.711545,
                                  105.584619
                            ],
                            [
                                  18.711529,
                                  105.584645
                            ],
                            [
                                  18.711502,
                                  105.584674
                            ],
                            [
                                  18.711469,
                                  105.584701
                            ],
                            [
                                  18.711394,
                                  105.584751
                            ],
                            [
                                  18.711127,
                                  105.584899
                            ],
                            [
                                  18.71085,
                                  105.585066
                            ],
                            [
                                  18.710738,
                                  105.585142
                            ],
                            [
                                  18.710596,
                                  105.585256
                            ],
                            [
                                  18.710458,
                                  105.585354
                            ],
                            [
                                  18.710274,
                                  105.585468
                            ],
                            [
                                  18.710135,
                                  105.58555
                            ],
                            [
                                  18.709822,
                                  105.5857
                            ],
                            [
                                  18.709769,
                                  105.585724
                            ],
                            [
                                  18.709665,
                                  105.585762
                            ],
                            [
                                  18.70956,
                                  105.585786
                            ],
                            [
                                  18.709329,
                                  105.585831
                            ],
                            [
                                  18.709232,
                                  105.585846
                            ],
                            [
                                  18.708944,
                                  105.585882
                            ],
                            [
                                  18.708852,
                                  105.5859
                            ],
                            [
                                  18.708824,
                                  105.585913
                            ],
                            [
                                  18.708804,
                                  105.585928
                            ],
                            [
                                  18.708782,
                                  105.585953
                            ],
                            [
                                  18.708724,
                                  105.586045
                            ],
                            [
                                  18.708664,
                                  105.586171
                            ],
                            [
                                  18.708648,
                                  105.586198
                            ],
                            [
                                  18.708629,
                                  105.586217
                            ],
                            [
                                  18.70861,
                                  105.586228
                            ],
                            [
                                  18.708585,
                                  105.586237
                            ],
                            [
                                  18.708454,
                                  105.586271
                            ],
                            [
                                  18.708384,
                                  105.586293
                            ],
                            [
                                  18.708314,
                                  105.586324
                            ],
                            [
                                  18.708118,
                                  105.586449
                            ],
                            [
                                  18.707884,
                                  105.586614
                            ],
                            [
                                  18.707742,
                                  105.586732
                            ],
                            [
                                  18.707654,
                                  105.586816
                            ],
                            [
                                  18.707549,
                                  105.586909
                            ],
                            [
                                  18.707394,
                                  105.587044
                            ],
                            [
                                  18.707263,
                                  105.587145
                            ],
                            [
                                  18.707052,
                                  105.587296
                            ],
                            [
                                  18.706953,
                                  105.587371
                            ],
                            [
                                  18.706888,
                                  105.587426
                            ],
                            [
                                  18.70677,
                                  105.58754
                            ],
                            [
                                  18.706537,
                                  105.587798
                            ],
                            [
                                  18.706493,
                                  105.587842
                            ],
                            [
                                  18.706472,
                                  105.587857
                            ],
                            [
                                  18.706447,
                                  105.587868
                            ],
                            [
                                  18.706418,
                                  105.587878
                            ],
                            [
                                  18.706364,
                                  105.587887
                            ],
                            [
                                  18.706191,
                                  105.587889
                            ],
                            [
                                  18.706027,
                                  105.587901
                            ],
                            [
                                  18.705944,
                                  105.587912
                            ],
                            [
                                  18.705909,
                                  105.58792
                            ],
                            [
                                  18.70585,
                                  105.587945
                            ],
                            [
                                  18.705818,
                                  105.587964
                            ],
                            [
                                  18.705695,
                                  105.588051
                            ],
                            [
                                  18.705646,
                                  105.588088
                            ],
                            [
                                  18.705708,
                                  105.587761
                            ],
                            [
                                  18.705808,
                                  105.587183
                            ],
                            [
                                  18.705822,
                                  105.587076
                            ],
                            [
                                  18.705819,
                                  105.587
                            ],
                            [
                                  18.705794,
                                  105.58689
                            ],
                            [
                                  18.705736,
                                  105.586679
                            ],
                            [
                                  18.705599,
                                  105.586221
                            ],
                            [
                                  18.705558,
                                  105.586056
                            ],
                            [
                                  18.705543,
                                  105.585972
                            ],
                            [
                                  18.705524,
                                  105.585823
                            ],
                            [
                                  18.70552,
                                  105.585754
                            ],
                            [
                                  18.705539,
                                  105.585177
                            ],
                            [
                                  18.705557,
                                  105.58498
                            ],
                            [
                                  18.705602,
                                  105.584745
                            ],
                            [
                                  18.705645,
                                  105.584564
                            ],
                            [
                                  18.70565,
                                  105.58452
                            ],
                            [
                                  18.705651,
                                  105.584473
                            ],
                            [
                                  18.705645,
                                  105.584422
                            ],
                            [
                                  18.705631,
                                  105.584354
                            ],
                            [
                                  18.705582,
                                  105.584177
                            ],
                            [
                                  18.70556,
                                  105.584121
                            ],
                            [
                                  18.705523,
                                  105.584044
                            ],
                            [
                                  18.705444,
                                  105.583913
                            ],
                            [
                                  18.705355,
                                  105.58379
                            ],
                            [
                                  18.705221,
                                  105.583615
                            ],
                            [
                                  18.705064,
                                  105.583424
                            ],
                            [
                                  18.70501,
                                  105.583364
                            ],
                            [
                                  18.704963,
                                  105.583305
                            ],
                            [
                                  18.704932,
                                  105.583258
                            ],
                            [
                                  18.704914,
                                  105.583223
                            ],
                            [
                                  18.7049,
                                  105.583186
                            ],
                            [
                                  18.704888,
                                  105.583148
                            ],
                            [
                                  18.70488,
                                  105.583104
                            ],
                            [
                                  18.704866,
                                  105.582914
                            ],
                            [
                                  18.704894,
                                  105.5829
                            ],
                            [
                                  18.704915,
                                  105.582875
                            ],
                            [
                                  18.704926,
                                  105.582843
                            ],
                            [
                                  18.704924,
                                  105.58281
                            ],
                            [
                                  18.704912,
                                  105.582781
                            ],
                            [
                                  18.7049,
                                  105.582726
                            ],
                            [
                                  18.704864,
                                  105.582558
                            ],
                            [
                                  18.704851,
                                  105.582481
                            ],
                            [
                                  18.704838,
                                  105.582311
                            ],
                            [
                                  18.704838,
                                  105.58215
                            ],
                            [
                                  18.704846,
                                  105.581982
                            ],
                            [
                                  18.704871,
                                  105.581669
                            ],
                            [
                                  18.704888,
                                  105.581557
                            ],
                            [
                                  18.704939,
                                  105.581356
                            ],
                            [
                                  18.704942,
                                  105.581309
                            ],
                            [
                                  18.704937,
                                  105.581286
                            ],
                            [
                                  18.704994,
                                  105.581249
                            ],
                            [
                                  18.70504,
                                  105.581207
                            ],
                            [
                                  18.705064,
                                  105.581182
                            ],
                            [
                                  18.705134,
                                  105.581091
                            ],
                            [
                                  18.705181,
                                  105.581038
                            ],
                            [
                                  18.705245,
                                  105.580972
                            ],
                            [
                                  18.705275,
                                  105.580948
                            ],
                            [
                                  18.705348,
                                  105.580897
                            ],
                            [
                                  18.705449,
                                  105.580834
                            ],
                            [
                                  18.705627,
                                  105.580736
                            ],
                            [
                                  18.705888,
                                  105.580602
                            ],
                            [
                                  18.705954,
                                  105.580555
                            ],
                            [
                                  18.706087,
                                  105.580425
                            ],
                            [
                                  18.706119,
                                  105.580396
                            ],
                            [
                                  18.706161,
                                  105.580366
                            ],
                            [
                                  18.706201,
                                  105.580344
                            ],
                            [
                                  18.706323,
                                  105.580294
                            ],
                            [
                                  18.706391,
                                  105.580262
                            ],
                            [
                                  18.706775,
                                  105.580038
                            ],
                            [
                                  18.706843,
                                  105.580001
                            ],
                            [
                                  18.706883,
                                  105.579982
                            ],
                            [
                                  18.707035,
                                  105.579916
                            ],
                            [
                                  18.707202,
                                  105.579826
                            ],
                            [
                                  18.707237,
                                  105.579811
                            ],
                            [
                                  18.707271,
                                  105.579802
                            ],
                            [
                                  18.707306,
                                  105.579796
                            ],
                            [
                                  18.707369,
                                  105.57979
                            ],
                            [
                                  18.707406,
                                  105.579791
                            ],
                            [
                                  18.707487,
                                  105.579803
                            ],
                            [
                                  18.70772,
                                  105.579802
                            ],
                            [
                                  18.707776,
                                  105.579806
                            ],
                            [
                                  18.707814,
                                  105.579808
                            ]
                      ]
                }
          ],
          "internalRoute": [
                [
                      18.676813,
                      105.568953
                ],
                [
                      18.676413,
                      105.568203
                ],
                [
                      18.674738,
                      105.555484
                ],
                [
                      18.674188,
                      105.554609
                ],
                [
                      18.675438,
                      105.554422
                ],
                [
                      18.67582,
                      105.55415
                ],
                [
                      18.67612235321699,
                      105.55401472640733
                ],
                [
                      18.677263,
                      105.552703
                ],
                [
                      18.663763,
                      105.565766
                ],
                [
                      18.665938,
                      105.565828
                ],
                [
                      18.708238,
                      105.584297
                ]
          ],
          "tourRoutes": [
                {
                      "route_id": "RT_01",
                      "route_name": "Cổng Hoàng Trù (KL_07) → Cổng Làng Sen (KL_01)",
                      "start_poi": "KL_07",
                      "end_poi": "KL_01",
                      "distance_km": 2,
                      "transport_mode": "Xe điện du lịch / Ô tô / Xe đạp",
                      "road_axis": "Đường liên xã Hoàng Trù – Làng Sen & Quốc lộ 46 (thuộc địa phận xã Kim Liên)",
                      "color": "#d97706",
                      "coordinates": [
                            [
                                  18.676413,
                                  105.568203
                            ],
                            [
                                  18.67585,
                                  105.5642
                            ],
                            [
                                  18.67521,
                                  105.5595
                            ],
                            [
                                  18.674738,
                                  105.555484
                            ]
                      ]
                },
                {
                      "route_id": "RT_02",
                      "route_name": "Cổng Làng Sen (KL_01) → Nhà cụ Phó bảng (KL_03)",
                      "start_poi": "KL_01",
                      "end_poi": "KL_03",
                      "distance_km": 0.35,
                      "transport_mode": "Đi bộ nội khu",
                      "road_axis": "Đường dạo bộ nội khu Làng Sen qua Khu tưởng niệm (KL_02) và Giếng Cốc (KL_04)",
                      "color": "#dc2626",
                      "coordinates": [
                            [
                                  18.674738,
                                  105.555484
                            ],
                            [
                                  18.674188,
                                  105.554609
                            ],
                            [
                                  18.675438,
                                  105.554422
                            ],
                            [
                                  18.67582,
                                  105.55415
                            ],
                            [
                                  18.67612235321699,
                                  105.55401472640733
                            ]
                      ]
                },
                {
                      "route_id": "RT_03",
                      "route_name": "Cổng Làng Sen (KL_01) → Đền Chung Sơn (KL_09)",
                      "start_poi": "KL_01",
                      "end_poi": "KL_09",
                      "distance_km": 1.8,
                      "transport_mode": "Xe điện / Ô tô / Xe máy",
                      "road_axis": "Trục đường từ Quốc lộ 46 rẽ về sườn phía Nam núi Chung (xã Kim Liên)",
                      "color": "#7c3aed",
                      "coordinates": [
                            [
                                  18.674738,
                                  105.555484
                            ],
                            [
                                  18.6712,
                                  105.5598
                            ],
                            [
                                  18.6675,
                                  105.5634
                            ],
                            [
                                  18.663763,
                                  105.565766
                            ]
                      ]
                },
                {
                      "route_id": "RT_04",
                      "route_name": "Cổng Làng Sen (KL_01) → Mộ bà Hoàng Thị Loan (KL_11)",
                      "start_poi": "KL_01",
                      "end_poi": "KL_11",
                      "distance_km": 5.2,
                      "transport_mode": "Ô tô / Xe máy",
                      "road_axis": "Tuyến liên xã từ xã Kim Liên theo Quốc lộ 46 kết nối đường tỉnh ĐT539 lên núi Động Tranh (xã Nam Giang)",
                      "color": "#059669",
                      "coordinates": [
                            [
                                  18.674738,
                                  105.555484
                            ],
                            [
                                  18.6789,
                                  105.5625
                            ],
                            [
                                  18.6895,
                                  105.5718
                            ],
                            [
                                  18.6988,
                                  105.5789
                            ],
                            [
                                  18.708238,
                                  105.584297
                            ]
                      ]
                }
          ],
          "digitalResources": {
                "officialWebsite": "https://khuditichkimlien.com.vn/",
                "masterMapImageUrl": "https://khuditichkimlien.com.vn/wp-content/uploads/2024/07/KHU-DI-TICH-QUOC-GIA-DAC-BIET-KIM-LIEN-1.png",
                "logoUrl": "https://khuditichkimlien.com.vn/wp-content/uploads/2024/05/logo.png",
                "icons": {
                      "openingHours": "https://khuditichkimlien.com.vn/wp-content/uploads/2024/06/thoigian.png",
                      "entranceFee": "https://khuditichkimlien.com.vn/wp-content/uploads/2024/06/vevao.png",
                      "address": "https://khuditichkimlien.com.vn/wp-content/uploads/2024/06/diachi.png"
                },
                "items": [
                      {
                            "category": "Dữ liệu API (JSON)",
                            "description": "WP REST API trả về cấu trúc trang chủ, danh mục bài viết và tài nguyên",
                            "links": [
                                  {
                                        "label": "WP Page 1064 JSON",
                                        "url": "https://khuditichkimlien.com.vn/wp-json/wp/v2/pages/1064"
                                  },
                                  {
                                        "label": "WP Posts JSON",
                                        "url": "https://khuditichkimlien.com.vn/wp-json/wp/v2/posts"
                                  }
                            ]
                      },
                      {
                            "category": "Podcast / Audio Feed",
                            "description": "Kênh RSS Podcast phục vụ nghe thuyết minh và kể chuyện lịch sử",
                            "links": [
                                  {
                                        "label": "Podcast RSS Feed",
                                        "url": "https://khuditichkimlien.com.vn/feed/podcast"
                                  }
                            ]
                      },
                      {
                            "category": "Sơ đồ & Nội quy",
                            "description": "Trang hướng dẫn lộ trình và quy định dành cho khách tham quan",
                            "links": [
                                  {
                                        "label": "Sơ đồ tham quan",
                                        "url": "https://khuditichkimlien.com.vn/so-do-tham-quan/"
                                  },
                                  {
                                        "label": "Nội quy tham quan",
                                        "url": "https://khuditichkimlien.com.vn/noi-quy-tham-quan/"
                                  }
                            ]
                      },
                      {
                            "category": "Thuyết minh & Trưng bày ảo",
                            "description": "Hệ thống Audio Guide đa ngôn ngữ & Không gian trưng bày trực tuyến 3D/VR",
                            "links": [
                                  {
                                        "label": "Thuyết minh tự động",
                                        "url": "https://khuditichkimlien.com.vn/thuyet-minh-tu-dong/"
                                  },
                                  {
                                        "label": "Trưng bày Online 3D/VR",
                                        "url": "https://khuditichkimlien.com.vn/trung-bay/trung-bay-online/"
                                  }
                            ]
                      },
                      {
                            "category": "Kho tư liệu Hiện vật & Câu chuyện",
                            "description": "Cơ sở dữ liệu hình ảnh hiện vật gốc và chuyên mục \"Mỗi hiện vật là một câu chuyện\"",
                            "links": [
                                  {
                                        "label": "Tư liệu Hiện vật",
                                        "url": "https://khuditichkimlien.com.vn/tai-lieu/hien-vat/"
                                  },
                                  {
                                        "label": "Mỗi hiện vật là một câu chuyện",
                                        "url": "https://khuditichkimlien.com.vn/tai-lieu/chuyen-muc-moi-hien-vat-la-mot-cau-chuyen/"
                                  }
                            ]
                      },
                      {
                            "category": "Bản đồ Sơ đồ Tổng thể Gốc (Image)",
                            "description": "File ảnh sơ đồ tổng thể chính thức dùng để đối chiếu lớp phủ (Image Overlay) trên bản đồ",
                            "links": [
                                  {
                                        "label": "Sơ đồ Tổng thể Gốc (PNG)",
                                        "url": "https://khuditichkimlien.com.vn/wp-content/uploads/2024/07/KHU-DI-TICH-QUOC-GIA-DAC-BIET-KIM-LIEN-1.png"
                                  }
                            ]
                      }
                ]
          },
          "subLandmarks": [
                {
                      "code": "KL_01",
                      "order": 1,
                      "zoneId": "KL-ZONE-1",
                      "name": "Cổng đón tiếp Cụm di tích Làng Sen",
                      "zoneName": "Cụm Làng Sen",
                      "type": "Cổng đón tiếp (entrance)",
                      "categoryCode": "entrance",
                      "addressDetail": "Xóm Sen 2, xã Kim Liên",
                      "commune": "Xã Kim Liên",
                      "district": "Huyện Nam Đàn",
                      "province": "Tỉnh Nghệ An",
                      "lat": 18.674738,
                      "lng": 105.555484,
                      "plusCode": "MHH4+V5 Nam Đàn",
                      "accuracyM": 10,
                      "verificationStatus": "verified_high_confidence",
                      "visitDurationMin": 10,
                      "openingHoursSummer": "07:00-11:30, 13:30-17:00",
                      "openingHoursWinter": "07:30-12:00, 13:30-17:00",
                      "entranceFee": "Miễn phí",
                      "isFree": true,
                      "officialUrl": "https://khuditichkimlien.com.vn/so-do-tham-quan/",
                      "rulesUrl": "https://khuditichkimlien.com.vn/noi-quy-tham-quan/",
                      "audioGuideUrl": "https://khuditichkimlien.com.vn/thuyet-minh-tu-dong/",
                      "thumbnailUrl": "https://khuditichkimlien.com.vn/wp-content/uploads/2024/07/20240705-174159.jpg",
                      "color": "#dc2626",
                      "icon": "fa-archway",
                      "description": "Cổng chính đón tiếp các đoàn đại biểu và du khách tại Cụm di tích Làng Sen (Xóm Sen 2, xã Kim Liên). Điểm khởi đầu hành trình tham quan quê nội Chủ tịch Hồ Chí Minh, tích hợp sơ đồ tham quan, nội quy và hệ thống thuyết minh tự động.",
                      "artifacts": "Plus Code: MHH4+V5 Nam Đàn | Độ chính xác: ±10m | Thời lượng: 10 phút | Sơ đồ & Nội quy tham quan chính thức (khuditichkimlien.com.vn)."
                },
                {
                      "code": "KL_02",
                      "order": 2,
                      "zoneId": "KL-ZONE-1",
                      "name": "Khu tưởng niệm Chủ tịch Hồ Chí Minh",
                      "zoneName": "Cụm Làng Sen",
                      "type": "Khu tưởng niệm (memorial)",
                      "categoryCode": "memorial",
                      "addressDetail": "Xóm Sen 2, xã Kim Liên",
                      "commune": "Xã Kim Liên",
                      "district": "Huyện Nam Đàn",
                      "province": "Tỉnh Nghệ An",
                      "lat": 18.674188,
                      "lng": 105.554609,
                      "plusCode": "MHH3+MR Nam Đàn",
                      "accuracyM": 10,
                      "verificationStatus": "verified_high_confidence",
                      "visitDurationMin": 30,
                      "openingHoursSummer": "07:00-11:30, 13:30-17:00",
                      "openingHoursWinter": "07:30-12:00, 13:30-17:00",
                      "entranceFee": "Miễn phí",
                      "isFree": true,
                      "officialUrl": "https://khuditichkimlien.com.vn/trung-bay/trung-bay-online/",
                      "rulesUrl": null,
                      "audioGuideUrl": "https://khuditichkimlien.com.vn/thuyet-minh-tu-dong/",
                      "thumbnailUrl": "https://khuditichkimlien.com.vn/wp-content/uploads/2024/07/f.jpg",
                      "color": "#dc2626",
                      "icon": "fa-landmark-dome",
                      "description": "Không gian trang nghiêm dâng hoa, dâng hương tưởng niệm Chủ tịch Hồ Chí Minh tại Cụm di tích Làng Sen và tham quan hệ thống trưng bày chuyên đề trực tuyến/trực tiếp về cuộc đời, sự nghiệp của Người.",
                      "artifacts": "Plus Code: MHH3+MR Nam Đàn | Độ chính xác: ±10m | Thời lượng: 30 phút | Tượng thờ Chủ tịch Hồ Chí Minh, không gian trưng bày trực tuyến 3D/VR."
                },
                {
                      "code": "KL_03",
                      "order": 3,
                      "zoneId": "KL-ZONE-1",
                      "name": "Di tích Nhà cụ Phó bảng Nguyễn Sinh Sắc",
                      "zoneName": "Cụm Làng Sen",
                      "type": "Di tích nhà gốc (heritage_house)",
                      "categoryCode": "heritage_house",
                      "addressDetail": "Xóm Sen 2, xã Kim Liên",
                      "commune": "Xã Kim Liên",
                      "district": "Huyện Nam Đàn",
                      "province": "Tỉnh Nghệ An",
                      "lat": 18.67612235321699,
                      "lng": 105.55401472640733,
                      "plusCode": "MHG3+CH Nam Đàn",
                      "accuracyM": 8,
                      "verificationStatus": "verified_high_confidence",
                      "visitDurationMin": 35,
                      "openingHoursSummer": "07:00-11:30, 13:30-17:00",
                      "openingHoursWinter": "07:30-12:00, 13:30-17:00",
                      "entranceFee": "Miễn phí",
                      "isFree": true,
                      "officialUrl": "https://khuditichkimlien.com.vn/tai-lieu/hien-vat/",
                      "rulesUrl": null,
                      "audioGuideUrl": "https://khuditichkimlien.com.vn/thuyet-minh-tu-dong/",
                      "thumbnailUrl": "https://khuditichkimlien.com.vn/wp-content/uploads/2024/07/ef862752c14f63113a5e.jpg",
                      "color": "#dc2626",
                      "icon": "fa-house-chimney",
                      "description": "Ngôi nhà gỗ 5 gian lợp tranh mộc mạc gắn liền với gia đình cụ Phó bảng Nguyễn Sinh Sắc và thời niên thiếu của Chủ tịch Hồ Chí Minh (1901–1906), lưu dấu hai lần Bác Hồ về thăm quê hương năm 1957 và 1961.",
                      "artifacts": "Plus Code: MHG3+CH Nam Đàn | Độ chính xác: ±8m | Thời lượng: 35 phút | Bộ phản gỗ, giường tre, rương đựng lương thực, án thư, mâm gỗ sơn đen, chum sành."
                },
                {
                      "code": "KL_04",
                      "order": 4,
                      "zoneId": "KL-ZONE-1",
                      "name": "Di tích Giếng Cốc",
                      "zoneName": "Cụm Làng Sen",
                      "type": "Di tích lịch sử (historical_site)",
                      "categoryCode": "historical_site",
                      "addressDetail": "Xóm Sen 2, xã Kim Liên",
                      "commune": "Xã Kim Liên",
                      "district": "Huyện Nam Đàn",
                      "province": "Tỉnh Nghệ An",
                      "lat": 18.675438,
                      "lng": 105.554422,
                      "plusCode": "MHG3+5Q Nam Đàn",
                      "accuracyM": 8,
                      "verificationStatus": "verified_high_confidence",
                      "visitDurationMin": 10,
                      "openingHoursSummer": "07:00-11:30, 13:30-17:00",
                      "openingHoursWinter": "07:30-12:00, 13:30-17:00",
                      "entranceFee": "Miễn phí",
                      "isFree": true,
                      "officialUrl": "https://khuditichkimlien.com.vn/gioi-thieu-ve-khu-di-tich-kim-lien/",
                      "rulesUrl": null,
                      "audioGuideUrl": "https://khuditichkimlien.com.vn/thuyet-minh-tu-dong/",
                      "thumbnailUrl": null,
                      "color": "#dc2626",
                      "icon": "fa-water",
                      "description": "Giếng nước cổ tại Xóm Sen 2, xã Kim Liên gắn liền với sinh hoạt đời thường của người dân Làng Sen và cậu bé Nguyễn Sinh Cung những năm tháng sống tại quê nội.",
                      "artifacts": "Plus Code: MHG3+5Q Nam Đàn | Độ chính xác: ±8m | Thời lượng: 10 phút | Thành giếng đá ong cổ, bậc đá và cảnh quan cây xanh quanh giếng."
                },
                {
                      "code": "KL_05",
                      "order": 5,
                      "zoneId": "KL-ZONE-1",
                      "name": "Di tích Lò rèn Cố Điền",
                      "zoneName": "Cụm Làng Sen",
                      "type": "Di tích lịch sử (historical_site)",
                      "categoryCode": "historical_site",
                      "addressDetail": "Xóm Sen 2, xã Kim Liên",
                      "commune": "Xã Kim Liên",
                      "district": "Huyện Nam Đàn",
                      "province": "Tỉnh Nghệ An",
                      "lat": 18.67582,
                      "lng": 105.55415,
                      "plusCode": "Interpolated",
                      "accuracyM": 25,
                      "verificationStatus": "interpolated_requires_field_gps",
                      "visitDurationMin": 20,
                      "openingHoursSummer": "07:00-11:30, 13:30-17:00",
                      "openingHoursWinter": "07:30-12:00, 13:30-17:00",
                      "entranceFee": "Miễn phí",
                      "isFree": true,
                      "officialUrl": "https://khuditichkimlien.com.vn/gioi-thieu-ve-khu-di-tich-kim-lien/",
                      "rulesUrl": null,
                      "audioGuideUrl": "https://khuditichkimlien.com.vn/thuyet-minh-tu-dong/",
                      "thumbnailUrl": null,
                      "color": "#dc2626",
                      "icon": "fa-fire-burner",
                      "description": "Di tích nằm liền kề giữa Giếng Cốc và khu vườn nhà cụ Phó bảng Nguyễn Sinh Sắc tại Xóm Sen 2, nơi cậu bé Nguyễn Sinh Cung thường qua lại tìm hiểu đời sống lao động của người thợ rèn làng Sen.",
                      "artifacts": "Nội suy không gian (±25m, cần đo RTK thực địa) | Thời lượng: 20 phút | Bễ lò rèn, đe sắt, búa rèn và nông cụ truyền thống."
                },
                {
                      "code": "KL_06",
                      "order": 6,
                      "zoneId": "KL-ZONE-1",
                      "name": "Di tích Cây đa và Sân vận động Làng Sen",
                      "zoneName": "Cụm Làng Sen",
                      "type": "Không gian biểu tượng (landmark)",
                      "categoryCode": "landmark",
                      "addressDetail": "Xã Kim Liên",
                      "commune": "Xã Kim Liên",
                      "district": "Huyện Nam Đàn",
                      "province": "Tỉnh Nghệ An",
                      "lat": 18.677263,
                      "lng": 105.552703,
                      "plusCode": "MHG3+W3 Nam Đàn",
                      "accuracyM": 12,
                      "verificationStatus": "verified_high_confidence",
                      "visitDurationMin": 15,
                      "openingHoursSummer": "00:00-24:00",
                      "openingHoursWinter": "00:00-24:00",
                      "entranceFee": "Miễn phí",
                      "isFree": true,
                      "officialUrl": "https://khuditichkimlien.com.vn/gioi-thieu-ve-khu-di-tich-kim-lien/",
                      "rulesUrl": null,
                      "audioGuideUrl": null,
                      "thumbnailUrl": null,
                      "color": "#dc2626",
                      "icon": "fa-tree",
                      "description": "Nơi Chủ tịch Hồ Chí Minh đã đứng dưới gốc đa cổ thụ nói chuyện thân mật với cán bộ và đồng bào xã Kim Liên khi về thăm quê ngày 09/12/1961; không gian mở 24/24 tổ chức Lễ hội Làng Sen.",
                      "artifacts": "Plus Code: MHG3+W3 Nam Đàn | Độ chính xác: ±12m | Mở cửa: 00:00–24:00 (15 phút) | Cây đa cổ thụ Làng Sen, sân vận động lễ hội."
                },
                {
                      "code": "KL_07",
                      "order": 7,
                      "zoneId": "KL-ZONE-2",
                      "name": "Cổng đón tiếp Cụm di tích Hoàng Trù",
                      "zoneName": "Cụm Hoàng Trù",
                      "type": "Cổng đón tiếp (entrance)",
                      "categoryCode": "entrance",
                      "addressDetail": "Làng Hoàng Trù, xã Kim Liên",
                      "commune": "Xã Kim Liên",
                      "district": "Huyện Nam Đàn",
                      "province": "Tỉnh Nghệ An",
                      "lat": 18.676413,
                      "lng": 105.568203,
                      "plusCode": "MHG9+H7 Nam Đàn",
                      "accuracyM": 10,
                      "verificationStatus": "verified_high_confidence",
                      "visitDurationMin": 10,
                      "openingHoursSummer": "07:00-11:30, 13:30-17:00",
                      "openingHoursWinter": "07:30-12:00, 13:30-17:00",
                      "entranceFee": "Miễn phí",
                      "isFree": true,
                      "officialUrl": "https://khuditichkimlien.com.vn/so-do-tham-quan/",
                      "rulesUrl": "https://khuditichkimlien.com.vn/noi-quy-tham-quan/",
                      "audioGuideUrl": null,
                      "thumbnailUrl": null,
                      "color": "#d97706",
                      "icon": "fa-archway",
                      "description": "Cổng đón tiếp du khách vào Cụm di tích Hoàng Trù (Làng Hoàng Trù, xã Kim Liên) – quê ngoại Chủ tịch Hồ Chí Minh, cách Cụm Làng Sen khoảng 2,0 km theo trục đường liên xã và Quốc lộ 46.",
                      "artifacts": "Plus Code: MHG9+H7 Nam Đàn | Độ chính xác: ±10m | Thời lượng: 10 phút | Nhà đón tiếp, sơ đồ tham quan và bảng nội quy Cụm Hoàng Trù."
                },
                {
                      "code": "KL_08",
                      "order": 8,
                      "zoneId": "KL-ZONE-2",
                      "name": "Cụm di tích Nhà cụ Hoàng Xuân Đường (Quê ngoại)",
                      "zoneName": "Cụm Hoàng Trù",
                      "type": "Di tích nhà gốc (heritage_house)",
                      "categoryCode": "heritage_house",
                      "addressDetail": "Làng Hoàng Trù, xã Kim Liên",
                      "commune": "Xã Kim Liên",
                      "district": "Huyện Nam Đàn",
                      "province": "Tỉnh Nghệ An",
                      "lat": 18.676813,
                      "lng": 105.568953,
                      "plusCode": "MHG9+PH Nam Đàn",
                      "accuracyM": 8,
                      "verificationStatus": "verified_high_confidence",
                      "visitDurationMin": 40,
                      "openingHoursSummer": "07:00-11:30, 13:30-17:00",
                      "openingHoursWinter": "07:30-12:00, 13:30-17:00",
                      "entranceFee": "Miễn phí",
                      "isFree": true,
                      "officialUrl": "https://khuditichkimlien.com.vn/tai-lieu/chuyen-muc-moi-hien-vat-la-mot-cau-chuyen/",
                      "rulesUrl": null,
                      "audioGuideUrl": "https://khuditichkimlien.com.vn/thuyet-minh-tu-dong/",
                      "thumbnailUrl": null,
                      "color": "#d97706",
                      "icon": "fa-house-flag",
                      "description": "Quần thể nhà thờ chi họ Hoàng Xuân, ngôi nhà 5 gian của ông bà ngoại Hoàng Xuân Đường – Nguyễn Thị Kép và ngôi nhà tranh 3 gian nơi Chủ tịch Hồ Chí Minh cất tiếng khóc chào đời ngày 19/5/1890.",
                      "artifacts": "Plus Code: MHG9+PH Nam Đàn | Độ chính xác: ±8m | Thời lượng: 40 phút | Chiếc võng gai, khung cửi dệt vải của bà Hoàng Thị Loan, tủ sách Nho học cụ Hoàng Đường."
                },
                {
                      "code": "KL_09",
                      "order": 9,
                      "zoneId": "KL-ZONE-3",
                      "name": "Đền Chung Sơn (Đền thờ gia tiên Bác Hồ)",
                      "zoneName": "Cụm Núi Chung",
                      "type": "Đền thờ tâm linh (temple)",
                      "categoryCode": "temple",
                      "addressDetail": "Núi Chung, xã Kim Liên",
                      "commune": "Xã Kim Liên",
                      "district": "Huyện Nam Đàn",
                      "province": "Tỉnh Nghệ An",
                      "lat": 18.663763,
                      "lng": 105.565766,
                      "plusCode": "MG78+G8 Nam Đàn",
                      "accuracyM": 10,
                      "verificationStatus": "verified_high_confidence",
                      "visitDurationMin": 35,
                      "openingHoursSummer": "07:00-11:30, 13:30-17:00",
                      "openingHoursWinter": "07:30-12:00, 13:30-17:00",
                      "entranceFee": "Miễn phí",
                      "isFree": true,
                      "officialUrl": "https://khuditichkimlien.com.vn/gioi-thieu-ve-khu-di-tich-kim-lien/",
                      "rulesUrl": null,
                      "audioGuideUrl": null,
                      "thumbnailUrl": null,
                      "color": "#7c3aed",
                      "icon": "fa-gopuram",
                      "description": "Đền thờ Gia tiên Chủ tịch Hồ Chí Minh tọa lạc tại sườn phía Nam núi Chung (xã Kim Liên), nơi nhân dân cả nước thể hiện đạo lý \"Uống nước nhớ nguồn\" đối với song thân và gia tộc của Bác.",
                      "artifacts": "Plus Code: MG78+G8 Nam Đàn | Độ chính xác: ±10m | Thời lượng: 35 phút | Quần thể 18 hạng mục kiến trúc gỗ truyền thống, Tam quan, Thượng điện, hồ sen."
                },
                {
                      "code": "KL_10",
                      "order": 10,
                      "zoneId": "KL-ZONE-3",
                      "name": "Cụm di tích và cảnh quan Núi Chung",
                      "zoneName": "Cụm Núi Chung",
                      "type": "Cảnh quan sinh thái - lịch sử (nature_site)",
                      "categoryCode": "nature_site",
                      "addressDetail": "Núi Chung, xã Kim Liên",
                      "commune": "Xã Kim Liên",
                      "district": "Huyện Nam Đàn",
                      "province": "Tỉnh Nghệ An",
                      "lat": 18.665938,
                      "lng": 105.565828,
                      "plusCode": "MG88+98 Nam Đàn",
                      "accuracyM": 15,
                      "verificationStatus": "verified_high_confidence",
                      "visitDurationMin": 25,
                      "openingHoursSummer": "00:00-24:00",
                      "openingHoursWinter": "00:00-24:00",
                      "entranceFee": "Miễn phí",
                      "isFree": true,
                      "officialUrl": "https://khuditichkimlien.com.vn/gioi-thieu-ve-khu-di-tich-kim-lien/",
                      "rulesUrl": null,
                      "audioGuideUrl": null,
                      "thumbnailUrl": null,
                      "color": "#7c3aed",
                      "icon": "fa-mountain-sun",
                      "description": "Không gian cảnh quan lịch sử và sinh thái trên núi Chung (xã Kim Liên), ngọn núi gắn liền với những kỷ niệm chăn trâu, thả diều, chơi đánh trận giả thời thơ ấu của cậu bé Nguyễn Sinh Cung.",
                      "artifacts": "Plus Code: MG88+98 Nam Đàn | Độ chính xác: ±15m | Mở cửa: 00:00–24:00 (25 phút) | Hệ thống đường dạo bộ sinh thái, rừng cây lưu niệm và các điểm di tích núi Chung."
                },
                {
                      "code": "KL_11",
                      "order": 11,
                      "zoneId": "KL-ZONE-4",
                      "name": "Khu mộ bà Hoàng Thị Loan (Núi Động Tranh)",
                      "zoneName": "Cụm Động Tranh",
                      "type": "Khu lăng mộ tưởng niệm (memorial)",
                      "categoryCode": "memorial",
                      "addressDetail": "Núi Động Tranh, xã Nam Giang, huyện Nam Đàn",
                      "commune": "Xã Nam Giang",
                      "district": "Huyện Nam Đàn",
                      "province": "Tỉnh Nghệ An",
                      "lat": 18.708238,
                      "lng": 105.584297,
                      "plusCode": "PJ5M+7P Nam Đàn",
                      "accuracyM": 10,
                      "verificationStatus": "verified_high_confidence",
                      "visitDurationMin": 45,
                      "openingHoursSummer": "07:00-11:30, 13:30-17:00",
                      "openingHoursWinter": "07:30-12:00, 13:30-17:00",
                      "entranceFee": "Miễn phí",
                      "isFree": true,
                      "officialUrl": "https://khuditichkimlien.com.vn/gioi-thieu-ve-khu-di-tich-kim-lien/",
                      "rulesUrl": null,
                      "audioGuideUrl": "https://khuditichkimlien.com.vn/thuyet-minh-tu-dong/",
                      "thumbnailUrl": null,
                      "color": "#059669",
                      "icon": "fa-monument",
                      "description": "Khu lăng mộ thân mẫu Chủ tịch Hồ Chí Minh trên núi Động Tranh thuộc dãy Đại Huệ (xã Nam Giang, huyện Nam Đàn), cách Cụm Làng Sen khoảng 5,2 km theo Quốc lộ 46 và đường tỉnh ĐT539.",
                      "artifacts": "Plus Code: PJ5M+7P Nam Đàn | Độ chính xác: ±10m | Thời lượng: 45 phút | Mái mộ bê tông trắng hình khung cửi cách điệu, 269 bậc đá, cụm phù điêu 33 cánh sen."
                }
          ]
    },

    // 2. QUẦN THỂ KHU DU LỊCH BIỂN CỬA LÒ & ĐẢO LAN CHÂU
    "NA-T1-002": {
      areaHa: "320 ha (Dải bờ biển Bình Minh & Đảo Lan Châu - Cửa Hội)",
      boundaryPolygon: [
        [18.8210, 105.7120],
        [18.8225, 105.7315],
        [18.7710, 105.7510],
        [18.7685, 105.7320]
      ],
      subZones: [
        {
          zoneId: "CL-Z1",
          name: "Phân khu Đảo Lan Châu & Lầu Nghinh Phong",
          color: "#059669",
          area: "45 ha",
          description: "Bán đảo đá tự nhiên phía Bắc bãi biển Cửa Lò với di tích hành cung vua Bảo Đại.",
          polygon: [
            [18.8185, 105.7180],
            [18.8195, 105.7290],
            [18.8095, 105.7295],
            [18.8085, 105.7185]
          ]
        },
        {
          zoneId: "CL-Z2",
          name: "Phân khu Quảng trường Bình Minh & Bãi tắm Trung tâm",
          color: "#0284c7",
          area: "160 ha",
          description: "Trung tâm lễ hội biển, bãi tắm cát trắng và phố đi bộ đường Bình Minh.",
          polygon: [
            [18.8080, 105.7180],
            [18.8085, 105.7325],
            [18.7860, 105.7385],
            [18.7850, 105.7225]
          ]
        }
      ],
      internalRoute: [
        [18.8145, 105.7235],
        [18.8035, 105.7248],
        [18.7920, 105.7310],
        [18.7745, 105.7428]
      ],
      subLandmarks: [
        {
          code: "CL-01",
          order: 1,
          name: "Đảo Lan Châu & Lầu Nghinh Phong Vua Bảo Đại",
          zoneName: "Phân khu Đảo Lan Châu",
          type: "Danh thắng & Di tích kiến trúc",
          lat: 18.8145,
          lng: 105.7235,
          color: "#059669",
          icon: "fa-tower-observation",
          description: "Hòn đảo đá vươn ra biển Đông chia Cửa Lò thành hai bãi tắm, trên đỉnh có Lầu Nghinh Phong do vua Bảo Đại xây dựng năm 1936.",
          artifacts: "Lầu Nghinh Phong, hải đăng Lan Châu, vách đá Hàm Rồng."
        },
        {
          code: "CL-02",
          order: 2,
          name: "Quảng trường Bình Minh Cửa Lò",
          zoneName: "Phân khu Trung tâm",
          type: "Không gian Lễ hội biển",
          lat: 18.8035,
          lng: 105.7248,
          color: "#0284c7",
          icon: "fa-umbrella-beach",
          description: "Quảng trường biển sức chứa 20.000 người, nơi tổ chức Lễ hội Du lịch Cửa Lò và bắn pháo hoa khai trương mùa biển.",
          artifacts: "Sân khấu ngoài trời, biểu tượng hoa cúc biển Cửa Lò."
        },
        {
          code: "CL-03",
          order: 3,
          name: "Đền Vạn Lộc (Di tích Lịch sử Quốc gia)",
          zoneName: "Phường Nghi Tân",
          type: "Di tích lịch sử - Lễ hội",
          lat: 18.8172,
          lng: 105.7165,
          color: "#dc2626",
          icon: "fa-landmark",
          description: "Đền thờ Thái úy Quận công Nguyễn Sư Hồi (con trưởng Thái sư Nguyễn Xí) - người có công chiêu dân lập ấp Vạn Lộc và bảo vệ cửa biển Xá Hải.",
          artifacts: "Kiệu rước, sắc phong triều Lê - Nguyễn, bia đá cổ."
        },
        {
          code: "CL-04",
          order: 4,
          name: "Làng nghề Nước mắm & Chế biến Hải sản Nghi Thủy",
          zoneName: "Bến cá Nghi Thủy",
          type: "Làng nghề truyền thống",
          lat: 18.8112,
          lng: 105.7210,
          color: "#7c3aed",
          icon: "fa-fish",
          description: "Chợ bến cá sầm uất mỗi sáng bình minh và làng nghề chế biến nước mắm cốt cá cơm, mực khô truyền thống Cửa Lò.",
          artifacts: "Thuyền thúng câu mực đêm, bể ủ chượp nước mắm truyền thống."
        },
        {
          code: "CL-05",
          order: 5,
          name: "Tổ hợp Cáp treo Cửa Hội - Đảo Song Ngư",
          zoneName: "Phân khu Nam Cửa Lò - Cửa Hội",
          type: "Khu vui chơi & Sinh thái đảo",
          lat: 18.7745,
          lng: 105.7428,
          color: "#d97706",
          icon: "fa-cable-car",
          description: "Tuyến cáp treo vượt biển dài 3,5km nối đất liền Cửa Hội ra Chùa Song Ngư hơn 800 năm tuổi ngoài khơi.",
          artifacts: "Ga cáp treo Cửa Hội, phố thương mại đại lộ Bình Minh."
        }
      ]
    },

    // 3. QUẦN THỂ ĐỀN VUA QUANG TRUNG & LÂM VIÊN NÚI QUYẾT (TP. VINH)
    "NA-T1-003": {
      areaHa: "160 ha (Quần thể Lâm viên Núi Dũng Quyết & Phượng Hoàng Trung Đô)",
      boundaryPolygon: [
        [18.6655, 105.6905],
        [18.6662, 105.7045],
        [18.6525, 105.7052],
        [18.6518, 105.6912]
      ],
      subZones: [
        {
          zoneId: "NQ-Z1",
          name: "Khu Đền thờ Hoàng đế Quang Trung (Đỉnh Phượng Hoàng)",
          color: "#dc2626",
          area: "25 ha",
          description: "Khu đền chính ở độ cao 97m trên đỉnh núi Quyết nhìn ra sông Lam.",
          polygon: [
            [18.6625, 105.6945],
            [18.6628, 105.7010],
            [18.6565, 105.7012],
            [18.6560, 105.6948]
          ]
        }
      ],
      internalRoute: [
        [18.6622, 105.6935],
        [18.6592, 105.6975],
        [18.6558, 105.7002]
      ],
      subLandmarks: [
        {
          code: "NQ-01",
          order: 1,
          name: "Đền thờ Hoàng đế Quang Trung (Thượng điện - Trung điện - Hạ điện)",
          zoneName: "Đỉnh núi Dũng Quyết",
          type: "Di tích tâm linh - lịch sử",
          lat: 18.6592,
          lng: 105.6975,
          color: "#dc2626",
          icon: "fa-landmark",
          description: "Ngôi đền gỗ lim uy nghiêm thờ Hoàng đế Quang Trung và các văn thần võ tướng triều Tây Sơn.",
          artifacts: "Tượng đồng Hoàng đế Quang Trung, chiêng trống đại, sắc chiếu xây dựng Phượng Hoàng Trung Đô."
        },
        {
          code: "NQ-02",
          order: 2,
          name: "Dấu tích Thành cổ Phượng Hoàng Trung Đô (1788)",
          zoneName: "Chân núi Quyết",
          type: "Di tích khảo cổ - lịch sử",
          lat: 18.6622,
          lng: 105.6935,
          color: "#d97706",
          icon: "fa-archway",
          description: "Dấu tích vòng thành nội và thành ngoại bằng đất đá ong do La Sơn Phu Tử Nguyễn Thiếp giúp vua Quang Trung quy hoạch năm 1788.",
          artifacts: "Nền móng lũy thành cổ, gạch ngói thời Tây Sơn."
        },
        {
          code: "NQ-03",
          order: 3,
          name: "Lầu Vọng Cảnh Sông Lam & Cầu Bến Thủy",
          zoneName: "Sườn Đông Nam Núi Quyết",
          type: "Điểm ngắm cảnh toàn vùng",
          lat: 18.6558,
          lng: 105.7002,
          color: "#059669",
          icon: "fa-binoculars",
          description: "Điểm quan sát toàn cảnh dòng sông Lam, cầu Bến Thủy và dãy núi Hồng Lĩnh phía bên kia bờ.",
          artifacts: "Đài quan sát viễn vọng và bia dẫn tích địa thế Tứ Linh."
        }
      ]
    },

    // 4. VƯỜN QUỐC GIA PÙ MÁT & THÁC KÈM (CON CUÔNG)
    "NA-T2-001": {
      areaHa: "94.804 ha (Vùng lõi Khu dự trữ sinh quyển thế giới miền Tây Nghệ An)",
      boundaryPolygon: [
        [19.0550, 104.7450],
        [19.0580, 104.8850],
        [18.9200, 104.8880],
        [18.9150, 104.7400]
      ],
      subZones: [
        {
          zoneId: "PM-Z1",
          name: "Phân khu Du lịch sinh thái Thác Kèm (Khe Kèm)",
          color: "#059669",
          area: "450 ha",
          description: "Thác nước nguyên sinh cao 150m giữa vùng lõi rừng nhiệt đới Pù Mát.",
          polygon: [
            [18.9820, 104.7850],
            [18.9840, 104.8250],
            [18.9480, 104.8260],
            [18.9460, 104.7840]
          ]
        },
        {
          zoneId: "PM-Z2",
          name: "Phân khu Đập Phà Lài & Tuyến thuyền Sông Giăng",
          color: "#0284c7",
          area: "620 ha",
          description: "Tuyến du thuyền ngược dòng sông Giăng vào bản Cò Phạt của tộc người Đan Lai.",
          polygon: [
            [19.0480, 104.8320],
            [19.0490, 104.8720],
            [19.0120, 104.8730],
            [19.0110, 104.8310]
          ]
        }
      ],
      internalRoute: [
        [19.0420, 104.8680],
        [19.0285, 104.8512],
        [18.9667, 104.8056]
      ],
      subLandmarks: [
        {
          code: "PM-01",
          order: 1,
          name: "Thác Kèm (Thác Khe Kèm - Độ cao 150m)",
          zoneName: "Vùng lõi Pù Mát",
          type: "Danh thắng thiên nhiên",
          lat: 18.9667,
          lng: 104.8056,
          color: "#059669",
          icon: "fa-water",
          description: "Thác nước hùng vĩ cao 150m đổ xuống qua 3 tầng đá vôi trắng xóa, nhiệt độ quanh năm mát lạnh khoảng 20°C.",
          artifacts: "Hồ tắm tự nhiên chân thác, cầu gỗ ngắm cảnh, đường trekking xuyên rừng."
        },
        {
          code: "PM-02",
          order: 2,
          name: "Trung tâm Du khách & Bảo tàng Thiên nhiên Mở Pù Mát",
          zoneName: "Xã Chi Khê",
          type: "Trung tâm nghiên cứu & Bảo tồn",
          lat: 19.0420,
          lng: 104.8680,
          color: "#0284c7",
          icon: "fa-paw",
          description: "Nơi trưng bày tiêu bản động thực vật quý hiếm (Sao La, Vượn đen má trắng, Voi, Hổ Đông Dương) và trung tâm cứu hộ động vật hoang dã.",
          artifacts: "Tiêu bản Sao La (Pseudoryx nghetinhensis), phòng giáo dục môi trường."
        },
        {
          code: "PM-03",
          order: 3,
          name: "Đập Phà Lài & Bến thuyền Du lịch Sông Giăng",
          zoneName: "Xã Môn Sơn",
          type: "Du lịch đường thủy & Mạo hiểm",
          lat: 19.0285,
          lng: 104.8512,
          color: "#0d9488",
          icon: "fa-ship",
          description: "Điểm đi thuyền độc mộc hoặc thuyền máy ngược dòng sông Giăng trong xanh thưởng thức cá mát nướng và khám phá rừng già.",
          artifacts: "Đập thủy lợi Phà Lài, bến thuyền du lịch cộng đồng, nhà hàng nổi."
        }
      ]
    },

    // 5. TRƯỜNG ĐẠI HỌC VINH (CƠ SỞ 1 - TP. VINH)
    // Khoanh vùng chính xác bám khít theo 4 trục đường: Lê Duẩn (QL1A) - Bạch Liêu - Nguyễn Kiệm - Nguyễn Văn Trỗi
    "NA-T1-010": {
      areaHa: "14 ha (Khuôn viên Cơ sở 1)",
      boundaryPolygon: [
        [18.66015, 105.69485], // Ngã ba Lê Duẩn - Nguyễn Văn Trỗi
        [18.65850, 105.69550], // Cổng chính 182 Lê Duẩn (QL1A)
        [18.65620, 105.69630], // Ngã tư Lê Duẩn - Bạch Liêu
        [18.65520, 105.69340], // Dọc vỉa hè đường Bạch Liêu
        [18.65485, 105.69220], // Ngã ba Bạch Liêu - Nguyễn Kiệm
        [18.65750, 105.69115], // Dọc vỉa hè đường Nguyễn Kiệm
        [18.65960, 105.69200], // Góc Tây Bắc khu KTX
        [18.66030, 105.69390]  // Dọc đường Nguyễn Văn Trỗi
      ],
      subZones: [
        {
          zoneId: "DHV-Z1",
          name: "Phân khu 1: Khu Giảng đường Trung tâm & Quảng trường Sinh viên",
          color: "#0284c7",
          area: "6,5 ha",
          description: "Mặt tiền đường Lê Duẩn với Nhà hiệu bộ A, Hội trường A, Tháp truyền thống và Quảng trường sinh viên.",
          polygon: [
            [18.66015, 105.69485],
            [18.65850, 105.69550],
            [18.65680, 105.69600],
            [18.65650, 105.69380],
            [18.65980, 105.69350]
          ]
        },
        {
          zoneId: "DHV-Z2",
          name: "Phân khu 2: Trung tâm Thư viện Nguyễn Thúc Hào & KTX",
          color: "#059669",
          area: "4,5 ha",
          description: "Phía Nam khuôn viên giáp đường Bạch Liêu với Tòa nhà Thư viện số 8 tầng hiện đại và Ký túc xá sinh viên.",
          polygon: [
            [18.65680, 105.69600],
            [18.65620, 105.69630],
            [18.65520, 105.69340],
            [18.65485, 105.69220],
            [18.65650, 105.69380]
          ]
        },
        {
          zoneId: "DHV-Z3",
          name: "Phân khu 3: Khu liên hợp Thể thao & Nhà thi đấu",
          color: "#d97706",
          area: "3,0 ha",
          description: "Phía Tây khuôn viên giáp đường Nguyễn Kiệm gồm Nhà thi đấu đa năng, sân vận động cỏ nhân tạo và bể bơi.",
          polygon: [
            [18.65980, 105.69350],
            [18.65650, 105.69380],
            [18.65485, 105.69220],
            [18.65750, 105.69115],
            [18.65960, 105.69200],
            [18.66030, 105.69390]
          ]
        }
      ],
      internalRoute: [
        [18.65840, 105.69530], // Cổng chính Lê Duẩn
        [18.65810, 105.69470], // Tượng đài Bác Hồ & Quảng trường
        [18.65720, 105.69420], // Thư viện Nguyễn Thúc Hào
        [18.65680, 105.69250]  // Nhà thi đấu
      ],
      subLandmarks: [
        {
          code: "DHV-01",
          order: 1,
          name: "Cổng chính & Biểu tượng Trường Đại học Vinh (182 Lê Duẩn)",
          zoneName: "Khu Giảng đường Trung tâm",
          type: "Điểm đón tiếp & Cổng trường",
          lat: 18.65840,
          lng: 105.69530,
          color: "#0284c7",
          icon: "fa-graduation-cap",
          description: "Cổng chính tọa lạc tại số 182 đường Lê Duẩn (QL1A), điểm mốc quen thuộc của các thế hệ sinh viên và du khách.",
          artifacts: "Bia đá khắc tên trường, hệ thống cổng kiểm soát thông minh thẻ sinh viên."
        },
        {
          code: "DHV-02",
          order: 2,
          name: "Trung tâm Thông tin - Thư viện Nguyễn Thúc Hào",
          zoneName: "Khu Thư viện & Học liệu số",
          type: "Trung tâm học liệu & Thư viện số",
          lat: 18.65720,
          lng: 105.69420,
          color: "#059669",
          icon: "fa-book-open",
          description: "Tòa nhà 8 tầng mang tên Giáo sư Nguyễn Thúc Hào - Hiệu trưởng đầu tiên. Thư viện hiện đại hàng đầu khu vực Bắc Trung Bộ với hơn 100.000 đầu sách.",
          artifacts: "Tượng bán thân GS. Nguyễn Thúc Hào, phòng máy tính tra cứu số, phòng hội thảo quốc tế."
        },
        {
          code: "DHV-03",
          order: 3,
          name: "Quảng trường Sinh viên & Tượng đài Bác Hồ với thế hệ trẻ",
          zoneName: "Quảng trường trung tâm",
          type: "Công trình văn hóa biểu tượng",
          lat: 18.65810,
          lng: 105.69470,
          color: "#dc2626",
          icon: "fa-monument",
          description: "Không gian trang nghiêm tổ chức lễ tốt nghiệp, văn nghệ và các sự kiện lớn của thanh niên, sinh viên.",
          artifacts: "Tượng đài phù điêu Bác Hồ nói chuyện với sinh viên, sân lễ hội."
        },
        {
          code: "DHV-04",
          order: 4,
          name: "Tháp truyền thống Đại học Vinh (Nhà A1)",
          zoneName: "Khu Giảng đường Trung tâm",
          type: "Biểu tượng kiến trúc lịch sử",
          lat: 18.65870,
          lng: 105.69490,
          color: "#7c3aed",
          icon: "fa-building-columns",
          description: "Tòa tháp trung tâm biểu tượng cho ngọn đèn tri thức thắp sáng miền Trung suốt hơn 65 năm xây dựng và phát triển.",
          artifacts: "Phòng truyền thống trường, cúp danh hiệu Anh hùng Lao động, cờ thi đua của Chính phủ."
        },
        {
          code: "DHV-05",
          order: 5,
          name: "Nhà thi đấu & Khu liên hợp Thể thao Đa năng",
          zoneName: "Khu Thể thao",
          type: "Khu rèn luyện thể chất",
          lat: 18.65680,
          lng: 105.69250,
          color: "#d97706",
          icon: "fa-volleyball",
          description: "Quần thể thể thao hiện đại phục vụ rèn luyện thể chất, thi đấu giải sinh viên toàn quốc.",
          artifacts: "Nhà thi đấu 1.500 chỗ ngồi, sân cỏ nhân tạo, bể bơi tiêu chuẩn."
        }
      ]
    },

    // 6. THÀNH CỔ VINH & BẢO TÀNG XÔ VIẾT NGHỆ TĨNH
    // Khoanh vùng theo hình lục giác Vauban bám sát hào nước và 3 cổng thành đá ong
    "NA-T1-005": {
      areaHa: "42 ha (Quần thể Hào thành cổ & Bảo tàng Xô Viết)",
      boundaryPolygon: [
        [18.68320, 105.66810], // Cổng Tiền phía Bắc
        [18.68150, 105.67250], // Hào nước góc Đông Bắc đường Đinh Công Tráng
        [18.67750, 105.67180], // Hào nước góc Đông Nam đường Lê Hồng Phong
        [18.67580, 105.66810], // Hào nước góc Nam (Cổng Hậu)
        [18.67750, 105.66420], // Cổng Hữu phía Tây Nam đường Đào Tấn
        [18.68150, 105.66380]  // Cổng Tả phía Tây Bắc
      ],
      subZones: [
        {
          zoneId: "TCV-Z1",
          name: "Phân khu Cổng Tiền & Bảo tàng Xô Viết Nghệ Tĩnh",
          color: "#dc2626",
          area: "20 ha",
          description: "Khu vực Cổng Tiền bằng đá ong và Nhà trưng bày Bảo tàng Xô Viết Nghệ Tĩnh lưu giữ 16.000 hiện vật cách mạng.",
          polygon: [
            [18.68320, 105.66810],
            [18.68150, 105.67250],
            [18.67950, 105.66810],
            [18.68150, 105.66380]
          ]
        },
        {
          zoneId: "TCV-Z2",
          name: "Phân khu Cổng Tả, Cổng Hữu & Hào nước Thành cổ",
          color: "#0284c7",
          area: "22 ha",
          description: "Hai cổng thành đá ong phía Tây, hào nước sinh thái bao quanh công viên cây xanh thành cổ.",
          polygon: [
            [18.67950, 105.66810],
            [18.67750, 105.67180],
            [18.67580, 105.66810],
            [18.67750, 105.66420]
          ]
        }
      ],
      internalRoute: [
        [18.68300, 105.66810], // Cổng Tiền
        [18.68120, 105.66750], // Bảo tàng Xô Viết
        [18.67800, 105.66450], // Cổng Hữu
        [18.68120, 105.66400]  // Cổng Tả
      ],
      subLandmarks: [
        {
          code: "TCV-01",
          order: 1,
          name: "Cổng Tiền Thành cổ Vinh (Cổng Bắc)",
          zoneName: "Phân khu Cổng Tiền",
          type: "Di tích kiến trúc quân sự",
          lat: 18.68300,
          lng: 105.66810,
          color: "#dc2626",
          icon: "fa-archway",
          description: "Cổng chính diện của Thành cổ Nghệ An xây bằng đá ong năm 1804 triều Gia Long và trùng tu năm 1831 triều Minh Mạng.",
          artifacts: "Khung vòm cuốn đá ong, bậc thềm đá Thanh cổ triều Nguyễn."
        },
        {
          code: "TCV-02",
          order: 2,
          name: "Bảo tàng Xô Viết Nghệ Tĩnh (Trong khuôn viên thành)",
          zoneName: "Bảo tàng Lịch sử",
          type: "Bảo tàng lịch sử cách mạng",
          lat: 18.68120,
          lng: 105.66750,
          color: "#0284c7",
          icon: "fa-landmark-flag",
          description: "Nơi lưu giữ hơn 16.000 hiện vật, hình ảnh, tài liệu gốc về cao trào Xô Viết Nghệ Tĩnh 1930-1931 rung chuyển chế độ thực dân.",
          artifacts: "Trống Xô Viết, cờ đỏ búa liềm 1930, máy in tài liệu bí mật, vũ khí tự vệ đỏ."
        },
        {
          code: "TCV-03",
          order: 3,
          name: "Cổng Tả & Cổng Hữu Thành cổ Vinh",
          zoneName: "Hào nước & Cổng thành",
          type: "Di tích gốc",
          lat: 18.67800,
          lng: 105.66450,
          color: "#059669",
          icon: "fa-dungeon",
          description: "Hai cổng thành bằng đá ong vòm cuốn hình bán nguyệt còn nguyên vẹn rêu phong cổ kính.",
          artifacts: "Hệ thống tường thành đá ong và hào nước phòng ngự thành cổ."
        }
      ]
    }
  };

  // Gắn dữ liệu khoanh vùng và địa danh con vào toàn bộ danh sách điểm đến
  window.NGHE_AN_GIS_DATA.destinations.forEach((poi) => {
    if (COMPLEX_DATA[poi.id]) {
      Object.assign(poi, COMPLEX_DATA[poi.id]);
    } else {
      // Tạo tự động ranh giới khoanh vùng (Polygon) và các phân điểm chuẩn cho các điểm còn lại
      const dLat = 0.0085;
      const dLng = 0.0105;
      poi.areaHa = "35 ha (Khu vực bảo vệ di tích & cảnh quan)";
      poi.boundaryPolygon = [
        [poi.lat + dLat, poi.lng - dLng],
        [poi.lat + dLat * 0.9, poi.lng + dLng],
        [poi.lat - dLat, poi.lng + dLng * 0.9],
        [poi.lat - dLat * 0.85, poi.lng - dLng * 0.95]
      ];
      poi.subZones = [
        {
          zoneId: `${poi.id}-Z1`,
          name: `Khu vực Bảo vệ Trọng tâm: ${poi.name}`,
          color: "#0284c7",
          area: "35 ha",
          description: poi.tangibleValue,
          polygon: poi.boundaryPolygon
        }
      ];
      poi.internalRoute = [
        [poi.lat - 0.0032, poi.lng - 0.0038],
        [poi.lat, poi.lng],
        [poi.lat + 0.0030, poi.lng + 0.0035]
      ];
      poi.subLandmarks = [
        {
          code: `${poi.id}-A`,
          order: 1,
          name: `Cổng chính & Trạm thuyết minh QR - ${poi.name}`,
          zoneName: "Khu đón tiếp",
          type: "Điểm đón tiếp & Thuyết minh số",
          lat: Number((poi.lat - 0.0032).toFixed(5)),
          lng: Number((poi.lng - 0.0038).toFixed(5)),
          color: "#0284c7",
          icon: "fa-qrcode",
          description: `Điểm đón tiếp du khách, bãi đỗ xe và bảng quét mã QR thuyết minh tự động của ${poi.name}.`,
          artifacts: "Bảng sơ đồ tổng thể khu di tích, mã QR thuyết minh đa ngôn ngữ."
        },
        {
          code: `${poi.id}-B`,
          order: 2,
          name: `Khu trung tâm di tích / danh thắng - ${poi.name}`,
          zoneName: "Khu lõi di sản",
          type: poi.categoryLabel,
          lat: poi.lat,
          lng: poi.lng,
          color: "#dc2626",
          icon: "fa-landmark",
          description: poi.tangibleValue,
          artifacts: poi.intangibleValue
        },
        {
          code: `${poi.id}-C`,
          order: 3,
          name: `Không gian văn hóa, lễ hội & trải nghiệm - ${poi.name}`,
          zoneName: "Khu trải nghiệm văn hóa",
          type: "Không gian văn hóa - dịch vụ",
          lat: Number((poi.lat + 0.0030).toFixed(5)),
          lng: Number((poi.lng + 0.0035).toFixed(5)),
          color: "#059669",
          icon: "fa-masks-theater",
          description: poi.historicalStory,
          artifacts: "Không gian trình diễn văn hóa bản địa và trưng bày đặc sản địa phương."
        }
      ];
    }
  });

  // === POSTGIS REAL OSM BOUNDARIES OVERRIDE ===
  const REAL_POSTGIS_BOUNDARIES = {
  "NA-T1-010": {
    "lat": 18.65995,
    "lng": 105.6956,
    "areaHa": "13.2 ha (Khuôn viên thực tế OSM)",
    "boundarySource": "OSM_AREA",
    "boundaryRoads": [
      "Đường Lê Duẩn",
      "Đường Bạch Liêu",
      "Đường Nguyễn Văn Trỗi",
      "Đường Cù Chính Lan"
    ],
    "boundaryPolygon": [
      [
        18.660357,
        105.694059
      ],
      [
        18.660076,
        105.69432
      ],
      [
        18.660183,
        105.694439
      ],
      [
        18.659918,
        105.694678
      ],
      [
        18.659943,
        105.694709
      ],
      [
        18.659539,
        105.695069
      ],
      [
        18.659346,
        105.694823
      ],
      [
        18.658832,
        105.695286
      ],
      [
        18.658813,
        105.695403
      ],
      [
        18.65862,
        105.695573
      ],
      [
        18.658533,
        105.695595
      ],
      [
        18.657799,
        105.696226
      ],
      [
        18.657802,
        105.696418
      ],
      [
        18.658284,
        105.697434
      ],
      [
        18.658577,
        105.69805
      ],
      [
        18.658703,
        105.69825
      ],
      [
        18.658629,
        105.698333
      ],
      [
        18.658948,
        105.699005
      ],
      [
        18.659128,
        105.698928
      ],
      [
        18.659229,
        105.698985
      ],
      [
        18.659393,
        105.699378
      ],
      [
        18.659459,
        105.699537
      ],
      [
        18.66063,
        105.698746
      ],
      [
        18.660788,
        105.698639
      ],
      [
        18.660934,
        105.698541
      ],
      [
        18.661034,
        105.698473
      ],
      [
        18.661432,
        105.698204
      ],
      [
        18.660541,
        105.696665
      ],
      [
        18.660665,
        105.69656
      ],
      [
        18.66054,
        105.696408
      ],
      [
        18.661518,
        105.695536
      ],
      [
        18.66142,
        105.69541
      ],
      [
        18.660881,
        105.694726
      ],
      [
        18.660357,
        105.694059
      ]
    ],
    "subZones": [
      {
        "zoneId": "DHV-Z1",
        "name": "Phân khu 1: Khu Hiệu bộ, Thư viện Nguyễn Thúc Hào, Giảng đường A0/D & THPT Chuyên",
        "color": "#0284c7",
        "area": "5.42 ha",
        "description": "Mặt tiền đường Lê Duẩn - Bạch Liêu - Nguyễn Văn Trỗi gồm Nhà điều hành, Thư viện Nguyễn Thúc Hào, Hội trường A, Nhà truyền thống, Giảng đường A0, D và THPT Chuyên.",
        "polygon": [
          [
            18.657802,
            105.696418
          ],
          [
            18.657799,
            105.696226
          ],
          [
            18.658533,
            105.695595
          ],
          [
            18.65862,
            105.695573
          ],
          [
            18.658813,
            105.695403
          ],
          [
            18.658832,
            105.695286
          ],
          [
            18.659346,
            105.694823
          ],
          [
            18.659539,
            105.695069
          ],
          [
            18.659943,
            105.694709
          ],
          [
            18.659918,
            105.694678
          ],
          [
            18.660183,
            105.694439
          ],
          [
            18.660076,
            105.69432
          ],
          [
            18.660357,
            105.694059
          ],
          [
            18.660881,
            105.694726
          ],
          [
            18.66142,
            105.69541
          ],
          [
            18.661518,
            105.695536
          ],
          [
            18.66054,
            105.696408
          ],
          [
            18.660575,
            105.69645
          ],
          [
            18.657817,
            105.69645
          ],
          [
            18.657802,
            105.696418
          ]
        ]
      },
      {
        "zoneId": "DHV-Z2",
        "name": "Phân khu 2: Khu Trường Thực hành Sư phạm & Giảng đường Trung tâm",
        "color": "#059669",
        "area": "3.04 ha",
        "description": "Khu vực trung tâm khuôn viên gồm Trường Thực hành Sư phạm (Mầm non, Tiểu học, THCS) và các dãy nhà học thực hành.",
        "polygon": [
          [
            18.657817,
            105.69645
          ],
          [
            18.660575,
            105.69645
          ],
          [
            18.660665,
            105.69656
          ],
          [
            18.660541,
            105.696665
          ],
          [
            18.660978,
            105.69742
          ],
          [
            18.658277,
            105.69742
          ],
          [
            18.657817,
            105.69645
          ]
        ]
      },
      {
        "zoneId": "DHV-Z3",
        "name": "Phân khu 3: Khu Ký túc xá Sinh viên (KTX số 1–4) & Sân vận động Thể thao",
        "color": "#d97706",
        "area": "4.74 ha",
        "description": "Phía Đông khuôn viên giáp ngõ Bạch Liêu - Nguyễn Văn Trỗi gồm 4 tòa Ký túc xá sinh viên (KTX 1, 2, 3, 4), sân bóng và sân quần vợt.",
        "polygon": [
          [
            18.661432,
            105.698204
          ],
          [
            18.661034,
            105.698473
          ],
          [
            18.660934,
            105.698541
          ],
          [
            18.660788,
            105.698639
          ],
          [
            18.66063,
            105.698746
          ],
          [
            18.659459,
            105.699537
          ],
          [
            18.659393,
            105.699378
          ],
          [
            18.659229,
            105.698985
          ],
          [
            18.659128,
            105.698928
          ],
          [
            18.658948,
            105.699005
          ],
          [
            18.658629,
            105.698333
          ],
          [
            18.658703,
            105.69825
          ],
          [
            18.658577,
            105.69805
          ],
          [
            18.658284,
            105.697434
          ],
          [
            18.658277,
            105.69742
          ],
          [
            18.660978,
            105.69742
          ],
          [
            18.661432,
            105.698204
          ]
        ]
      }
    ],
    "subLandmarks": [
      {
        "code": "DHV-01",
        "order": 1,
        "name": "Nhà điều hành Trung tâm & Cổng chính 182 Lê Duẩn",
        "zoneName": "Phân khu 1 (Hiệu bộ)",
        "type": "Cổng chính & Tòa nhà Hành chính",
        "lat": 18.66004,
        "lng": 105.694915,
        "color": "#0284c7",
        "icon": "fa-graduation-cap",
        "description": "Cổng chính số 182 Lê Duẩn và Tòa nhà Điều hành trung tâm của Trường Đại học Vinh (OSM way/971585465).",
        "artifacts": "Biểu tượng Đại học Vinh, sảnh đón tiếp quốc tế, hệ thống điều hành đại học thông minh."
      },
      {
        "code": "DHV-02",
        "order": 2,
        "name": "Trung tâm Thông tin – Thư viện Nguyễn Thúc Hào",
        "zoneName": "Phân khu 1 (Thư viện)",
        "type": "Trung tâm Học liệu & Thư viện số",
        "lat": 18.660431,
        "lng": 105.694535,
        "color": "#059669",
        "icon": "fa-book-open",
        "description": "Tòa nhà thư viện mang tên GS. Nguyễn Thúc Hào (OSM way/971585466) nằm sát góc đường Lê Duẩn - Bạch Liêu.",
        "artifacts": "Không gian đọc mở, phòng tra cứu học liệu số, phòng hội thảo khoa học."
      },
      {
        "code": "DHV-03",
        "order": 3,
        "name": "Hội trường A & Nhà Truyền thống Đại học Vinh",
        "zoneName": "Phân khu 1 (Trung tâm)",
        "type": "Công trình Văn hóa – Lịch sử",
        "lat": 18.659365,
        "lng": 105.69545,
        "color": "#dc2626",
        "icon": "fa-landmark",
        "description": "Cụm Hội trường lớn (way/971585463) và Nhà truyền thống (way/971585464) lưu giữ lịch sử hơn 65 năm xây dựng và phát triển.",
        "artifacts": "Huân chương Hồ Chí Minh, danh hiệu Anh hùng Lao động, phòng trưng bày truyền thống."
      },
      {
        "code": "DHV-04",
        "order": 4,
        "name": "Tòa nhà Giảng đường Đa năng A0 & Giảng đường D",
        "zoneName": "Phân khu 1 (Giảng đường)",
        "type": "Tổ hợp Giảng đường Hiện đại",
        "lat": 18.659022,
        "lng": 105.695824,
        "color": "#7c3aed",
        "icon": "fa-building-columns",
        "description": "Tổ hợp giảng đường lớn A0 (way/971585461) và giảng đường D (way/971585469) phục vụ hàng vạn sinh viên học tập.",
        "artifacts": "Hệ thống phòng học thông minh, giảng đường lớn, phòng thí nghiệm công nghệ."
      },
      {
        "code": "DHV-05",
        "order": 5,
        "name": "Trường THPT Chuyên Đại học Vinh",
        "zoneName": "Phân khu 1 (Bạch Liêu)",
        "type": "Trường THPT Chuyên Trọng điểm",
        "lat": 18.660847,
        "lng": 105.695185,
        "color": "#e11d48",
        "icon": "fa-award",
        "description": "Ngôi trường chuyên danh tiếng của khu vực Bắc Trung Bộ thuộc Trường Đại học Vinh (OSM way/971585467), tiếp giáp đường Bạch Liêu.",
        "artifacts": "Bảng vàng Olympic Quốc tế, khu học tập của học sinh chuyên Toán, Lý, Hóa, Tin, Ngoại ngữ."
      },
      {
        "code": "DHV-06",
        "order": 6,
        "name": "Khu Ký túc xá Sinh viên (KTX số 1–4) & Sân vận động",
        "zoneName": "Phân khu 3 (Ký túc xá & Thể thao)",
        "type": "Khu Nội trú & Thể chất",
        "lat": 18.660764,
        "lng": 105.697835,
        "color": "#d97706",
        "icon": "fa-volleyball",
        "description": "Quần thể 4 tòa Ký túc xá sinh viên (OSM way/971585475..971585478) và cụm sân bóng, sân tennis phía Đông khuôn viên.",
        "artifacts": "Khu nội trú sinh viên Việt Nam & Lào, sân bóng đá, sân quần vợt."
      }
    ],
    "internalRoute": [
      [
        18.660252,
        105.6952
      ],
      [
        18.660917,
        105.694647
      ],
      [
        18.660671,
        105.694328
      ],
      [
        18.660336,
        105.693896
      ],
      [
        18.660256,
        105.693795
      ],
      [
        18.659244,
        105.694592
      ],
      [
        18.659324,
        105.694711
      ],
      [
        18.660037,
        105.6957
      ],
      [
        18.659851,
        105.695749
      ],
      [
        18.659813,
        105.695759
      ],
      [
        18.65971,
        105.695605
      ],
      [
        18.659688,
        105.695587
      ],
      [
        18.659662,
        105.695574
      ],
      [
        18.659621,
        105.695568
      ],
      [
        18.659599,
        105.695573
      ],
      [
        18.659585,
        105.695583
      ],
      [
        18.659527,
        105.695638
      ],
      [
        18.659404,
        105.695757
      ],
      [
        18.659151,
        105.695984
      ],
      [
        18.658704,
        105.696387
      ],
      [
        18.658505,
        105.69617
      ],
      [
        18.65841,
        105.696046
      ],
      [
        18.65839,
        105.696015
      ],
      [
        18.658379,
        105.695982
      ],
      [
        18.658379,
        105.695951
      ],
      [
        18.658388,
        105.69592
      ],
      [
        18.6584,
        105.695906
      ],
      [
        18.658771,
        105.695584
      ],
      [
        18.658783,
        105.695569
      ],
      [
        18.658793,
        105.695546
      ],
      [
        18.658798,
        105.695522
      ],
      [
        18.658798,
        105.695497
      ],
      [
        18.658788,
        105.695463
      ],
      [
        18.658739,
        105.695394
      ],
      [
        18.658656,
        105.695278
      ],
      [
        18.659324,
        105.694711
      ],
      [
        18.659837,
        105.694289
      ],
      [
        18.660336,
        105.693896
      ],
      [
        18.660917,
        105.694647
      ],
      [
        18.660027,
        105.695387
      ],
      [
        18.660626,
        105.694889
      ],
      [
        18.660917,
        105.694647
      ],
      [
        18.66181,
        105.695725
      ],
      [
        18.66169,
        105.695847
      ],
      [
        18.661457,
        105.696084
      ],
      [
        18.661236,
        105.696287
      ],
      [
        18.661188,
        105.696336
      ],
      [
        18.660819,
        105.696696
      ],
      [
        18.660654,
        105.696502
      ],
      [
        18.660303,
        105.696829
      ],
      [
        18.660816,
        105.697582
      ],
      [
        18.66083,
        105.697615
      ],
      [
        18.660832,
        105.697656
      ],
      [
        18.660821,
        105.697694
      ],
      [
        18.660803,
        105.69772
      ],
      [
        18.660781,
        105.697738
      ],
      [
        18.660727,
        105.697776
      ]
    ]
  },
  "NA-T1-005": {
    "lat": 18.6742,
    "lng": 105.6662,
    "areaHa": "4.02 ha (Ô đường thực tế Đào Tấn - Đội Cung)",
    "boundarySource": "ROADS",
    "boundaryRoads": [
      "Đội Cung",
      "Đường Đào Tấn",
      "Ngõ 9 Đào Tấn",
      "Phan Chu Trinh",
      "Trần Hưng Đạo",
      "Trần Nhật Duật"
    ],
    "boundaryPolygon": [
      [
        18.673102,
        105.664676
      ],
      [
        18.674835,
        105.664748
      ],
      [
        18.674814,
        105.66546
      ],
      [
        18.674808,
        105.665658
      ],
      [
        18.674789,
        105.666298
      ],
      [
        18.673781,
        105.666301
      ],
      [
        18.67358,
        105.666291
      ],
      [
        18.672646,
        105.666228
      ],
      [
        18.67217,
        105.666219
      ],
      [
        18.672586,
        105.665513
      ],
      [
        18.672784,
        105.665178
      ],
      [
        18.673102,
        105.664676
      ]
    ],
    "internalRoute": [
      [
        18.683024,
        105.668122
      ],
      [
        18.683,
        105.66815
      ],
      [
        18.682754,
        105.668327
      ],
      [
        18.68259,
        105.668056
      ],
      [
        18.68241,
        105.667779
      ],
      [
        18.682241,
        105.667894
      ],
      [
        18.682257,
        105.667657
      ],
      [
        18.68124,
        105.667542
      ],
      [
        18.681245,
        105.667507
      ],
      [
        18.681288,
        105.66718
      ],
      [
        18.681332,
        105.666785
      ],
      [
        18.681354,
        105.666722
      ],
      [
        18.681385,
        105.666697
      ],
      [
        18.681443,
        105.66668
      ],
      [
        18.681545,
        105.666694
      ],
      [
        18.68187,
        105.66673
      ],
      [
        18.682394,
        105.666783
      ],
      [
        18.682448,
        105.666316
      ],
      [
        18.682599,
        105.665026
      ],
      [
        18.682491,
        105.665022
      ],
      [
        18.682081,
        105.665005
      ],
      [
        18.681182,
        105.66497
      ],
      [
        18.680012,
        105.664938
      ],
      [
        18.679096,
        105.664913
      ],
      [
        18.678289,
        105.664891
      ],
      [
        18.677939,
        105.664881
      ],
      [
        18.677625,
        105.664873
      ],
      [
        18.678048,
        105.664576
      ]
    ]
  },
  "NA-T1-001": {
    "areaHa": "205 ha (6 phân khu, 27 điểm di tích, 185 cảnh 360° & 22 mô hình 3D)",
    "boundarySource": "ROADS",
    "boundaryRoads": [],
    "boundaryPolygon": [
      [
        18.673996,
        105.55329
      ],
      [
        18.674115,
        105.553281
      ],
      [
        18.674984,
        105.553375
      ],
      [
        18.675143,
        105.55339
      ],
      [
        18.675105,
        105.553522
      ],
      [
        18.674996,
        105.553853
      ],
      [
        18.674892,
        105.554282
      ],
      [
        18.674885,
        105.554331
      ],
      [
        18.674896,
        105.55439
      ],
      [
        18.674934,
        105.554447
      ],
      [
        18.675153,
        105.554593
      ],
      [
        18.6766,
        105.555557
      ],
      [
        18.67657,
        105.555881
      ],
      [
        18.676551,
        105.556034
      ],
      [
        18.676408,
        105.5573
      ],
      [
        18.67634,
        105.557958
      ],
      [
        18.676334,
        105.558009
      ],
      [
        18.67396,
        105.556684
      ],
      [
        18.673599,
        105.55644
      ],
      [
        18.673538,
        105.55637
      ],
      [
        18.673455,
        105.556332
      ],
      [
        18.673365,
        105.556333
      ],
      [
        18.672977,
        105.555726
      ],
      [
        18.672938,
        105.555611
      ],
      [
        18.672922,
        105.555425
      ],
      [
        18.673063,
        105.555369
      ],
      [
        18.673203,
        105.555501
      ],
      [
        18.673541,
        105.554961
      ],
      [
        18.673533,
        105.554867
      ],
      [
        18.673912,
        105.554278
      ],
      [
        18.673534,
        105.554026
      ],
      [
        18.673609,
        105.553783
      ],
      [
        18.673692,
        105.553537
      ],
      [
        18.673808,
        105.553375
      ],
      [
        18.673996,
        105.55329
      ]
    ],
    "lat": 18.673952,
    "lng": 105.55395,
    "subZones": [
      {
        "zoneId": "KL-ZONE-1A",
        "name": "Phân khu Đón tiếp, Hội trường, Nhà lưu niệm Lào, Khu tưởng niệm HCM, Nhà trưng bày & Ao cá Bác Hồ",
        "color": "#dc2626",
        "area": "10.28 ha (ô đường thực tế)",
        "description": "Khu vực cổng đón tiếp từ Quốc lộ 46, Bãi đỗ xe số 1 & 2, Phòng tiếp khách & Hội trường trung tâm dữ liệu, Nhà lưu niệm nước CHDCND Lào, Nhà tưởng niệm Chủ tịch Hồ Chí Minh, Nhà trưng bày số 1 & 2, Ao cá Bác Hồ, Hồ sen và Nhà cụ Nguyễn Sinh Nhậm.",
        "polygon": [
          [
            18.673996,
            105.55329
          ],
          [
            18.674115,
            105.553281
          ],
          [
            18.674984,
            105.553375
          ],
          [
            18.675143,
            105.55339
          ],
          [
            18.675105,
            105.553522
          ],
          [
            18.674996,
            105.553853
          ],
          [
            18.674892,
            105.554282
          ],
          [
            18.674885,
            105.554331
          ],
          [
            18.674896,
            105.55439
          ],
          [
            18.674934,
            105.554447
          ],
          [
            18.675153,
            105.554593
          ],
          [
            18.6766,
            105.555557
          ],
          [
            18.67657,
            105.555881
          ],
          [
            18.676551,
            105.556034
          ],
          [
            18.676408,
            105.5573
          ],
          [
            18.67634,
            105.557958
          ],
          [
            18.676334,
            105.558009
          ],
          [
            18.67396,
            105.556684
          ],
          [
            18.673599,
            105.55644
          ],
          [
            18.673538,
            105.55637
          ],
          [
            18.673455,
            105.556332
          ],
          [
            18.673365,
            105.556333
          ],
          [
            18.672977,
            105.555726
          ],
          [
            18.672938,
            105.555611
          ],
          [
            18.672922,
            105.555425
          ],
          [
            18.673063,
            105.555369
          ],
          [
            18.673203,
            105.555501
          ],
          [
            18.673541,
            105.554961
          ],
          [
            18.673533,
            105.554867
          ],
          [
            18.673912,
            105.554278
          ],
          [
            18.673534,
            105.554026
          ],
          [
            18.673609,
            105.553783
          ],
          [
            18.673692,
            105.553537
          ],
          [
            18.673808,
            105.553375
          ],
          [
            18.673996,
            105.55329
          ]
        ]
      },
      {
        "zoneId": "KL-ZONE-1B",
        "name": "Phân khu Di tích gốc Quê nội Làng Sen (Nhà cụ Phó bảng Nguyễn Sinh Sắc & các di tích gốc)",
        "color": "#b91c1c",
        "area": "4.65 ha (ô đường làng thực tế)",
        "description": "Ô đường làng truyền thống Làng Sen bao trọn quần thể di tích gốc Quê nội: Nhà cụ Phó bảng Nguyễn Sinh Sắc (18.67612235321699, 105.55401472640733), Nhà khách đón Bác về thăm, 3 Hộ láng giềng (Vương Hoàng Mỹ, Nguyễn Danh Khai, Hoàng Xuân Tiềng), Giếng Cốc, Lò rèn Cố Điền, Nhà cụ Vương Thúc Quý và Nhà thờ họ Nguyễn Sinh.",
        "polygon": [
          [
            18.675143,
            105.55339
          ],
          [
            18.674984,
            105.553375
          ],
          [
            18.674991,
            105.552811
          ],
          [
            18.674955,
            105.552607
          ],
          [
            18.675484,
            105.552637
          ],
          [
            18.675874,
            105.552376
          ],
          [
            18.675949,
            105.552509
          ],
          [
            18.676731,
            105.552478
          ],
          [
            18.676861,
            105.553144
          ],
          [
            18.676862,
            105.553319
          ],
          [
            18.676849,
            105.553422
          ],
          [
            18.676809,
            105.553679
          ],
          [
            18.676795,
            105.55377
          ],
          [
            18.676772,
            105.554114
          ],
          [
            18.677437,
            105.554215
          ],
          [
            18.677425,
            105.554582
          ],
          [
            18.677344,
            105.555207
          ],
          [
            18.677,
            105.556101
          ],
          [
            18.676569,
            105.555881
          ],
          [
            18.6766,
            105.555557
          ],
          [
            18.675153,
            105.554593
          ],
          [
            18.674934,
            105.554447
          ],
          [
            18.674896,
            105.55439
          ],
          [
            18.674885,
            105.554331
          ],
          [
            18.674892,
            105.554282
          ],
          [
            18.674996,
            105.553853
          ],
          [
            18.675105,
            105.553522
          ],
          [
            18.675143,
            105.55339
          ]
        ]
      },
      {
        "zoneId": "KL-ZONE-1C",
        "name": "Phân khu Cây đa, Đền/Đình Làng Sen & Sân vận động Làng Sen",
        "color": "#e11d48",
        "area": "1.85 ha (ô đường thực tế)",
        "description": "Không gian văn hóa cộng đồng phía Tây Bắc Làng Sen gồm Đình/Đền Làng Sen, Cây đa cổ thụ và Sân vận động Làng Sen nơi Bác Hồ nói chuyện với đồng bào quê hương ngày 09/12/1961.",
        "polygon": [
          [
            18.676861,
            105.553144
          ],
          [
            18.676731,
            105.552478
          ],
          [
            18.677475,
            105.55238
          ],
          [
            18.678042,
            105.553159
          ],
          [
            18.677967,
            105.55326
          ],
          [
            18.677873,
            105.553326
          ],
          [
            18.677603,
            105.553486
          ],
          [
            18.677432,
            105.553585
          ],
          [
            18.677082,
            105.553643
          ],
          [
            18.676809,
            105.553679
          ],
          [
            18.676849,
            105.553422
          ],
          [
            18.676862,
            105.553319
          ],
          [
            18.676861,
            105.553144
          ]
        ]
      },
      {
        "zoneId": "KL-ZONE-2",
        "name": "Cụm di tích Hoàng Trù (Quê ngoại Chủ tịch Hồ Chí Minh)",
        "color": "#d97706",
        "area": "3.1 ha (ô đường thực tế)",
        "description": "Làng Hoàng Trù, xã Kim Liên (Quê ngoại Bác Hồ): bao gồm Cổng đón tiếp Hoàng Trù (KL_07), Nhà thờ chi họ Hoàng Xuân (KL_19), Nhà 5 gian của cụ Hoàng Xuân Đường (KL_08) và Ngôi nhà tranh 3 gian nơi Chủ tịch Hồ Chí Minh cất tiếng khóc chào đời ngày 19/5/1890 (KL_18).",
        "polygon": [
          [
            18.676534,
            105.567648
          ],
          [
            18.676828,
            105.567664
          ],
          [
            18.677177,
            105.567726
          ],
          [
            18.677058,
            105.568635
          ],
          [
            18.677049,
            105.568704
          ],
          [
            18.678052,
            105.56878
          ],
          [
            18.678027,
            105.569117
          ],
          [
            18.677984,
            105.56924
          ],
          [
            18.677901,
            105.569391
          ],
          [
            18.677585,
            105.569836
          ],
          [
            18.677035,
            105.569437
          ],
          [
            18.676885,
            105.569343
          ],
          [
            18.676872,
            105.569394
          ],
          [
            18.67679,
            105.569694
          ],
          [
            18.676126,
            105.569331
          ],
          [
            18.676159,
            105.569074
          ],
          [
            18.676205,
            105.569077
          ],
          [
            18.676225,
            105.569074
          ],
          [
            18.676242,
            105.569066
          ],
          [
            18.676257,
            105.569051
          ],
          [
            18.67628,
            105.569015
          ],
          [
            18.676456,
            105.568677
          ],
          [
            18.676484,
            105.568588
          ],
          [
            18.676487,
            105.568571
          ],
          [
            18.676005,
            105.568573
          ],
          [
            18.675916,
            105.568147
          ],
          [
            18.675898,
            105.568039
          ],
          [
            18.675893,
            105.567984
          ],
          [
            18.675896,
            105.567861
          ],
          [
            18.675918,
            105.567597
          ],
          [
            18.676414,
            105.567641
          ],
          [
            18.676534,
            105.567648
          ]
        ]
      },
      {
        "zoneId": "KL-ZONE-3",
        "name": "Cụm di tích Núi Chung & Đền Chung Sơn",
        "color": "#7c3aed",
        "area": "39.24 ha (ô đường thực tế)",
        "description": "Núi Chung, xã Kim Liên (gồm 2 điểm di tích KL_09 → KL_10: Đền Chung Sơn thờ gia tiên Chủ tịch Hồ Chí Minh và Cụm di tích và cảnh quan Núi Chung).",
        "polygon": [
          [
            18.66451,
            105.561484
          ],
          [
            18.665121,
            105.561658
          ],
          [
            18.666055,
            105.561924
          ],
          [
            18.666266,
            105.561975
          ],
          [
            18.666372,
            105.561989
          ],
          [
            18.666428,
            105.561996
          ],
          [
            18.666619,
            105.561989
          ],
          [
            18.666686,
            105.562298
          ],
          [
            18.666741,
            105.562686
          ],
          [
            18.666866,
            105.563158
          ],
          [
            18.666985,
            105.563349
          ],
          [
            18.667123,
            105.563599
          ],
          [
            18.667177,
            105.563879
          ],
          [
            18.667212,
            105.564216
          ],
          [
            18.667193,
            105.564532
          ],
          [
            18.666964,
            105.56546
          ],
          [
            18.666865,
            105.566013
          ],
          [
            18.666872,
            105.566174
          ],
          [
            18.666782,
            105.566654
          ],
          [
            18.66669,
            105.566966
          ],
          [
            18.66646,
            105.5675
          ],
          [
            18.666116,
            105.568107
          ],
          [
            18.665947,
            105.56832
          ],
          [
            18.665906,
            105.568411
          ],
          [
            18.665877,
            105.568686
          ],
          [
            18.665805,
            105.569065
          ],
          [
            18.665704,
            105.569455
          ],
          [
            18.6654,
            105.569971
          ],
          [
            18.664905,
            105.570446
          ],
          [
            18.664571,
            105.570582
          ],
          [
            18.664555,
            105.57055
          ],
          [
            18.664535,
            105.570522
          ],
          [
            18.664514,
            105.570504
          ],
          [
            18.664488,
            105.570489
          ],
          [
            18.664424,
            105.570461
          ],
          [
            18.663884,
            105.570324
          ],
          [
            18.663218,
            105.570167
          ],
          [
            18.662906,
            105.570073
          ],
          [
            18.662325,
            105.569877
          ],
          [
            18.662104,
            105.569793
          ],
          [
            18.662072,
            105.569771
          ],
          [
            18.662017,
            105.569717
          ],
          [
            18.661996,
            105.569682
          ],
          [
            18.661806,
            105.569207
          ],
          [
            18.661719,
            105.568979
          ],
          [
            18.661789,
            105.568906
          ],
          [
            18.66184,
            105.568824
          ],
          [
            18.661864,
            105.568774
          ],
          [
            18.661878,
            105.568709
          ],
          [
            18.661897,
            105.568504
          ],
          [
            18.661886,
            105.568324
          ],
          [
            18.661853,
            105.568204
          ],
          [
            18.661833,
            105.568166
          ],
          [
            18.661794,
            105.56809
          ],
          [
            18.6617,
            105.567975
          ],
          [
            18.66159,
            105.567876
          ],
          [
            18.661828,
            105.567591
          ],
          [
            18.661831,
            105.567585
          ],
          [
            18.661832,
            105.567576
          ],
          [
            18.661831,
            105.567564
          ],
          [
            18.661828,
            105.56755
          ],
          [
            18.661818,
            105.567526
          ],
          [
            18.66117,
            105.56667
          ],
          [
            18.660973,
            105.566421
          ],
          [
            18.661338,
            105.566157
          ],
          [
            18.661633,
            105.565942
          ],
          [
            18.661724,
            105.565876
          ],
          [
            18.661985,
            105.565666
          ],
          [
            18.662187,
            105.565496
          ],
          [
            18.662366,
            105.565332
          ],
          [
            18.662468,
            105.565231
          ],
          [
            18.662594,
            105.565086
          ],
          [
            18.662699,
            105.564977
          ],
          [
            18.662842,
            105.564846
          ],
          [
            18.662874,
            105.564821
          ],
          [
            18.66297,
            105.564744
          ],
          [
            18.66307,
            105.564664
          ],
          [
            18.663203,
            105.564544
          ],
          [
            18.663347,
            105.5644
          ],
          [
            18.663617,
            105.563998
          ],
          [
            18.663872,
            105.56362
          ],
          [
            18.664009,
            105.563335
          ],
          [
            18.664094,
            105.563104
          ],
          [
            18.664203,
            105.562731
          ],
          [
            18.664273,
            105.562492
          ],
          [
            18.664387,
            105.562061
          ],
          [
            18.66451,
            105.561484
          ]
        ]
      },
      {
        "zoneId": "KL-ZONE-4",
        "name": "Cụm Động Tranh – Khu mộ bà Hoàng Thị Loan",
        "color": "#059669",
        "area": "37.94 ha (ô đường thực tế)",
        "description": "Núi Động Tranh, xã Nam Giang, huyện Nam Đàn (điểm di tích KL_11: Khu mộ bà Hoàng Thị Loan - thân mẫu Chủ tịch Hồ Chí Minh với mái che cách điệu hình khung cửi và 269 bậc đá).",
        "polygon": [
          [
            18.707814,
            105.579808
          ],
          [
            18.707964,
            105.579824
          ],
          [
            18.70805,
            105.579844
          ],
          [
            18.708086,
            105.57986
          ],
          [
            18.708119,
            105.579878
          ],
          [
            18.708185,
            105.579929
          ],
          [
            18.708258,
            105.580004
          ],
          [
            18.708354,
            105.58012
          ],
          [
            18.708398,
            105.580168
          ],
          [
            18.708443,
            105.580206
          ],
          [
            18.708479,
            105.580227
          ],
          [
            18.708551,
            105.580259
          ],
          [
            18.708815,
            105.580336
          ],
          [
            18.708874,
            105.580357
          ],
          [
            18.708915,
            105.580376
          ],
          [
            18.708995,
            105.580419
          ],
          [
            18.709388,
            105.580616
          ],
          [
            18.70948,
            105.580666
          ],
          [
            18.709532,
            105.580702
          ],
          [
            18.709577,
            105.58075
          ],
          [
            18.70978,
            105.581076
          ],
          [
            18.709888,
            105.581231
          ],
          [
            18.709968,
            105.581357
          ],
          [
            18.709993,
            105.581414
          ],
          [
            18.71,
            105.58144
          ],
          [
            18.710004,
            105.581475
          ],
          [
            18.710002,
            105.581506
          ],
          [
            18.709995,
            105.581537
          ],
          [
            18.709982,
            105.581565
          ],
          [
            18.709962,
            105.581597
          ],
          [
            18.70991,
            105.581663
          ],
          [
            18.709771,
            105.581811
          ],
          [
            18.709752,
            105.58184
          ],
          [
            18.709722,
            105.581906
          ],
          [
            18.709718,
            105.581936
          ],
          [
            18.709717,
            105.581972
          ],
          [
            18.709722,
            105.582009
          ],
          [
            18.709734,
            105.58207
          ],
          [
            18.709764,
            105.582168
          ],
          [
            18.709806,
            105.582276
          ],
          [
            18.709836,
            105.582338
          ],
          [
            18.709868,
            105.58239
          ],
          [
            18.709907,
            105.582446
          ],
          [
            18.710017,
            105.582575
          ],
          [
            18.710128,
            105.582711
          ],
          [
            18.710168,
            105.582769
          ],
          [
            18.710211,
            105.582836
          ],
          [
            18.710426,
            105.583205
          ],
          [
            18.710546,
            105.583402
          ],
          [
            18.710751,
            105.583721
          ],
          [
            18.710833,
            105.583838
          ],
          [
            18.710907,
            105.583934
          ],
          [
            18.711028,
            105.584055
          ],
          [
            18.71113,
            105.58413
          ],
          [
            18.711264,
            105.584222
          ],
          [
            18.7114,
            105.584334
          ],
          [
            18.711444,
            105.584373
          ],
          [
            18.711501,
            105.584435
          ],
          [
            18.711522,
            105.584466
          ],
          [
            18.711537,
            105.58449
          ],
          [
            18.711552,
            105.584533
          ],
          [
            18.711556,
            105.584561
          ],
          [
            18.711554,
            105.584593
          ],
          [
            18.711545,
            105.584619
          ],
          [
            18.711529,
            105.584645
          ],
          [
            18.711502,
            105.584674
          ],
          [
            18.711469,
            105.584701
          ],
          [
            18.711394,
            105.584751
          ],
          [
            18.711127,
            105.584899
          ],
          [
            18.71085,
            105.585066
          ],
          [
            18.710738,
            105.585142
          ],
          [
            18.710596,
            105.585256
          ],
          [
            18.710458,
            105.585354
          ],
          [
            18.710274,
            105.585468
          ],
          [
            18.710135,
            105.58555
          ],
          [
            18.709822,
            105.5857
          ],
          [
            18.709769,
            105.585724
          ],
          [
            18.709665,
            105.585762
          ],
          [
            18.70956,
            105.585786
          ],
          [
            18.709329,
            105.585831
          ],
          [
            18.709232,
            105.585846
          ],
          [
            18.708944,
            105.585882
          ],
          [
            18.708852,
            105.5859
          ],
          [
            18.708824,
            105.585913
          ],
          [
            18.708804,
            105.585928
          ],
          [
            18.708782,
            105.585953
          ],
          [
            18.708724,
            105.586045
          ],
          [
            18.708664,
            105.586171
          ],
          [
            18.708648,
            105.586198
          ],
          [
            18.708629,
            105.586217
          ],
          [
            18.70861,
            105.586228
          ],
          [
            18.708585,
            105.586237
          ],
          [
            18.708454,
            105.586271
          ],
          [
            18.708384,
            105.586293
          ],
          [
            18.708314,
            105.586324
          ],
          [
            18.708118,
            105.586449
          ],
          [
            18.707884,
            105.586614
          ],
          [
            18.707742,
            105.586732
          ],
          [
            18.707654,
            105.586816
          ],
          [
            18.707549,
            105.586909
          ],
          [
            18.707394,
            105.587044
          ],
          [
            18.707263,
            105.587145
          ],
          [
            18.707052,
            105.587296
          ],
          [
            18.706953,
            105.587371
          ],
          [
            18.706888,
            105.587426
          ],
          [
            18.70677,
            105.58754
          ],
          [
            18.706537,
            105.587798
          ],
          [
            18.706493,
            105.587842
          ],
          [
            18.706472,
            105.587857
          ],
          [
            18.706447,
            105.587868
          ],
          [
            18.706418,
            105.587878
          ],
          [
            18.706364,
            105.587887
          ],
          [
            18.706191,
            105.587889
          ],
          [
            18.706027,
            105.587901
          ],
          [
            18.705944,
            105.587912
          ],
          [
            18.705909,
            105.58792
          ],
          [
            18.70585,
            105.587945
          ],
          [
            18.705818,
            105.587964
          ],
          [
            18.705695,
            105.588051
          ],
          [
            18.705646,
            105.588088
          ],
          [
            18.705708,
            105.587761
          ],
          [
            18.705808,
            105.587183
          ],
          [
            18.705822,
            105.587076
          ],
          [
            18.705819,
            105.587
          ],
          [
            18.705794,
            105.58689
          ],
          [
            18.705736,
            105.586679
          ],
          [
            18.705599,
            105.586221
          ],
          [
            18.705558,
            105.586056
          ],
          [
            18.705543,
            105.585972
          ],
          [
            18.705524,
            105.585823
          ],
          [
            18.70552,
            105.585754
          ],
          [
            18.705539,
            105.585177
          ],
          [
            18.705557,
            105.58498
          ],
          [
            18.705602,
            105.584745
          ],
          [
            18.705645,
            105.584564
          ],
          [
            18.70565,
            105.58452
          ],
          [
            18.705651,
            105.584473
          ],
          [
            18.705645,
            105.584422
          ],
          [
            18.705631,
            105.584354
          ],
          [
            18.705582,
            105.584177
          ],
          [
            18.70556,
            105.584121
          ],
          [
            18.705523,
            105.584044
          ],
          [
            18.705444,
            105.583913
          ],
          [
            18.705355,
            105.58379
          ],
          [
            18.705221,
            105.583615
          ],
          [
            18.705064,
            105.583424
          ],
          [
            18.70501,
            105.583364
          ],
          [
            18.704963,
            105.583305
          ],
          [
            18.704932,
            105.583258
          ],
          [
            18.704914,
            105.583223
          ],
          [
            18.7049,
            105.583186
          ],
          [
            18.704888,
            105.583148
          ],
          [
            18.70488,
            105.583104
          ],
          [
            18.704866,
            105.582914
          ],
          [
            18.704894,
            105.5829
          ],
          [
            18.704915,
            105.582875
          ],
          [
            18.704926,
            105.582843
          ],
          [
            18.704924,
            105.58281
          ],
          [
            18.704912,
            105.582781
          ],
          [
            18.7049,
            105.582726
          ],
          [
            18.704864,
            105.582558
          ],
          [
            18.704851,
            105.582481
          ],
          [
            18.704838,
            105.582311
          ],
          [
            18.704838,
            105.58215
          ],
          [
            18.704846,
            105.581982
          ],
          [
            18.704871,
            105.581669
          ],
          [
            18.704888,
            105.581557
          ],
          [
            18.704939,
            105.581356
          ],
          [
            18.704942,
            105.581309
          ],
          [
            18.704937,
            105.581286
          ],
          [
            18.704994,
            105.581249
          ],
          [
            18.70504,
            105.581207
          ],
          [
            18.705064,
            105.581182
          ],
          [
            18.705134,
            105.581091
          ],
          [
            18.705181,
            105.581038
          ],
          [
            18.705245,
            105.580972
          ],
          [
            18.705275,
            105.580948
          ],
          [
            18.705348,
            105.580897
          ],
          [
            18.705449,
            105.580834
          ],
          [
            18.705627,
            105.580736
          ],
          [
            18.705888,
            105.580602
          ],
          [
            18.705954,
            105.580555
          ],
          [
            18.706087,
            105.580425
          ],
          [
            18.706119,
            105.580396
          ],
          [
            18.706161,
            105.580366
          ],
          [
            18.706201,
            105.580344
          ],
          [
            18.706323,
            105.580294
          ],
          [
            18.706391,
            105.580262
          ],
          [
            18.706775,
            105.580038
          ],
          [
            18.706843,
            105.580001
          ],
          [
            18.706883,
            105.579982
          ],
          [
            18.707035,
            105.579916
          ],
          [
            18.707202,
            105.579826
          ],
          [
            18.707237,
            105.579811
          ],
          [
            18.707271,
            105.579802
          ],
          [
            18.707306,
            105.579796
          ],
          [
            18.707369,
            105.57979
          ],
          [
            18.707406,
            105.579791
          ],
          [
            18.707487,
            105.579803
          ],
          [
            18.70772,
            105.579802
          ],
          [
            18.707776,
            105.579806
          ],
          [
            18.707814,
            105.579808
          ]
        ]
      }
    ],
    "siteFootprints": [
      {
        "id": "FP_KL03_GARDEN",
        "landmarkCode": "KL_03",
        "name": "Khuôn viên vườn & Hàng rào dâm bụt Nhà cụ Phó bảng Nguyễn Sinh Sắc",
        "category": "relic_compound",
        "color": "#15803d",
        "fillColor": "#86efac",
        "fillOpacity": 0.35,
        "polygon": [
          [
            18.676305,
            105.553885
          ],
          [
            18.676335,
            105.554235
          ],
          [
            18.675945,
            105.554275
          ],
          [
            18.675915,
            105.55392
          ],
          [
            18.676305,
            105.553885
          ]
        ]
      },
      {
        "id": "FP_KL03_MAIN_HOUSE",
        "landmarkCode": "KL_03",
        "name": "Ngôi nhà gỗ 5 gian lợp tranh cụ Phó bảng Nguyễn Sinh Sắc (18.67612235321699, 105.55401472640733)",
        "category": "heritage_building",
        "color": "#b91c1c",
        "fillColor": "#ef4444",
        "fillOpacity": 0.78,
        "polygon": [
          [
            18.676168,
            105.553945
          ],
          [
            18.676182,
            105.554095
          ],
          [
            18.676078,
            105.554105
          ],
          [
            18.676064,
            105.553955
          ],
          [
            18.676168,
            105.553945
          ]
        ]
      },
      {
        "id": "FP_KL03_SIDE_HOUSE",
        "landmarkCode": "KL_03",
        "name": "Nhà ngang 3 gian (Bếp & nơi sinh hoạt gia đình cụ Phó bảng)",
        "category": "heritage_building",
        "color": "#c2410c",
        "fillColor": "#f97316",
        "fillOpacity": 0.72,
        "polygon": [
          [
            18.676155,
            105.55412
          ],
          [
            18.676162,
            105.554195
          ],
          [
            18.676035,
            105.554208
          ],
          [
            18.676028,
            105.554133
          ],
          [
            18.676155,
            105.55412
          ]
        ]
      },
      {
        "id": "FP_KL03_POND",
        "landmarkCode": "KL_03",
        "name": "Ao cá & Hồ sen trong vườn nhà cụ Phó bảng Nguyễn Sinh Sắc",
        "category": "lotus_pond",
        "color": "#0284c7",
        "fillColor": "#38bdf8",
        "fillOpacity": 0.55,
        "polygon": [
          [
            18.676035,
            105.553945
          ],
          [
            18.676045,
            105.554095
          ],
          [
            18.675955,
            105.554105
          ],
          [
            18.675945,
            105.553955
          ],
          [
            18.676035,
            105.553945
          ]
        ]
      },
      {
        "id": "FP_KL27_NHA_KHACH_BAC",
        "landmarkCode": "KL_27",
        "name": "Khuôn viên Nhà khách đón Bác về thăm quê (1957 & 1961)",
        "category": "heritage_building",
        "color": "#be123c",
        "fillColor": "#fb7185",
        "fillOpacity": 0.65,
        "polygon": [
          [
            18.676595,
            105.553875
          ],
          [
            18.67661,
            105.554095
          ],
          [
            18.67642,
            105.55411
          ],
          [
            18.676405,
            105.55389
          ],
          [
            18.676595,
            105.553875
          ]
        ]
      },
      {
        "id": "FP_KL24_VUONG_HOANG_MY",
        "landmarkCode": "KL_24",
        "name": "Khuôn viên Hộ láng giềng cụ Vương Hoàng Mỹ",
        "category": "heritage_building",
        "color": "#15803d",
        "fillColor": "#4ade80",
        "fillOpacity": 0.55,
        "polygon": [
          [
            18.675365,
            105.553915
          ],
          [
            18.675375,
            105.554115
          ],
          [
            18.675205,
            105.554125
          ],
          [
            18.675195,
            105.553925
          ],
          [
            18.675365,
            105.553915
          ]
        ]
      },
      {
        "id": "FP_KL25_NGUYEN_DANH_KHAI",
        "landmarkCode": "KL_25",
        "name": "Khuôn viên Hộ láng giềng cụ Nguyễn Danh Khai",
        "category": "heritage_building",
        "color": "#15803d",
        "fillColor": "#4ade80",
        "fillOpacity": 0.55,
        "polygon": [
          [
            18.675655,
            105.55391
          ],
          [
            18.675665,
            105.55411
          ],
          [
            18.675495,
            105.55412
          ],
          [
            18.675485,
            105.55392
          ],
          [
            18.675655,
            105.55391
          ]
        ]
      },
      {
        "id": "FP_KL26_HOANG_XUAN_TIENG",
        "landmarkCode": "KL_26",
        "name": "Khuôn viên Hộ láng giềng cụ Hoàng Xuân Tiềng",
        "category": "heritage_building",
        "color": "#15803d",
        "fillColor": "#4ade80",
        "fillOpacity": 0.55,
        "polygon": [
          [
            18.676125,
            105.554575
          ],
          [
            18.676135,
            105.554775
          ],
          [
            18.675955,
            105.554785
          ],
          [
            18.675945,
            105.554585
          ],
          [
            18.676125,
            105.554575
          ]
        ]
      },
      {
        "id": "FP_KL14_NHAM",
        "landmarkCode": "KL_14",
        "name": "Khuôn viên 3 sào 5 thước & Nhà cụ Nguyễn Sinh Nhậm (Ông nội Bác Hồ)",
        "category": "heritage_building",
        "color": "#b91c1c",
        "fillColor": "#f87171",
        "fillOpacity": 0.58,
        "polygon": [
          [
            18.676235,
            105.555695
          ],
          [
            18.676248,
            105.555925
          ],
          [
            18.67603,
            105.55594
          ],
          [
            18.676018,
            105.55571
          ],
          [
            18.676235,
            105.555695
          ]
        ]
      },
      {
        "id": "FP_KL15_NHA_THO_NS",
        "landmarkCode": "KL_15",
        "name": "Khuôn viên Nhà thờ họ Nguyễn Sinh",
        "category": "heritage_building",
        "color": "#991b1b",
        "fillColor": "#dc2626",
        "fillOpacity": 0.65,
        "polygon": [
          [
            18.677335,
            105.554475
          ],
          [
            18.677345,
            105.554665
          ],
          [
            18.67717,
            105.554678
          ],
          [
            18.67716,
            105.554488
          ],
          [
            18.677335,
            105.554475
          ]
        ]
      },
      {
        "id": "FP_KL16_VUONG_THUC_QUY",
        "landmarkCode": "KL_16",
        "name": "Khuôn viên 1.775m² Nhà cụ Cử nhân Vương Thúc Quý (Thầy học khai tâm của Bác)",
        "category": "heritage_building",
        "color": "#b45309",
        "fillColor": "#fbbf24",
        "fillOpacity": 0.58,
        "polygon": [
          [
            18.67568,
            105.55272
          ],
          [
            18.675695,
            105.55295
          ],
          [
            18.67548,
            105.552965
          ],
          [
            18.675465,
            105.552735
          ],
          [
            18.67568,
            105.55272
          ]
        ]
      },
      {
        "id": "FP_KL05_LO_REN",
        "landmarkCode": "KL_05",
        "name": "Khuôn viên Di tích Lò rèn Cố Điền",
        "category": "heritage_building",
        "color": "#c2410c",
        "fillColor": "#fb923c",
        "fillOpacity": 0.6,
        "polygon": [
          [
            18.675855,
            105.554875
          ],
          [
            18.675865,
            105.555035
          ],
          [
            18.67572,
            105.555045
          ],
          [
            18.67571,
            105.554885
          ],
          [
            18.675855,
            105.554875
          ]
        ]
      },
      {
        "id": "FP_KL17_DINH_LANG_SEN",
        "landmarkCode": "KL_17",
        "name": "Khuôn viên Đền / Đình Làng Sen",
        "category": "heritage_building",
        "color": "#be123c",
        "fillColor": "#fb7185",
        "fillOpacity": 0.6,
        "polygon": [
          [
            18.676955,
            105.55311
          ],
          [
            18.676968,
            105.553265
          ],
          [
            18.67683,
            105.553278
          ],
          [
            18.676818,
            105.553122
          ],
          [
            18.676955,
            105.55311
          ]
        ]
      },
      {
        "id": "FP_KL06_SAN_VAN_DONG",
        "landmarkCode": "KL_06",
        "name": "Khuôn viên Sân vận động & Cây đa Làng Sen",
        "category": "relic_compound",
        "color": "#15803d",
        "fillColor": "#4ade80",
        "fillOpacity": 0.35,
        "polygon": [
          [
            18.67758,
            105.55252
          ],
          [
            18.67761,
            105.55305
          ],
          [
            18.67698,
            105.55309
          ],
          [
            18.67695,
            105.55256
          ],
          [
            18.67758,
            105.55252
          ]
        ]
      },
      {
        "id": "FP_OSM_241936043",
        "landmarkCode": "KL_02",
        "name": "Nhà tưởng niệm Chủ tịch Hồ Chí Minh (OSM way/241936043)",
        "category": "heritage_building",
        "color": "#b91c1c",
        "fillColor": "#ef4444",
        "fillOpacity": 0.76,
        "polygon": [
          [
            18.675475,
            105.555248
          ],
          [
            18.675334,
            105.555469
          ],
          [
            18.675227,
            105.555393
          ],
          [
            18.675364,
            105.555168
          ],
          [
            18.675475,
            105.555248
          ]
        ]
      },
      {
        "id": "FP_OSM_428165586",
        "landmarkCode": "KL_12",
        "name": "Nhà trưng bày số 1 – Khu tưởng niệm Hồ Chí Minh (OSM way/428165586)",
        "category": "heritage_building",
        "color": "#1d4ed8",
        "fillColor": "#60a5fa",
        "fillOpacity": 0.72,
        "polygon": [
          [
            18.675323,
            105.555126
          ],
          [
            18.675187,
            105.555029
          ],
          [
            18.675232,
            105.554958
          ],
          [
            18.675369,
            105.555054
          ],
          [
            18.675323,
            105.555126
          ]
        ]
      },
      {
        "id": "FP_OSM_428165582",
        "landmarkCode": "KL_22",
        "name": "Nhà trưng bày số 2 – Khu tưởng niệm Hồ Chí Minh (OSM way/428165582)",
        "category": "heritage_building",
        "color": "#1d4ed8",
        "fillColor": "#60a5fa",
        "fillOpacity": 0.72,
        "polygon": [
          [
            18.675121,
            105.55543
          ],
          [
            18.674985,
            105.555336
          ],
          [
            18.675031,
            105.555261
          ],
          [
            18.675168,
            105.555354
          ],
          [
            18.675121,
            105.55543
          ]
        ]
      },
      {
        "id": "FP_OSM_428165577",
        "landmarkCode": "KL_20",
        "name": "Phòng tiếp khách & Hội trường trung tâm dữ liệu 500 chỗ (OSM way/428165577)",
        "category": "heritage_building",
        "color": "#0369a1",
        "fillColor": "#38bdf8",
        "fillOpacity": 0.7,
        "polygon": [
          [
            18.674192,
            105.554649
          ],
          [
            18.674344,
            105.554753
          ],
          [
            18.674272,
            105.554871
          ],
          [
            18.674327,
            105.554909
          ],
          [
            18.674205,
            105.555108
          ],
          [
            18.674143,
            105.555065
          ],
          [
            18.674172,
            105.555019
          ],
          [
            18.674082,
            105.554958
          ],
          [
            18.674154,
            105.554841
          ],
          [
            18.674098,
            105.554803
          ],
          [
            18.674192,
            105.554649
          ]
        ]
      },
      {
        "id": "FP_OSM_428165576",
        "landmarkCode": "KL_21",
        "name": "Tòa nhà Ban Quản lý & Khu Nhà lưu niệm nước CHDCND Lào (OSM way/428165576)",
        "category": "heritage_building",
        "color": "#7c3aed",
        "fillColor": "#a78bfa",
        "fillOpacity": 0.68,
        "polygon": [
          [
            18.673622,
            105.555668
          ],
          [
            18.673676,
            105.555601
          ],
          [
            18.673731,
            105.555651
          ],
          [
            18.673829,
            105.555531
          ],
          [
            18.673888,
            105.555583
          ],
          [
            18.673835,
            105.555648
          ],
          [
            18.673859,
            105.55567
          ],
          [
            18.673817,
            105.555722
          ],
          [
            18.673793,
            105.5557
          ],
          [
            18.673735,
            105.555771
          ],
          [
            18.673622,
            105.555668
          ]
        ]
      },
      {
        "id": "FP_OSM_428165593",
        "landmarkCode": "KL_21",
        "name": "Nhà lưu niệm của nước Cộng hòa Dân chủ Nhân dân Lào (OSM way/428165593)",
        "category": "heritage_building",
        "color": "#7c3aed",
        "fillColor": "#c084fc",
        "fillOpacity": 0.75,
        "polygon": [
          [
            18.674048,
            105.555787
          ],
          [
            18.673945,
            105.555694
          ],
          [
            18.674014,
            105.555609
          ],
          [
            18.674116,
            105.555702
          ],
          [
            18.674048,
            105.555787
          ]
        ]
      },
      {
        "id": "FP_OSM_428165579",
        "landmarkCode": "KL_01",
        "name": "Nhà đón tiếp & Khu dịch vụ Cổng vào số 1 (OSM way/428165579)",
        "category": "heritage_building",
        "color": "#1d4ed8",
        "fillColor": "#93c5fd",
        "fillOpacity": 0.65,
        "polygon": [
          [
            18.67437,
            105.553621
          ],
          [
            18.674393,
            105.553636
          ],
          [
            18.674387,
            105.553647
          ],
          [
            18.674407,
            105.553661
          ],
          [
            18.674374,
            105.553715
          ],
          [
            18.674364,
            105.553709
          ],
          [
            18.674323,
            105.553776
          ],
          [
            18.674331,
            105.553782
          ],
          [
            18.674317,
            105.553803
          ],
          [
            18.674303,
            105.553793
          ],
          [
            18.674271,
            105.553844
          ],
          [
            18.674244,
            105.553825
          ],
          [
            18.674286,
            105.553757
          ],
          [
            18.674272,
            105.553748
          ],
          [
            18.674289,
            105.553721
          ],
          [
            18.674303,
            105.55373
          ],
          [
            18.67437,
            105.553621
          ]
        ]
      },
      {
        "id": "FP_OSM_428481677",
        "landmarkCode": "KL_13",
        "name": "Hồ sen lớn Làng Sen (OSM way/428481677)",
        "category": "lotus_pond",
        "color": "#0284c7",
        "fillColor": "#38bdf8",
        "fillOpacity": 0.55,
        "polygon": [
          [
            18.674882,
            105.554114
          ],
          [
            18.674884,
            105.554128
          ],
          [
            18.674884,
            105.554142
          ],
          [
            18.674836,
            105.554291
          ],
          [
            18.674829,
            105.5543
          ],
          [
            18.674821,
            105.554308
          ],
          [
            18.67481,
            105.554313
          ],
          [
            18.674796,
            105.554315
          ],
          [
            18.674439,
            105.554187
          ],
          [
            18.67443,
            105.554179
          ],
          [
            18.674423,
            105.554168
          ],
          [
            18.67442,
            105.554154
          ],
          [
            18.674421,
            105.554139
          ],
          [
            18.674471,
            105.553984
          ],
          [
            18.67448,
            105.553973
          ],
          [
            18.674492,
            105.553965
          ],
          [
            18.674508,
            105.553964
          ],
          [
            18.674524,
            105.553968
          ],
          [
            18.674863,
            105.554089
          ],
          [
            18.674874,
            105.554101
          ],
          [
            18.674882,
            105.554114
          ]
        ]
      },
      {
        "id": "FP_OSM_428481681",
        "landmarkCode": "KL_04",
        "name": "Hồ sen trước Giếng Cốc – Làng Sen (OSM way/428481681)",
        "category": "lotus_pond",
        "color": "#0284c7",
        "fillColor": "#38bdf8",
        "fillOpacity": 0.55,
        "polygon": [
          [
            18.675031,
            105.554146
          ],
          [
            18.674989,
            105.554365
          ],
          [
            18.674989,
            105.554387
          ],
          [
            18.674996,
            105.554407
          ],
          [
            18.67501,
            105.554427
          ],
          [
            18.6753,
            105.554604
          ],
          [
            18.675323,
            105.554607
          ],
          [
            18.675344,
            105.554605
          ],
          [
            18.675363,
            105.554597
          ],
          [
            18.67538,
            105.554582
          ],
          [
            18.675391,
            105.554565
          ],
          [
            18.6754,
            105.554546
          ],
          [
            18.67541,
            105.554515
          ],
          [
            18.675415,
            105.554489
          ],
          [
            18.675394,
            105.554432
          ],
          [
            18.67537,
            105.554348
          ],
          [
            18.67511,
            105.554132
          ],
          [
            18.675094,
            105.554125
          ],
          [
            18.675079,
            105.554124
          ],
          [
            18.675065,
            105.554124
          ],
          [
            18.675048,
            105.554125
          ],
          [
            18.675039,
            105.55413
          ],
          [
            18.675034,
            105.554135
          ],
          [
            18.675031,
            105.554146
          ]
        ]
      },
      {
        "id": "FP_OSM_428481683",
        "landmarkCode": "KL_23",
        "name": "Ao cá Bác Hồ – Khu vực trung tâm (OSM way/428481683)",
        "category": "lotus_pond",
        "color": "#0284c7",
        "fillColor": "#0ea5e9",
        "fillOpacity": 0.58,
        "polygon": [
          [
            18.674964,
            105.555971
          ],
          [
            18.675006,
            105.55606
          ],
          [
            18.675166,
            105.556282
          ],
          [
            18.6752,
            105.556308
          ],
          [
            18.675235,
            105.556335
          ],
          [
            18.675278,
            105.556345
          ],
          [
            18.675321,
            105.556337
          ],
          [
            18.675411,
            105.556273
          ],
          [
            18.675437,
            105.556234
          ],
          [
            18.675447,
            105.556187
          ],
          [
            18.675439,
            105.55614
          ],
          [
            18.675415,
            105.5561
          ],
          [
            18.675378,
            105.556072
          ],
          [
            18.675334,
            105.556062
          ],
          [
            18.675286,
            105.556037
          ],
          [
            18.675254,
            105.556009
          ],
          [
            18.675214,
            105.555943
          ],
          [
            18.675189,
            105.555875
          ],
          [
            18.675161,
            105.55584
          ],
          [
            18.675124,
            105.555812
          ],
          [
            18.675078,
            105.555801
          ],
          [
            18.675033,
            105.555809
          ],
          [
            18.674993,
            105.555835
          ],
          [
            18.674967,
            105.555875
          ],
          [
            18.674957,
            105.555923
          ],
          [
            18.674964,
            105.555971
          ]
        ]
      },
      {
        "id": "FP_OSM_428481687",
        "landmarkCode": "KL_23",
        "name": "Ao cá Bác Hồ – Khu vực phía Đông (OSM way/428481687)",
        "category": "lotus_pond",
        "color": "#0284c7",
        "fillColor": "#0ea5e9",
        "fillOpacity": 0.58,
        "polygon": [
          [
            18.675378,
            105.556408
          ],
          [
            18.675358,
            105.556438
          ],
          [
            18.67535,
            105.556474
          ],
          [
            18.675356,
            105.556511
          ],
          [
            18.675375,
            105.556542
          ],
          [
            18.675424,
            105.556592
          ],
          [
            18.675525,
            105.556669
          ],
          [
            18.675555,
            105.556698
          ],
          [
            18.675589,
            105.55675
          ],
          [
            18.675618,
            105.55681
          ],
          [
            18.675653,
            105.556905
          ],
          [
            18.675666,
            105.556928
          ],
          [
            18.675687,
            105.556943
          ],
          [
            18.675711,
            105.556949
          ],
          [
            18.675736,
            105.556944
          ],
          [
            18.675758,
            105.55693
          ],
          [
            18.675773,
            105.556908
          ],
          [
            18.675778,
            105.556882
          ],
          [
            18.675774,
            105.556856
          ],
          [
            18.67576,
            105.556833
          ],
          [
            18.675636,
            105.556602
          ],
          [
            18.675612,
            105.556571
          ],
          [
            18.67558,
            105.556521
          ],
          [
            18.675561,
            105.556437
          ],
          [
            18.675556,
            105.556406
          ],
          [
            18.675539,
            105.556379
          ],
          [
            18.675515,
            105.55636
          ],
          [
            18.675485,
            105.556353
          ],
          [
            18.675455,
            105.556359
          ],
          [
            18.675378,
            105.556408
          ]
        ]
      },
      {
        "id": "FP_OSM_428481680",
        "landmarkCode": "KL_01",
        "name": "Hồ sen Cổng đón tiếp Quốc lộ 46 (OSM way/428481680)",
        "category": "lotus_pond",
        "color": "#0284c7",
        "fillColor": "#38bdf8",
        "fillOpacity": 0.55,
        "polygon": [
          [
            18.67343,
            105.555918
          ],
          [
            18.6734,
            105.55591
          ],
          [
            18.673369,
            105.555916
          ],
          [
            18.673344,
            105.555933
          ],
          [
            18.673326,
            105.55596
          ],
          [
            18.673319,
            105.555992
          ],
          [
            18.673324,
            105.556024
          ],
          [
            18.673341,
            105.556051
          ],
          [
            18.673552,
            105.556274
          ],
          [
            18.673579,
            105.556287
          ],
          [
            18.673626,
            105.556291
          ],
          [
            18.67366,
            105.556285
          ],
          [
            18.673689,
            105.556266
          ],
          [
            18.673708,
            105.556236
          ],
          [
            18.673716,
            105.556201
          ],
          [
            18.67371,
            105.556166
          ],
          [
            18.673692,
            105.556136
          ],
          [
            18.673664,
            105.556115
          ],
          [
            18.673631,
            105.556107
          ],
          [
            18.673597,
            105.556113
          ],
          [
            18.673535,
            105.556022
          ],
          [
            18.673502,
            105.555974
          ],
          [
            18.673465,
            105.555935
          ],
          [
            18.67343,
            105.555918
          ]
        ]
      },
      {
        "id": "FP_OSM_428166826",
        "landmarkCode": "KL_20",
        "name": "Hồ nước cảnh quan Sân lễ Đông trước Hội trường (OSM way/428166826)",
        "category": "lotus_pond",
        "color": "#0284c7",
        "fillColor": "#7dd3fc",
        "fillOpacity": 0.55,
        "polygon": [
          [
            18.673917,
            105.554869
          ],
          [
            18.674123,
            105.55502
          ],
          [
            18.673931,
            105.555312
          ],
          [
            18.673725,
            105.555161
          ],
          [
            18.673917,
            105.554869
          ]
        ]
      },
      {
        "id": "FP_OSM_428166830",
        "landmarkCode": "KL_20",
        "name": "Hồ nước cảnh quan Sân lễ Tây trước Hội trường (OSM way/428166830)",
        "category": "lotus_pond",
        "color": "#0284c7",
        "fillColor": "#7dd3fc",
        "fillOpacity": 0.55,
        "polygon": [
          [
            18.674079,
            105.554314
          ],
          [
            18.67421,
            105.554407
          ],
          [
            18.674119,
            105.554548
          ],
          [
            18.673989,
            105.554455
          ],
          [
            18.674079,
            105.554314
          ]
        ]
      },
      {
        "id": "FP_OSM_428480338",
        "landmarkCode": "KL_01",
        "name": "Bãi đỗ xe số 1 & Phòng tiếp khách Cổng vào (OSM way/428480338)",
        "category": "parking",
        "color": "#475569",
        "fillColor": "#cbd5e1",
        "fillOpacity": 0.5,
        "polygon": [
          [
            18.674017,
            105.554135
          ],
          [
            18.673652,
            105.553939
          ],
          [
            18.673848,
            105.55353
          ],
          [
            18.674008,
            105.553423
          ],
          [
            18.674386,
            105.553455
          ],
          [
            18.674411,
            105.553512
          ],
          [
            18.674017,
            105.554135
          ]
        ]
      },
      {
        "id": "FP_OSM_428480343",
        "landmarkCode": "KL_01",
        "name": "Bãi đỗ xe số 2 Làng Sen (OSM way/428480343)",
        "category": "parking",
        "color": "#475569",
        "fillColor": "#cbd5e1",
        "fillOpacity": 0.5,
        "polygon": [
          [
            18.673386,
            105.554668
          ],
          [
            18.673657,
            105.554857
          ],
          [
            18.673337,
            105.555367
          ],
          [
            18.67341,
            105.555418
          ],
          [
            18.673202,
            105.555604
          ],
          [
            18.673,
            105.555463
          ],
          [
            18.672988,
            105.555365
          ],
          [
            18.673005,
            105.555275
          ],
          [
            18.673386,
            105.554668
          ]
        ]
      },
      {
        "id": "FP_HT_GARDEN",
        "landmarkCode": "KL_08",
        "name": "Khuôn viên vườn 3.500m² Cụm di tích Quê ngoại Hoàng Trù",
        "category": "relic_compound",
        "color": "#b45309",
        "fillColor": "#fde68a",
        "fillOpacity": 0.38,
        "polygon": [
          [
            18.677015,
            105.56868
          ],
          [
            18.676985,
            105.569265
          ],
          [
            18.676585,
            105.569235
          ],
          [
            18.676615,
            105.568655
          ],
          [
            18.677015,
            105.56868
          ]
        ]
      },
      {
        "id": "FP_KL19_NHA_THO_HX",
        "landmarkCode": "KL_19",
        "name": "Nhà thờ chi họ Hoàng Xuân (Quê ngoại)",
        "category": "heritage_building",
        "color": "#b45309",
        "fillColor": "#f59e0b",
        "fillOpacity": 0.75,
        "polygon": [
          [
            18.676755,
            105.568765
          ],
          [
            18.67675,
            105.568865
          ],
          [
            18.676675,
            105.56886
          ],
          [
            18.67668,
            105.56876
          ],
          [
            18.676755,
            105.568765
          ]
        ]
      },
      {
        "id": "FP_KL08_HOANG_DUONG",
        "landmarkCode": "KL_08",
        "name": "Ngôi nhà 5 gian cụ Hoàng Xuân Đường & bà Nguyễn Thị Kép (Ông bà ngoại Bác)",
        "category": "heritage_building",
        "color": "#d97706",
        "fillColor": "#fb923c",
        "fillOpacity": 0.78,
        "polygon": [
          [
            18.676855,
            105.568895
          ],
          [
            18.67685,
            105.569015
          ],
          [
            18.67677,
            105.56901
          ],
          [
            18.676775,
            105.56889
          ],
          [
            18.676855,
            105.568895
          ]
        ]
      },
      {
        "id": "FP_KL18_BIRTH_HOUSE",
        "landmarkCode": "KL_18",
        "name": "Ngôi nhà tranh 3 gian của cụ Nguyễn Sinh Sắc & bà Hoàng Thị Loan (Nơi Bác Hồ sinh ra 19/5/1890)",
        "category": "heritage_building",
        "color": "#dc2626",
        "fillColor": "#ef4444",
        "fillOpacity": 0.82,
        "polygon": [
          [
            18.676965,
            105.569035
          ],
          [
            18.67696,
            105.569135
          ],
          [
            18.676885,
            105.56913
          ],
          [
            18.67689,
            105.56903
          ],
          [
            18.676965,
            105.569035
          ]
        ]
      },
      {
        "id": "FP_KL09_DEN_CHUNG_SON",
        "landmarkCode": "KL_09",
        "name": "Khuôn viên kiến trúc Đền Chung Sơn (Tam quan, Thượng – Trung – Hạ điện)",
        "category": "heritage_building",
        "color": "#7c3aed",
        "fillColor": "#c084fc",
        "fillOpacity": 0.55,
        "polygon": [
          [
            18.66412,
            105.56542
          ],
          [
            18.664135,
            105.56612
          ],
          [
            18.66341,
            105.566105
          ],
          [
            18.663395,
            105.565405
          ],
          [
            18.66412,
            105.56542
          ]
        ]
      },
      {
        "id": "FP_KL11_MO_BA_LOAN",
        "landmarkCode": "KL_11",
        "name": "Khu lăng mộ bà Hoàng Thị Loan (Mái che hình khung cửi & Sân hành lễ 269 bậc đá)",
        "category": "heritage_building",
        "color": "#059669",
        "fillColor": "#34d399",
        "fillOpacity": 0.55,
        "polygon": [
          [
            18.70855,
            105.58398
          ],
          [
            18.708565,
            105.58462
          ],
          [
            18.70792,
            105.584605
          ],
          [
            18.707905,
            105.583965
          ],
          [
            18.70855,
            105.58398
          ]
        ]
      }
    ],
    "subLandmarks": [
      {
        "code": "KL_01",
        "order": 1,
        "zoneId": "KL-ZONE-1A",
        "name": "Cổng đón tiếp, Bãi đỗ xe & Toàn cảnh Flycam Khu di tích Kim Liên",
        "zoneName": "Cụm Làng Sen",
        "type": "Cổng đón tiếp & Flycam 360° (entrance)",
        "categoryCode": "entrance",
        "addressDetail": "Xóm Sen 2, xã Kim Liên, tỉnh Nghệ An",
        "commune": "Xã Kim Liên",
        "district": "Huyện Nam Đàn",
        "province": "Tỉnh Nghệ An",
        "lat": 18.673952,
        "lng": 105.55395,
        "plusCode": "MHH3+HH Nam Đàn",
        "accuracyM": 5,
        "verificationStatus": "starglobal3d_gps_verified",
        "visitDurationMin": 10,
        "openingHoursSummer": "07:00-11:30, 13:30-17:00",
        "openingHoursWinter": "07:30-12:00, 13:30-17:00",
        "entranceFee": "Miễn phí",
        "isFree": true,
        "officialUrl": "https://khuditichkimlien.com.vn/so-do-tham-quan/",
        "rulesUrl": "https://khuditichkimlien.com.vn/noi-quy-tham-quan/",
        "audioGuideUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audio/thuyet_minh_kim_lien/Toan_cang_tren_cao_cong_vao.mp3",
        "audioGuideEnUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2024-05-15/scene_flycam-view_(1)_Nu_en.mp3",
        "thumbnailUrl": "https://s3.hcm-1.cloud.cmctelecom.vn/starglobal-3d/smart-heritage-3d/kdt-kim-lien/gd2/panos/01_toan_canh_tren_cao.tiles/thumb.jpg",
        "scene360": "scene_flycam-view_(1)",
        "vr360Url": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_flycam-view_(1)&startactions=lookat(27.64%2C27.87%2C126.52%2C0%2C0)%3B",
        "extraScenes360": [
          {
            "title": "Toàn cảnh Flycam trên cao",
            "scene": "scene_flycam-view_(1)",
            "url": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_flycam-view_(1)"
          },
          {
            "title": "Bãi đỗ xe & Cổng vào số 1",
            "scene": "scene_khu-vuc-cong-ra-vao-view_(6)",
            "url": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_khu-vuc-cong-ra-vao-view_(6)"
          },
          {
            "title": "Bãi đỗ xe số 2",
            "scene": "scene_khu-vuc-cong-ra-vao-view_(4)",
            "url": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_khu-vuc-cong-ra-vao-view_(4)"
          }
        ],
        "color": "#dc2626",
        "icon": "fa-archway",
        "description": "Khu vực cổng đón tiếp chính, Bãi đỗ xe số 1 & 2 và điểm ngắm toàn cảnh trên cao (Flycam 360°) Khu di tích Quốc gia đặc biệt Kim Liên (rộng 205 ha).",
        "artifacts": "StarGlobal 3D Scene: scene_flycam-view_(1) & scene_khu-vuc-cong-ra-vao-view_(6) | Có thuyết minh âm thanh tiếng Việt & tiếng Anh.",
        "infoGroupUuid": "sg3d_478357846",
        "infoGroupTitleVn": "Khuôn viên Khu di tích Kim Liên",
        "infoGroupTitleEn": "Kim Lien Relic Area campus",
        "fullArticleVn": "KHU DI TÍCH KIM LIÊN \n\n Khu di tích Kim Liên, nằm trên địa bàn xã Kim Liên, huyện Nam Đàn, tỉnh Nghệ An, từ lâu đã đi vào tâm thức và quen thuộc với triệu triệu người dân Việt Nam. \n\n Đây là nơi Chủ tịch Hồ Chí Minh sinh ra, nơi hội tụ tình cảm của đồng bào, chiến sỹ cả nước và bầu bạn năm châu; là địa chỉ đỏ trong việc giáo dục truyền thống yêu nước và ý chí cách mạng. \n\n Khu di tích Kim Liên được thành lập từ năm 1956, với diện tích 205ha, đây là một trong những di tích quốc gia đặc biệt tại Việt Nam về Chủ tịch Hồ Chí Minh, góp phần làm phong phú kho tàng di sản Việt Nam. \n\n Cre: https://sanpham.starglobal3d.com \n\n Khu di tích Kim Liên là nơi lưu giữ nhiều tài liệu, hiện vật, không gian văn hóa-lịch sử về thời niên thiếu của Chủ tịch Hồ Chí Minh và hai lần Bác về thăm quê. Các di tích đã được bảo tồn và tôn tạo tại Khu di tích Kim Liên gồm hai cụm di tích chính và hàng chục di tích thành phần. \n\n Đặc biệt, năm 1969, Chủ tịch Hồ Chí Minh qua đời, để tưởng nhớ công lao của Lãnh tụ kính yêu, Tỉnh ủy, Ủy ban Nhân dân tỉnh Nghệ An đã quyết định trưng bày chuyên đề về quê hương, gia đình, thời niên thiếu của Chủ tịch Hồ Chí Minh và hai lần Người về thăm quê. Thể theo nguyện vọng của đồng bào, đồng chí, ngôi nhà tưởng niệm Chủ tịch Hồ Chí Minh được xây dựng để đồng bào trong nước và quốc tế có thể dâng hoa, dâng hương tưởng niệm Người. \n\n Cre: https://sanpham.starglobal3d.com \n\n Từ khi mở cửa đón khách tham quan, Khu di tích Kim Liên đã đón tiếp trên 30 triệu lượt người. Trung bình hàng năm số lượng khách tới thăm viếng, báo công với Bác ngày một tăng cao từ 1,5-1,8 triệu lượt người. Về đây, du khách được tham quan quê nội và quê ngoại của Bác Hồ, nơi lưu giữ những hiện vật gắn với cuộc sống, sinh hoạt bình dị hàng ngày của Người thời thơ ấu. Ngôi nhà tranh đơn sơ lợp bằng mái lá, khu vườn yên tĩnh có trồng các cây ăn quả như ổi, cam...; có hàng rào dâm bụt và tất cả được bao bọc bởi những lũy tre làng êm đềm tạo cho du khách có cảm giác gần gũi, thân thương. \n\n Cre: https://www.vietnamplus.vn/",
        "fullArticleEn": "THE KIM LIÊN MUSEUM \n\n The Kim Lien historical site, located in Kim Lien commune, Nam Dan district, Nghe An province, has long been ingrained in the consciousness of millions of Vietnamese people. This is where President Ho Chi Minh was born, where the sentiments of the people, soldiers from across the country, and international friends converge; it is also a symbol of patriotic education and revolutionary willpower. \n\n The Kim Lien historical site was established in 1956, with an area of 205 hectares, and is one of the special national historical sites in Vietnam dedicated to President Ho Chi Minh, contributing to enriching the treasure trove of Vietnamese cultural heritage. \n\n Cre: https://sanpham.starglobal3d.com \n\n The Kim Lien historical site preserves numerous documents, artifacts, and cultural-historical spaces related to President Ho Chi Minh's adolescence and his two visits to his hometown. The historical site consists of two main clusters and dozens of component monuments that have been preserved and restored. \n\n Especially, in 1969, after President Ho Chi Minh passed away, to commemorate the beloved leader's contributions, the Provincial Party Committee and People's Committee of Nghe An province decided to display an exhibition on President Ho Chi Minh's hometown, family, and adolescence as well as his two visits to his hometown. According to the people's wishes, the memorial house of President Ho Chi Minh was built so that people in Vietnam and around the world can offer flowers and incense to commemorate him. \n\n Cre: https://sanpham.starglobal3d.com \n\n Since opening its doors to visitors, the Kim Lien Historical Site has welcomed over 30 million people. The average number of visitors who come to pay tribute to Uncle Ho has been steadily increasing, ranging from 1.5 to 1.8 million people each year. Here, tourists can explore both the homeland and birthplace of Uncle Ho, where artifacts from his childhood and everyday life are preserved. The simple bamboo hut, covered with a thatched roof, the quiet garden with fruit trees such as guava and orange, the fence of bamboo, all surrounded by peaceful village lanes, create a sense of closeness and affection for visitors. \n\n Cre: https://www.vietnamplus.vn/",
        "audioGuideNamViUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audio/thuyet_minh_kim_lien/Toan_cang_tren_cao_cong_vao.mp3"
      },
      {
        "code": "KL_20",
        "order": 2,
        "zoneId": "KL-ZONE-1A",
        "name": "Phòng tiếp khách và Hội trường trung tâm dữ liệu (500 chỗ)",
        "zoneName": "Cụm Làng Sen",
        "type": "Hội trường & Trung tâm dữ liệu (reception_hall)",
        "categoryCode": "entrance",
        "addressDetail": "Xóm Sen 2, xã Kim Liên, tỉnh Nghệ An",
        "commune": "Xã Kim Liên",
        "district": "Huyện Nam Đàn",
        "province": "Tỉnh Nghệ An",
        "lat": 18.674154,
        "lng": 105.554859,
        "plusCode": "MHH3+MW Nam Đàn",
        "accuracyM": 5,
        "verificationStatus": "starglobal3d_gps_verified",
        "visitDurationMin": 20,
        "openingHoursSummer": "07:00-11:30, 13:30-17:00",
        "openingHoursWinter": "07:30-12:00, 13:30-17:00",
        "entranceFee": "Miễn phí",
        "isFree": true,
        "officialUrl": "https://khuditichkimlien.com.vn/so-do-tham-quan/",
        "rulesUrl": null,
        "audioGuideUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2023-05-07/scene_phong-tiep-khach-va-hoi-truong-view_(1)_Nu_vn.mp3",
        "audioGuideEnUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2023-05-07/scene_phong-tiep-khach-va-hoi-truong-view_(1)_en.mp3",
        "thumbnailUrl": "https://s3.hcm-1.cloud.cmctelecom.vn/starglobal-3d/smart-heritage-3d/kdt-kim-lien/upload/panos/phong-tiep-khach-va-hoi-truong-view_(6).tiles/thumb.jpg",
        "scene360": "scene_phong-tiep-khach-va-hoi-truong-view_(6)",
        "vr360Url": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_phong-tiep-khach-va-hoi-truong-view_(6)",
        "extraScenes360": [
          {
            "title": "Toàn cảnh Hội trường từ trên cao",
            "scene": "scene_03_khu_hoi_truong_trung_tam_du_lieu_va_nha_luu_niem_cua_nuoc_cong_hoa_dan_chu_nhan_dan_Lao",
            "url": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_03_khu_hoi_truong_trung_tam_du_lieu_va_nha_luu_niem_cua_nuoc_cong_hoa_dan_chu_nhan_dan_Lao"
          },
          {
            "title": "Bên trong Phòng tiếp khách & Hội trường",
            "scene": "scene_phong-tiep-khach-va-hoi-truong-view_(1)",
            "url": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_phong-tiep-khach-va-hoi-truong-view_(1)"
          }
        ],
        "color": "#0369a1",
        "icon": "fa-building-user",
        "description": "Hội trường lớn sức chứa khoảng 500 người cùng phòng khánh tiết đón các đoàn đại biểu, tổ chức hội nghị, chiếu phim tư liệu và trung tâm dữ liệu di sản Hồ Chí Minh.",
        "artifacts": "OSM way/428165577 | StarGlobal 3D Scene: scene_phong-tiep-khach-va-hoi-truong-view_(6) (6 góc nhìn 360°) | Có thuyết minh âm thanh.",
        "infoGroupUuid": "sg3d_346659207",
        "infoGroupTitleVn": "Phòng tiếp khác và Hội trường",
        "infoGroupTitleEn": "Reception room and conference hall",
        "fullArticleVn": "HỘI TRƯỜNG KHU DI TÍCH KIM LIÊN \n\n Cre: http://www.khuditichkimlien.gov.vn \n\n Khu di tích lịch sử Kim Liên có một hội trường lớn với sức chứa khoảng 500 người. Hội trường này thường được sử dụng để tổ chức các buổi lễ, hội nghị, đại hội và các sự kiện quan trọng khác. Hội trường có kiến trúc đặc biệt, thiết kế với các trần và cột đẹp mắt và có khả năng điều chỉnh ánh sáng tùy theo mục đích sử dụng. \n\n Cre: https://sanpham.starglobal3d.com \n\n Khu lưu niệm Chủ tịch Hồ Chí Minh tại Kim Liên (gọi tắt Khu di tích Kim Liên), nơi lưu giữ những di sản vô giá về Chủ tịch Hồ Chí Minh tại quê hương; là niềm tự hào của Đảng bộ, chính quyền và nhân dân Nghệ An, là điểm đến của đồng bào, du khách trong nước và bạn bè quốc tế.",
        "fullArticleEn": "HALL OF THE KIM LIEN AREA \n\n Cre: http://www.khuditichkimlien.gov.vn \n\n The historical site of Kim Lien has a large hall with a capacity of about 500 people. This hall is often used to organize ceremonies, conferences, congresses, and other important events. The hall has a special architecture, designed with beautiful ceilings and columns, and has the ability to adjust lighting according to the intended use. \n\n Cre: https://sanpham.starglobal3d.com \n\n The Ho Chi Minh Memorial Area in Kim Lien (abbreviated as Kim Lien historical site), where priceless heritage about Ho Chi Minh in his hometown is preserved, is a source of pride for the Party, government, and people of Nghe An province. It is also a destination for locals, domestic tourists, and international friends.",
        "audioGuideNamViUrl": null
      },
      {
        "code": "KL_21",
        "order": 3,
        "zoneId": "KL-ZONE-1A",
        "name": "Nhà lưu niệm của nước Cộng hòa Dân chủ Nhân dân Lào",
        "zoneName": "Cụm Làng Sen",
        "type": "Nhà lưu niệm hữu nghị Quốc tế (memorial_house)",
        "categoryCode": "memorial",
        "addressDetail": "Xóm Sen 2, xã Kim Liên, tỉnh Nghệ An",
        "commune": "Xã Kim Liên",
        "district": "Huyện Nam Đàn",
        "province": "Tỉnh Nghệ An",
        "lat": 18.673971,
        "lng": 105.555699,
        "plusCode": "MHH4+H7 Nam Đàn",
        "accuracyM": 5,
        "verificationStatus": "starglobal3d_gps_verified",
        "visitDurationMin": 20,
        "openingHoursSummer": "07:00-11:30, 13:30-17:00",
        "openingHoursWinter": "07:30-12:00, 13:30-17:00",
        "entranceFee": "Miễn phí",
        "isFree": true,
        "officialUrl": "https://khuditichkimlien.com.vn/so-do-tham-quan/",
        "rulesUrl": null,
        "audioGuideUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2023-05-07/scene_nha-luu-niem-nuoc-chnd-lao-view_(1)_Nu_vn.mp3",
        "audioGuideEnUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2023-05-07/scene_nha-luu-niem-nuoc-chnd-lao-view_(1)_en.mp3",
        "thumbnailUrl": "https://s3.hcm-1.cloud.cmctelecom.vn/starglobal-3d/smart-heritage-3d/kdt-kim-lien/upload/panos/nha-luu-niem-nuoc-chnd-lao-view_(1).tiles/thumb.jpg",
        "scene360": "scene_nha-luu-niem-nuoc-chnd-lao-view_(1)",
        "vr360Url": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_nha-luu-niem-nuoc-chnd-lao-view_(1)",
        "extraScenes360": [
          {
            "title": "Mặt tiền Nhà lưu niệm CHDCND Lào",
            "scene": "scene_nha-luu-niem-nuoc-chnd-lao-view_(1)",
            "url": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_nha-luu-niem-nuoc-chnd-lao-view_(1)"
          },
          {
            "title": "Không gian trưng bày bên trong",
            "scene": "scene_nha-luu-niem-nuoc-chnd-lao-view_(3)",
            "url": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_nha-luu-niem-nuoc-chnd-lao-view_(3)"
          }
        ],
        "color": "#7c3aed",
        "icon": "fa-landmark-flag",
        "description": "Công trình kiến trúc truyền thống Lào do Đảng, Nhà nước và nhân dân các bộ tộc Lào trao tặng tại Khu di tích Kim Liên, biểu tượng tình đoàn kết đặc biệt Việt Nam – Lào do Chủ tịch Hồ Chí Minh, Hoàng thân Souphanouvong và Chủ tịch Kaysone Phomvihane gây dựng.",
        "artifacts": "OSM way/428165593 | StarGlobal 3D Scene: scene_nha-luu-niem-nuoc-chnd-lao-view_(1) (6 góc nhìn 360°) | Có thuyết minh âm thanh.",
        "infoGroupUuid": "sg3d_1997180976",
        "infoGroupTitleVn": "Nhà lưu niệm nước CHND Lào",
        "infoGroupTitleEn": "Memorial house of the Lao People's Republic",
        "fullArticleVn": "NHÀ LƯU NIỆM NƯỚC CHND LÀO \n\n Cre: http://www.khuditichkimlien.gov.vn/ \n\n Quan hệ hữu nghị, đoàn kết đặc biệt, hợp tác toàn diện giữa Việt Nam – Lào phát triển từ mối quan hệ truyền thống, do Chủ tịch Hồ Chí Minh cùng Hoàng thân Xu pha nu vông, Chủ tịch Cay-xỏn Phôm-vi-hản và các nhà lãnh đạo của 2 nước xây dựng nền móng, dày công vun đắp; được các thế hệ lãnh đạo, các chiến sĩ cách mạng và Nhân dân hai nước phát triển thành mối quan hệ thủy chung, trong sáng. Đặc biệt, từ khi 2 nước thực hiện công cuộc đổi mới với nhiều khó khăn và thách thức, nhưng với truyền thống tốt đẹp của “mối quan hệ đặc biệt” và dưới sự lãnh đạo của Đảng Cộng sản Việt Nam và Đảng Nhân dân cách mạng Lào, quan hệ 2 nước ngày càng được tăng cường, mở rộng và giành được những thắng lợi to lớn. \n\n Cre: http://www.khuditichkimlien.gov.vn/ \n\n Công trình có quy mô nhà 02 tầng kiểu kiến trúc nhà sàn cổ mang đậm bản sắc văn hóa các dân tộc Lào. Trụ bê tông cốt thép, phía ngoài ốp gỗ Gõ Đỏ, tường xây bằng gạch đặc, phía trong nhà tầng 2 ốp Panô gỗ Đinh Hương, bên ngoài đắp phào chỉ bằng vữa xi măng sơn giả gỗ, sàn tầng 2 lát gỗ Đinh Hương, trần ốp gỗ và thạch cao. Diện tích sàn xây dựng 315m2. Mái đổ bê tông cốt thép, lợp ngói kiểu kiến trúc Lào, sân đường lát đá tự nhiên, xung quanh trồng cỏ, 02 cây hoa Chăm Pa và 02 Muồng Hoàng yến theo đặc trưng của Lào.",
        "fullArticleEn": "LAO PDR SOUVENIR HOUSE \n\n Cre: http://www.khuditichkimlien.gov.vn/ \n\n Friendly relations, special solidarity, and comprehensive cooperation between Vietnam and Laos have developed from the traditional relationship established by President Ho Chi Minh and Prince Souphanouvong, President Kaysone Phomvihane, and the leaders of the two countries. It was built on a solid foundation and carefully nurtured by generations of leaders, revolutionaries, and people of both countries to become a loyal and transparent relationship. In particular, since the two countries embarked on the renewal process with many difficulties and challenges, but with the good tradition of the \"special relationship\" and under the leadership of the Communist Party of Vietnam and the Lao People's Revolutionary Party, the relationship between the two countries has been increasingly strengthened, expanded, and achieved great victories. \n\n Cre: http://www.khuditichkimlien.gov.vn/ \n\n The building is a two-story house in the style of the traditional Lao stilt house architecture that strongly reflects the cultural identity of the Lao ethnic groups. The reinforced concrete column is covered with Red Gõ wood on the outside, the walls are made of solid bricks, the interior of the second floor is covered with Đinh Hương wood panels, and the outside is decorated with cement painted to look like wood. The second floor has Đinh Hương wood flooring, wood and gypsum board ceiling. The building has a total floor area of 315m2. The roof is made of reinforced concrete and covered with Lao-style tiles, while the surrounding area is paved with natural stone, with grass, 02 Champa trees, and 02 Muong Hoang Yen trees planted according to Lao characteristics.",
        "audioGuideNamViUrl": null
      },
      {
        "code": "KL_02",
        "order": 4,
        "zoneId": "KL-ZONE-1A",
        "name": "Nhà tưởng niệm Chủ tịch Hồ Chí Minh",
        "zoneName": "Cụm Làng Sen",
        "type": "Khu tưởng niệm trung tâm (memorial)",
        "categoryCode": "memorial",
        "addressDetail": "Xóm Sen 2, xã Kim Liên, tỉnh Nghệ An",
        "commune": "Xã Kim Liên",
        "district": "Huyện Nam Đàn",
        "province": "Tỉnh Nghệ An",
        "lat": 18.675246,
        "lng": 105.555226,
        "plusCode": "MHG4+33 Nam Đàn",
        "accuracyM": 5,
        "verificationStatus": "starglobal3d_gps_verified",
        "visitDurationMin": 30,
        "openingHoursSummer": "07:00-11:30, 13:30-17:00",
        "openingHoursWinter": "07:30-12:00, 13:30-17:00",
        "entranceFee": "Miễn phí",
        "isFree": true,
        "officialUrl": "https://khuditichkimlien.com.vn/trung-bay/trung-bay-online/",
        "rulesUrl": null,
        "audioGuideUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audio/thuyet_minh_kim_lien/nha_tuong_niem_chu_ho_chi_minh.mp3",
        "audioGuideEnUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2023-05-08/scene_nha-tuong-niem-ho-chi-minh-view_(1)_en.mp3",
        "thumbnailUrl": "https://s3.hcm-1.cloud.cmctelecom.vn/starglobal-3d/smart-heritage-3d/kdt-kim-lien/gd2/panos/04_khu_tuong_niem_chu_tich_HCM.tiles/thumb.jpg",
        "scene360": "scene_nha-tuong-niem-ho-chi-minh-view_(5)",
        "vr360Url": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_nha-tuong-niem-ho-chi-minh-view_(5)",
        "extraScenes360": [
          {
            "title": "Flycam Khu tưởng niệm Chủ tịch Hồ Chí Minh",
            "scene": "scene_04_khu_tuong_niem_chu_tich_HCM",
            "url": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_04_khu_tuong_niem_chu_tich_HCM"
          },
          {
            "title": "Sân hành lễ trước Nhà tưởng niệm",
            "scene": "scene_nha-tuong-niem-ho-chi-minh-view_(2)",
            "url": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_nha-tuong-niem-ho-chi-minh-view_(2)"
          },
          {
            "title": "Điện thờ Chủ tịch Hồ Chí Minh",
            "scene": "scene_nha-tuong-niem-ho-chi-minh-view_(5)",
            "url": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_nha-tuong-niem-ho-chi-minh-view_(5)"
          },
          {
            "title": "Gian chính nội thất Nhà tưởng niệm",
            "scene": "scene_5_nha_ruong",
            "url": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_5_nha_ruong"
          }
        ],
        "color": "#dc2626",
        "icon": "fa-landmark-dome",
        "description": "Không gian tâm linh trang nghiêm tại trung tâm Khu di tích Kim Liên nơi các đoàn đại biểu và đồng bào cả nước dâng hoa, dâng hương tưởng niệm Chủ tịch Hồ Chí Minh.",
        "artifacts": "OSM way/241936043 | StarGlobal 3D Scene: scene_nha-tuong-niem-ho-chi-minh-view_(5) (15 góc nhìn 360°) | Có thuyết minh âm thanh.",
        "infoGroupUuid": "sg3d_1762802144",
        "infoGroupTitleVn": "Khu tưởng niệm chu tích Hồ Chí Minh",
        "infoGroupTitleEn": "Ho Chi Minh Monument Memorial Area",
        "fullArticleVn": "NHÀ LƯU NIỆM CHỦ TỊCH HỒ CHÍ MINH \n\n Nằm trong khu di tích Kim Liên quê Bác Hồ, khu trưng bày được xây dựng từ 1970, là bảo tàng đầu tiên trong cả nước trưng bày tiểu sử của Bác. Sau khi hệ thống bảo tàng Hồ Chí Minh ra đời, việc trưng bày ở đây chuyển thành trưng bày bổ sung di tích với những giải pháp mỹ thuật sáng tạo nhằm tôn vinh các tài liệu, hiện vật, tạo được cảm xúc, hấp dẫn người xem. Toàn bộ phòng trưng bày tiểu sử của Bác trước đây được chuyển sang chủ đề hoàn toàn mới mẻ: tình cảm của đồng bào, đồng chí trong nước và bạn bè quốc tế đối với Bác. \n\n Nhà tưởng niệm Chủ tịch Hồ Chí Minh bổ sung thêm cho khu di tích lịch sử Kim Liên hoàn thiện mô hình Di tích - bảo tàng - tưởng niệm, góp phần quan trọng trong việc phát huy tình cảm thiêng liêng của nhân dân đối với Bác. \n\n - Đặc biệt, bắt đầu từ tháng 9/2015, Nam Đàn triển khai trình diễn dân ca ví dặm Nghệ Tĩnh (Di sản văn hóa phi thể của nhân loại) tại Khu di tích Kim Liên vào 2 ngày thứ 7 và Chủ nhật hàng tuần để phục vụ du khách về thăm quê Bác Hồ. \n\n Cre: http://www.khuditichkimlien.gov.vn",
        "fullArticleEn": "MEMORIAL AREA \n\n Located within the Kim Lien historical site, the exhibition area was built in 1970 and was the first museum in the country to display President Ho Chi Minh's biography. After the Ho Chi Minh Museum system was established, the exhibition here was transformed into a supplementary display of historical relics with creative artistic solutions aimed at honoring documents and artifacts and creating emotional appeal to attract visitors. The entire room displaying President Ho Chi Minh's biography was replaced with a completely new theme: the affection of the people, comrades within the country, and international friends towards President Ho Chi Minh. \n\n The Ho Chi Minh Memorial House added to the Kim Lien historical site completes the model of Historical Relics - Museums - Memorials, making an important contribution to promoting the sacred sentiment of the people towards President Ho Chi Minh. \n\n Especially, starting from September 2015, Nam Dan has been performing the Nghệ Tĩnh folk songs (Intangible Cultural Heritage of Humanity) at the Kim Lien historical site every Saturday and Sunday to serve tourists visiting President Ho Chi Minh's hometown. \n\n Cre: http://www.khuditichkimlien.gov.vn",
        "audioGuideNamViUrl": null
      },
      {
        "code": "KL_12",
        "order": 5,
        "zoneId": "KL-ZONE-1A",
        "name": "Nhà trưng bày số 1 (Không gian Matterport 3D & Hiện vật)",
        "zoneName": "Cụm Làng Sen",
        "type": "Nhà trưng bày – Bảo tàng 3D (museum)",
        "categoryCode": "memorial",
        "addressDetail": "Xóm Sen 2, xã Kim Liên, tỉnh Nghệ An",
        "commune": "Xã Kim Liên",
        "district": "Huyện Nam Đàn",
        "province": "Tỉnh Nghệ An",
        "lat": 18.675238,
        "lng": 105.555033,
        "plusCode": "MHG4+32 Nam Đàn",
        "accuracyM": 5,
        "verificationStatus": "starglobal3d_gps_verified",
        "visitDurationMin": 25,
        "openingHoursSummer": "07:00-11:30, 13:30-17:00",
        "openingHoursWinter": "07:30-12:00, 13:30-17:00",
        "entranceFee": "Miễn phí",
        "isFree": true,
        "officialUrl": "https://khuditichkimlien.com.vn/trung-bay/trung-bay-online/",
        "rulesUrl": null,
        "audioGuideUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audio/thuyet_minh_kim_lien/nha_tuong_niem_chu_ho_chi_minh.mp3",
        "audioGuideEnUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2023-05-08/scene_nha-tuong-niem-ho-chi-minh-view_(1)_en.mp3",
        "thumbnailUrl": "https://s3.hcm-1.cloud.cmctelecom.vn/starglobal-3d/smart-heritage-3d/kdt-kim-lien/upload/panos/nha-trung-bay-so-1-view_(1).tiles/thumb.jpg",
        "scene360": "scene_nha-trung-bay-so-1-view_(1)",
        "vr360Url": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_nha-trung-bay-so-1-view_(1)",
        "models3d": [
          {
            "uuid": "matterport_61b233e2b9dd9",
            "parentScene": "scene_nha-tuong-niem-ho-chi-minh-view_(2)",
            "type": "matterport",
            "itemId": "9P2doqZwohg",
            "nameVn": "Nhà trưng bày số 1",
            "nameEn": "",
            "embedUrl": "https://sanpham.starglobal3d.vn/managements/user/assets/Load-Model-3D/php/load_matterport.php?id=212334&model_id=9P2doqZwohg&lang=vn",
            "sceneUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_nha-tuong-niem-ho-chi-minh-view_(2)"
          }
        ],
        "color": "#1d4ed8",
        "icon": "fa-building-columns",
        "description": "Nhà trưng bày số 1 nằm bên trái Nhà tưởng niệm Chủ tịch Hồ Chí Minh (xây dựng từ năm 1970, bảo tàng đầu tiên trưng bày tiểu sử Bác Hồ), tích hợp cả 13 cảnh 360° và không gian 3D Matterport (mã 9P2doqZwohg).",
        "artifacts": "OSM way/428165586 | 13 cảnh 360° + Không gian Matterport 3D (9P2doqZwohg) | Trưng bày quê hương, gia đình và thời niên thiếu của Bác.",
        "infoGroupUuid": "sg3d_1762802144",
        "infoGroupTitleVn": "Khu tưởng niệm chu tích Hồ Chí Minh",
        "infoGroupTitleEn": "Ho Chi Minh Monument Memorial Area",
        "fullArticleVn": "NHÀ LƯU NIỆM CHỦ TỊCH HỒ CHÍ MINH \n\n Nằm trong khu di tích Kim Liên quê Bác Hồ, khu trưng bày được xây dựng từ 1970, là bảo tàng đầu tiên trong cả nước trưng bày tiểu sử của Bác. Sau khi hệ thống bảo tàng Hồ Chí Minh ra đời, việc trưng bày ở đây chuyển thành trưng bày bổ sung di tích với những giải pháp mỹ thuật sáng tạo nhằm tôn vinh các tài liệu, hiện vật, tạo được cảm xúc, hấp dẫn người xem. Toàn bộ phòng trưng bày tiểu sử của Bác trước đây được chuyển sang chủ đề hoàn toàn mới mẻ: tình cảm của đồng bào, đồng chí trong nước và bạn bè quốc tế đối với Bác. \n\n Nhà tưởng niệm Chủ tịch Hồ Chí Minh bổ sung thêm cho khu di tích lịch sử Kim Liên hoàn thiện mô hình Di tích - bảo tàng - tưởng niệm, góp phần quan trọng trong việc phát huy tình cảm thiêng liêng của nhân dân đối với Bác. \n\n - Đặc biệt, bắt đầu từ tháng 9/2015, Nam Đàn triển khai trình diễn dân ca ví dặm Nghệ Tĩnh (Di sản văn hóa phi thể của nhân loại) tại Khu di tích Kim Liên vào 2 ngày thứ 7 và Chủ nhật hàng tuần để phục vụ du khách về thăm quê Bác Hồ. \n\n Cre: http://www.khuditichkimlien.gov.vn",
        "fullArticleEn": "MEMORIAL AREA \n\n Located within the Kim Lien historical site, the exhibition area was built in 1970 and was the first museum in the country to display President Ho Chi Minh's biography. After the Ho Chi Minh Museum system was established, the exhibition here was transformed into a supplementary display of historical relics with creative artistic solutions aimed at honoring documents and artifacts and creating emotional appeal to attract visitors. The entire room displaying President Ho Chi Minh's biography was replaced with a completely new theme: the affection of the people, comrades within the country, and international friends towards President Ho Chi Minh. \n\n The Ho Chi Minh Memorial House added to the Kim Lien historical site completes the model of Historical Relics - Museums - Memorials, making an important contribution to promoting the sacred sentiment of the people towards President Ho Chi Minh. \n\n Especially, starting from September 2015, Nam Dan has been performing the Nghệ Tĩnh folk songs (Intangible Cultural Heritage of Humanity) at the Kim Lien historical site every Saturday and Sunday to serve tourists visiting President Ho Chi Minh's hometown. \n\n Cre: http://www.khuditichkimlien.gov.vn",
        "audioGuideNamViUrl": null
      },
      {
        "code": "KL_22",
        "order": 6,
        "zoneId": "KL-ZONE-1A",
        "name": "Nhà trưng bày số 2 (Không gian Matterport 3D & Hiện vật)",
        "zoneName": "Cụm Làng Sen",
        "type": "Nhà trưng bày – Bảo tàng 3D (museum)",
        "categoryCode": "memorial",
        "addressDetail": "Xóm Sen 2, xã Kim Liên, tỉnh Nghệ An",
        "commune": "Xã Kim Liên",
        "district": "Huyện Nam Đàn",
        "province": "Tỉnh Nghệ An",
        "lat": 18.67505,
        "lng": 105.555328,
        "plusCode": "MHG4+24 Nam Đàn",
        "accuracyM": 5,
        "verificationStatus": "starglobal3d_gps_verified",
        "visitDurationMin": 25,
        "openingHoursSummer": "07:00-11:30, 13:30-17:00",
        "openingHoursWinter": "07:30-12:00, 13:30-17:00",
        "entranceFee": "Miễn phí",
        "isFree": true,
        "officialUrl": "https://khuditichkimlien.com.vn/trung-bay/trung-bay-online/",
        "rulesUrl": null,
        "audioGuideUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audio/thuyet_minh_kim_lien/nha_tuong_niem_chu_ho_chi_minh.mp3",
        "audioGuideEnUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2023-05-08/scene_nha-tuong-niem-ho-chi-minh-view_(1)_en.mp3",
        "thumbnailUrl": "https://s3.hcm-1.cloud.cmctelecom.vn/starglobal-3d/smart-heritage-3d/kdt-kim-lien/upload/panos/nha-trung-bay-so-2-view_(1).tiles/thumb.jpg",
        "scene360": "scene_nha-trung-bay-so-2-view_(1)",
        "vr360Url": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_nha-trung-bay-so-2-view_(1)",
        "models3d": [
          {
            "uuid": "matterport_61b230b0d41cb",
            "parentScene": "scene_nha-tuong-niem-ho-chi-minh-view_(9)",
            "type": "matterport",
            "itemId": "rB5DSCqtAUz",
            "nameVn": "Nhà trưng bày số 2",
            "nameEn": "",
            "embedUrl": "https://sanpham.starglobal3d.vn/managements/user/assets/Load-Model-3D/php/load_matterport.php?id=212334&model_id=rB5DSCqtAUz&lang=vn",
            "sceneUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_nha-tuong-niem-ho-chi-minh-view_(9)"
          }
        ],
        "color": "#1d4ed8",
        "icon": "fa-building-columns",
        "description": "Nhà trưng bày số 2 nằm bên phải Nhà tưởng niệm Chủ tịch Hồ Chí Minh, trưng bày những lần Bác về thăm quê và tình cảm của Đảng bộ, nhân dân Nghệ An với Bác; tích hợp 13 cảnh 360° và Matterport 3D (mã rB5DSCqtAUz).",
        "artifacts": "OSM way/428165582 | 13 cảnh 360° + Không gian Matterport 3D (rB5DSCqtAUz) | Tư liệu Bác Hồ về thăm quê năm 1957, 1961.",
        "infoGroupUuid": "sg3d_1762802144",
        "infoGroupTitleVn": "Khu tưởng niệm chu tích Hồ Chí Minh",
        "infoGroupTitleEn": "Ho Chi Minh Monument Memorial Area",
        "fullArticleVn": "NHÀ LƯU NIỆM CHỦ TỊCH HỒ CHÍ MINH \n\n Nằm trong khu di tích Kim Liên quê Bác Hồ, khu trưng bày được xây dựng từ 1970, là bảo tàng đầu tiên trong cả nước trưng bày tiểu sử của Bác. Sau khi hệ thống bảo tàng Hồ Chí Minh ra đời, việc trưng bày ở đây chuyển thành trưng bày bổ sung di tích với những giải pháp mỹ thuật sáng tạo nhằm tôn vinh các tài liệu, hiện vật, tạo được cảm xúc, hấp dẫn người xem. Toàn bộ phòng trưng bày tiểu sử của Bác trước đây được chuyển sang chủ đề hoàn toàn mới mẻ: tình cảm của đồng bào, đồng chí trong nước và bạn bè quốc tế đối với Bác. \n\n Nhà tưởng niệm Chủ tịch Hồ Chí Minh bổ sung thêm cho khu di tích lịch sử Kim Liên hoàn thiện mô hình Di tích - bảo tàng - tưởng niệm, góp phần quan trọng trong việc phát huy tình cảm thiêng liêng của nhân dân đối với Bác. \n\n - Đặc biệt, bắt đầu từ tháng 9/2015, Nam Đàn triển khai trình diễn dân ca ví dặm Nghệ Tĩnh (Di sản văn hóa phi thể của nhân loại) tại Khu di tích Kim Liên vào 2 ngày thứ 7 và Chủ nhật hàng tuần để phục vụ du khách về thăm quê Bác Hồ. \n\n Cre: http://www.khuditichkimlien.gov.vn",
        "fullArticleEn": "MEMORIAL AREA \n\n Located within the Kim Lien historical site, the exhibition area was built in 1970 and was the first museum in the country to display President Ho Chi Minh's biography. After the Ho Chi Minh Museum system was established, the exhibition here was transformed into a supplementary display of historical relics with creative artistic solutions aimed at honoring documents and artifacts and creating emotional appeal to attract visitors. The entire room displaying President Ho Chi Minh's biography was replaced with a completely new theme: the affection of the people, comrades within the country, and international friends towards President Ho Chi Minh. \n\n The Ho Chi Minh Memorial House added to the Kim Lien historical site completes the model of Historical Relics - Museums - Memorials, making an important contribution to promoting the sacred sentiment of the people towards President Ho Chi Minh. \n\n Especially, starting from September 2015, Nam Dan has been performing the Nghệ Tĩnh folk songs (Intangible Cultural Heritage of Humanity) at the Kim Lien historical site every Saturday and Sunday to serve tourists visiting President Ho Chi Minh's hometown. \n\n Cre: http://www.khuditichkimlien.gov.vn",
        "audioGuideNamViUrl": null
      },
      {
        "code": "KL_23",
        "order": 7,
        "zoneId": "KL-ZONE-1A",
        "name": "Ao cá Bác Hồ & Đường dạo quanh bờ ao",
        "zoneName": "Cụm Làng Sen",
        "type": "Cảnh quan văn hóa – sinh thái (fish_pond)",
        "categoryCode": "nature_site",
        "addressDetail": "Xóm Sen 2, xã Kim Liên, tỉnh Nghệ An",
        "commune": "Xã Kim Liên",
        "district": "Huyện Nam Đàn",
        "province": "Tỉnh Nghệ An",
        "lat": 18.675364,
        "lng": 105.556332,
        "plusCode": "MHG4+4G Nam Đàn",
        "accuracyM": 5,
        "verificationStatus": "starglobal3d_gps_verified",
        "visitDurationMin": 15,
        "openingHoursSummer": "07:00-11:30, 13:30-17:00",
        "openingHoursWinter": "07:30-12:00, 13:30-17:00",
        "entranceFee": "Miễn phí",
        "isFree": true,
        "officialUrl": "https://khuditichkimlien.com.vn/so-do-tham-quan/",
        "rulesUrl": null,
        "audioGuideUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2023-05-07/scene_ao-ca-bac-ho-view_(1)_Nu_vn.mp3",
        "audioGuideEnUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2023-05-07/scene_ao-ca-bac-ho-view_(1)_en.mp3",
        "thumbnailUrl": "https://s3.hcm-1.cloud.cmctelecom.vn/starglobal-3d/smart-heritage-3d/kdt-kim-lien/upload/panos/ao-ca-bac-ho-view_(7).tiles/thumb.jpg",
        "scene360": "scene_ao-ca-bac-ho-view_(7)",
        "vr360Url": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_ao-ca-bac-ho-view_(7)",
        "extraScenes360": [
          {
            "title": "Ao cá Bác Hồ (Góc nhìn chính)",
            "scene": "scene_ao-ca-bac-ho-view_(7)",
            "url": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_ao-ca-bac-ho-view_(7)"
          },
          {
            "title": "Đường dạo quanh bờ ao",
            "scene": "scene_ao-ca-bac-ho-view_(1)",
            "url": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_ao-ca-bac-ho-view_(1)"
          }
        ],
        "color": "#0284c7",
        "icon": "fa-fish-fins",
        "description": "Khu vực Ao cá Bác Hồ rộng lớn nằm phía Đông Nhà tưởng niệm với đảo cây xanh giữa hồ, cầu đi bộ và đường dạo mát rợp bóng cây quanh bờ ao.",
        "artifacts": "OSM way/428481683 & way/428481687 | StarGlobal 3D Scene: scene_ao-ca-bac-ho-view_(7) (7 góc nhìn 360°) | Có thuyết minh âm thanh.",
        "infoGroupUuid": "sg3d_1789367715",
        "infoGroupTitleVn": "Ao cá của Bác Hồ",
        "infoGroupTitleEn": "Uncle Ho's fish pond",
        "fullArticleVn": "AO CÁ BÁC HỒ - DI SẢN QUÝ GIÁ \n\n Ao cá Bác Hồ là một trong những điểm du lịch yêu thích của du khách khi có dịp ghé thăm quần thể Di tích quốc gia đặc biệt tại Phủ Chủ tịch. \n\n Ao vốn được đào với mục đích để chứa nước tại Phủ toàn quyền Đông Dương. Sau khi Bác Hồ chuyển về nơi này sinh sống, thấy chiếc ao bỏ không, Bác đã đưa ra ý tưởng cải tạo ao, vừa tạo môi trường trong sạch, vừa nuôi cá cải thiện bữa ăn cho cán bộ làm việc ở đây và làm quà cho các đồng chí lãnh đạo Đảng, Nhà nước hay để sử dụng mỗi khi Bác mời cơm các đoàn khách trong nước và quốc tế. Sau khi ao được dọn sạch, nạo vét và kè lại bờ thành ao nuôi cá, Trại cá giống Đình Bảng đã mang sang những giống cá tốt thả vào ao. Cá được thả nuôi trong ao chủ yếu là rô phi, chép, mè, trôi, trắm cỏ và một số loài nhập nội. \n\n Đây còn là khởi nguồn cho cả một phong trào phát triển nuôi cá trên cả nước với tên gọi “Ao cá Bác Hồ”. \n\n Sinh thời, Bác luôn chú trọng phát triển kinh tế, cải thiện và nâng cao đời sống cho người dân. Trong di chúc của mình, Bác đã viết “Đảng cần phải có kế hoạch thật tốt để phát triển kinh tế và văn hóa, nhằm không ngừng nâng cao đời sống của nhân dân”. Thực hiện lời căn dặn của Người và nhân dịp kỷ niệm 10 năm thực hiện Di chúc của Chủ tịch Hồ Chí Minh, ngày 15/11/1978, Ban Bí thư Trung ương Đảng, Bộ Hải sản, Bộ Nông nghiệp và Viện Bảo tàng Hồ Chí Minh đã phát động phong trào “Ao cá Bác Hồ”, lấy ao cá của Bác ở Phủ Chủ tịch làm kiểu mẫu. Sau cuộc phát động, cá giống từ ao cá trong khu Phủ Chủ tịch đã được gửi cho nhiều địa phương như Thái Bình, Hải Hưng, Thanh Hóa, Hà Nội \n\n Trên khắp cả nước từ Bắc tới Nam, từ miền núi tới đồng bằng, nhiều hợp tác xã đã đầu tư hàng vạn ngày công cải tạo ao tù, đồng cớm thành khu “Ruộng cả ao liền” nhằm phát huy tiềm năng mặt nước phong phú trên khắp đất nước. Phong trào này đã thu hút được đông đảo các địa phương trong cả nước tham gia và gặt hái được những thành công lớn. Những “Ao cá Bác Hồ” trở thành những “kho thực phẩm” ở nông thôn giúp giải quyết hậu cận tại chỗ. Riêng miền Bắc, đã có khoảng 4,5 vạn ha diện tích ao nhỏ được sử dụng làm mặt nước nuôi cá cho năng suất cao. \n\n Trước đó, vào tháng 5/1960, HTX Yên Duyên – Yên Sở, Thanh Trì, Hà Nội là đơn vị đầu tiên được Bác gửi tặng 100 con cá rô phi giống lấy từ “Ao cá nhà Bác” để nuôi, từ đó sản lượng cá của địa phương tăng từ 50 tấn (năm 1962) lên 730 tấn cá (năm 1975) nhờ tận dụng tốt mặt nước cũng như nguồn thức ăn phong phú sẵn có. Đến đầu năm 1969, một đồng chí trong Thường vụ Tỉnh ủy Quảng Bình ra Trung ương họp và được vào báo cáo với Bác về thành tích của tỉnh, khi Bác hỏi thăm tình hình sản xuất và đời sống nhân dân trong tỉnh, đồng chí cán bộ báo cáo đời sống của nhân dân khó khăn vì thu nhập chính là nghề cá thì bị địch phong tỏa bờ biển, cá giống không đủ để nuôi. Bác nói “Nếu thiếu giống thì Bác sẽ cho cá giống. \n\n Trong lúc nghề cá biển gặp nhiều khó khăn, các chú cần đẩy mạnh nuôi cá để có thêm thức ăn bồi dưỡng sức dân”. Mùa thu năm ấy, Bác đột ngột qua đời, nhưng theo lời Bác, nhân dịp sinh nhật Bác 19/5/1970, đại diện tỉnh Quảng Bình đã đến Văn phòng Phủ Chủ tịch để nhận 1.200 con cá rô phi giống trong ao cá của Bác. Đoàn xe chở cá đã vượt 500km liên tục trong 3 ngày đưa cá về đến Quảng Bình. \n\n Sau khi Bác qua đời, nhiều địa phương, đơn vị đã xin cá giống ở “Ao cá Bác Hồ” về nuôi cùng với số cá giống tốt ở địa phương. Ngày 18/12/1978, chiếc máy bay chở cá giống từ “Ao cá Bác Hồ” đã hạ cánh xuống sân bay Tân Sơn Nhất. Số cá giống này được nuôi tại Trung tâm cá giống Thủ Đức để cung cấp cá giống cho đồng bào miền Nam. \n\n Theo báo cáo tổng kết năm 1978, nhiệm vụ kế hoạch năm 1979 của Bộ Hải sản, “Phong trào xây dựng Ao cá Bác Hồ vừa có ý nghĩa chính trị thiêng liêng, đời đời nhớ ơn Bác, vừa có hiệu quả thiết thực, nhất là trong việc xây dựng các vành đai nuôi cá thực phẩm xung quanh các thành phố và khu công nghiệp lớn. Phong trào vừa mới phát động, khắp nơi đã nô nức hưởng ứng và triển khai hết sức tích cực Bộ đã quyết định xây dựng 3 cơ sở nhân giống cá từ ao cá Bác Hồ là Trung tâm Đình Bảng ở Hà Nội, cơ sở Thủ Đức ở TP.Hồ Chí Minh và 1 cơ sở ở Đà Nẵng”. \n\n Ngoài ra, báo cáo cũng nêu rõ: “Cần phát triển mạnh phong trào xây dựng Ao cá Bác Hồ theo phương pháp nuôi tiên tiến và học tập những kinh nghiệm hay của nhân dân”. \n\n Nhiều địa phương sau khi nhận cá giống từ “Ao cá Bác Hồ” đã kết hợp cùng một số cá giống tốt của địa phương tạo nguồn cá giống chất lượng cung cấp cho cơ sở. Viện Bảo tàng Hồ Chí Minh, Bộ Hải sản và Bộ Nông nghiệp đã tổ chức 9 lễ giao nhận cá giống từ “Ao cá Bác Hồ” cho 31 đoàn của các địa phương, đơn vị. \n\n Từ phong trào này, nhiều địa phương đã tập trung chỉ đạo chặt chẽ, xây dựng yêu cầu nuôi theo tiêu chuẩn kỹ thuật, đảm bảo hiệu quả kinh tế thiết thực. Ngành thủy sản xác định lấy phong trào phát triển “Ao cá Bác Hồ” làm động lực, phát động mọi nơi, mọi cơ quan, đơn vị gia đình đều nuôi cá \n\n Phong trào xây dựng “Ao cá Bác Hồ” đã đặt nền móng cho sự phát triển của ngành nuôi trồng thủy sản nước ta theo chiều sâu. Đặc biệt trong thời kỳ tình hình khai thác thủy sản gặp khó khăn, nước ta đã xác định đẩy mạnh nghề nuôi thủy sản cho tương xứng với vị trí, tầm quan trọng và tiềm năng của đất nước. \n\n Từ phong trào “Ao cá Bác Hồ”, năng suất cá của nhiều địa phương đã tăng lên vượt bậc. Tại Hà Nội, hệ thống hồ thuộc vườn hoa Thống Nhất đã được cải tạo thành “Ao cá Bác Hồ” và đưa năng suất cá ở khu vực này từ 3 tấn/ha (năm 1977) lên 7 tấn/ha (năm 1979). \n\n Tại Hà Sơn Bình, sau 8 tháng thả nuôi 15kg cá giống “Ao cá Bác Hồ” trên diện tích 0,6ha, Hợp tác xã Song Phượng (Đan Phượng) thu được 3.132kg cá, vượt chỉ tiêu 5 tấn cá/ha ao hồ. Tại Thái Bình, gần như 100% hợp tác xã đều có “Ao cá Bác Hồ” vào những năm 1980. \n\n Người dân xã An Ấp, huyện Quỳnh Phụ đã từng bước vươn lên giàu mạnh từ nghề nuôi cá. Tại An Ấp, “Ao cá Bác Hồ” không chỉ là ao nuôi cá mà còn là “không gian văn hóa” của nhiều sinh hoạt cộng đồng, nhất là vào các dịp Quốc khánh 2/9 và rằm trung thu, khi Đoàn thanh niên tổ chức cắm trại, thi văn nghệ ven Ao cá Bác Hồ. \n\n Nền kinh tế đất nước phát triển kéo theo nhiều thay đổi khiến phong trào “Ao cá Bác Hồ” không còn duy trì được sự phát triển rầm rộ như thời gian đầu. Tuy nhiên, tại một số địa phương, “Ao cá Bác Hồ” vẫn còn được duy trì và đã dần được tôn tạo, khôi phục lại. \n\n Tại Khu di tích Kim Liên, Nam Đàn, Nghệ An, cùng với các di tích lịch sử quen thuộc, thu hút đông đảo nhân dân cả nước như Cụm di tích Hoàng Trù, Cụm di tích Làng Sen, khu lăng mộ bà Hoàng Thị Loan, “Ao cá Bác Hồ” tại Khu di tích Kim Liên cũng là một địa điểm thu hút du khách tới tham quan quê Bác. Ao cá nằm trên tuyến đường dẫn sang quê nội của Bác tại Làng Sen, được các nhân viên tại Khu di tích Kim Liên chăm sóc và tu bổ, tôn tạo. Đặc biệt, số cá chép nuôi trong ao được đưa về từ “Ao cá Bác Hồ” tại Khu di tích trong khuôn viên Phủ Chủ tịch. \n\n Tại Sơn La, “Ao cá Bác Hồ” vẫn được người dân, chính quyền địa phương bảo tồn và duy trì. Ao cá nằm ở vị trí đắc địa ngay trung tâm thành phố Sơn La dọc theo quốc lộ 6. Chính quyền tỉnh đã có chủ trương cải tạo, chỉnh trang “Ao cá Bác Hồ” gắn liền với quần thể Quảng trường, Tượng đài Bác Hồ với đồng bào các dân tộc Tây Bắc và khu trụ sở hành chính của tỉnh. Ao cá có hình dáng cách điệu cánh hoa ban đặc trưng của miền Tây Bắc, với diện tích mặt nước 13.552 m ; có đường dạo quanh ao rộng 3m, sân tưởng niệm, vỉa hè, khuôn viên trồng cây xanh, thảm cỏ, đài phun nước và hệ thống chiếu sáng hiện đại... và Tháp giếng nước lịch sử bên bờ ao vẫn được giữ nguyên.",
        "fullArticleEn": "UNCLE HO'S FISH POND \n\n Uncle Ho's fish pond is one of the favorite tourist attractions of tourists when they have the opportunity to visit the special national relic complex at the Presidential Palace. \n\n The pond was originally dug for the purpose of storing water at the Governor General of Indochina. After Uncle Ho moved to this place to live, seeing that the pond was empty, Uncle Ho came up with the idea of renovating the pond, creating a clean environment while raising fish to improve meals for officials working here and working. gifts for Party and State leaders or to use whenever Uncle Ho invites domestic and international delegations to dinner. After the pond was cleaned, dredging and embankment of the fish pond, Dinh Bang Fish Farm brought in good varieties of fish and released them into the pond. Fish stocked in ponds are mainly tilapia, carp, sesame, driftwood, grass carp, etc. and some imported species. \n\n This is also the beginning of a movement to develop fish farming across the country called \"Uncle Ho's fish pond\". \n\n During his lifetime, Uncle Ho always focused on economic development, improving and improving people's lives. In his will, Uncle Ho wrote \"The Party needs to have a good plan for economic and cultural development, in order to constantly improve the people's living standards\". To carry out his instructions and on the occasion of the 10th anniversary of the implementation of President Ho Chi Minh's testament, on November 15, 1978, the Secretariat of the Party Central Committee, the Ministry of Fisheries, the Ministry of Agriculture and the Museum Ho Chi Minh launched the movement \"Uncle Ho's fish pond\", taking Uncle Ho's fish pond in the Presidential Palace as a model. After the launch, fingerlings from fish ponds in the Presidential Palace were sent to many localities such as Thai Binh, Hai Hung, Thanh Hoa, and Hanoi. \n\n Across the country from the North to the South, from the mountains to the plains, many cooperatives have invested tens of thousands of man-days to renovate prison ponds and cop fields into a \"Red and pond\" area in order to promote the potential of the wind surface. rich across the country. This movement has attracted a large number of localities across the country to participate and achieved great success. The \"Uncle Ho's fish ponds\" became \"food warehouses\" in the countryside to help solve the problem on the spot. Particularly in the North, there are about 4.5 thousand hectares of small ponds used as water surface for raising fish with high productivity. \n\n Previously, in May 1960, Yen Duyen Cooperative - Yen So, Thanh Tri, Hanoi was the first unit to be donated 100 tilapia fingerlings from \"Uncle's fish pond\" to raise, thereby producing local fish production increased from 50 tons (in 1962) to 730 tons of fish (1975) thanks to good use of the water surface as well as the abundant food available. At the beginning of 1969, a comrade in the Standing Committee of the Quang Binh Provincial Party Committee went to the Central Committee to meet and report to Uncle Ho about the achievements of the province, when Uncle asked about the production situation and people's life in the province, Mr. officials reported that people's lives were difficult because the main source of income was fishery, the enemy blocked the coast, and the fingerlings were not enough for farming. Uncle said, \"If there is a shortage of seed, then I will give fish seed. \n\n While marine fisheries are facing many difficulties, they need to promote fish farming to have more food to nourish the people's strength.\" In the autumn of that year, Uncle suddenly passed away, but according to Uncle Ho, on the occasion of Uncle Ho's birthday May 19, 1970, the representative of Quang Binh province went to the Presidential Palace Office to receive 1,200 tilapia fingerlings in the fish pond. of Uncle. The convoy carrying fish has crossed 500km continuously in 3 days to bring the fish back to Quang Binh. \n\n After Uncle Ho's death, many localities and units asked for fingerlings from \"Uncle Ho's fish pond\" to raise with a number of good seed fish in the locality. On December 18, 1978, an aircraft carrying fish fry from \"Uncle Ho's fish pond\" landed at Tan Son Nhat airport. These fingerlings are raised at Thu Duc Breeding Center to provide fingerlings for the southern people. \n\n According to the 1978 summary report, the 1979 planning task of the Ministry of Fisheries, \"The movement to build Uncle Ho's Fish Pond has both sacred political significance, eternal gratitude to Uncle Ho, and practical effects. especially in the construction of food fish farming belts around major cities and industrial zones. The movement has just been launched, everywhere has eagerly responded and implemented it very actively The ministry has decided to build 3 fish breeding facilities from Uncle Ho's fish pond, Dinh Bang Center in Hanoi, the base. Thu Duc in Ho Chi Minh City and 1 establishment in Da Nang”. \n\n In addition, the report also states: \"It is necessary to strongly develop the movement to build Uncle Ho's fish pond according to advanced farming methods and learn from the good experiences of the people\". \n\n Many localities, after receiving fingerlings from \"Uncle Ho's Fish Pond\", combined with some good local fingerlings to create a source of quality fingerlings for the establishment. The Ho Chi Minh Museum, the Ministry of Fisheries and the Ministry of Agriculture held 9 ceremonies to deliver fingerlings from \"Uncle Ho's fish pond\" to 31 delegations of localities and units. \n\n From this movement, many localities have focused on closely directing and building farming requirements according to technical standards, ensuring practical economic efficiency. The fisheries industry determined to take the development movement \"Uncle Ho's fish pond\" as the driving force, launching everywhere, every agency and family unit raised fish... \n\n The movement to build \"Uncle Ho's fish pond\" has laid the foundation for the development of our country's aquaculture industry in depth. Especially in the difficult period of fishing, our country has determined to promote aquaculture to match the position, importance and potential of the country. \n\n From the movement \"Uncle Ho's fish pond\", fish productivity of many localities has increased dramatically. In Hanoi, the lake system of Thong Nhat flower garden was renovated into \"Uncle Ho's fish pond\" and brought fish productivity in this area from 3 tons/ha (1977) to 7 tons/ha (1979). \n\n In Ha Son Binh, after 8 months of stocking 15kg of \"Uncle Ho's pond\" fingerlings on an area of 0.6ha, Song Phuong Cooperative (Dan Phuong) obtained 3,132kg of fish, exceeding the target of 5 tons of fish/ha of pond. lake. In Thai Binh, almost 100% of cooperatives had \"Uncle Ho's Fish Pond\" in the 1980s. \n\n The people of An Ap commune, Quynh Phu district have gradually grown rich from fish farming. In An Ap, \"Uncle Ho's fish pond\" is not only a fish pond but also a \"cultural space\" of many community activities, especially on the occasion of the National Day September 2 and the full moon, when the Youth Union celebrates. Organized camping and cultural contests along Uncle Ho's fish pond. \n\n The development of the country's economy has led to many changes, making the movement \"Uncle Ho's fish pond\" no longer maintain the rapid development as at the beginning. However, in some localities, \"Uncle Ho's Fish Pond\" is still maintained and has been gradually embellished and restored. \n\n At Kim Lien relic site, Nam Dan, Nghe An, along with familiar historical sites, attracting a large number of people across the country such as Hoang Tru relic complex, Sen Lang Sen relics cluster, and Mrs. Hoang Thi's tomb area Loan, \"Uncle Ho's fish pond\" at Kim Lien relic site is also a place to attract tourists to visit Uncle Ho's hometown. The fish pond is located on the road leading to Uncle Ho's hometown at Sen Village, and is cared for and restored by the staff at Kim Lien relic site. In particular, the number of carp raised in the pond was brought back from \"Uncle Ho's Fish Pond\" at the relic site in the Presidential Palace. \n\n In Son La, \"Uncle Ho's fish pond\" is still preserved and maintained by local people and authorities. The fish pond is located in a prime location right in the center of Son La city along National Highway 6. The provincial government has a policy of renovating and embellishing \"Uncle Ho's fish pond\" associated with the complex of Uncle Ho's Square and Monument. Ho with ethnic minorities in the Northwest and the administrative headquarters of the province. The fish pond has a stylized petal shape typical of the Northwest, with a water surface area of 13,552 m ; there is a 3m wide pond walkway, memorial courtyard, sidewalks, green planting grounds, lawns, fountains and modern lighting systems... and the historic Well Tower on the banks of the pond remains intact. .",
        "audioGuideNamViUrl": null
      },
      {
        "code": "KL_13",
        "order": 8,
        "zoneId": "KL-ZONE-1A",
        "name": "Hồ Sen Làng Sen",
        "zoneName": "Cụm Làng Sen",
        "type": "Cảnh quan văn hóa (lotus_pond)",
        "categoryCode": "nature_site",
        "addressDetail": "Xóm Sen 2, xã Kim Liên, tỉnh Nghệ An",
        "commune": "Xã Kim Liên",
        "district": "Huyện Nam Đàn",
        "province": "Tỉnh Nghệ An",
        "lat": 18.674665,
        "lng": 105.554138,
        "plusCode": "MHH3+VM Nam Đàn",
        "accuracyM": 5,
        "verificationStatus": "starglobal3d_gps_verified",
        "visitDurationMin": 15,
        "openingHoursSummer": "07:00-11:30, 13:30-17:00",
        "openingHoursWinter": "07:30-12:00, 13:30-17:00",
        "entranceFee": "Miễn phí",
        "isFree": true,
        "officialUrl": "https://khuditichkimlien.com.vn/so-do-tham-quan/",
        "rulesUrl": null,
        "audioGuideUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2023-05-07/scene_ho-sen-view_(1)_Nu_vn.mp3",
        "audioGuideEnUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2023-05-07/scene_ho-sen-view_(1)_en.mp3",
        "thumbnailUrl": "https://s3.hcm-1.cloud.cmctelecom.vn/starglobal-3d/smart-heritage-3d/kdt-kim-lien/upload/panos/ho-sen-view_(1).tiles/thumb.jpg",
        "scene360": "scene_ho-sen-view_(1)",
        "vr360Url": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_ho-sen-view_(1)",
        "color": "#0284c7",
        "icon": "fa-water",
        "description": "Hồ sen nằm giữa khu đón tiếp và lối vào Giếng Cốc – Làng Sen, được đào từ đầu thế kỷ XX, tỏa hương sen thơm ngát đặc trưng của quê hương Chủ tịch Hồ Chí Minh.",
        "artifacts": "OSM way/428481677 | StarGlobal 3D Scene: scene_ho-sen-view_(1) (3 góc nhìn 360°) | Có thuyết minh âm thanh.",
        "infoGroupUuid": "sg3d_1024654905",
        "infoGroupTitleVn": "Hồ Sen",
        "infoGroupTitleEn": "Lotus pond",
        "fullArticleVn": "Hồ sen là một hồ nước nhân tạo nằm trong Khu di tích lịch sử Kim Liên, xã Kim Liên, huyện Nam Đàn, tỉnh Nghệ An. Ao sen được xây dựng từ đầu thế kỷ 20 để phục vụ cho việc tưới tiêu cho các ruộng đồng xung quanh. Trước đây Ao sen được xem là nguồn tài nguyên quý giá cho đời sống sinh hoạt của người dân trong làng. Hiện Ao sen đang được bảo tồn và phát triển để trở thành một trong những địa điểm tham quan du lịch thu hút khách đến với khu di tích Kim Liên.",
        "fullArticleEn": "Lotus lake is an artificial lake located in Kim Lien Historical Relic Area, Kim Lien commune, Nam Dan district, Nghe An province. The lotus pond was built in the early 20th century to serve the irrigation of surrounding fields. Previously, lotus ponds were considered a valuable resource for the daily life of people in the village. Currently, the lotus pond is being preserved and developed to become one of the tourist attractions that attracts visitors to the Kim Lien relic site.",
        "audioGuideNamViUrl": null
      },
      {
        "code": "KL_04",
        "order": 9,
        "zoneId": "KL-ZONE-1B",
        "name": "Di tích Giếng Cốc",
        "zoneName": "Cụm Làng Sen",
        "type": "Di tích lịch sử (historical_site)",
        "categoryCode": "historical_site",
        "addressDetail": "Xóm Sen 2, xã Kim Liên, tỉnh Nghệ An",
        "commune": "Xã Kim Liên",
        "district": "Huyện Nam Đàn",
        "province": "Tỉnh Nghệ An",
        "lat": 18.675309,
        "lng": 105.554478,
        "plusCode": "MHG3+4Q Nam Đàn",
        "accuracyM": 5,
        "verificationStatus": "starglobal3d_gps_verified",
        "visitDurationMin": 10,
        "openingHoursSummer": "07:00-11:30, 13:30-17:00",
        "openingHoursWinter": "07:30-12:00, 13:30-17:00",
        "entranceFee": "Miễn phí",
        "isFree": true,
        "officialUrl": "https://khuditichkimlien.com.vn/gioi-thieu-ve-khu-di-tich-kim-lien/",
        "rulesUrl": null,
        "audioGuideUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audio/thuyet_minh_kim_lien/gieng_coc.mp3",
        "audioGuideEnUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2024-05-16/scene_gieng-coc-view_(2)_Nu_en.mp3",
        "thumbnailUrl": "https://s3.hcm-1.cloud.cmctelecom.vn/starglobal-3d/smart-heritage-3d/kdt-kim-lien/upload/panos/gieng-coc-view_(1).tiles/thumb.jpg",
        "scene360": "scene_gieng-coc-view_(4)",
        "vr360Url": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_gieng-coc-view_(4)",
        "color": "#dc2626",
        "icon": "fa-faucet-drip",
        "description": "Giếng đất hình lòng chảo kè đá ong cổ do ông Nguyễn Danh Cốc đào từ thế kỷ XVIII tại xóm Phú Đầm (Làng Sen), nơi cậu bé Nguyễn Sinh Cung thường ra gánh nước và vui chơi cùng bạn bè thuở thiếu thời.",
        "artifacts": "Tọa độ thực địa StarGlobal 3D: 18.675309, 105.554478 | Scene: scene_gieng-coc-view_(4) (4 góc nhìn 360°) | Có thuyết minh âm thanh.",
        "infoGroupUuid": "sg3d_1898894913",
        "infoGroupTitleVn": "Giếng Cốc",
        "infoGroupTitleEn": "Coc Well",
        "fullArticleVn": "GIẾNG CỐC \n\n Đến Làng Sen, đi qua ao sen tỏa hương thơm ngát, du khách sẽ thấy dưới vòm cây xanh tốt một giếng đất hình lòng chảo. Đó là giếng Cốc, nơi ghi dấu nhiều kỷ niệm về thuở thiếu thời của Chủ tịch Hồ Chí Minh. \n\n Giếng làng này do ông Nguyễn Danh Cốc - người xóm Phú Đầm (Làng Sen) đào lấy nước dùng cách đây vài trăm năm. Nước giếng rất trong và ngọt, nấu chè xanh và làm tương ngon nổi tiếng cả vùng. Để ghi nhớ công lao người khơi nguồn, bà con địa phương đã đặt tên cho giếng là Giếng Cốc. \n\n Hàng năm cứ đến mùa nước cạn, bà con trong làng cùng nhau tổ chức lễ khảo giếng. Đó là một ngày lao động vệ sinh nạo vét giếng đông vui, nhộn nhịp như ngày hội. \n\n Khi gót chân xâm lược của thực dân Pháp bắt đầu dày xéo lên mảnh đất quê hương, hưởng ứng chiếu cần vương của Vua hàm Nghi, tú tài Vương Thúc Mậu đã tập hợp nhân dân trong vùng lập ra đội Chung nghĩa binh đánh Pháp. Sau nhiều phen làm cho địch kinh hồn bạt vía, cuối năm 1886, nghĩa quân bị đàn án và tan rã, tú tài Vương Thúc Mậu hi sinh anh dũng, nghĩa quân phải dấu vũ khí xuống giếng Cốc để khỏi lọt vào tay quân thù. \n\n Thời niên thiếu sống ở làng Sen (1901 - 1906) cậu Nguyễn Tất Thành thường gánh vò ra lấy nước về dùng. Dưới tán cây xanh tốt, cậu cùng các bạn nhỏ Làng Sen thường ra hóng mát và tổ chức các trò chơi . \n\n Ngày 16-6-1957 Chủ tịch Hồ Chí Minh trở về thăm quê hương lần đầu. sau khi đi từ nhà ông Phó bảng Nguyễn Sinh Sắc ra ngõ, bồi hồi nhớ lại kỷ niệm xưa. Người hỏi bà con: \"Giếng Cốc nay còn nữa không? nước giếng Cốc trong và ngọt, nấu nước chè xanh, làm tương ngon nổi tiếng cả vùng\". \n\n Giếng Cốc đã trở thành một di tích ghi dấu những kỷ niệm thiêng liêng về thời niên thiếu và những lần về thăm quê hương của Chủ tịch Hồ Chí Minh.",
        "fullArticleEn": "CỐC WELL \n\n When coming to Sen Village and passing by the lotus pond, visitors will see a round-shaped well under the shade of lush green trees. That is Coc well, which has marked many memories of President Ho Chi Minh's childhood. \n\n The well was dug up by Mr. Nguyen Danh Coc, who lived in Phu Dam hamlet (Sen Village), hundreds of years ago. The water in the well is very clear and sweet, which is used to cook green bean sweet soup and make famous soy sauce in the region. To commemorate the labor of the person who initiated the well, the locals named it Coc well. \n\n Every year, when the dry season comes, people in the village organize a well-inspecting ceremony. It is a day of working together to clean and dredge the well, which is lively and festive. \n\n When the French colonialism invaded the homeland, following the decree of King Ham Nghi, the talented Vương Thúc Mậu gathered people in the region to establish the Chung Nghia Binh army to fight against the French. After many battles, at the end of 1886, the patriotic army was sentenced to death and disbanded. Vương Thúc Mậu sacrificed his life for the cause, and his army hid their weapons in Coc well to avoid being captured by the enemy. \n\n During his childhood in Sen Village (1901-1906), young Nguyen Tat Thanh (later known as President Ho Chi Minh) used to carry water from Coc well to his house. Under the shade of the trees, he and his friends often enjoyed cool air and organized various games. \n\n On June 16, 1957, President Ho Chi Minh returned to his homeland for the first time, and after passing by the house of Mr. Pho Bang Nguyen Sinh Sac, he nostalgically remembered the old memories. He asked the locals, \"Is Coc well still there? The water in Coc well is very clear and sweet, which is used to cook green bean sweet soup and make famous soy sauce in the region.\" \n\n Coc well has become a monument that marks sacred memories of President Ho Chi Minh's childhood and his visits to his homeland.",
        "audioGuideNamViUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2024-05-15/scene_gieng-coc-view_(1)_Nam_vn.mp3"
      },
      {
        "code": "KL_24",
        "order": 10,
        "zoneId": "KL-ZONE-1B",
        "name": "Di tích Hộ láng giềng cụ Vương Hoàng Mỹ",
        "zoneName": "Cụm Làng Sen",
        "type": "Di tích nhà láng giềng phục dựng (neighbor_house)",
        "categoryCode": "heritage_house",
        "addressDetail": "Xóm Sen 2, xã Kim Liên, tỉnh Nghệ An",
        "commune": "Xã Kim Liên",
        "district": "Huyện Nam Đàn",
        "province": "Tỉnh Nghệ An",
        "lat": 18.675284,
        "lng": 105.554011,
        "plusCode": "MHG3+4J Nam Đàn",
        "accuracyM": 5,
        "verificationStatus": "starglobal3d_gps_verified",
        "visitDurationMin": 12,
        "openingHoursSummer": "07:00-11:30, 13:30-17:00",
        "openingHoursWinter": "07:30-12:00, 13:30-17:00",
        "entranceFee": "Miễn phí",
        "isFree": true,
        "officialUrl": "https://khuditichkimlien.com.vn/so-do-tham-quan/",
        "rulesUrl": null,
        "audioGuideUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audio/thuyet_minh_kim_lien/hoang_my_danh_khai_xuan_tieng.mp3",
        "audioGuideEnUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2024-05-16/scene_ho-lang-gieng-nguyen-danh-khai-view_(1)_Nu_en.mp3",
        "thumbnailUrl": "https://s3.hcm-1.cloud.cmctelecom.vn/starglobal-3d/smart-heritage-3d/kdt-kim-lien/upload/panos/ho-lang-gieng-vuong-hoang-my-view_(3).tiles/thumb.jpg",
        "scene360": "scene_ho-lang-gieng-vuong-hoang-my-view_(3)",
        "vr360Url": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_ho-lang-gieng-vuong-hoang-my-view_(3)",
        "color": "#15803d",
        "icon": "fa-house-Field",
        "description": "Một trong 3 ngôi nhà hộ láng giềng thân thiết với gia đình cụ Phó bảng Nguyễn Sinh Sắc tại Làng Sen được phục dựng nguyên trạng không gian làng quê thế kỷ XIX, gắn với nghề dệt vải truyền thống.",
        "artifacts": "Tọa độ thực địa StarGlobal 3D: 18.675284, 105.554011 | Scene: scene_ho-lang-gieng-vuong-hoang-my-view_(3) (5 góc nhìn 360°).",
        "infoGroupUuid": "sg3d_187576630",
        "infoGroupTitleVn": "Các hộ láng giềng của Bác ở Làng Sen",
        "infoGroupTitleEn": "Uncle Ho's neighbors in Sen Village",
        "fullArticleVn": "PHỤC DỰNG CÁC HỘ LÁNG GIỀNG \n\n Sau một năm khởi công phục dựng, 3 ngôi nhà của ba hộ láng giềng Cụ Nguyễn Sinh Sắc - thân phụ của Bác Hồ tại Làng Sen, xã Kim Liên, huyện Nam Đàn, tỉnh Nghệ An đã hoàn thành. \n\n Đó là nhà của ba cụ Vương Hoàng Mỹ, Nguyễn Danh Khai và Hoàng Xuân Tiệng - những người hàng xóm, láng giềng cùng thời với Cụ Nguyễn Sinh Sắc. \n\n NHÀ ÔNG VƯƠNG HOÀNG MỸ \n\n Ông Vương Hoàng Mỹ (1865-1920) là con trai của Ông Vương Hoàng Phú. Dòng họ Vương vốn từ làng Hoàng Trù lên lập nghiệp ở Làng Sen vào khoảng đầu thế kỷ XIX. Trong dòng họ có nhiều người đỗ đạt, khá giả như gia đình ông Vương Thúc Mậu (Thân sinh Cử nhân Vương Thúc Quý- Thầy dạy học của Chủ tịch Hồ Chí Minh thời niên thiếu). Gia đình ông có 7 người con 3 trai và 4 gái. Họ sinh sống bằng nghề làm ruộng và có thêm nghề thợ mộc. \n\n NHÀ ÔNG NGUYỄN DANH KHAI \n\n Ông Nguyễn Danh Khai (1841-1903) thuộc đời thứ 12 chi 3 dòng họ Nguyễn Danh tại Làng Sen. Ông sinh ra và lớn lên trong một gia đình tương đối khá giả. Cha là Nguyễn Danh Mậu, lúc nhỏ ông Mậu được học hành và thông thạo chữ Hán nên phải đi lính Nam Triều. Trong thời gian ở lính, ông bị bệnh và mất tại Hà Nội, được an táng tại đó, sau này con cháu đưa về quê. Tuy mồ côi Cha, mẹ đi lấy chồng nhưng nhờ ông nội nên ông Nguyễn Danh Khai được học hành tử tế. Khi lập gia đình, với đức tính chịu khó, cần cù ngoài công việc đồng áng ông còn làm thêm nghề kẹo che lấy mật nên kinh tế tương đối khá giả so với nhân dân trong vùng. Ông Nguyễn Danh Khai có nhiều con, trong đó có một người con là liệt sĩ Nguyễn Danh Ước. Liệt sĩ Nguyễn Danh Ước ( 1900-1931) là chiến sĩ cách mạng trong phong trào Xô Viết Nghệ Tĩnh bị giặc Pháp bắt và tra tấn dã man cho đến chết. Hiện phần mộ Liệt sĩ Nguyễn Danh Ước an nghỉ tại nghĩa trang liệt sỹ Huyện Nam Đàn. \n\n NHÀ ÔNG HOÀNG XUÂN TIỆNG \n\n Phía trước nhà ông Phó Bảng, chếch về phía Đông Nam là nhà ông Hoàng Xuân Tiệng. Ông có ba người con trai tên là Hoàng Xuân Điền, Hoàng Xuân Yên và Hoàng Văn Biền. Gia đình ông làm nông nhưng thuộc loại khá giả trong vùng. \n\n Ngoài ra ông làm thêm nghề rèn. Tại đây thường rèn nông cụ như cày, cuốc, liềm, hái...để giúp bà con trong vùng sản xuất. \n\n Vì vậy nằm phía Tây Nam khu vườn của gia đình còn có một lò rèn mà dân địa phương hay gọi là Lò Rèn Cố Điền. Khi các con của ông Hoàng Xuân Tiệng đã trưởng thành, ông chia vườn nhà mình cho các con ra ở riêng. Theo phong tục, người con cả được ở lại trong nhà để thờ cúng tổ tiên, tiếp quản Lò Rèn phục vụ nhân dân trong làng. \n\n Cre: http://www.khuditichkimlien.gov.vn/",
        "fullArticleEn": "Restoring houses of neighboring households Mr. Nguyen Sinh Sac \n\n After a year of reconstruction, the three houses of three neighbors of Uncle Nguyen Sinh Sac - the father of Uncle Ho in Sen Village, Kim Lien commune, Nam Dan district, Nghe An province have been completed. They are the houses of Mr. Vuong Hoang My, Nguyen Danh Khai, and Hoang Xuan Tieng - the neighbors who lived in the same period as Uncle Nguyen Sinh Sac. \n\n MR. VƯƠNG HOÀNG MỸ \n\n Mr. Vuong Hoang My (1865-1920) was the son of Mr. Vuong Hoang Phu. The Vuong family originally came from Hoang Tru village and established their livelihood in Sen Village around the early 19th century. Many members of the Vuong family were prosperous, such as Mr. Vuong Thuc Mau's family (the father of Bachelor Vuong Thuc Quy - Uncle Ho's teacher in his adolescence). Mr. Vuong Hoang My's family had seven children, including three sons and four daughters. They made a living by farming and also had carpentry skills. \n\n MR. NGUYỄN DANH KHAI \n\n Mr. Nguyen Danh Khai (1841-1903) was the twelfth generation of the Nguyen Danh family in Sen Village's third branch. He was born and raised in a relatively prosperous family. His father, Nguyen Danh Mau, was sent to the Southern Dynasty army when he was young because he learned Chinese and was fluent in Han characters. During his time in the army, he became ill and died in Hanoi, where he was buried, and later his descendants brought him back to his hometown. Although he was orphaned after his father's death and his mother remarried, he received a good education thanks to his grandfather's support. When he got married, he worked hard, was diligent in his job, and also made candy from honey, which made his family relatively wealthy compared to others in the area. Mr. Nguyen Danh Khai had many children, one of whom was the martyr Nguyen Danh Uoc. Martyr Nguyen Danh Uoc (1900-1931) was a revolutionary soldier in the Soviet Nghe Tinh movement who was captured and brutally tortured to death by the French. Currently, his grave is located in the cemetery for martyrs in Nam Dan district. \n\n MR. HOÀNG XUÂN TIỆNG \n\n In front of Mr. Pho Bang's house, slanting to the southeast is Mr. Hoang Xuan Tieng's house. He had three sons named Hoang Xuan Dien, Hoang Xuan Yen, and Hoang Van Bien. His family was engaged in farming but was relatively prosperous in the area. In addition, he also worked as a blacksmith. Here, he often forged farming tools such as plows, hoes, sickles, etc. to help people in the area produce crops. Therefore, in the family's garden, which is located in the southwest, there was also a blacksmith's forge that locals often called Co Dien Forge. When Mr. Hoang Xuan Tieng's children grew up, he divided his garden for them to live separately. According to tradition, the eldest child stayed in the house to worship the ancestors and inherit the Co Dien Forge to serve the people in the village. \n\n Cre: http://www.khuditichkimlien.gov.vn/",
        "audioGuideNamViUrl": null
      },
      {
        "code": "KL_25",
        "order": 11,
        "zoneId": "KL-ZONE-1B",
        "name": "Di tích Hộ láng giềng cụ Nguyễn Danh Khai",
        "zoneName": "Cụm Làng Sen",
        "type": "Di tích nhà láng giềng phục dựng (neighbor_house)",
        "categoryCode": "heritage_house",
        "addressDetail": "Xóm Sen 2, xã Kim Liên, tỉnh Nghệ An",
        "commune": "Xã Kim Liên",
        "district": "Huyện Nam Đàn",
        "province": "Tỉnh Nghệ An",
        "lat": 18.675575,
        "lng": 105.554004,
        "plusCode": "MHG3+6J Nam Đàn",
        "accuracyM": 5,
        "verificationStatus": "starglobal3d_gps_verified",
        "visitDurationMin": 12,
        "openingHoursSummer": "07:00-11:30, 13:30-17:00",
        "openingHoursWinter": "07:30-12:00, 13:30-17:00",
        "entranceFee": "Miễn phí",
        "isFree": true,
        "officialUrl": "https://khuditichkimlien.com.vn/so-do-tham-quan/",
        "rulesUrl": null,
        "audioGuideUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audio/thuyet_minh_kim_lien/hoang_my_danh_khai_xuan_tieng.mp3",
        "audioGuideEnUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2024-05-16/scene_ho-lang-gieng-nguyen-danh-khai-view_(1)_Nu_en.mp3",
        "thumbnailUrl": "https://s3.hcm-1.cloud.cmctelecom.vn/starglobal-3d/smart-heritage-3d/kdt-kim-lien/upload/panos/ho-lang-gieng-nguyen-danh-khai-view_(5).tiles/thumb.jpg",
        "scene360": "scene_ho-lang-gieng-nguyen-danh-khai-view_(5)",
        "vr360Url": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_ho-lang-gieng-nguyen-danh-khai-view_(5)",
        "models3d": [
          {
            "uuid": "model_66472ed9607ee",
            "parentScene": "scene_1_nha_tranh_(3)",
            "type": "model",
            "itemId": "model-645a1703626530d29a3e6ef3",
            "nameVn": "Sảo",
            "nameEn": "Sao",
            "embedUrl": "https://sanpham.starglobal3d.vn/managements/user/assets/Load-Model-3D/php/load_model.php?id=212334&model_id=model-645a1703626530d29a3e6ef3&lang=vn&css=museum",
            "sceneUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_1_nha_tranh_(3)"
          }
        ],
        "color": "#15803d",
        "icon": "fa-house-user",
        "description": "Ngôi nhà tranh hộ láng giềng cụ Nguyễn Danh Khai nằm ngay phía Nam vườn nhà cụ Phó bảng Nguyễn Sinh Sắc, tái hiện đời sống tình làng nghĩa xóm tối lửa tắt đèn có nhau tại Làng Sen.",
        "artifacts": "Tọa độ StarGlobal 3D: 18.675575, 105.554004 | Scene: scene_ho-lang-gieng-nguyen-danh-khai-view_(5) (10 góc nhìn 360°) + Hiện vật 3D: Sảo tre.",
        "infoGroupUuid": "sg3d_187576630",
        "infoGroupTitleVn": "Các hộ láng giềng của Bác ở Làng Sen",
        "infoGroupTitleEn": "Uncle Ho's neighbors in Sen Village",
        "fullArticleVn": "PHỤC DỰNG CÁC HỘ LÁNG GIỀNG \n\n Sau một năm khởi công phục dựng, 3 ngôi nhà của ba hộ láng giềng Cụ Nguyễn Sinh Sắc - thân phụ của Bác Hồ tại Làng Sen, xã Kim Liên, huyện Nam Đàn, tỉnh Nghệ An đã hoàn thành. \n\n Đó là nhà của ba cụ Vương Hoàng Mỹ, Nguyễn Danh Khai và Hoàng Xuân Tiệng - những người hàng xóm, láng giềng cùng thời với Cụ Nguyễn Sinh Sắc. \n\n NHÀ ÔNG VƯƠNG HOÀNG MỸ \n\n Ông Vương Hoàng Mỹ (1865-1920) là con trai của Ông Vương Hoàng Phú. Dòng họ Vương vốn từ làng Hoàng Trù lên lập nghiệp ở Làng Sen vào khoảng đầu thế kỷ XIX. Trong dòng họ có nhiều người đỗ đạt, khá giả như gia đình ông Vương Thúc Mậu (Thân sinh Cử nhân Vương Thúc Quý- Thầy dạy học của Chủ tịch Hồ Chí Minh thời niên thiếu). Gia đình ông có 7 người con 3 trai và 4 gái. Họ sinh sống bằng nghề làm ruộng và có thêm nghề thợ mộc. \n\n NHÀ ÔNG NGUYỄN DANH KHAI \n\n Ông Nguyễn Danh Khai (1841-1903) thuộc đời thứ 12 chi 3 dòng họ Nguyễn Danh tại Làng Sen. Ông sinh ra và lớn lên trong một gia đình tương đối khá giả. Cha là Nguyễn Danh Mậu, lúc nhỏ ông Mậu được học hành và thông thạo chữ Hán nên phải đi lính Nam Triều. Trong thời gian ở lính, ông bị bệnh và mất tại Hà Nội, được an táng tại đó, sau này con cháu đưa về quê. Tuy mồ côi Cha, mẹ đi lấy chồng nhưng nhờ ông nội nên ông Nguyễn Danh Khai được học hành tử tế. Khi lập gia đình, với đức tính chịu khó, cần cù ngoài công việc đồng áng ông còn làm thêm nghề kẹo che lấy mật nên kinh tế tương đối khá giả so với nhân dân trong vùng. Ông Nguyễn Danh Khai có nhiều con, trong đó có một người con là liệt sĩ Nguyễn Danh Ước. Liệt sĩ Nguyễn Danh Ước ( 1900-1931) là chiến sĩ cách mạng trong phong trào Xô Viết Nghệ Tĩnh bị giặc Pháp bắt và tra tấn dã man cho đến chết. Hiện phần mộ Liệt sĩ Nguyễn Danh Ước an nghỉ tại nghĩa trang liệt sỹ Huyện Nam Đàn. \n\n NHÀ ÔNG HOÀNG XUÂN TIỆNG \n\n Phía trước nhà ông Phó Bảng, chếch về phía Đông Nam là nhà ông Hoàng Xuân Tiệng. Ông có ba người con trai tên là Hoàng Xuân Điền, Hoàng Xuân Yên và Hoàng Văn Biền. Gia đình ông làm nông nhưng thuộc loại khá giả trong vùng. \n\n Ngoài ra ông làm thêm nghề rèn. Tại đây thường rèn nông cụ như cày, cuốc, liềm, hái...để giúp bà con trong vùng sản xuất. \n\n Vì vậy nằm phía Tây Nam khu vườn của gia đình còn có một lò rèn mà dân địa phương hay gọi là Lò Rèn Cố Điền. Khi các con của ông Hoàng Xuân Tiệng đã trưởng thành, ông chia vườn nhà mình cho các con ra ở riêng. Theo phong tục, người con cả được ở lại trong nhà để thờ cúng tổ tiên, tiếp quản Lò Rèn phục vụ nhân dân trong làng. \n\n Cre: http://www.khuditichkimlien.gov.vn/",
        "fullArticleEn": "Restoring houses of neighboring households Mr. Nguyen Sinh Sac \n\n After a year of reconstruction, the three houses of three neighbors of Uncle Nguyen Sinh Sac - the father of Uncle Ho in Sen Village, Kim Lien commune, Nam Dan district, Nghe An province have been completed. They are the houses of Mr. Vuong Hoang My, Nguyen Danh Khai, and Hoang Xuan Tieng - the neighbors who lived in the same period as Uncle Nguyen Sinh Sac. \n\n MR. VƯƠNG HOÀNG MỸ \n\n Mr. Vuong Hoang My (1865-1920) was the son of Mr. Vuong Hoang Phu. The Vuong family originally came from Hoang Tru village and established their livelihood in Sen Village around the early 19th century. Many members of the Vuong family were prosperous, such as Mr. Vuong Thuc Mau's family (the father of Bachelor Vuong Thuc Quy - Uncle Ho's teacher in his adolescence). Mr. Vuong Hoang My's family had seven children, including three sons and four daughters. They made a living by farming and also had carpentry skills. \n\n MR. NGUYỄN DANH KHAI \n\n Mr. Nguyen Danh Khai (1841-1903) was the twelfth generation of the Nguyen Danh family in Sen Village's third branch. He was born and raised in a relatively prosperous family. His father, Nguyen Danh Mau, was sent to the Southern Dynasty army when he was young because he learned Chinese and was fluent in Han characters. During his time in the army, he became ill and died in Hanoi, where he was buried, and later his descendants brought him back to his hometown. Although he was orphaned after his father's death and his mother remarried, he received a good education thanks to his grandfather's support. When he got married, he worked hard, was diligent in his job, and also made candy from honey, which made his family relatively wealthy compared to others in the area. Mr. Nguyen Danh Khai had many children, one of whom was the martyr Nguyen Danh Uoc. Martyr Nguyen Danh Uoc (1900-1931) was a revolutionary soldier in the Soviet Nghe Tinh movement who was captured and brutally tortured to death by the French. Currently, his grave is located in the cemetery for martyrs in Nam Dan district. \n\n MR. HOÀNG XUÂN TIỆNG \n\n In front of Mr. Pho Bang's house, slanting to the southeast is Mr. Hoang Xuan Tieng's house. He had three sons named Hoang Xuan Dien, Hoang Xuan Yen, and Hoang Van Bien. His family was engaged in farming but was relatively prosperous in the area. In addition, he also worked as a blacksmith. Here, he often forged farming tools such as plows, hoes, sickles, etc. to help people in the area produce crops. Therefore, in the family's garden, which is located in the southwest, there was also a blacksmith's forge that locals often called Co Dien Forge. When Mr. Hoang Xuan Tieng's children grew up, he divided his garden for them to live separately. According to tradition, the eldest child stayed in the house to worship the ancestors and inherit the Co Dien Forge to serve the people in the village. \n\n Cre: http://www.khuditichkimlien.gov.vn/",
        "audioGuideNamViUrl": null
      },
      {
        "code": "KL_26",
        "order": 12,
        "zoneId": "KL-ZONE-1B",
        "name": "Di tích Hộ láng giềng cụ Hoàng Xuân Tiềng",
        "zoneName": "Cụm Làng Sen",
        "type": "Di tích nhà láng giềng phục dựng (neighbor_house)",
        "categoryCode": "heritage_house",
        "addressDetail": "Xóm Sen 2, xã Kim Liên, tỉnh Nghệ An",
        "commune": "Xã Kim Liên",
        "district": "Huyện Nam Đàn",
        "province": "Tỉnh Nghệ An",
        "lat": 18.676039,
        "lng": 105.554675,
        "plusCode": "MHG3+CV Nam Đàn",
        "accuracyM": 5,
        "verificationStatus": "starglobal3d_gps_verified",
        "visitDurationMin": 12,
        "openingHoursSummer": "07:00-11:30, 13:30-17:00",
        "openingHoursWinter": "07:30-12:00, 13:30-17:00",
        "entranceFee": "Miễn phí",
        "isFree": true,
        "officialUrl": "https://khuditichkimlien.com.vn/so-do-tham-quan/",
        "rulesUrl": null,
        "audioGuideUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audio/thuyet_minh_kim_lien/hoang_my_danh_khai_xuan_tieng.mp3",
        "audioGuideEnUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2024-05-16/scene_ho-lang-gieng-nguyen-danh-khai-view_(1)_Nu_en.mp3",
        "thumbnailUrl": "https://s3.hcm-1.cloud.cmctelecom.vn/starglobal-3d/smart-heritage-3d/kdt-kim-lien/upload/panos/ho-lang-gienh-hoang-xuan-tien-view_(2).tiles/thumb.jpg",
        "scene360": "scene_ho-lang-gienh-hoang-xuan-tien-view_(2)",
        "vr360Url": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_ho-lang-gienh-hoang-xuan-tien-view_(2)",
        "models3d": [
          {
            "uuid": "model_664703799bbb0",
            "parentScene": "scene_ho-lang-gienh-hoang-xuan-tien-view_(9)",
            "type": "model",
            "itemId": "model-645a1703626530d29a3e6ef3",
            "nameVn": "Sảo",
            "nameEn": "Sao",
            "embedUrl": "https://sanpham.starglobal3d.vn/managements/user/assets/Load-Model-3D/php/load_model.php?id=212334&model_id=model-645a1703626530d29a3e6ef3&lang=vn&css=museum",
            "sceneUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_ho-lang-gienh-hoang-xuan-tien-view_(9)"
          }
        ],
        "color": "#15803d",
        "icon": "fa-house-user",
        "description": "Ngôi nhà hộ láng giềng cụ Hoàng Xuân Tiềng nằm gần Lò rèn Cố Điền và lối vào nhà cụ Phó bảng Nguyễn Sinh Sắc, bảo tồn kiến trúc nhà tranh vườn quê xứ Nghệ.",
        "artifacts": "Tọa độ StarGlobal 3D: 18.676039, 105.554675 | Scene: scene_ho-lang-gienh-hoang-xuan-tien-view_(2) (10 góc nhìn 360°) + Hiện vật 3D: Sảo tre.",
        "infoGroupUuid": "sg3d_187576630",
        "infoGroupTitleVn": "Các hộ láng giềng của Bác ở Làng Sen",
        "infoGroupTitleEn": "Uncle Ho's neighbors in Sen Village",
        "fullArticleVn": "PHỤC DỰNG CÁC HỘ LÁNG GIỀNG \n\n Sau một năm khởi công phục dựng, 3 ngôi nhà của ba hộ láng giềng Cụ Nguyễn Sinh Sắc - thân phụ của Bác Hồ tại Làng Sen, xã Kim Liên, huyện Nam Đàn, tỉnh Nghệ An đã hoàn thành. \n\n Đó là nhà của ba cụ Vương Hoàng Mỹ, Nguyễn Danh Khai và Hoàng Xuân Tiệng - những người hàng xóm, láng giềng cùng thời với Cụ Nguyễn Sinh Sắc. \n\n NHÀ ÔNG VƯƠNG HOÀNG MỸ \n\n Ông Vương Hoàng Mỹ (1865-1920) là con trai của Ông Vương Hoàng Phú. Dòng họ Vương vốn từ làng Hoàng Trù lên lập nghiệp ở Làng Sen vào khoảng đầu thế kỷ XIX. Trong dòng họ có nhiều người đỗ đạt, khá giả như gia đình ông Vương Thúc Mậu (Thân sinh Cử nhân Vương Thúc Quý- Thầy dạy học của Chủ tịch Hồ Chí Minh thời niên thiếu). Gia đình ông có 7 người con 3 trai và 4 gái. Họ sinh sống bằng nghề làm ruộng và có thêm nghề thợ mộc. \n\n NHÀ ÔNG NGUYỄN DANH KHAI \n\n Ông Nguyễn Danh Khai (1841-1903) thuộc đời thứ 12 chi 3 dòng họ Nguyễn Danh tại Làng Sen. Ông sinh ra và lớn lên trong một gia đình tương đối khá giả. Cha là Nguyễn Danh Mậu, lúc nhỏ ông Mậu được học hành và thông thạo chữ Hán nên phải đi lính Nam Triều. Trong thời gian ở lính, ông bị bệnh và mất tại Hà Nội, được an táng tại đó, sau này con cháu đưa về quê. Tuy mồ côi Cha, mẹ đi lấy chồng nhưng nhờ ông nội nên ông Nguyễn Danh Khai được học hành tử tế. Khi lập gia đình, với đức tính chịu khó, cần cù ngoài công việc đồng áng ông còn làm thêm nghề kẹo che lấy mật nên kinh tế tương đối khá giả so với nhân dân trong vùng. Ông Nguyễn Danh Khai có nhiều con, trong đó có một người con là liệt sĩ Nguyễn Danh Ước. Liệt sĩ Nguyễn Danh Ước ( 1900-1931) là chiến sĩ cách mạng trong phong trào Xô Viết Nghệ Tĩnh bị giặc Pháp bắt và tra tấn dã man cho đến chết. Hiện phần mộ Liệt sĩ Nguyễn Danh Ước an nghỉ tại nghĩa trang liệt sỹ Huyện Nam Đàn. \n\n NHÀ ÔNG HOÀNG XUÂN TIỆNG \n\n Phía trước nhà ông Phó Bảng, chếch về phía Đông Nam là nhà ông Hoàng Xuân Tiệng. Ông có ba người con trai tên là Hoàng Xuân Điền, Hoàng Xuân Yên và Hoàng Văn Biền. Gia đình ông làm nông nhưng thuộc loại khá giả trong vùng. \n\n Ngoài ra ông làm thêm nghề rèn. Tại đây thường rèn nông cụ như cày, cuốc, liềm, hái...để giúp bà con trong vùng sản xuất. \n\n Vì vậy nằm phía Tây Nam khu vườn của gia đình còn có một lò rèn mà dân địa phương hay gọi là Lò Rèn Cố Điền. Khi các con của ông Hoàng Xuân Tiệng đã trưởng thành, ông chia vườn nhà mình cho các con ra ở riêng. Theo phong tục, người con cả được ở lại trong nhà để thờ cúng tổ tiên, tiếp quản Lò Rèn phục vụ nhân dân trong làng. \n\n Cre: http://www.khuditichkimlien.gov.vn/",
        "fullArticleEn": "Restoring houses of neighboring households Mr. Nguyen Sinh Sac \n\n After a year of reconstruction, the three houses of three neighbors of Uncle Nguyen Sinh Sac - the father of Uncle Ho in Sen Village, Kim Lien commune, Nam Dan district, Nghe An province have been completed. They are the houses of Mr. Vuong Hoang My, Nguyen Danh Khai, and Hoang Xuan Tieng - the neighbors who lived in the same period as Uncle Nguyen Sinh Sac. \n\n MR. VƯƠNG HOÀNG MỸ \n\n Mr. Vuong Hoang My (1865-1920) was the son of Mr. Vuong Hoang Phu. The Vuong family originally came from Hoang Tru village and established their livelihood in Sen Village around the early 19th century. Many members of the Vuong family were prosperous, such as Mr. Vuong Thuc Mau's family (the father of Bachelor Vuong Thuc Quy - Uncle Ho's teacher in his adolescence). Mr. Vuong Hoang My's family had seven children, including three sons and four daughters. They made a living by farming and also had carpentry skills. \n\n MR. NGUYỄN DANH KHAI \n\n Mr. Nguyen Danh Khai (1841-1903) was the twelfth generation of the Nguyen Danh family in Sen Village's third branch. He was born and raised in a relatively prosperous family. His father, Nguyen Danh Mau, was sent to the Southern Dynasty army when he was young because he learned Chinese and was fluent in Han characters. During his time in the army, he became ill and died in Hanoi, where he was buried, and later his descendants brought him back to his hometown. Although he was orphaned after his father's death and his mother remarried, he received a good education thanks to his grandfather's support. When he got married, he worked hard, was diligent in his job, and also made candy from honey, which made his family relatively wealthy compared to others in the area. Mr. Nguyen Danh Khai had many children, one of whom was the martyr Nguyen Danh Uoc. Martyr Nguyen Danh Uoc (1900-1931) was a revolutionary soldier in the Soviet Nghe Tinh movement who was captured and brutally tortured to death by the French. Currently, his grave is located in the cemetery for martyrs in Nam Dan district. \n\n MR. HOÀNG XUÂN TIỆNG \n\n In front of Mr. Pho Bang's house, slanting to the southeast is Mr. Hoang Xuan Tieng's house. He had three sons named Hoang Xuan Dien, Hoang Xuan Yen, and Hoang Van Bien. His family was engaged in farming but was relatively prosperous in the area. In addition, he also worked as a blacksmith. Here, he often forged farming tools such as plows, hoes, sickles, etc. to help people in the area produce crops. Therefore, in the family's garden, which is located in the southwest, there was also a blacksmith's forge that locals often called Co Dien Forge. When Mr. Hoang Xuan Tieng's children grew up, he divided his garden for them to live separately. According to tradition, the eldest child stayed in the house to worship the ancestors and inherit the Co Dien Forge to serve the people in the village. \n\n Cre: http://www.khuditichkimlien.gov.vn/",
        "audioGuideNamViUrl": null
      },
      {
        "code": "KL_05",
        "order": 13,
        "zoneId": "KL-ZONE-1B",
        "name": "Di tích Lò rèn Cố Điền",
        "zoneName": "Cụm Làng Sen",
        "type": "Di tích lịch sử (historical_site)",
        "categoryCode": "historical_site",
        "addressDetail": "Xóm Sen 2, xã Kim Liên, tỉnh Nghệ An",
        "commune": "Xã Kim Liên",
        "district": "Huyện Nam Đàn",
        "province": "Tỉnh Nghệ An",
        "lat": 18.675788,
        "lng": 105.554956,
        "plusCode": "MHG3+8X Nam Đàn",
        "accuracyM": 5,
        "verificationStatus": "starglobal3d_gps_verified",
        "visitDurationMin": 20,
        "openingHoursSummer": "07:00-11:30, 13:30-17:00",
        "openingHoursWinter": "07:30-12:00, 13:30-17:00",
        "entranceFee": "Miễn phí",
        "isFree": true,
        "officialUrl": "https://khuditichkimlien.com.vn/gioi-thieu-ve-khu-di-tich-kim-lien/",
        "rulesUrl": null,
        "audioGuideUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audio/thuyet_minh_kim_lien/lo_ren_co_dien.mp3",
        "audioGuideEnUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2023-05-08/scene_lo-ren-co-dien_(1)_en.mp3",
        "thumbnailUrl": "https://s3.hcm-1.cloud.cmctelecom.vn/starglobal-3d/smart-heritage-3d/kdt-kim-lien/upload/panos/lo-ren-co-dien_(1).tiles/thumb.jpg",
        "scene360": "scene_lo-ren-co-dien_(1)",
        "vr360Url": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_lo-ren-co-dien_(1)",
        "color": "#c2410c",
        "icon": "fa-fire-burner",
        "description": "Di tích lò rèn thủ công do ông Hoàng Xuân Luyến (Cố Điền) dựng khoảng năm 1876; nơi cậu bé Nguyễn Sinh Cung thường ghé chơi, giúp thụt bễ và lắng nghe chuyện thời cuộc cùng nỗi vất vả của người lao động.",
        "artifacts": "Tọa độ StarGlobal 3D: 18.675788, 105.554956 | Scene: scene_lo-ren-co-dien_(1) (10 góc nhìn 360°) | Có thuyết minh âm thanh.",
        "infoGroupUuid": "sg3d_1520812195",
        "infoGroupTitleVn": "Lò ren Cố Điền",
        "infoGroupTitleEn": "Co Dien forge",
        "fullArticleVn": "LÒ RÈN CỐ ĐIỀN \n\n Di tích Lò rèn Cố Điền, cũng như cái giếng Cốc,“Lò rèn này do ông Hoàng Xuân Luyến (tên thường gọi là Cố Điền) dựng cuối thế kỷ XIX \n\n Lò rèn Cố Điền được khởi dựng từ đời ông Hoàng Văn Luyến vào khoảng năm 1876. Trong thời gian sống ở Làng Sen từ năm 11 tuổi đến năm 16 tuổi, cậu Nguyễn Sinh Cung thường ra đây chơi, tìm hiểu. Người rất quý mến cụ Cố Điền và ngược lại, cụ Cố Điền rất thương yêu cậu. Tại đây, cậu hay giúp đỡ Cố Điền thụt bễ, đập đe và những việc khác. Nguyễn Sinh Cung thường lắng nghe một cách chăm chú những chuyện bàn luận của khách hàng với cụ Cố Điền, thường đặt ra nhiều câu hỏi cho mọi người, bàn tán, trao đổi nhiều chuyện về vận mệnh đất nước và nhân dân. \n\n Những kỉ niệm sâu sắc thời niên thiếu tại Lò rèn Cố Điền đã để lại dấu ấn đậm nét trong ký ức Chủ tịch Hồ Chí Minh. Vì vậy, sau 50 năm xa cách quê hương, ngày 16/6/1957, trở về thăm quê lần đầu, khi đi từ nhà mình ra ngõ, Người chỉ tay về phía trước hỏi bà con đi bên cạnh: “Trong này có Lò rèn cụ Cố Điền, mấy lâu nay còn tiếp tục rèn nữa không?”. \n\n Cre: https://www.bqllang.gov.vn",
        "fullArticleEn": "CỐ ĐIỀN FORGE \n\n Co Dien Forge relic, as well as Coc well, “This forge was built by Mr. Hoang Xuan Luyen (common name Co Dien) at the end of the 19th century. \n\n The Co Dien Forge was founded by Mr. Hoang Van Luyen around 1876. During his time living in Sen Village from the age of 11 to 16, Nguyen Sinh Cung often came here to play and learn. He had a great affection for Mr. Co Dien, and vice versa, as Mr. Co Dien loved him very much. Here, Nguyen Sinh Cung often helped Mr. Co Dien with the bellows, hammering and other tasks. He listened attentively to customers' discussions with Mr. Co Dien, often asking many questions, discussing and exchanging many stories about the destiny of the country and the people. \n\n The deep memories of his youth at the Co Dien Forge left a strong impression in President Ho Chi Minh's memory. Therefore, after 50 years of being away from his homeland, on June 16, 1957, when he returned to visit his hometown for the first time, he pointed forward and asked the people next to him, \"Is the Co Dien Forge still operating in there?\" \n\n Cre: https://www.bqllang.gov.vn",
        "audioGuideNamViUrl": null
      },
      {
        "code": "KL_03",
        "order": 14,
        "zoneId": "KL-ZONE-1B",
        "name": "Di tích Nhà cụ Phó bảng Nguyễn Sinh Sắc (Nhà Bác Hồ tại Làng Sen)",
        "zoneName": "Cụm Làng Sen",
        "type": "Di tích nhà gốc trung tâm (heritage_house)",
        "categoryCode": "heritage_house",
        "addressDetail": "Xóm Sen 2, xã Kim Liên, tỉnh Nghệ An",
        "commune": "Xã Kim Liên",
        "district": "Huyện Nam Đàn",
        "province": "Tỉnh Nghệ An",
        "lat": 18.67612235321699,
        "lng": 105.55401472640733,
        "plusCode": "MHG3+CH Nam Đàn",
        "accuracyM": 3,
        "verificationStatus": "user_and_starglobal3d_verified",
        "visitDurationMin": 35,
        "openingHoursSummer": "07:00-11:30, 13:30-17:00",
        "openingHoursWinter": "07:30-12:00, 13:30-17:00",
        "entranceFee": "Miễn phí",
        "isFree": true,
        "officialUrl": "https://khuditichkimlien.com.vn/tai-lieu/hien-vat/",
        "rulesUrl": null,
        "audioGuideUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audio/thuyet_minh_kim_lien/nha_go_nha_ruong_nha_khach_nguyen_sinh_sac.mp3",
        "audioGuideEnUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2023-05-08/scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(1)_en.mp3",
        "thumbnailUrl": "https://s3.hcm-1.cloud.cmctelecom.vn/starglobal-3d/smart-heritage-3d/kdt-kim-lien/upload/panos/nha-cu-pho-bang-nguyen-sinh-sac-view_(6).tiles/thumb.jpg",
        "scene360": "scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(6)",
        "vr360Url": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(6)",
        "extraScenes360": [
          {
            "title": "Flycam Nhà cụ Phó bảng Nguyễn Sinh Sắc",
            "scene": "scene_06_nha_cu_pho_bang_Nguyen_Sinh_Sac_va_cu_Vuong_Thuc_Quy",
            "url": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_06_nha_cu_pho_bang_Nguyen_Sinh_Sac_va_cu_Vuong_Thuc_Quy"
          },
          {
            "title": "Sân vườn & Mặt tiền Nhà 5 gian",
            "scene": "scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(6)",
            "url": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(6)"
          },
          {
            "title": "Gian thờ & Bàn tiếp khách bên trong",
            "scene": "scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(8)",
            "url": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(8)"
          },
          {
            "title": "Gian nghỉ bà Nguyễn Thị Thanh",
            "scene": "scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(7)",
            "url": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(7)"
          },
          {
            "title": "Gian trong & Hoành phi câu đối",
            "scene": "scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(10)",
            "url": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(10)"
          }
        ],
        "models3d": [
          {
            "uuid": "model_6645d99189f1f",
            "parentScene": "scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(7)",
            "type": "model",
            "itemId": "model-645931b7626530919eb17509",
            "nameVn": "Giường bà Nguyễn Thị Thanh",
            "nameEn": "Nguyen Thi Thanh wooden bed",
            "embedUrl": "https://sanpham.starglobal3d.vn/managements/user/assets/Load-Model-3D/php/load_model.php?id=212334&model_id=model-645931b7626530919eb17509&lang=vn&css=museum",
            "sceneUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(7)"
          },
          {
            "uuid": "model_6647064418907",
            "parentScene": "scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(8)",
            "type": "model",
            "itemId": "model-6459f1796265301480fc2a07",
            "nameVn": "Mủng",
            "nameEn": "Old Basket",
            "embedUrl": "https://sanpham.starglobal3d.vn/managements/user/assets/Load-Model-3D/php/load_model.php?id=212334&model_id=model-6459f1796265301480fc2a07&lang=vn&css=museum",
            "sceneUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(8)"
          },
          {
            "uuid": "model_664706d4aefbe",
            "parentScene": "scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(8)",
            "type": "model",
            "itemId": "model-6459325d62653090ec8b5401",
            "nameVn": "Nồi đồng",
            "nameEn": "Copper Pot",
            "embedUrl": "https://sanpham.starglobal3d.vn/managements/user/assets/Load-Model-3D/php/load_model.php?id=212334&model_id=model-6459325d62653090ec8b5401&lang=vn&css=museum",
            "sceneUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(8)"
          },
          {
            "uuid": "model_66470a2b358e0",
            "parentScene": "scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(8)",
            "type": "model",
            "itemId": "model-6458ca95626530f8566a7fa9",
            "nameVn": "Lư đồng",
            "nameEn": "Copper Pot",
            "embedUrl": "https://sanpham.starglobal3d.vn/managements/user/assets/Load-Model-3D/php/load_model.php?id=212334&model_id=model-6458ca95626530f8566a7fa9&lang=vn&css=museum",
            "sceneUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(8)"
          },
          {
            "uuid": "model_66470a6ec6e62",
            "parentScene": "scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(9)",
            "type": "model",
            "itemId": "model-6459f1796265301480fc2a07",
            "nameVn": "Mủng",
            "nameEn": "Old Basket",
            "embedUrl": "https://sanpham.starglobal3d.vn/managements/user/assets/Load-Model-3D/php/load_model.php?id=212334&model_id=model-6459f1796265301480fc2a07&lang=vn&css=museum",
            "sceneUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(9)"
          },
          {
            "uuid": "model_66470aa783438",
            "parentScene": "scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(9)",
            "type": "model",
            "itemId": "model-6458ca95626530f8566a7fa9",
            "nameVn": "Lư đồng",
            "nameEn": "Copper Pot",
            "embedUrl": "https://sanpham.starglobal3d.vn/managements/user/assets/Load-Model-3D/php/load_model.php?id=212334&model_id=model-6458ca95626530f8566a7fa9&lang=vn&css=museum",
            "sceneUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(9)"
          },
          {
            "uuid": "model_66470b851963b",
            "parentScene": "scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(10)",
            "type": "model",
            "itemId": "model-645931b7626530919eb17509",
            "nameVn": "Hiện vật 3D",
            "nameEn": "",
            "embedUrl": "https://sanpham.starglobal3d.vn/managements/user/assets/Load-Model-3D/php/load_model.php?id=212334&model_id=model-645931b7626530919eb17509&lang=vn&css=museum",
            "sceneUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(10)"
          },
          {
            "uuid": "model_66470c090091c",
            "parentScene": "scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(10)",
            "type": "model",
            "itemId": "model-6458ca10626530f456f910b3",
            "nameVn": "Mâm gỗ",
            "nameEn": "Wooden tray",
            "embedUrl": "https://sanpham.starglobal3d.vn/managements/user/assets/Load-Model-3D/php/load_model.php?id=212334&model_id=model-6458ca10626530f456f910b3&lang=vn&css=museum",
            "sceneUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(10)"
          },
          {
            "uuid": "model_66470ddaf3ad5",
            "parentScene": "scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(7)",
            "type": "model",
            "itemId": "model-6458ca10626530f456f910b3",
            "nameVn": "Mâm gỗ",
            "nameEn": "Wooden tray",
            "embedUrl": "https://sanpham.starglobal3d.vn/managements/user/assets/Load-Model-3D/php/load_model.php?id=212334&model_id=model-6458ca10626530f456f910b3&lang=vn&css=museum",
            "sceneUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(7)"
          },
          {
            "uuid": "model601a21d8a3b61",
            "parentScene": "scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(10)",
            "type": "writing",
            "itemId": "5f9cd282626530227e506b41",
            "nameVn": "Hoành phi – Câu đối chữ Hán",
            "nameEn": "",
            "embedUrl": "https://sanpham.starglobal3d.vn/managements/user/assets/Load-Model-3D/php/load_writing.php?id=212334&model_id=5f9cd282626530227e506b41&lang=vn&css=museum",
            "sceneUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(10)"
          }
        ],
        "color": "#dc2626",
        "icon": "fa-house-chimney",
        "description": "Ngôi nhà gỗ 5 gian lợp tranh trên mảnh đất 4 sào 14 thước do dân làng Sen dựng mừng cụ Nguyễn Sinh Sắc đỗ Phó bảng năm Tân Sửu (1901); nơi Chủ tịch Hồ Chí Minh gắn bó thời niên thiếu (1901–1906) và hai lần về thăm quê (1957, 1961).",
        "artifacts": "Tọa độ chuẩn: 18.67612235321699, 105.55401472640733 | 11 cảnh 360° + 6 mô hình 3D hiện vật gốc (Giường bà Nguyễn Thị Thanh, Nồi đồng, Lư đồng, Mâm gỗ, Mủng, Hoành phi câu đối).",
        "infoGroupUuid": "sg3d_674474037",
        "infoGroupTitleVn": "Nhà cụ Phó bảng Nguyễn Sinh Sắc",
        "infoGroupTitleEn": "Deputy Chief Nguyen Sinh Sac's house",
        "fullArticleVn": "PHÓ BẢNG NGUYỄN SINH SẮC \n\n Khoa thi Hội Tân Sửu năm (1901), Nguyễn Sinh Sắc đậu Phó bảng dưới triều Nhà Nguyễn, lần đầu tiên làng Sen có người đậu đại khoa, làng đã xuất quỹ công mua một ngôi nhà gỗ 5 gian về dựng trên mảnh đất công của làng rộng 4 sào 14 thước để mừng ông Phó bảng. Khi nhà cửa vườn tược chu tất, nhân dân làng Sen đã xuống làng Hoàng Trù mời ông Phó bảng Nguyễn Sinh Sắc cùng các con là Nguyễn Thị Thanh, Nguyễn Sinh Khiêm và Nguyễn Sinh Cung về sống tại làng Sen. \n\n Sau hơn 50 năm xa cách quê hương, ngày 16-6-1957, Chủ tịch Hồ Chí Minh mới có dịp về thăm, Người về thăm lại ngôi nhà xưa và nói với mọi người rằng: “Đây là ngôi nhà của ông Phó bảng”, khi đi ra sân có người đề xuất với Bác Hồ xin phép được trồng hoa trong vườn cho đẹp Bác nói: “Hoa khoai cũng đẹp” ý Bác muốn nói rằng trồng khoai lang vừa có củ để ăn nhưng cũng có hoa để ngắm. \n\n Cre: http://ngheantourism.com/",
        "fullArticleEn": "THE HOUSE OF THE VICE NGUYEN SINH SAC \n\n In the Tân Sửu examination of 1901, Nguyễn Sinh Sắc passed the provincial exam under the Nguyen Dynasty, and for the first time, the Sen village had a candidate who passed the high-level examination. The village then used its communal fund to purchase a five-compartment wooden house on a piece of land measuring 4 sao 14 thước to celebrate his success. When the house and garden were completed, the villagers of Sen went to the village of Hoang Tru to invite Pho bang Nguyen Sinh Sac and his children, including Nguyen Thi Thanh, Nguyen Sinh Khiem, and Nguyen Sinh Cung to come and live in Sen village. \n\n After more than 50 years of being away from his homeland, on June 16, 1957, President Ho Chi Minh had the opportunity to visit again. He visited the old house and told everyone that \"This is the house of Mr. Pho bang.\" When he walked out to the yard, someone suggested to him to plant flowers in the garden to make it beautiful. President Ho Chi Minh replied, \"The sweet potato flower is also beautiful.\" His point was that planting sweet potato not only provided tubers to eat but also had beautiful flowers to admire. \n\n Cre: http://ngheantourism.com/",
        "audioGuideNamViUrl": null
      },
      {
        "code": "KL_27",
        "order": 15,
        "zoneId": "KL-ZONE-1B",
        "name": "Nhà khách đón Bác về thăm quê (1957 & 1961)",
        "zoneName": "Cụm Làng Sen",
        "type": "Di tích lịch sử lưu niệm (memorial_house)",
        "categoryCode": "heritage_house",
        "addressDetail": "Xóm Sen 2, xã Kim Liên, tỉnh Nghệ An",
        "commune": "Xã Kim Liên",
        "district": "Huyện Nam Đàn",
        "province": "Tỉnh Nghệ An",
        "lat": 18.676514,
        "lng": 105.553976,
        "plusCode": "MHG3+JH Nam Đàn",
        "accuracyM": 5,
        "verificationStatus": "starglobal3d_gps_verified",
        "visitDurationMin": 15,
        "openingHoursSummer": "07:00-11:30, 13:30-17:00",
        "openingHoursWinter": "07:30-12:00, 13:30-17:00",
        "entranceFee": "Miễn phí",
        "isFree": true,
        "officialUrl": "https://khuditichkimlien.com.vn/so-do-tham-quan/",
        "rulesUrl": null,
        "audioGuideUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audio/thuyet_minh_kim_lien/nha_khach_don_bac.MP3",
        "audioGuideEnUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2023-05-08/scene_2_khuon_vien_(1)_en.mp3",
        "thumbnailUrl": "https://s3.hcm-1.cloud.cmctelecom.vn/starglobal-3d/smart-heritage-3d/kdt-kim-lien/upload/panos/nha-khach-don-bac-ve-tham-view__(2).tiles/thumb.jpg",
        "scene360": "scene_nha-khach-don-bac-ve-tham-view__(2)",
        "vr360Url": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_nha-khach-don-bac-ve-tham-view__(2)",
        "extraScenes360": [
          {
            "title": "Khuôn viên Nhà khách đón Bác",
            "scene": "scene_2_khuon_vien_(1)",
            "url": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_2_khuon_vien_(1)"
          },
          {
            "title": "Bên trong Nhà khách đón Bác về thăm",
            "scene": "scene_nha-khach-don-bac-ve-tham-view__(2)",
            "url": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_nha-khach-don-bac-ve-tham-view__(2)"
          }
        ],
        "color": "#be123c",
        "icon": "fa-house-medical-flag",
        "description": "Ngôi nhà nằm ngay phía Bắc vườn nhà cụ Phó bảng Nguyễn Sinh Sắc, nơi đón tiếp Chủ tịch Hồ Chí Minh nghỉ chân và làm việc cùng cán bộ, bà con quê nhà trong dịp Người về thăm quê ngày 16/6/1957 và 09/12/1961.",
        "artifacts": "Tọa độ StarGlobal 3D: 18.676514, 105.553976 | Scene: scene_nha-khach-don-bac-ve-tham-view__(2) (7 góc nhìn 360°) | Có thuyết minh âm thanh.",
        "infoGroupUuid": "sg3d_371969291",
        "infoGroupTitleVn": "Nhà khách đón Bác về thăm",
        "infoGroupTitleEn": "The guest house welcomed Uncle Ho to visit",
        "fullArticleVn": "BÁC VỀ THĂM QUÊ NHÀ \n\n Ngày 16 tháng 6 năm 1957, sau hơn 50 năm bôn ba tìm đường cứu nước, Chủ tịch Hồ Chí Minh mới có dịp trở về thăm quê, thăm nhà. Ngày về thăm nhà Người nhớ rất nhiều kỷ niệm tại quê hương, Người nói: Trước cổng nhà có cây ổi đào quả sai và ngọt, trước sân có cây bưởi, đầu hồi nhà ngang có cây cam và sau nhà có vườn cau đẹp \n\n Ngày đón Chủ tịch Hồ Chí Minh về thăm quê lãnh đạo tỉnh đi cùng xin phép Người trồng hoa trong vườn, Người cười và bảo: \" Bác đồng ý trồng hoa, nhưng hoa khoai lang vẫn đẹp\", ý Người muốn bà con trồng các loại cây hoa màu, có rau và củ để ăn. \n\n Ngày 9 tháng 12 năm 1961, Người về thăm quê lần thứ hai. Không ai có thể ngờ rằng đó là lần cuối cùng Chủ tịch Hồ Chí Minh về thăm quê hương. Ngày Người về thăm thì di tích Làng Sen đó được phục hồi đúng như bây giờ. \n\n Di tích Làng Sen nơi Chủ tịch Hồ Chí Minh gắn bó với gia đình trong khoảng thời gian 5 năm thời niên thiếu, nơi góp phần hình thành tư tưởng yêu nước, thương dân, ý chí giải phóng dân tộc và cũng là nơi còn lưu giữ nhiều kỷ niệm trong hai lần Người về thăm quê ngày 16/6/1957 và 9/12/1961.",
        "fullArticleEn": "UNCLE HO COME HOME \n\n On June 16, 1957, after more than 50 years of wandering to find a way to save the country, President Ho Chi Minh had the opportunity to return to his hometown and home. On the day he returned home, he remembered many memories of his hometown. He said: In front of the house there was a guava tree with sweet and fruitful fruit, in the front yard there was a grapefruit tree, at the gable of the house there was an orange tree and behind the house there was a beautiful areca garden. \n\n On the day President Ho Chi Minh visited his hometown, the provincial leaders went with him to ask for permission to plant flowers in the garden. He smiled and said: \"I agree to plant flowers, but sweet potato flowers are still beautiful\", meaning he wanted people to plant crops, to have vegetables and tubers to eat. \n\n On December 9, 1961, he returned to his hometown for the second time. No one could have guessed that it would be the last time President Ho Chi Minh would visit his hometown. On the day he returned, the Sen Village relic was restored to its present state. \n\n Sen Village relic where President Ho Chi Minh was attached to his family for 5 years during his childhood, the place that contributed to the formation of patriotism, love for the people, the will to liberate the nation and is also the place that still holds many memories of the two times he visited his hometown on June 16, 1957 and December 9, 1961.",
        "audioGuideNamViUrl": null
      },
      {
        "code": "KL_16",
        "order": 16,
        "zoneId": "KL-ZONE-1B",
        "name": "Di tích Nhà cụ Cử nhân Vương Thúc Quý (Thầy học khai tâm của Bác)",
        "zoneName": "Cụm Làng Sen",
        "type": "Di tích nhà gốc (heritage_house)",
        "categoryCode": "heritage_house",
        "addressDetail": "Xóm Sen 4, xã Kim Liên, tỉnh Nghệ An",
        "commune": "Xã Kim Liên",
        "district": "Huyện Nam Đàn",
        "province": "Tỉnh Nghệ An",
        "lat": 18.675581,
        "lng": 105.552833,
        "plusCode": "MHG3+64 Nam Đàn",
        "accuracyM": 5,
        "verificationStatus": "starglobal3d_gps_verified",
        "visitDurationMin": 20,
        "openingHoursSummer": "07:00-11:30, 13:30-17:00",
        "openingHoursWinter": "07:30-12:00, 13:30-17:00",
        "entranceFee": "Miễn phí",
        "isFree": true,
        "officialUrl": "https://khuditichkimlien.com.vn/so-do-tham-quan/",
        "rulesUrl": null,
        "audioGuideUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audio/thuyet_minh_kim_lien/vuong_thuc_quy.mp3",
        "audioGuideEnUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2023-05-08/scene_nha-cu-vuong-thuc-quy-view_(1)_en.mp3",
        "thumbnailUrl": "https://s3.hcm-1.cloud.cmctelecom.vn/starglobal-3d/smart-heritage-3d/kdt-kim-lien/upload/panos/nha-cu-vuong-thuc-quy-view_(1).tiles/thumb.jpg",
        "scene360": "scene_nha-cu-vuong-thuc-quy-view_(1)",
        "vr360Url": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_nha-cu-vuong-thuc-quy-view_(1)",
        "models3d": [
          {
            "uuid": "model_66472bb5b4d9b",
            "parentScene": "scene_nha-cu-vuong-thuc-quy-view_(2)",
            "type": "model",
            "itemId": "model-6459cea662653041ebbe6766",
            "nameVn": "Khay gỗ đựng ấm chén",
            "nameEn": "Teapot and cup Wooden Tray",
            "embedUrl": "https://sanpham.starglobal3d.vn/managements/user/assets/Load-Model-3D/php/load_model.php?id=212334&model_id=model-6459cea662653041ebbe6766&lang=vn&css=museum",
            "sceneUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_nha-cu-vuong-thuc-quy-view_(2)"
          },
          {
            "uuid": "model_66472c692a410",
            "parentScene": "scene_nha-cu-vuong-thuc-quy-view_(3)",
            "type": "model",
            "itemId": "model-64592f2c62653096de569522",
            "nameVn": "Bát Yêu",
            "nameEn": "Porcelain bowl",
            "embedUrl": "https://sanpham.starglobal3d.vn/managements/user/assets/Load-Model-3D/php/load_model.php?id=212334&model_id=model-64592f2c62653096de569522&lang=vn&css=museum",
            "sceneUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_nha-cu-vuong-thuc-quy-view_(3)"
          }
        ],
        "color": "#b45309",
        "icon": "fa-book-open-reader",
        "description": "Ngôi nhà của thầy Cử nhân Vương Thúc Quý nằm cách nhà cụ Phó bảng Nguyễn Sinh Sắc khoảng 140m về phía Tây trên mảnh vườn 1.775m²; nơi người thầy yêu nước trong \"Tứ hổ Nam Đàn\" dạy chữ Hán và hun đúc chí lớn cho cậu bé Nguyễn Sinh Cung.",
        "artifacts": "Tọa độ StarGlobal 3D: 18.675581, 105.552833 | 5 cảnh 360° + 2 mô hình 3D hiện vật (Khay gỗ đựng ấm chén, Bát Yêu).",
        "infoGroupUuid": "sg3d_1230684686",
        "infoGroupTitleVn": "Nhà cụ Vương Thúc Quý",
        "infoGroupTitleEn": "Mr. Vuong Thuc Quy's house",
        "fullArticleVn": "NHÀ CỬ NHÂN VƯƠNG THÚC QUÝ \n\n Ngôi nhà thầy Cử nhân Vương Thúc Quý cách Di tích cụ phó Bảng Nguyễn Sinh Sắc khoảng 200m về phía Tây, nằm trong mảnh vườn rộng 3 sào 9 thước Trung bộ tương đương 1.775m2 thuộc xóm Sen 4, xã Kim Liên, huyện Nam Đàn, tỉnh Nghệ An gồm có 2 ngôi nhà, ngôi nhà trên làm nơi thờ tự, dạy học, tiếp khách; ngôi nhà ngang là nơi sinh hoạt thường ngày của cả gia đình. \n\n Thầy Cử nhân Vương Thúc Quý sinh năm Nhâm Tuất (1862) là con trai của Tú tài Vương Thúc Mậu, Lãnh tụ Chung nghĩa binh chống Pháp tại Kim Liên và đã hy sinh anh dũng vào năm 1896. Vương Thúc Quý đậu cử nhân ở Trường Nghệ, Khoa Tân Mão (1981), ông là một trong “Tứ hổ Nam Đàn”, ông là người tài hoa, thông minh, mẫn tiệp, giàu lòng yêu nước và đầy nghĩa khí, ông lập ra ngôi nhà này là để thờ cha mình là Lãnh tụ Chung nghĩa binh Vương Thúc Mậu, ngoài ra còn là nơi diễn ra nhiều cuộc mật đàm quan trọng của các chí sĩ yêu nước nổi tiếng đương thời như Phan Bội Châu, Đặng Thái Thân, Nguyễn Sinh Sắc... nơi đây là lớp học để ông dạy chữ cho con em trong vùng, đặc biệt vào khoảng tháng 7 năm 1901, Nguyễn Sinh Cung (tên của Chủ tịch Hồ Chí Minh thời niên thiếu) và cùng anh trai là Nguyễn Sinh Khiêm được Phó bảng Nguyễn Sinh Sắc gửi sang đây để học chữ thánh hiền. Vốn là người thông minh, ham học, ham hiểu biết và có chí tiến thủ, sau nhiều lần thử tài, thầy Cử nhân Vương Thúc Quý đã phát hiện ra năng lực, ý chí hơn người và hết sức tin yêu và quan tâm đặc biệt, gửi gắm nhiều kỳ vọng lớn lao của mình đối với học trò Nguyễn Sinh Cung. Ngôi nhà học đường này cùng người thầy đáng kính Vương Thúc Quý là môi trường tư tưởng, văn hoá tốt đẹp góp phần ươm trồng tài năng, nghị lực của Nguyễn Sinh Cung. Trong hai lần về thăm quê Chủ tịch Hồ Chí Minh đều hỏi thăm gia đình Cử nhân Vương Thúc Quý. Người nói: “Thầy cử Vương là thầy học của Bác thời niên thiếu”. \n\n Năm 1990, nhà thầy Cử nhân Vương Thúc Quý được xếp hạng là Di tích lịch sử - văn hoá Quốc gia. \n\n Cre: https://www.bqllang.gov.vn",
        "fullArticleEn": "HOUSE OF BACHELOR VUONG THUC QUY \n\n Bachelor Vương Thúc Quý's house is located about 200m west of the Nguyen Sinh Sac Memorial in a garden measuring 1,775m2 or 3.9 acres in Sen 4 hamlet, Kim Lien commune, Nam Dan district, Nghe An province. The property includes two houses: the one in the front serves as a place of worship, teaching, and entertaining guests, while the wider one in the back is where the family resides. \n\n Vương Thúc Quý, born in the year of Nhâm Tuất (1862), was the son of Vương Thúc Mậu, a notable figure in the Kim Lien resistance against the French who sacrificed himself in 1896. Vương Thúc Quý passed his bachelor's degree examination at the Nghệ An School in the Tân Mão Department in 1981. He was one of the \"Four Tigers of Nam Dan,\" known for his talent, intelligence, adaptability, patriotism, and integrity. He built this house to worship his father, the Kim Lien resistance leader Vương Thúc Mậu, and to host important secret meetings with famous patriots of the time such as Phan Bội Châu, Đặng Thái Thân, and Nguyen Sinh Sac. This is also where he taught local children to read and write, including Nguyen Sinh Cung (later known as President Ho Chi Minh) and his older brother, Nguyen Sinh Khiêm, who came here to learn classical Chinese characters from Nguyen Sinh Sac in July 1901. \n\n Thanks to Vương Thúc Quý's exceptional teaching abilities and his unwavering faith in his student, Nguyen Sinh Cung's intellectual capacity and determination were nurtured, making the house a conducive environment for learning and shaping his character. President Ho Chi Minh visited the house twice during his trips back to his hometown, showing great respect for Vương Thúc Quý and saying, \"Bachelor Vương was my teacher when I was a teenager.\" \n\n In 1990, Bachelor Vương Thúc Quý's house was recognized as a National Historic and Cultural Site.Vương Thúc Quý, born in the year of Nhâm Tuất (1862), was the son of Vương Thúc Mậu, a notable figure in the Kim Lien resistance against the French who sacrificed himself in 1896. Vương Thúc Quý passed his bachelor's degree examination at the Nghệ An School in the Tân Mão Department in 1981. He was one of the \"Four Tigers of Nam Dan,\" known for his talent, intelligence, adaptability, patriotism, and integrity. He built this house to worship his father, the Kim Lien resistance leader Vương Thúc Mậu, and to host important secret meetings with famous patriots of the time such as Phan Bội Châu, Đặng Thái Thân, and Nguyen Sinh Sac. This is also where he taught local children to read and write, including Nguyen Sinh Cung (later known as President Ho Chi Minh) and his older brother, Nguyen Sinh Khiêm, who came here to learn classical Chinese characters from Nguyen Sinh Sac in July 1901. \n\n Thanks to Vương Thúc Quý's exceptional teaching abilities and his unwavering faith in his student, Nguyen Sinh Cung's intellectual capacity and determination were nurtured, making the house a conducive environment for learning and shaping his character. President Ho Chi Minh visited the house twice during his trips back to his hometown, showing great respect for Vương Thúc Quý and saying, \"Bachelor Vương was my teacher when I was a teenager.\" \n\n In 1990, Bachelor Vương Thúc Quý's house was recognized as a National Historic and Cultural Site. \n\n Cre: https://www.bqllang.gov.vn",
        "audioGuideNamViUrl": null
      },
      {
        "code": "KL_14",
        "order": 17,
        "zoneId": "KL-ZONE-1A",
        "name": "Di tích Nhà cụ Nguyễn Sinh Nhậm (Ông nội Chủ tịch Hồ Chí Minh)",
        "zoneName": "Cụm Làng Sen",
        "type": "Di tích nhà gốc (heritage_house)",
        "categoryCode": "heritage_house",
        "addressDetail": "Xóm Sen 3 (xóm Phú Đầm), xã Kim Liên, tỉnh Nghệ An",
        "commune": "Xã Kim Liên",
        "district": "Huyện Nam Đàn",
        "province": "Tỉnh Nghệ An",
        "lat": 18.676134,
        "lng": 105.555807,
        "plusCode": "MHG4+F8 Nam Đàn",
        "accuracyM": 5,
        "verificationStatus": "starglobal3d_gps_verified",
        "visitDurationMin": 15,
        "openingHoursSummer": "07:00-11:30, 13:30-17:00",
        "openingHoursWinter": "07:30-12:00, 13:30-17:00",
        "entranceFee": "Miễn phí",
        "isFree": true,
        "officialUrl": "https://khuditichkimlien.com.vn/so-do-tham-quan/",
        "rulesUrl": null,
        "audioGuideUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audio/thuyet_minh_kim_lien/nguyen_sinh_nham.mp3",
        "audioGuideEnUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2023-05-09/scene_nha-cu-nguyen-sinh-nham-view__(1)_en.mp3",
        "thumbnailUrl": "https://s3.hcm-1.cloud.cmctelecom.vn/starglobal-3d/smart-heritage-3d/kdt-kim-lien/gd2/panos/3_nha_ba_gian_(5).tiles/thumb.jpg",
        "scene360": "scene_nha-cu-nguyen-sinh-nham-view__(5)",
        "vr360Url": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_nha-cu-nguyen-sinh-nham-view__(5)",
        "extraScenes360": [
          {
            "title": "Flycam Khu vực Nhà cụ Nguyễn Sinh Nhậm",
            "scene": "scene_07_nha_cu_Nguyen_Sinh_Nham",
            "url": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_07_nha_cu_Nguyen_Sinh_Nham"
          },
          {
            "title": "Sân vườn & Mặt tiền Nhà 3 gian",
            "scene": "scene_nha-cu-nguyen-sinh-nham-view__(5)",
            "url": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_nha-cu-nguyen-sinh-nham-view__(5)"
          },
          {
            "title": "Không gian bên trong Nhà cụ Nguyễn Sinh Nhậm",
            "scene": "scene_nha-cu-nguyen-sinh-nham-view__(4)",
            "url": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_nha-cu-nguyen-sinh-nham-view__(4)"
          }
        ],
        "models3d": [
          {
            "uuid": "model_6647049d5e315",
            "parentScene": "scene_nha-cu-nguyen-sinh-nham-view__(4)",
            "type": "model",
            "itemId": "model-6459f1796265301480fc2a07",
            "nameVn": "Mủng",
            "nameEn": "Old Basket",
            "embedUrl": "https://sanpham.starglobal3d.vn/managements/user/assets/Load-Model-3D/php/load_model.php?id=212334&model_id=model-6459f1796265301480fc2a07&lang=vn&css=museum",
            "sceneUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_nha-cu-nguyen-sinh-nham-view__(4)"
          },
          {
            "uuid": "model_6647056f4e007",
            "parentScene": "scene_nha-cu-nguyen-sinh-nham-view__(4)",
            "type": "model",
            "itemId": "model-6458ca10626530f456f910b3",
            "nameVn": "Mâm gỗ",
            "nameEn": "Wooden tray",
            "embedUrl": "https://sanpham.starglobal3d.vn/managements/user/assets/Load-Model-3D/php/load_model.php?id=212334&model_id=model-6458ca10626530f456f910b3&lang=vn&css=museum",
            "sceneUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_nha-cu-nguyen-sinh-nham-view__(4)"
          },
          {
            "uuid": "model_664705a65561a",
            "parentScene": "scene_nha-cu-nguyen-sinh-nham-view__(4)",
            "type": "model",
            "itemId": "model-64592f7f6265309434535649",
            "nameVn": "Bát trái hồng",
            "nameEn": "Bowl of persimmons ",
            "embedUrl": "https://sanpham.starglobal3d.vn/managements/user/assets/Load-Model-3D/php/load_model.php?id=212334&model_id=model-64592f7f6265309434535649&lang=vn&css=museum",
            "sceneUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_nha-cu-nguyen-sinh-nham-view__(4)"
          },
          {
            "uuid": "model_66470e6c72b95",
            "parentScene": "scene_nha-cu-nguyen-sinh-nham-view__(4)",
            "type": "model",
            "itemId": "model-6459cea662653041ebbe6766",
            "nameVn": "Khay gỗ đựng ấm chén",
            "nameEn": "Teapot and cup Wooden Tray",
            "embedUrl": "https://sanpham.starglobal3d.vn/managements/user/assets/Load-Model-3D/php/load_model.php?id=212334&model_id=model-6459cea662653041ebbe6766&lang=vn&css=museum",
            "sceneUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_nha-cu-nguyen-sinh-nham-view__(4)"
          }
        ],
        "color": "#b91c1c",
        "icon": "fa-house-user",
        "description": "Ngôi nhà của cụ Nguyễn Sinh Nhậm và bà Hà Thị Hy (ông bà nội Chủ tịch Hồ Chí Minh) nằm cách nhà cụ Phó bảng Nguyễn Sinh Sắc khoảng 190m về hướng Đông trong khu vườn 3 sào 5 thước.",
        "artifacts": "Tọa độ StarGlobal 3D: 18.676134, 105.555807 | 6 cảnh 360° + 4 mô hình 3D hiện vật (Mủng, Mâm gỗ, Bát trái hồng, Khay gỗ đựng ấm chén).",
        "infoGroupUuid": "sg3d_1160620086",
        "infoGroupTitleVn": "Nhà cụ Nguyễn Sinh Nhậm",
        "infoGroupTitleEn": "Nguyen Sinh Nham's House",
        "fullArticleVn": "NHÀ CỤ NGUYỄN SINH NHẬM \n\n Ngôi nhà cụ Nguyễn Sinh Nhậm - ông nội của Chủ tịch Hồ Chí Minh thuộc xóm Phủ Đầm, Làng Sen nay gọi là xóm Sen 3, xã Kim Liên, huyện Nam Đàn, tỉnh Nghệ An, cách nhà ông Phó bảng Nguyễn Sinh Sắc khoảng 250m về hướng Đông trong khu vườn rộng 3 sào, 5 thước Trung bộ tương đương 1.765m2 gồm có hai ngôi nhà, ngôi nhà lớn là nơi thờ tự và tiếp khách, ngôi nhà ngang là nơi sinh hoạt thường ngày của gia đình. Cụ Nguyễn Sinh Nhậm thuộc thế hệ thứ 10, là chi họ I của dòng họ Nguyễn Sinh đây là một chi họ có truyền thống học giỏi, yêu nước và thành đạt. \n\n Thời niên thiếu ba người con yêu nước của ông Phó bảng Nguyễn Sinh Sắc là Nguyễn Thị Thanh, Nguyễn Tất Đạt, Nguyễn Tất Thành thường sang đây thắp hương tưởng niệm ông bà nội và cũng chính tại ngôi nhà này anh, chị của Bác thường lấy làm nơi bí mật để làm nơi hoạt động yêu nước. Ngày 23 tháng 8 năm Canh Dần (1950), Nguyễn Sinh Khiêm tức Nguyễn Tất Đạt người anh trai rất mẫu mực và tôn kính của Chủ tịch Hồ Chí Minh đã mất tại đây. Ngôi nhà này đã chứa đựng nhiều giá trị lịch sử. \n\n Năm 1990, ngôi nhà cụ Nguyễn Sinh Nhậm được xếp hạng là Di tích lịch sử - văn hoá Quốc gia. \n\n Cre: https://www.bqllang.gov.vn",
        "fullArticleEn": "HOUSE OF MR. NGUYỄN SINH NHẬM \n\n The house of Mr. Nguyen Sinh Nham - the grandfather of President Ho Chi Minh is located in Phu Dam hamlet, Sen Village, now called Sen 3 hamlet, Kim Lien commune, Nam Dan district, Nghe An province. It is about 250 meters to the east of Mr. Nguyen Sinh Sac's house in a garden of 3 sao, 5 thước (equivalent to 1,765m2) which includes two houses. The large house is for worship and receiving guests, while the horizontal house is for daily activities of the family. Mr. Nguyen Sinh Nham was the 10th generation in the Nguyen Sinh family lineage, which was known for its tradition of education, patriotism, and success. \n\n During his youth, the three patriotic children of Mr. Nguyen Sinh Sac, Nguyen Thi Thanh, Nguyen Tat Dat, and Nguyen Tat Thanh, often came here to burn incense to commemorate their grandparents, and it was also in this house that Uncle Ho's brothers and sisters often came here to burn incense to commemorate their grandparents. used as a secret place for patriotic activities. On August 23, the year of the Tiger (1950), Nguyen Sinh Khiem, also known as Nguyen Tat Dat, the very exemplary and respected brother of President Ho Chi Minh, passed away here. This house has many historical values. \n\n In 1990, the house of Mr. Nguyen Sinh Nham was ranked as a National Historic and Cultural Monument. \n\n Cre: https://www.bqllang.gov.vn",
        "audioGuideNamViUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2023-05-09/scene_nha-cu-nguyen-sinh-nham-view__(1)_Nam_vn.mp3"
      },
      {
        "code": "KL_15",
        "order": 18,
        "zoneId": "KL-ZONE-1B",
        "name": "Di tích Nhà thờ họ Nguyễn Sinh",
        "zoneName": "Cụm Làng Sen",
        "type": "Di tích tâm linh dòng tộc (ancestral_temple)",
        "categoryCode": "temple",
        "addressDetail": "Xóm Sen 2, xã Kim Liên, tỉnh Nghệ An",
        "commune": "Xã Kim Liên",
        "district": "Huyện Nam Đàn",
        "province": "Tỉnh Nghệ An",
        "lat": 18.677254,
        "lng": 105.554569,
        "plusCode": "MHG3+WR Nam Đàn",
        "accuracyM": 5,
        "verificationStatus": "starglobal3d_gps_verified",
        "visitDurationMin": 15,
        "openingHoursSummer": "07:00-11:30, 13:30-17:00",
        "openingHoursWinter": "07:30-12:00, 13:30-17:00",
        "entranceFee": "Miễn phí",
        "isFree": true,
        "officialUrl": "https://khuditichkimlien.com.vn/so-do-tham-quan/",
        "rulesUrl": null,
        "audioGuideUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audio/thuyet_minh_kim_lien/nha_tho_ho_nguyen_sinh.mp3",
        "audioGuideEnUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2023-05-08/scene_nha-tho-ho-nguyen-sinh-view_(1)_en.mp3",
        "thumbnailUrl": "https://s3.hcm-1.cloud.cmctelecom.vn/starglobal-3d/smart-heritage-3d/kdt-kim-lien/upload/panos/nha-tho-ho-nguyen-sinh-view_(3).tiles/thumb.jpg",
        "scene360": "scene_nha-tho-ho-nguyen-sinh-view_(3)",
        "vr360Url": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_nha-tho-ho-nguyen-sinh-view_(3)",
        "color": "#991b1b",
        "icon": "fa-place-of-worship",
        "description": "Nhà thờ tổ tiên dòng họ Nguyễn Sinh ở Cồn Sen (Làng Sen) có lịch sử hơn 400 năm từ thủy tổ Nguyễn Bá Phổ, nơi cụ Nguyễn Sinh Sắc làm lễ vinh quy bái tổ năm 1901 và Bác Hồ về dâng hương năm 1957.",
        "artifacts": "Tọa độ StarGlobal 3D: 18.677254, 105.554569 | Scene: scene_nha-tho-ho-nguyen-sinh-view_(3) (4 góc nhìn 360°) | Có thuyết minh âm thanh.",
        "infoGroupUuid": "sg3d_1993532742",
        "infoGroupTitleVn": "Nhà thờ họ Nguyễn Sinh",
        "infoGroupTitleEn": "Nguyen Sinh family church",
        "fullArticleVn": "NHÀ THỜ HỌ NGUYỄN SINH \n\n Dòng họ Nguyễn Sinh đến sinh cơ lập nghiệp ở Cồn Sen (tên Làng Sen ngày xưa), cách đây trên 400 năm. Thủy tổ dòng họ Nguyễn Sinh ở Làng Sen là cụ Nguyễn Bá Phổ. Mãi đến đời thứ 4, mới đổi tên lót thành Nguyễn Sinh và tên đó tồn tại đến ngày nay. \n\n Họ Nguyễn Sinh là một trong 4 dòng họ lớn ở Kim Liên, trải qua nhiều năm tháng gây dựng, phấn đấu, các thế hệ kế tiếp nhau tô điểm thêm cho uy danh của dòng tộc ngày thêm nổi tiếng. Nghề nghiệp chính của bà con trong họ là làm ruộng, nhưng từ nhiều đời đã có nhiều người đi học và nổi tiếng là hay chữ. \n\n Cre: https://visitnghean.com \n\n Gian giữa bài trí các đồ tế khí, thờ cúng các vị tiên tổ của dòng họ. Gian trái từ khi Chủ tịch Hồ Chí Minh từ trần, bà con đã lập bàn thờ riêng để tưởng nhớ người con vĩ đại nhất của dân tộc và dòng họ. \n\n Nhà thờ quanh năm thơm mùi hương khói. Cứ đến rằm tháng 11 hàng năm, bà con lại tổ chức lễ tế tổ, nhằm ôn lại truyền thống của cha ông, khích lệ sự sáng tạo vươn lên của thế hệ trẻ. Những kỷ niệm về ông Nguyễn Sinh Sắc và Nguyễn Sinh Cung - Hồ Chí Minh luôn được nhắc tới với niềm kính trọng sâu sắc. \n\n Chuyện kể rằng thuở bình sinh, ông Nguyễn Sinh Sắc là người thông minh, chăm chỉ và trọng đạo lý. Cái lẽ \"uống nước nhớ nguồn\" luôn được ông coi trọng và thực hiện. Lớn lên và thành đạt từ quê ngoại nhưng một trong những việc đầu tiên ông làm là đóng góp, tu sửa nhà thờ họ khang trang hơn. Tài đức ấy đã chắp cánh cho ông nhìn xa trông rộng, nối trí để ông khắc tạc vào đôi quyết nhà thờ đôi câu đối, nêu cao niềm tự hào và ý chí mạnh mẽ nhằm giáo dục con cháu trong họ. \n\n \"Hồng Lạc giang san kinh thiên trụ thạch \n\n Liên Hoàng tả hữu bạt địa văn minh\". \n\n Nghĩa là: \n\n \"Núi sông Hồng Lạc như cột đá chống trời \n\n Con cháu Kim Liên quyết xây đắp văn minh\". \n\n Khi đậu Phó bảng (1901) ông được vua Thành Thái ban biển \"Ân tứ ninh gia\" và cờ \"Phó bảng phát khoa\". Ngày vinh quy bái tổ, ông đã trịnh trọng dâng lên các bậc tổ tiên các bằng sắc, chứng tỏ sự thành đạt của mình trên con đường cử nghiệp, làm rạng danh cho họ tộc, quê hương. \n\n Thấm nhuần đạo lý truyền thống và đạo đức của người cha, thời niên thiếu Nguyễn Tất Thành thường theo cha đến đây tưởng niệm tổ tiên, được nghe những lời dạy bảo của các bậc cha, chú, tìm về cội nguồn với những ấn tượng tốt đẹp, những cảm xúc thiêng liêng. \n\n Ngày 16/6/1957, sau khi thăm nhà ông Phó bảng, Chủ tịch Hồ Chí Minh đã vào thăm nhà thờ họ. Người đốt nén hương thơm tưởng nhớ tổ tiên, sau đó ân cần hỏi thăm tình hình mọi mặt của bà con trong họ, động viên mọi người cố gắng tăng gia sản xuất, đoàn kết xây dựng quê hương. \n\n Mùa thu năm 1969, nhân dân cả nước và bạn bè quốc tế đau đớn vĩnh biệt Chủ tịch Hồ Chí Minh. Hòa trong nỗi đau chung của dân tộc, bà con càng xót đau hơn bởi sự ra đi của người con ưu tú nhất trong dòng họ. Bà con đã cử một đoàn đại biểu ra Thủ đô Hà Nội dự lễ tang Người và lập bàn thờ riêng trong nhà thờ để quanh năm hương khói tưởng nhớ Người.",
        "fullArticleEn": "NGUYEN SINH FAMILY CHURCH \n\n The Nguyen Sinh family lineage started their entrepreneurial journey in Con Sen (formerly known as Sen Village) over 400 years ago. The founder of the Nguyen Sinh family lineage in Sen Village was Nguyen Ba Pho. It was only in the fourth generation that the family name was changed to Nguyen Sinh, which has remained until today. \n\n The Nguyen Sinh family lineage is one of the four major lineages in Kim Lien. After many years of hard work and perseverance, each successive generation has contributed to enhancing the reputation of the family lineage, although their main profession is farming, many have also become renowned for their literacy skills since many generations. \n\n Cre: https://visitnghean.com \n\n In the central hall, there are various offerings and ancestral altars of the family lineage. Since President Ho Chi Minh passed away, a separate altar has been set up to commemorate the greatest son of the nation and the family lineage. \n\n The church is always filled with the scent of incense. Every year, on the 11th day of the lunar month, the family lineage members organize a ceremony to honor their ancestors, to keep alive their traditions and to encourage the creativity of the younger generation. Memories of Nguyen Sinh Sac and Nguyen Sinh Cung - Ho Chi Minh are always mentioned with profound respect. \n\n Legend has it that Nguyen Sinh Sac was an intelligent, diligent, and morally upright person. He always valued the concept of \"remembering one's roots\" and contributed to renovating the church to make it more magnificent despite his success and status. This talent enabled him to have a broader vision and to inscribe a couplet on the church altar that raised the sense of pride and strong will of educating his descendants in the family lineage. \n\n \"Hồng Lạc giang san kinh thiên trụ thạch \n\n Liên Hoàng tả hữu bạt địa văn minh\". \n\n Mean: \n\n \"Núi sông Hồng Lạc như cột đá chống trời \n\n Con cháu Kim Liên quyết xây đắp văn minh\". \n\n When Mr. Pho Bang passed the imperial examination in 1901, King Thanh Thai conferred upon him the title \"n tu ninh gia\" and the flag \"Pho bang phat khoa\". On the day of ancestral worship, he solemnly offered his certificates to his ancestors, demonstrating his success in the path of the civil service, and bringing honor to his family and homeland. \n\n Imbued with the traditional morality and ethics of his father, during his youth, Nguyen Tat Thanh often accompanied his father to this place to pay respects to their ancestors, hearing the teachings of the elders, seeking the roots with beautiful impressions and sacred emotions. \n\n On June 16, 1957, after visiting Mr. Pho Bang's house, President Ho Chi Minh went to visit the family's ancestral temple. He burned incense to remember the ancestors, then kindly inquired about the situation of the family and encouraged everyone to increase production and unite to build their homeland. \n\n In the autumn of 1969, the people of the country and international friends mourned the departure of President Ho Chi Minh. In the midst of the nation's grief, the family was even more heartbroken by the loss of the most outstanding son in the family. They sent a delegation to the capital city of Hanoi to attend his funeral and set up a separate altar in the ancestral temple to remember him throughout the year.",
        "audioGuideNamViUrl": null
      },
      {
        "code": "KL_17",
        "order": 19,
        "zoneId": "KL-ZONE-1C",
        "name": "Di tích Đền / Đình Làng Sen",
        "zoneName": "Cụm Làng Sen",
        "type": "Di tích văn hóa cộng đồng (communal_house)",
        "categoryCode": "temple",
        "addressDetail": "Xã Kim Liên, tỉnh Nghệ An",
        "commune": "Xã Kim Liên",
        "district": "Huyện Nam Đàn",
        "province": "Tỉnh Nghệ An",
        "lat": 18.676895,
        "lng": 105.553185,
        "plusCode": "MHG3+Q7 Nam Đàn",
        "accuracyM": 8,
        "verificationStatus": "starglobal3d_gps_verified",
        "visitDurationMin": 15,
        "openingHoursSummer": "07:00-11:30, 13:30-17:00",
        "openingHoursWinter": "07:30-12:00, 13:30-17:00",
        "entranceFee": "Miễn phí",
        "isFree": true,
        "officialUrl": "https://khuditichkimlien.com.vn/so-do-tham-quan/",
        "rulesUrl": null,
        "audioGuideUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2024-05-16/scene_san-van-dong-cay-da-den-sen-view_(1)_Nu_vn.mp3",
        "audioGuideEnUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2024-05-16/scene_san-van-dong-cay-da-den-sen-view_(1)_Nu_en.mp3",
        "thumbnailUrl": "https://s3.hcm-1.cloud.cmctelecom.vn/starglobal-3d/smart-heritage-3d/kdt-kim-lien/upload/panos/san-van-dong-cay-da-den-sen-view_(5).tiles/thumb.jpg",
        "scene360": "scene_san-van-dong-cay-da-den-sen-view_(5)",
        "vr360Url": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_san-van-dong-cay-da-den-sen-view_(5)",
        "color": "#be123c",
        "icon": "fa-torii-gate",
        "description": "Đền Làng Sen nằm đối diện Sân vận động và Cây đa Làng Sen, là không gian văn hóa tâm linh cổ truyền của dân làng Kim Liên, nơi hội họp việc làng và đón cụ Phó bảng Nguyễn Sinh Sắc vinh quy năm 1901.",
        "artifacts": "StarGlobal 3D Scene: scene_san-van-dong-cay-da-den-sen-view_(5) | Kiến trúc đền cổ truyền thống, nghi môn và sân lễ.",
        "infoGroupUuid": "sg3d_1587840717",
        "infoGroupTitleVn": "Sân vận động, Cây đa",
        "infoGroupTitleEn": "Stadium, Bayan tree",
        "fullArticleVn": "Di tích Cây Đa, Sân vận động Làng Sen \n\n Cây đa, Sân vận động, Đền Làng Sen nằm ở trung tâm Làng Sen thuộc xóm Sen 3 và Sen 4 xã Kim Liên, Nam Đàn, Nghệ An nằm ở phía Tây Bắc, cách nhà cụ Phó bảng gần 200m, cạnh đường tham quan và trước mặt Đền làng Sen. Đây là trung tâm của Làng Sen, địa thế đẹp đẽ, xung quanh có Trường học, trụ sở Hợp tác xã... nơi đây thường diễn ra các hoạt động văn hoá dân gian, in đậm trong tâm thức của nhiều thế hệ dân làng. \n\n Địa điểm Sân vận động Làng Sen trước đây là một rừng cây rậm rạp, gần đền và đình làng nên rất linh thiêng. Khu rừng này là tài sản chung của làng, cứ ba năm một lần được khai thác để lấy công quỹ chi tiêu việc làng, tế lễ đình đám. Sau Cách mạnh Tháng Tám, chính quyền xã Nam Liên mới xây dựng thành sân vận động để tổ chức các hoạt động chính trị, xã hội, văn hóa, thể thao. Năm 1961, khi Bác Hồ về thăm quê lần thứ hai, nhân dân xã Nam Liên đã tập trung ở đây – dưới gốc Cây đa này để được nghe Người nói chuyện. Hiện nay, Sân vận động Làng Sen là địa điểm chính để tổ chức Lễ hội Làng Sen hàng năm. \n\n Bác Hồ nói chuyện với nhân dân Kim Liên, Nam Đàn nhân dịp Người về thăm quê năm 1961. \n\n Cây đa, Sân vận động, Đền Làng Sen đã được xếp hạng là Di tích lịch sử - văn hoá Quốc gia năm 1991. \n\n Cre: https://www.bqllang.gov.vn",
        "fullArticleEn": "Banyan Tree Relics, Lang Sen Stadium \n\n Banyan tree, Stadium, Lang Sen Temple are located in the center of Sen Village, Sen 3 and Sen 4 hamlets, Kim Lien commune, Nam Dan, Nghe An located in the Northwest, nearly 200m from Mr. Pho Bang's house, next to the sightseeing road. and in front of Sen Village Temple. This is the center of Lotus Village, beautiful terrain, surrounded by schools, cooperative headquarters... here often take place folk cultural activities, imprinted in the minds of many generations of people. village. \n\n The location of Lang Sen Stadium was formerly a dense forest, close to temples and village communal houses, so it was very sacred. This forest is the common property of the village, and is exploited every three years to get public funds to spend on village affairs and popular ceremonies. After the August Revolution, the Nam Lien commune government built a stadium to organize political, social, cultural and sports activities. In 1961, when Uncle Ho visited his hometown for the second time, the people of Nam Lien commune gathered here - under this banyan tree to listen to him speak. Currently, Lang Sen Stadium is the main venue for organizing the annual Lotus Village Festival. \n\n Uncle Ho spoke to the people of Kim Lien, Nam Dan on the occasion of his return to visit his hometown in 1961. \n\n The banyan tree, stadium, and Lang Sen Temple were ranked as National Historical-Cultural Monuments in 1991. \n\n Cre: https://www.bqllang.gov.vn",
        "audioGuideNamViUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2024-05-16/scene_san-van-dong-cay-da-den-sen-view_(1)_Nam_vn.mp3"
      },
      {
        "code": "KL_06",
        "order": 20,
        "zoneId": "KL-ZONE-1C",
        "name": "Di tích Cây đa và Sân vận động Làng Sen",
        "zoneName": "Cụm Làng Sen",
        "type": "Không gian biểu tượng (landmark)",
        "categoryCode": "landmark",
        "addressDetail": "Xã Kim Liên, tỉnh Nghệ An",
        "commune": "Xã Kim Liên",
        "district": "Huyện Nam Đàn",
        "province": "Tỉnh Nghệ An",
        "lat": 18.677286,
        "lng": 105.55269,
        "plusCode": "MHG3+W3 Nam Đàn",
        "accuracyM": 5,
        "verificationStatus": "starglobal3d_gps_verified",
        "visitDurationMin": 15,
        "openingHoursSummer": "00:00-24:00",
        "openingHoursWinter": "00:00-24:00",
        "entranceFee": "Miễn phí",
        "isFree": true,
        "officialUrl": "https://khuditichkimlien.com.vn/gioi-thieu-ve-khu-di-tich-kim-lien/",
        "rulesUrl": null,
        "audioGuideUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2024-05-16/scene_san-van-dong-cay-da-den-sen-view_(1)_Nu_vn.mp3",
        "audioGuideEnUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2024-05-16/scene_san-van-dong-cay-da-den-sen-view_(1)_Nu_en.mp3",
        "thumbnailUrl": "https://s3.hcm-1.cloud.cmctelecom.vn/starglobal-3d/smart-heritage-3d/kdt-kim-lien/gd2/panos/08_khu_vuc_nha_tho_Ho_Nguyen_Sinh_va_cac_diem_xung_quanh.tiles/thumb.jpg",
        "scene360": "scene_san-van-dong-cay-da-den-sen-view_(1)",
        "vr360Url": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_san-van-dong-cay-da-den-sen-view_(1)",
        "extraScenes360": [
          {
            "title": "Flycam Cây đa, Sân vận động & Đền Sen",
            "scene": "scene_08_khu_vuc_nha_tho_Ho_Nguyen_Sinh_va_cac_diem_xung_quanh",
            "url": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_08_khu_vuc_nha_tho_Ho_Nguyen_Sinh_va_cac_diem_xung_quanh"
          },
          {
            "title": "Cây đa & Sân vận động Làng Sen",
            "scene": "scene_san-van-dong-cay-da-den-sen-view_(1)",
            "url": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_san-van-dong-cay-da-den-sen-view_(1)"
          }
        ],
        "color": "#dc2626",
        "icon": "fa-tree",
        "description": "Nơi Chủ tịch Hồ Chí Minh đứng dưới gốc đa cổ thụ nói chuyện thân mật với hơn 3.000 cán bộ và đồng bào xã Kim Liên khi về thăm quê lần thứ hai ngày 09/12/1961; không gian tổ chức Lễ hội Làng Sen hằng năm.",
        "artifacts": "Tọa độ StarGlobal 3D: 18.677286, 105.552690 | Scene: scene_san-van-dong-cay-da-den-sen-view_(1) (6 góc nhìn 360°) | Có thuyết minh âm thanh.",
        "infoGroupUuid": "sg3d_1587840717",
        "infoGroupTitleVn": "Sân vận động, Cây đa",
        "infoGroupTitleEn": "Stadium, Bayan tree",
        "fullArticleVn": "Di tích Cây Đa, Sân vận động Làng Sen \n\n Cây đa, Sân vận động, Đền Làng Sen nằm ở trung tâm Làng Sen thuộc xóm Sen 3 và Sen 4 xã Kim Liên, Nam Đàn, Nghệ An nằm ở phía Tây Bắc, cách nhà cụ Phó bảng gần 200m, cạnh đường tham quan và trước mặt Đền làng Sen. Đây là trung tâm của Làng Sen, địa thế đẹp đẽ, xung quanh có Trường học, trụ sở Hợp tác xã... nơi đây thường diễn ra các hoạt động văn hoá dân gian, in đậm trong tâm thức của nhiều thế hệ dân làng. \n\n Địa điểm Sân vận động Làng Sen trước đây là một rừng cây rậm rạp, gần đền và đình làng nên rất linh thiêng. Khu rừng này là tài sản chung của làng, cứ ba năm một lần được khai thác để lấy công quỹ chi tiêu việc làng, tế lễ đình đám. Sau Cách mạnh Tháng Tám, chính quyền xã Nam Liên mới xây dựng thành sân vận động để tổ chức các hoạt động chính trị, xã hội, văn hóa, thể thao. Năm 1961, khi Bác Hồ về thăm quê lần thứ hai, nhân dân xã Nam Liên đã tập trung ở đây – dưới gốc Cây đa này để được nghe Người nói chuyện. Hiện nay, Sân vận động Làng Sen là địa điểm chính để tổ chức Lễ hội Làng Sen hàng năm. \n\n Bác Hồ nói chuyện với nhân dân Kim Liên, Nam Đàn nhân dịp Người về thăm quê năm 1961. \n\n Cây đa, Sân vận động, Đền Làng Sen đã được xếp hạng là Di tích lịch sử - văn hoá Quốc gia năm 1991. \n\n Cre: https://www.bqllang.gov.vn",
        "fullArticleEn": "Banyan Tree Relics, Lang Sen Stadium \n\n Banyan tree, Stadium, Lang Sen Temple are located in the center of Sen Village, Sen 3 and Sen 4 hamlets, Kim Lien commune, Nam Dan, Nghe An located in the Northwest, nearly 200m from Mr. Pho Bang's house, next to the sightseeing road. and in front of Sen Village Temple. This is the center of Lotus Village, beautiful terrain, surrounded by schools, cooperative headquarters... here often take place folk cultural activities, imprinted in the minds of many generations of people. village. \n\n The location of Lang Sen Stadium was formerly a dense forest, close to temples and village communal houses, so it was very sacred. This forest is the common property of the village, and is exploited every three years to get public funds to spend on village affairs and popular ceremonies. After the August Revolution, the Nam Lien commune government built a stadium to organize political, social, cultural and sports activities. In 1961, when Uncle Ho visited his hometown for the second time, the people of Nam Lien commune gathered here - under this banyan tree to listen to him speak. Currently, Lang Sen Stadium is the main venue for organizing the annual Lotus Village Festival. \n\n Uncle Ho spoke to the people of Kim Lien, Nam Dan on the occasion of his return to visit his hometown in 1961. \n\n The banyan tree, stadium, and Lang Sen Temple were ranked as National Historical-Cultural Monuments in 1991. \n\n Cre: https://www.bqllang.gov.vn",
        "audioGuideNamViUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2024-05-16/scene_san-van-dong-cay-da-den-sen-view_(1)_Nam_vn.mp3"
      },
      {
        "code": "KL_07",
        "order": 21,
        "zoneId": "KL-ZONE-2",
        "name": "Cổng đón tiếp & Bãi đỗ xe Cụm di tích Hoàng Trù",
        "zoneName": "Cụm Hoàng Trù",
        "type": "Cổng đón tiếp (entrance)",
        "categoryCode": "entrance",
        "addressDetail": "Làng Hoàng Trù, xã Kim Liên, tỉnh Nghệ An",
        "commune": "Xã Kim Liên",
        "district": "Huyện Nam Đàn",
        "province": "Tỉnh Nghệ An",
        "lat": 18.676413,
        "lng": 105.568203,
        "plusCode": "MHG9+H7 Nam Đàn",
        "accuracyM": 10,
        "verificationStatus": "official_attributes_verified_spatial_plus_code",
        "visitDurationMin": 10,
        "openingHoursSummer": "07:00-11:30, 13:30-17:00",
        "openingHoursWinter": "07:30-12:00, 13:30-17:00",
        "entranceFee": "Miễn phí",
        "isFree": true,
        "officialUrl": "https://khuditichkimlien.com.vn/so-do-tham-quan/",
        "rulesUrl": "https://khuditichkimlien.com.vn/noi-quy-tham-quan/",
        "audioGuideUrl": "https://khuditichkimlien.com.vn/thuyet-minh-tu-dong/",
        "thumbnailUrl": "https://khuditichkimlien.com.vn/wp-content/uploads/2024/07/20240705-174159.jpg",
        "color": "#d97706",
        "icon": "fa-archway",
        "description": "Cổng đón tiếp du khách, bãi đỗ xe và trạm xe điện vào Cụm di tích Hoàng Trù (Làng Hoàng Trù, xã Kim Liên) – quê ngoại Chủ tịch Hồ Chí Minh, cách Cụm Làng Sen khoảng 2,0 km về phía Đông.",
        "artifacts": "Plus Code: MHG9+H7 Nam Đàn | Độ chính xác: ±10m | Thời lượng: 10 phút | Nhà đón tiếp, sơ đồ tham quan và bảng nội quy Cụm Hoàng Trù."
      },
      {
        "code": "KL_19",
        "order": 22,
        "zoneId": "KL-ZONE-2",
        "name": "Di tích Nhà thờ chi họ Hoàng Xuân (Quê ngoại)",
        "zoneName": "Cụm Hoàng Trù",
        "type": "Di tích tâm linh dòng tộc (ancestral_temple)",
        "categoryCode": "temple",
        "addressDetail": "Làng Hoàng Trù, xã Kim Liên, tỉnh Nghệ An",
        "commune": "Xã Kim Liên",
        "district": "Huyện Nam Đàn",
        "province": "Tỉnh Nghệ An",
        "lat": 18.676715,
        "lng": 105.56881,
        "plusCode": "MHG9+MG Nam Đàn",
        "accuracyM": 8,
        "verificationStatus": "official_attributes_verified_spatial_plus_code",
        "visitDurationMin": 15,
        "openingHoursSummer": "07:00-11:30, 13:30-17:00",
        "openingHoursWinter": "07:30-12:00, 13:30-17:00",
        "entranceFee": "Miễn phí",
        "isFree": true,
        "officialUrl": "https://khuditichkimlien.com.vn/so-do-tham-quan/",
        "rulesUrl": null,
        "audioGuideUrl": "https://khuditichkimlien.com.vn/thuyet-minh-tu-dong/",
        "thumbnailUrl": null,
        "color": "#b45309",
        "icon": "fa-place-of-worship",
        "description": "Ngôi nhà thờ cổ bằng gỗ mít 3 gian 2 chái lợp ngói âm dương (xây dựng năm 1882), nơi thờ tự tổ tiên chi họ Hoàng Xuân – dòng họ ngoại của Chủ tịch Hồ Chí Minh.",
        "artifacts": "Thời lượng: 15 phút | Kiến trúc gỗ chạm khắc thế kỷ XIX, hương án, long ngai và bài vị tổ tiên họ Hoàng Xuân."
      },
      {
        "code": "KL_08",
        "order": 23,
        "zoneId": "KL-ZONE-2",
        "name": "Di tích Nhà cụ Hoàng Xuân Đường (Nhà ông bà ngoại Bác Hồ)",
        "zoneName": "Cụm Hoàng Trù",
        "type": "Di tích nhà gốc (heritage_house)",
        "categoryCode": "heritage_house",
        "addressDetail": "Làng Hoàng Trù, xã Kim Liên, tỉnh Nghệ An",
        "commune": "Xã Kim Liên",
        "district": "Huyện Nam Đàn",
        "province": "Tỉnh Nghệ An",
        "lat": 18.676813,
        "lng": 105.568953,
        "plusCode": "MHG9+PH Nam Đàn",
        "accuracyM": 8,
        "verificationStatus": "official_attributes_verified_spatial_plus_code",
        "visitDurationMin": 25,
        "openingHoursSummer": "07:00-11:30, 13:30-17:00",
        "openingHoursWinter": "07:30-12:00, 13:30-17:00",
        "entranceFee": "Miễn phí",
        "isFree": true,
        "officialUrl": "https://khuditichkimlien.com.vn/tai-lieu/chuyen-muc-moi-hien-vat-la-mot-cau-chuyen/",
        "rulesUrl": null,
        "audioGuideUrl": "https://khuditichkimlien.com.vn/thuyet-minh-tu-dong/",
        "thumbnailUrl": null,
        "color": "#d97706",
        "icon": "fa-house-flag",
        "description": "Ngôi nhà gỗ 5 gian lợp tranh của cụ Hoàng Xuân Đường và bà Nguyễn Thị Kép (ông bà ngoại Bác Hồ), nơi bà Hoàng Thị Loan sinh trưởng và là nơi cụ Hoàng Đường mở lớp dạy học, đón nhận chàng trai hiếu học Nguyễn Sinh Sắc.",
        "artifacts": "Plus Code: MHG9+PH Nam Đàn | Độ chính xác: ±8m | Thời lượng: 25 phút | Án thư, phản gỗ dạy học, tủ sách Nho học của cụ Hoàng Xuân Đường."
      },
      {
        "code": "KL_18",
        "order": 24,
        "zoneId": "KL-ZONE-2",
        "name": "Ngôi nhà tranh 3 gian của cụ Nguyễn Sinh Sắc & bà Hoàng Thị Loan (Nơi Bác Hồ sinh ra)",
        "zoneName": "Cụm Hoàng Trù",
        "type": "Di tích nhà gốc đặc biệt (birthplace_house)",
        "categoryCode": "heritage_house",
        "addressDetail": "Làng Hoàng Trù, xã Kim Liên, tỉnh Nghệ An",
        "commune": "Xã Kim Liên",
        "district": "Huyện Nam Đàn",
        "province": "Tỉnh Nghệ An",
        "lat": 18.676925,
        "lng": 105.569085,
        "plusCode": "MHG9+QJ Nam Đàn",
        "accuracyM": 8,
        "verificationStatus": "official_attributes_verified_spatial_plus_code",
        "visitDurationMin": 25,
        "openingHoursSummer": "07:00-11:30, 13:30-17:00",
        "openingHoursWinter": "07:30-12:00, 13:30-17:00",
        "entranceFee": "Miễn phí",
        "isFree": true,
        "officialUrl": "https://khuditichkimlien.com.vn/tai-lieu/chuyen-muc-moi-hien-vat-la-mot-cau-chuyen/",
        "rulesUrl": null,
        "audioGuideUrl": "https://khuditichkimlien.com.vn/thuyet-minh-tu-dong/",
        "thumbnailUrl": null,
        "color": "#dc2626",
        "icon": "fa-star",
        "description": "Ngôi nhà tranh 3 gian nhỏ bé được ông bà ngoại dựng tặng vợ chồng cụ Nguyễn Sinh Sắc – bà Hoàng Thị Loan năm 1883; chính tại nơi đây Chủ tịch Hồ Chí Minh đã cất tiếng khóc chào đời ngày 19/5/1890 và sống 5 năm đầu đời.",
        "artifacts": "Thời lượng: 25 phút | Chiếc khung cửi gỗ của bà Hoàng Thị Loan, chiếc võng gai ru cậu bé Nguyễn Sinh Cung, giường tre và chum tương."
      },
      {
        "code": "KL_09",
        "order": 25,
        "zoneId": "KL-ZONE-3",
        "name": "Đền Chung Sơn (Đền thờ Gia tiên Chủ tịch Hồ Chí Minh)",
        "zoneName": "Cụm Núi Chung",
        "type": "Đền thờ tâm linh (temple)",
        "categoryCode": "temple",
        "addressDetail": "Núi Chung, xã Kim Liên, tỉnh Nghệ An",
        "commune": "Xã Kim Liên",
        "district": "Huyện Nam Đàn",
        "province": "Tỉnh Nghệ An",
        "lat": 18.663763,
        "lng": 105.565766,
        "plusCode": "MG78+G8 Nam Đàn",
        "accuracyM": 10,
        "verificationStatus": "official_attributes_verified_spatial_plus_code",
        "visitDurationMin": 35,
        "openingHoursSummer": "07:00-11:30, 13:30-17:00",
        "openingHoursWinter": "07:30-12:00, 13:30-17:00",
        "entranceFee": "Miễn phí",
        "isFree": true,
        "officialUrl": "https://khuditichkimlien.com.vn/gioi-thieu-ve-khu-di-tich-kim-lien/",
        "rulesUrl": null,
        "audioGuideUrl": null,
        "thumbnailUrl": null,
        "color": "#7c3aed",
        "icon": "fa-gopuram",
        "description": "Đền thờ Gia tiên Chủ tịch Hồ Chí Minh tọa lạc tại sườn phía Nam núi Chung (xã Kim Liên), khánh thành năm 2020, nơi nhân dân cả nước thể hiện đạo lý \"Uống nước nhớ nguồn\" đối với song thân và gia tộc của Bác.",
        "artifacts": "Plus Code: MG78+G8 Nam Đàn | Độ chính xác: ±10m | Thời lượng: 35 phút | Quần thể 18 hạng mục kiến trúc gỗ truyền thống, Tam quan, Thượng điện, hồ sen."
      },
      {
        "code": "KL_10",
        "order": 26,
        "zoneId": "KL-ZONE-3",
        "name": "Cụm di tích và cảnh quan sinh thái Núi Chung",
        "zoneName": "Cụm Núi Chung",
        "type": "Cảnh quan sinh thái - lịch sử (nature_site)",
        "categoryCode": "nature_site",
        "addressDetail": "Núi Chung, xã Kim Liên, tỉnh Nghệ An",
        "commune": "Xã Kim Liên",
        "district": "Huyện Nam Đàn",
        "province": "Tỉnh Nghệ An",
        "lat": 18.665938,
        "lng": 105.565828,
        "plusCode": "MG88+98 Nam Đàn",
        "accuracyM": 15,
        "verificationStatus": "official_attributes_verified_spatial_plus_code",
        "visitDurationMin": 25,
        "openingHoursSummer": "00:00-24:00",
        "openingHoursWinter": "00:00-24:00",
        "entranceFee": "Miễn phí",
        "isFree": true,
        "officialUrl": "https://khuditichkimlien.com.vn/gioi-thieu-ve-khu-di-tich-kim-lien/",
        "rulesUrl": null,
        "audioGuideUrl": null,
        "thumbnailUrl": null,
        "color": "#7c3aed",
        "icon": "fa-mountain-sun",
        "description": "Không gian cảnh quan lịch sử và sinh thái trên núi Chung (xã Kim Liên), ngọn núi gắn liền với những kỷ niệm chăn trâu, thả diều, chơi đánh trận giả thời thơ ấu của cậu bé Nguyễn Sinh Cung.",
        "artifacts": "Plus Code: MG88+98 Nam Đàn | Độ chính xác: ±15m | Mở cửa: 00:00–24:00 (25 phút) | Hệ thống đường dạo bộ sinh thái, rừng cây lưu niệm và các điểm di tích núi Chung."
      },
      {
        "code": "KL_11",
        "order": 27,
        "zoneId": "KL-ZONE-4",
        "name": "Khu mộ bà Hoàng Thị Loan (Thân mẫu Chủ tịch Hồ Chí Minh – Núi Động Tranh)",
        "zoneName": "Cụm Động Tranh",
        "type": "Khu lăng mộ tưởng niệm (memorial)",
        "categoryCode": "memorial",
        "addressDetail": "Núi Động Tranh, xã Nam Giang, huyện Nam Đàn, tỉnh Nghệ An",
        "commune": "Xã Nam Giang",
        "district": "Huyện Nam Đàn",
        "province": "Tỉnh Nghệ An",
        "lat": 18.708238,
        "lng": 105.584297,
        "plusCode": "PJ5M+7P Nam Đàn",
        "accuracyM": 10,
        "verificationStatus": "official_attributes_verified_spatial_plus_code",
        "visitDurationMin": 45,
        "openingHoursSummer": "07:00-11:30, 13:30-17:00",
        "openingHoursWinter": "07:30-12:00, 13:30-17:00",
        "entranceFee": "Miễn phí",
        "isFree": true,
        "officialUrl": "https://khuditichkimlien.com.vn/gioi-thieu-ve-khu-di-tich-kim-lien/",
        "rulesUrl": null,
        "audioGuideUrl": "https://khuditichkimlien.com.vn/thuyet-minh-tu-dong/",
        "thumbnailUrl": null,
        "color": "#059669",
        "icon": "fa-monument",
        "description": "Khu lăng mộ thân mẫu Chủ tịch Hồ Chí Minh trên núi Động Tranh thuộc dãy Đại Huệ (xã Nam Giang, huyện Nam Đàn), cách Cụm Làng Sen khoảng 5,2 km theo Quốc lộ 46 và đường tỉnh ĐT539.",
        "artifacts": "Plus Code: PJ5M+7P Nam Đàn | Độ chính xác: ±10m | Thời lượng: 45 phút | Mái mộ bê tông trắng hình khung cửi cách điệu, 269 bậc đá, cụm phù điêu 33 cánh sen."
      }
    ],
    "tourRoutes": [
      {
        "route_id": "RT_01",
        "route_name": "Tuyến Cụm Hoàng Trù (Quê ngoại) → Cụm Làng Sen (Quê nội)",
        "start_poi": "KL_07",
        "end_poi": "KL_01",
        "distance_km": 2.49,
        "transport_mode": "Xe điện du lịch / Ô tô / Xe đạp",
        "road_axis": "Đường nội khu Hoàng Trù → Đường liên xã Hoàng Trù – Làng Sen → Quốc lộ 46 → Cổng Làng Sen",
        "color": "#d97706",
        "coordinates": [
          [
            18.676949,
            105.569092
          ],
          [
            18.677049,
            105.568704
          ],
          [
            18.677058,
            105.568635
          ],
          [
            18.676484,
            105.568589
          ],
          [
            18.676487,
            105.568571
          ],
          [
            18.676492,
            105.568522
          ],
          [
            18.676507,
            105.568208
          ],
          [
            18.676534,
            105.567648
          ],
          [
            18.676414,
            105.567641
          ],
          [
            18.675918,
            105.567597
          ],
          [
            18.675659,
            105.567572
          ],
          [
            18.675525,
            105.567559
          ],
          [
            18.675358,
            105.567558
          ],
          [
            18.675193,
            105.567585
          ],
          [
            18.675109,
            105.567628
          ],
          [
            18.675057,
            105.567668
          ],
          [
            18.675033,
            105.567686
          ],
          [
            18.674928,
            105.567842
          ],
          [
            18.67479,
            105.568222
          ],
          [
            18.674743,
            105.568352
          ],
          [
            18.674256,
            105.568063
          ],
          [
            18.674084,
            105.567969
          ],
          [
            18.673914,
            105.567827
          ],
          [
            18.673592,
            105.567478
          ],
          [
            18.673493,
            105.567353
          ],
          [
            18.673281,
            105.567093
          ],
          [
            18.673265,
            105.56706
          ],
          [
            18.673204,
            105.566934
          ],
          [
            18.673005,
            105.566524
          ],
          [
            18.67274,
            105.565877
          ],
          [
            18.672711,
            105.565693
          ],
          [
            18.672716,
            105.565518
          ],
          [
            18.672781,
            105.565209
          ],
          [
            18.672956,
            105.564568
          ],
          [
            18.67304,
            105.563957
          ],
          [
            18.673096,
            105.563523
          ],
          [
            18.673117,
            105.563364
          ],
          [
            18.673087,
            105.562889
          ],
          [
            18.673051,
            105.562468
          ],
          [
            18.673026,
            105.562272
          ],
          [
            18.672927,
            105.561848
          ],
          [
            18.672288,
            105.560213
          ],
          [
            18.672231,
            105.560101
          ],
          [
            18.672198,
            105.560053
          ],
          [
            18.672159,
            105.560017
          ],
          [
            18.672129,
            105.560002
          ],
          [
            18.672095,
            105.559994
          ],
          [
            18.67203,
            105.559988
          ],
          [
            18.671205,
            105.559976
          ],
          [
            18.671119,
            105.559975
          ],
          [
            18.671086,
            105.559965
          ],
          [
            18.671055,
            105.559949
          ],
          [
            18.670998,
            105.559913
          ],
          [
            18.670945,
            105.55987
          ],
          [
            18.670902,
            105.559819
          ],
          [
            18.670663,
            105.559302
          ],
          [
            18.671027,
            105.558946
          ],
          [
            18.671549,
            105.558437
          ],
          [
            18.671861,
            105.558134
          ],
          [
            18.67289,
            105.55713
          ],
          [
            18.673108,
            105.556917
          ],
          [
            18.67346,
            105.556781
          ],
          [
            18.673503,
            105.556765
          ],
          [
            18.673542,
            105.556741
          ],
          [
            18.673576,
            105.556708
          ],
          [
            18.673602,
            105.556669
          ],
          [
            18.67362,
            105.556625
          ],
          [
            18.673629,
            105.556578
          ],
          [
            18.673628,
            105.55653
          ],
          [
            18.673618,
            105.556483
          ],
          [
            18.673599,
            105.55644
          ],
          [
            18.673584,
            105.556419
          ],
          [
            18.673572,
            105.556401
          ],
          [
            18.673538,
            105.55637
          ],
          [
            18.673498,
            105.556346
          ],
          [
            18.673455,
            105.556332
          ],
          [
            18.67341,
            105.556327
          ],
          [
            18.673365,
            105.556333
          ],
          [
            18.672977,
            105.555726
          ],
          [
            18.672939,
            105.555611
          ],
          [
            18.672925,
            105.555487
          ],
          [
            18.672922,
            105.555453
          ],
          [
            18.672923,
            105.555425
          ],
          [
            18.672925,
            105.555347
          ],
          [
            18.672958,
            105.555218
          ],
          [
            18.67304,
            105.555064
          ],
          [
            18.673177,
            105.554852
          ],
          [
            18.673281,
            105.554692
          ],
          [
            18.673314,
            105.554642
          ],
          [
            18.673396,
            105.554453
          ],
          [
            18.673478,
            105.554207
          ],
          [
            18.673534,
            105.554026
          ],
          [
            18.673609,
            105.553783
          ],
          [
            18.673699,
            105.55384
          ],
          [
            18.673749,
            105.553872
          ],
          [
            18.67388,
            105.553956
          ],
          [
            18.67393,
            105.553988
          ]
        ]
      },
      {
        "route_id": "RT_02",
        "route_name": "Lộ trình đi bộ tham quan chi tiết nội khu Làng Sen (20 điểm Sơ đồ & StarGlobal 3D)",
        "start_poi": "KL_01",
        "end_poi": "KL_03",
        "distance_km": 3.38,
        "transport_mode": "Đi bộ nội khu theo đường dạo & ngõ làng thực tế",
        "road_axis": "Cổng vào (KL_01) → Hội trường (KL_20) → Nhà lưu niệm Lào (KL_21) → Nhà trưng bày 2 (KL_22) → Nhà tưởng niệm HCM (KL_02) → Nhà trưng bày 1 (KL_12) → Ao cá Bác Hồ (KL_23) → Nhà cụ Nguyễn Sinh Nhậm (KL_14) → Lò rèn Cố Điền (KL_05) → Giếng Cốc (KL_04) → Hồ Sen (KL_13) → 3 Hộ láng giềng (KL_24, KL_25, KL_26) → Nhà cụ Phó bảng Nguyễn Sinh Sắc (KL_03) → Nhà khách đón Bác (KL_27) → Nhà thờ họ Nguyễn Sinh (KL_15) → Đền Sen (KL_17) → Cây đa & Sân vận động (KL_06) → Nhà cụ Vương Thúc Quý (KL_16)",
        "color": "#dc2626",
        "coordinates": [
          [
            18.673925,
            105.553985
          ],
          [
            18.673654,
            105.553811
          ],
          [
            18.67359,
            105.553844
          ],
          [
            18.673534,
            105.554026
          ],
          [
            18.673571,
            105.554057
          ],
          [
            18.673741,
            105.554168
          ],
          [
            18.673955,
            105.554306
          ],
          [
            18.673999,
            105.554335
          ],
          [
            18.67407,
            105.55428
          ],
          [
            18.674101,
            105.554278
          ],
          [
            18.67423,
            105.554374
          ],
          [
            18.674235,
            105.554404
          ],
          [
            18.674207,
            105.554494
          ],
          [
            18.674256,
            105.554528
          ],
          [
            18.674406,
            105.554644
          ],
          [
            18.674505,
            105.554722
          ],
          [
            18.674605,
            105.554799
          ],
          [
            18.67461,
            105.554815
          ],
          [
            18.674608,
            105.554832
          ],
          [
            18.674571,
            105.554892
          ],
          [
            18.67448,
            105.554865
          ],
          [
            18.67435,
            105.554863
          ],
          [
            18.674154,
            105.554859
          ],
          [
            18.674284,
            105.554861
          ],
          [
            18.67448,
            105.554865
          ],
          [
            18.674534,
            105.554952
          ],
          [
            18.674423,
            105.555131
          ],
          [
            18.674308,
            105.555307
          ],
          [
            18.674192,
            105.555482
          ],
          [
            18.674154,
            105.555541
          ],
          [
            18.674088,
            105.555627
          ],
          [
            18.674154,
            105.555541
          ],
          [
            18.674269,
            105.555365
          ],
          [
            18.674385,
            105.55519
          ],
          [
            18.674534,
            105.554952
          ],
          [
            18.674608,
            105.554832
          ],
          [
            18.67461,
            105.554815
          ],
          [
            18.674605,
            105.554799
          ],
          [
            18.674455,
            105.554683
          ],
          [
            18.674356,
            105.554605
          ],
          [
            18.674256,
            105.554528
          ],
          [
            18.674207,
            105.554494
          ],
          [
            18.674235,
            105.554404
          ],
          [
            18.67423,
            105.554374
          ],
          [
            18.674101,
            105.554278
          ],
          [
            18.67407,
            105.55428
          ],
          [
            18.673999,
            105.554335
          ],
          [
            18.673912,
            105.554278
          ],
          [
            18.673758,
            105.554515
          ],
          [
            18.67368,
            105.554633
          ],
          [
            18.673603,
            105.554752
          ],
          [
            18.673533,
            105.554867
          ],
          [
            18.67349,
            105.554837
          ],
          [
            18.673339,
            105.555077
          ],
          [
            18.673188,
            105.555318
          ],
          [
            18.673151,
            105.555378
          ],
          [
            18.673063,
            105.555369
          ],
          [
            18.672922,
            105.555425
          ],
          [
            18.672925,
            105.555487
          ],
          [
            18.672939,
            105.555611
          ],
          [
            18.672977,
            105.555726
          ],
          [
            18.673055,
            105.555847
          ],
          [
            18.673132,
            105.555969
          ],
          [
            18.673249,
            105.556151
          ],
          [
            18.673365,
            105.556333
          ],
          [
            18.67341,
            105.556327
          ],
          [
            18.673455,
            105.556332
          ],
          [
            18.673498,
            105.556346
          ],
          [
            18.673538,
            105.55637
          ],
          [
            18.673572,
            105.556401
          ],
          [
            18.673584,
            105.556419
          ],
          [
            18.673737,
            105.556276
          ],
          [
            18.673839,
            105.556182
          ],
          [
            18.673941,
            105.556086
          ],
          [
            18.674043,
            105.555992
          ],
          [
            18.674094,
            105.555944
          ],
          [
            18.674239,
            105.55608
          ],
          [
            18.674431,
            105.556259
          ],
          [
            18.674527,
            105.556348
          ],
          [
            18.674609,
            105.556334
          ],
          [
            18.674746,
            105.556099
          ],
          [
            18.674815,
            105.555982
          ],
          [
            18.674771,
            105.555867
          ],
          [
            18.674728,
            105.555751
          ],
          [
            18.674722,
            105.555718
          ],
          [
            18.674724,
            105.555707
          ],
          [
            18.674884,
            105.555474
          ],
          [
            18.674964,
            105.555357
          ],
          [
            18.67505,
            105.555328
          ],
          [
            18.675246,
            105.555226
          ],
          [
            18.675238,
            105.555033
          ],
          [
            18.675246,
            105.555226
          ],
          [
            18.67505,
            105.555328
          ],
          [
            18.674964,
            105.555357
          ],
          [
            18.674804,
            105.55559
          ],
          [
            18.674724,
            105.555707
          ],
          [
            18.674724,
            105.555733
          ],
          [
            18.674728,
            105.555751
          ],
          [
            18.674771,
            105.555867
          ],
          [
            18.67486,
            105.556101
          ],
          [
            18.674904,
            105.55622
          ],
          [
            18.674933,
            105.556272
          ],
          [
            18.674952,
            105.556299
          ],
          [
            18.674973,
            105.556321
          ],
          [
            18.67508,
            105.556409
          ],
          [
            18.675188,
            105.556496
          ],
          [
            18.675341,
            105.556385
          ],
          [
            18.675366,
            105.556305
          ],
          [
            18.675455,
            105.556359
          ],
          [
            18.675485,
            105.556353
          ],
          [
            18.675515,
            105.55636
          ],
          [
            18.675539,
            105.556379
          ],
          [
            18.675556,
            105.556406
          ],
          [
            18.67559,
            105.556415
          ],
          [
            18.675612,
            105.556477
          ],
          [
            18.675626,
            105.556527
          ],
          [
            18.675807,
            105.55687
          ],
          [
            18.675841,
            105.556875
          ],
          [
            18.675866,
            105.556934
          ],
          [
            18.675989,
            105.557119
          ],
          [
            18.676049,
            105.5572
          ],
          [
            18.6761,
            105.557244
          ],
          [
            18.676204,
            105.557294
          ],
          [
            18.676259,
            105.557306
          ],
          [
            18.676408,
            105.5573
          ],
          [
            18.676433,
            105.557077
          ],
          [
            18.676458,
            105.556853
          ],
          [
            18.676484,
            105.55663
          ],
          [
            18.676517,
            105.556332
          ],
          [
            18.676543,
            105.556108
          ],
          [
            18.676551,
            105.556034
          ],
          [
            18.67636,
            105.556019
          ],
          [
            18.676234,
            105.55601
          ],
          [
            18.676551,
            105.556034
          ],
          [
            18.676569,
            105.555881
          ],
          [
            18.676581,
            105.555751
          ],
          [
            18.6766,
            105.555557
          ],
          [
            18.676479,
            105.555477
          ],
          [
            18.676299,
            105.555356
          ],
          [
            18.676118,
            105.555236
          ],
          [
            18.675877,
            105.555075
          ],
          [
            18.675816,
            105.555035
          ],
          [
            18.675788,
            105.554956
          ],
          [
            18.675696,
            105.554954
          ],
          [
            18.675394,
            105.554754
          ],
          [
            18.675334,
            105.554713
          ],
          [
            18.675344,
            105.554605
          ],
          [
            18.675363,
            105.554597
          ],
          [
            18.67538,
            105.554582
          ],
          [
            18.6754,
            105.554546
          ],
          [
            18.67541,
            105.554515
          ],
          [
            18.675415,
            105.554489
          ],
          [
            18.675394,
            105.554432
          ],
          [
            18.67537,
            105.554348
          ],
          [
            18.675266,
            105.554262
          ],
          [
            18.67511,
            105.554132
          ],
          [
            18.675079,
            105.554124
          ],
          [
            18.675048,
            105.554125
          ],
          [
            18.675034,
            105.554135
          ],
          [
            18.674927,
            105.554139
          ],
          [
            18.674882,
            105.554114
          ],
          [
            18.674863,
            105.554089
          ],
          [
            18.674727,
            105.554041
          ],
          [
            18.674863,
            105.554089
          ],
          [
            18.674944,
            105.554068
          ],
          [
            18.675025,
            105.554014
          ],
          [
            18.675284,
            105.554011
          ],
          [
            18.675459,
            105.554007
          ],
          [
            18.675575,
            105.554004
          ],
          [
            18.675776,
            105.554007
          ],
          [
            18.676045,
            105.554012
          ],
          [
            18.676042,
            105.554307
          ],
          [
            18.67604,
            105.554528
          ],
          [
            18.676039,
            105.554675
          ],
          [
            18.676042,
            105.55438
          ],
          [
            18.676044,
            105.554159
          ],
          [
            18.676045,
            105.554012
          ],
          [
            18.676122,
            105.554015
          ],
          [
            18.676318,
            105.553996
          ],
          [
            18.676514,
            105.553976
          ],
          [
            18.676647,
            105.553976
          ],
          [
            18.67678,
            105.553975
          ],
          [
            18.676777,
            105.554045
          ],
          [
            18.676772,
            105.554114
          ],
          [
            18.677104,
            105.554164
          ],
          [
            18.677437,
            105.554215
          ],
          [
            18.67743,
            105.554435
          ],
          [
            18.677425,
            105.554582
          ],
          [
            18.677432,
            105.554362
          ],
          [
            18.677437,
            105.554215
          ],
          [
            18.677171,
            105.554175
          ],
          [
            18.676772,
            105.554114
          ],
          [
            18.676786,
            105.553908
          ],
          [
            18.676795,
            105.55377
          ],
          [
            18.676849,
            105.553422
          ],
          [
            18.676862,
            105.553319
          ],
          [
            18.676861,
            105.553202
          ],
          [
            18.676861,
            105.553144
          ],
          [
            18.677339,
            105.553102
          ],
          [
            18.676861,
            105.553144
          ],
          [
            18.67659,
            105.55318
          ],
          [
            18.676184,
            105.553235
          ],
          [
            18.676161,
            105.553136
          ],
          [
            18.676123,
            105.552956
          ],
          [
            18.676111,
            105.552896
          ],
          [
            18.676094,
            105.552841
          ],
          [
            18.67605,
            105.55273
          ],
          [
            18.675949,
            105.552509
          ],
          [
            18.675874,
            105.552376
          ],
          [
            18.67581,
            105.552425
          ],
          [
            18.675738,
            105.552484
          ],
          [
            18.67569,
            105.552518
          ],
          [
            18.675603,
            105.552573
          ],
          [
            18.675484,
            105.552637
          ],
          [
            18.675463,
            105.552651
          ],
          [
            18.675455,
            105.552664
          ],
          [
            18.675453,
            105.552688
          ],
          [
            18.675457,
            105.552704
          ],
          [
            18.675487,
            105.552774
          ]
        ]
      },
      {
        "route_id": "RT_03",
        "route_name": "Tuyến Cụm Làng Sen → Cụm Núi Chung & Đền Chung Sơn",
        "start_poi": "KL_01",
        "end_poi": "KL_09",
        "distance_km": 2.04,
        "transport_mode": "Xe điện / Ô tô / Xe máy",
        "road_axis": "Cổng Làng Sen → Vòng xuyến Quốc lộ 46 → Đường liên xã Núi Chung → Đền Chung Sơn",
        "color": "#7c3aed",
        "coordinates": [
          [
            18.67393,
            105.553988
          ],
          [
            18.67388,
            105.553956
          ],
          [
            18.673749,
            105.553872
          ],
          [
            18.673699,
            105.55384
          ],
          [
            18.673609,
            105.553783
          ],
          [
            18.673534,
            105.554026
          ],
          [
            18.673478,
            105.554207
          ],
          [
            18.673396,
            105.554453
          ],
          [
            18.673314,
            105.554642
          ],
          [
            18.673281,
            105.554692
          ],
          [
            18.673177,
            105.554852
          ],
          [
            18.67304,
            105.555064
          ],
          [
            18.672958,
            105.555218
          ],
          [
            18.672925,
            105.555347
          ],
          [
            18.672923,
            105.555425
          ],
          [
            18.672922,
            105.555453
          ],
          [
            18.672925,
            105.555487
          ],
          [
            18.672939,
            105.555611
          ],
          [
            18.672977,
            105.555726
          ],
          [
            18.673365,
            105.556333
          ],
          [
            18.673322,
            105.556348
          ],
          [
            18.673283,
            105.556373
          ],
          [
            18.673249,
            105.556405
          ],
          [
            18.673223,
            105.556445
          ],
          [
            18.673205,
            105.556489
          ],
          [
            18.673196,
            105.556536
          ],
          [
            18.673197,
            105.556584
          ],
          [
            18.673108,
            105.556917
          ],
          [
            18.67289,
            105.55713
          ],
          [
            18.671861,
            105.558134
          ],
          [
            18.671549,
            105.558437
          ],
          [
            18.671027,
            105.558946
          ],
          [
            18.670663,
            105.559302
          ],
          [
            18.670643,
            105.55932
          ],
          [
            18.670156,
            105.559779
          ],
          [
            18.669333,
            105.560554
          ],
          [
            18.668967,
            105.560898
          ],
          [
            18.668749,
            105.561121
          ],
          [
            18.668614,
            105.561236
          ],
          [
            18.668439,
            105.561384
          ],
          [
            18.668416,
            105.561401
          ],
          [
            18.668293,
            105.561494
          ],
          [
            18.668178,
            105.561567
          ],
          [
            18.667672,
            105.561727
          ],
          [
            18.667634,
            105.56174
          ],
          [
            18.666651,
            105.561987
          ],
          [
            18.666619,
            105.561989
          ],
          [
            18.666428,
            105.561996
          ],
          [
            18.666372,
            105.561989
          ],
          [
            18.666266,
            105.561975
          ],
          [
            18.666055,
            105.561924
          ],
          [
            18.665121,
            105.561658
          ],
          [
            18.665065,
            105.561833
          ],
          [
            18.665051,
            105.561838
          ],
          [
            18.665042,
            105.561843
          ],
          [
            18.665033,
            105.561858
          ],
          [
            18.665015,
            105.561903
          ],
          [
            18.664951,
            105.562112
          ],
          [
            18.664952,
            105.562144
          ],
          [
            18.664957,
            105.562162
          ],
          [
            18.664945,
            105.562249
          ],
          [
            18.664946,
            105.562266
          ],
          [
            18.664942,
            105.562296
          ],
          [
            18.664928,
            105.562327
          ],
          [
            18.664874,
            105.562374
          ],
          [
            18.664775,
            105.562429
          ],
          [
            18.664658,
            105.562484
          ],
          [
            18.664509,
            105.56256
          ],
          [
            18.66443,
            105.562598
          ],
          [
            18.664376,
            105.562618
          ],
          [
            18.664346,
            105.562624
          ],
          [
            18.664321,
            105.562625
          ],
          [
            18.664291,
            105.56268
          ],
          [
            18.664251,
            105.562814
          ],
          [
            18.664137,
            105.563234
          ],
          [
            18.664071,
            105.563401
          ],
          [
            18.663978,
            105.563584
          ],
          [
            18.663825,
            105.563821
          ],
          [
            18.663656,
            105.5641
          ],
          [
            18.663656,
            105.5641
          ],
          [
            18.663513,
            105.564294
          ],
          [
            18.663366,
            105.564482
          ],
          [
            18.663175,
            105.564675
          ],
          [
            18.662959,
            105.564871
          ],
          [
            18.662817,
            105.565028
          ],
          [
            18.662647,
            105.565198
          ],
          [
            18.662577,
            105.565273
          ],
          [
            18.662562,
            105.565303
          ],
          [
            18.662558,
            105.565348
          ],
          [
            18.662565,
            105.565403
          ],
          [
            18.662649,
            105.565739
          ]
        ]
      },
      {
        "route_id": "RT_04",
        "route_name": "Tuyến Cụm Làng Sen → Khu mộ bà Hoàng Thị Loan (Núi Động Tranh)",
        "start_poi": "KL_01",
        "end_poi": "KL_11",
        "distance_km": 8.09,
        "transport_mode": "Ô tô / Xe máy",
        "road_axis": "Cổng Làng Sen → Quốc lộ 46 → Đường tỉnh ĐT539 → Núi Động Tranh (xã Nam Giang)",
        "color": "#059669",
        "coordinates": [
          [
            18.67393,
            105.553988
          ],
          [
            18.67388,
            105.553956
          ],
          [
            18.673749,
            105.553872
          ],
          [
            18.673699,
            105.55384
          ],
          [
            18.673609,
            105.553783
          ],
          [
            18.673534,
            105.554026
          ],
          [
            18.673478,
            105.554207
          ],
          [
            18.673396,
            105.554453
          ],
          [
            18.673314,
            105.554642
          ],
          [
            18.673281,
            105.554692
          ],
          [
            18.673177,
            105.554852
          ],
          [
            18.67304,
            105.555064
          ],
          [
            18.672958,
            105.555218
          ],
          [
            18.672925,
            105.555347
          ],
          [
            18.672923,
            105.555425
          ],
          [
            18.672922,
            105.555453
          ],
          [
            18.672925,
            105.555487
          ],
          [
            18.672939,
            105.555611
          ],
          [
            18.672977,
            105.555726
          ],
          [
            18.673365,
            105.556333
          ],
          [
            18.673322,
            105.556348
          ],
          [
            18.673283,
            105.556373
          ],
          [
            18.673249,
            105.556405
          ],
          [
            18.673223,
            105.556445
          ],
          [
            18.673205,
            105.556489
          ],
          [
            18.673196,
            105.556536
          ],
          [
            18.673197,
            105.556584
          ],
          [
            18.673207,
            105.55663
          ],
          [
            18.673226,
            105.556674
          ],
          [
            18.673253,
            105.556712
          ],
          [
            18.673287,
            105.556744
          ],
          [
            18.673326,
            105.556767
          ],
          [
            18.67337,
            105.556782
          ],
          [
            18.673415,
            105.556786
          ],
          [
            18.67346,
            105.556781
          ],
          [
            18.673503,
            105.556765
          ],
          [
            18.673542,
            105.556741
          ],
          [
            18.673576,
            105.556708
          ],
          [
            18.67396,
            105.556684
          ],
          [
            18.676334,
            105.558009
          ],
          [
            18.676944,
            105.558566
          ],
          [
            18.679246,
            105.56067
          ],
          [
            18.680189,
            105.561531
          ],
          [
            18.682391,
            105.563583
          ],
          [
            18.682817,
            105.563993
          ],
          [
            18.683113,
            105.564251
          ],
          [
            18.683576,
            105.564578
          ],
          [
            18.683847,
            105.564805
          ],
          [
            18.684154,
            105.565059
          ],
          [
            18.684343,
            105.56518
          ],
          [
            18.684599,
            105.565206
          ],
          [
            18.68491,
            105.565196
          ],
          [
            18.684887,
            105.565384
          ],
          [
            18.684883,
            105.565536
          ],
          [
            18.684931,
            105.566163
          ],
          [
            18.684993,
            105.566845
          ],
          [
            18.684998,
            105.566907
          ],
          [
            18.68506,
            105.567593
          ],
          [
            18.685087,
            105.567887
          ],
          [
            18.685125,
            105.56831
          ],
          [
            18.685148,
            105.568565
          ],
          [
            18.685167,
            105.568773
          ],
          [
            18.68522,
            105.569366
          ],
          [
            18.685239,
            105.56957
          ],
          [
            18.68536,
            105.5709
          ],
          [
            18.685363,
            105.571249
          ],
          [
            18.685333,
            105.57145
          ],
          [
            18.685259,
            105.571753
          ],
          [
            18.684628,
            105.574318
          ],
          [
            18.684621,
            105.574351
          ],
          [
            18.684537,
            105.574688
          ],
          [
            18.684491,
            105.574837
          ],
          [
            18.684422,
            105.575064
          ],
          [
            18.68432,
            105.5753
          ],
          [
            18.684143,
            105.575715
          ],
          [
            18.684126,
            105.575752
          ],
          [
            18.683975,
            105.576093
          ],
          [
            18.683811,
            105.576464
          ],
          [
            18.683651,
            105.576826
          ],
          [
            18.683538,
            105.577082
          ],
          [
            18.683472,
            105.577221
          ],
          [
            18.68327,
            105.577644
          ],
          [
            18.682576,
            105.579077
          ],
          [
            18.682215,
            105.579981
          ],
          [
            18.683315,
            105.580516
          ],
          [
            18.683344,
            105.58053
          ],
          [
            18.684198,
            105.581034
          ],
          [
            18.684848,
            105.58171
          ],
          [
            18.685733,
            105.58304
          ],
          [
            18.686364,
            105.584021
          ],
          [
            18.686997,
            105.585042
          ],
          [
            18.687443,
            105.58571
          ],
          [
            18.687507,
            105.585806
          ],
          [
            18.687829,
            105.586316
          ],
          [
            18.689809,
            105.589393
          ],
          [
            18.690084,
            105.589793
          ],
          [
            18.690447,
            105.590375
          ],
          [
            18.690541,
            105.590524
          ],
          [
            18.690966,
            105.591171
          ],
          [
            18.69132,
            105.591725
          ],
          [
            18.6917,
            105.592323
          ],
          [
            18.692197,
            105.593095
          ],
          [
            18.692603,
            105.593766
          ],
          [
            18.692794,
            105.594091
          ],
          [
            18.693195,
            105.594804
          ],
          [
            18.693457,
            105.595278
          ],
          [
            18.693742,
            105.595348
          ],
          [
            18.694006,
            105.595409
          ],
          [
            18.694236,
            105.595464
          ],
          [
            18.694875,
            105.595604
          ],
          [
            18.695258,
            105.595694
          ],
          [
            18.695395,
            105.59572
          ],
          [
            18.695483,
            105.595733
          ],
          [
            18.695534,
            105.595736
          ],
          [
            18.695602,
            105.595737
          ],
          [
            18.695755,
            105.595724
          ],
          [
            18.695836,
            105.595712
          ],
          [
            18.695911,
            105.595695
          ],
          [
            18.695993,
            105.595672
          ],
          [
            18.696068,
            105.595644
          ],
          [
            18.696136,
            105.595615
          ],
          [
            18.69627,
            105.595552
          ],
          [
            18.696386,
            105.595482
          ],
          [
            18.696481,
            105.595411
          ],
          [
            18.696545,
            105.595354
          ],
          [
            18.696649,
            105.595246
          ],
          [
            18.696858,
            105.595019
          ],
          [
            18.69754,
            105.594298
          ],
          [
            18.698151,
            105.59364
          ],
          [
            18.698227,
            105.593568
          ],
          [
            18.698299,
            105.593506
          ],
          [
            18.698373,
            105.593447
          ],
          [
            18.698439,
            105.593403
          ],
          [
            18.698515,
            105.593359
          ],
          [
            18.698607,
            105.593315
          ],
          [
            18.698766,
            105.593253
          ],
          [
            18.698952,
            105.593182
          ],
          [
            18.699426,
            105.593012
          ],
          [
            18.699663,
            105.592942
          ],
          [
            18.699913,
            105.592877
          ],
          [
            18.700214,
            105.592812
          ],
          [
            18.700514,
            105.592742
          ],
          [
            18.701086,
            105.592615
          ],
          [
            18.701334,
            105.592565
          ],
          [
            18.7019,
            105.592431
          ],
          [
            18.702215,
            105.59236
          ],
          [
            18.70251,
            105.59229
          ],
          [
            18.702686,
            105.592251
          ],
          [
            18.702917,
            105.592199
          ],
          [
            18.703854,
            105.591987
          ],
          [
            18.704034,
            105.591941
          ],
          [
            18.704173,
            105.591902
          ],
          [
            18.704237,
            105.59188
          ],
          [
            18.704306,
            105.59185
          ],
          [
            18.704441,
            105.591775
          ],
          [
            18.704503,
            105.591726
          ],
          [
            18.70457,
            105.591663
          ],
          [
            18.704634,
            105.591592
          ],
          [
            18.70472,
            105.591483
          ],
          [
            18.704773,
            105.5914
          ],
          [
            18.704817,
            105.591323
          ],
          [
            18.704853,
            105.591246
          ],
          [
            18.704883,
            105.591165
          ],
          [
            18.704908,
            105.591063
          ],
          [
            18.704944,
            105.590889
          ],
          [
            18.704974,
            105.590702
          ],
          [
            18.705027,
            105.590352
          ],
          [
            18.705054,
            105.590178
          ],
          [
            18.705079,
            105.590053
          ],
          [
            18.705097,
            105.589958
          ],
          [
            18.705106,
            105.589912
          ],
          [
            18.705125,
            105.589817
          ],
          [
            18.705143,
            105.589731
          ],
          [
            18.705171,
            105.589563
          ],
          [
            18.705212,
            105.589276
          ],
          [
            18.705261,
            105.589261
          ],
          [
            18.70532,
            105.589228
          ],
          [
            18.70535,
            105.589203
          ],
          [
            18.705372,
            105.589173
          ],
          [
            18.705415,
            105.589073
          ],
          [
            18.705442,
            105.588993
          ],
          [
            18.705476,
            105.58886
          ],
          [
            18.705616,
            105.588235
          ],
          [
            18.705641,
            105.588113
          ],
          [
            18.705646,
            105.588088
          ],
          [
            18.705695,
            105.588051
          ],
          [
            18.705818,
            105.587964
          ],
          [
            18.70585,
            105.587945
          ],
          [
            18.705909,
            105.58792
          ],
          [
            18.705944,
            105.587912
          ],
          [
            18.706027,
            105.587901
          ],
          [
            18.706191,
            105.587889
          ],
          [
            18.706364,
            105.587887
          ],
          [
            18.706418,
            105.587878
          ],
          [
            18.706447,
            105.587868
          ],
          [
            18.706472,
            105.587857
          ],
          [
            18.706493,
            105.587842
          ],
          [
            18.706537,
            105.587798
          ],
          [
            18.70677,
            105.58754
          ],
          [
            18.706889,
            105.587426
          ],
          [
            18.706953,
            105.587371
          ],
          [
            18.707052,
            105.587296
          ],
          [
            18.707263,
            105.587145
          ],
          [
            18.707394,
            105.587044
          ],
          [
            18.707549,
            105.586909
          ],
          [
            18.707654,
            105.586816
          ],
          [
            18.707742,
            105.586732
          ],
          [
            18.707884,
            105.586614
          ],
          [
            18.708118,
            105.586449
          ],
          [
            18.708314,
            105.586324
          ],
          [
            18.708385,
            105.586293
          ],
          [
            18.708454,
            105.586271
          ],
          [
            18.708585,
            105.586237
          ],
          [
            18.70861,
            105.586228
          ],
          [
            18.708629,
            105.586217
          ],
          [
            18.708648,
            105.586198
          ],
          [
            18.708664,
            105.586171
          ],
          [
            18.708724,
            105.586045
          ],
          [
            18.708782,
            105.585953
          ],
          [
            18.708804,
            105.585928
          ],
          [
            18.708824,
            105.585913
          ],
          [
            18.708852,
            105.5859
          ],
          [
            18.708798,
            105.58582
          ],
          [
            18.70868,
            105.585626
          ],
          [
            18.708629,
            105.585523
          ],
          [
            18.708571,
            105.585391
          ],
          [
            18.708524,
            105.585265
          ],
          [
            18.708495,
            105.585177
          ],
          [
            18.708459,
            105.585085
          ],
          [
            18.708426,
            105.585004
          ],
          [
            18.708391,
            105.58493
          ],
          [
            18.708353,
            105.584864
          ],
          [
            18.708278,
            105.584746
          ],
          [
            18.708171,
            105.584598
          ],
          [
            18.708098,
            105.584469
          ],
          [
            18.708078,
            105.584408
          ],
          [
            18.708065,
            105.584328
          ]
        ]
      }
    ],
    "internalRoute": [
      [
        18.673925,
        105.553985
      ],
      [
        18.673654,
        105.553811
      ],
      [
        18.67359,
        105.553844
      ],
      [
        18.673534,
        105.554026
      ],
      [
        18.673571,
        105.554057
      ],
      [
        18.673741,
        105.554168
      ],
      [
        18.673955,
        105.554306
      ],
      [
        18.673999,
        105.554335
      ],
      [
        18.67407,
        105.55428
      ],
      [
        18.674101,
        105.554278
      ],
      [
        18.67423,
        105.554374
      ],
      [
        18.674235,
        105.554404
      ],
      [
        18.674207,
        105.554494
      ],
      [
        18.674256,
        105.554528
      ],
      [
        18.674406,
        105.554644
      ],
      [
        18.674505,
        105.554722
      ],
      [
        18.674605,
        105.554799
      ],
      [
        18.67461,
        105.554815
      ],
      [
        18.674608,
        105.554832
      ],
      [
        18.674571,
        105.554892
      ],
      [
        18.67448,
        105.554865
      ],
      [
        18.67435,
        105.554863
      ],
      [
        18.674154,
        105.554859
      ],
      [
        18.674284,
        105.554861
      ],
      [
        18.67448,
        105.554865
      ],
      [
        18.674534,
        105.554952
      ],
      [
        18.674423,
        105.555131
      ],
      [
        18.674308,
        105.555307
      ],
      [
        18.674192,
        105.555482
      ],
      [
        18.674154,
        105.555541
      ],
      [
        18.674088,
        105.555627
      ],
      [
        18.674154,
        105.555541
      ],
      [
        18.674269,
        105.555365
      ],
      [
        18.674385,
        105.55519
      ],
      [
        18.674534,
        105.554952
      ],
      [
        18.674608,
        105.554832
      ],
      [
        18.67461,
        105.554815
      ],
      [
        18.674605,
        105.554799
      ],
      [
        18.674455,
        105.554683
      ],
      [
        18.674356,
        105.554605
      ],
      [
        18.674256,
        105.554528
      ],
      [
        18.674207,
        105.554494
      ],
      [
        18.674235,
        105.554404
      ],
      [
        18.67423,
        105.554374
      ],
      [
        18.674101,
        105.554278
      ],
      [
        18.67407,
        105.55428
      ],
      [
        18.673999,
        105.554335
      ],
      [
        18.673912,
        105.554278
      ],
      [
        18.673758,
        105.554515
      ],
      [
        18.67368,
        105.554633
      ],
      [
        18.673603,
        105.554752
      ],
      [
        18.673533,
        105.554867
      ],
      [
        18.67349,
        105.554837
      ],
      [
        18.673339,
        105.555077
      ],
      [
        18.673188,
        105.555318
      ],
      [
        18.673151,
        105.555378
      ],
      [
        18.673063,
        105.555369
      ],
      [
        18.672922,
        105.555425
      ],
      [
        18.672925,
        105.555487
      ],
      [
        18.672939,
        105.555611
      ],
      [
        18.672977,
        105.555726
      ],
      [
        18.673055,
        105.555847
      ],
      [
        18.673132,
        105.555969
      ],
      [
        18.673249,
        105.556151
      ],
      [
        18.673365,
        105.556333
      ],
      [
        18.67341,
        105.556327
      ],
      [
        18.673455,
        105.556332
      ],
      [
        18.673498,
        105.556346
      ],
      [
        18.673538,
        105.55637
      ],
      [
        18.673572,
        105.556401
      ],
      [
        18.673584,
        105.556419
      ],
      [
        18.673737,
        105.556276
      ],
      [
        18.673839,
        105.556182
      ],
      [
        18.673941,
        105.556086
      ],
      [
        18.674043,
        105.555992
      ],
      [
        18.674094,
        105.555944
      ],
      [
        18.674239,
        105.55608
      ],
      [
        18.674431,
        105.556259
      ],
      [
        18.674527,
        105.556348
      ],
      [
        18.674609,
        105.556334
      ],
      [
        18.674746,
        105.556099
      ],
      [
        18.674815,
        105.555982
      ],
      [
        18.674771,
        105.555867
      ],
      [
        18.674728,
        105.555751
      ],
      [
        18.674722,
        105.555718
      ],
      [
        18.674724,
        105.555707
      ],
      [
        18.674884,
        105.555474
      ],
      [
        18.674964,
        105.555357
      ],
      [
        18.67505,
        105.555328
      ],
      [
        18.675246,
        105.555226
      ],
      [
        18.675238,
        105.555033
      ],
      [
        18.675246,
        105.555226
      ],
      [
        18.67505,
        105.555328
      ],
      [
        18.674964,
        105.555357
      ],
      [
        18.674804,
        105.55559
      ],
      [
        18.674724,
        105.555707
      ],
      [
        18.674724,
        105.555733
      ],
      [
        18.674728,
        105.555751
      ],
      [
        18.674771,
        105.555867
      ],
      [
        18.67486,
        105.556101
      ],
      [
        18.674904,
        105.55622
      ],
      [
        18.674933,
        105.556272
      ],
      [
        18.674952,
        105.556299
      ],
      [
        18.674973,
        105.556321
      ],
      [
        18.67508,
        105.556409
      ],
      [
        18.675188,
        105.556496
      ],
      [
        18.675341,
        105.556385
      ],
      [
        18.675366,
        105.556305
      ],
      [
        18.675455,
        105.556359
      ],
      [
        18.675485,
        105.556353
      ],
      [
        18.675515,
        105.55636
      ],
      [
        18.675539,
        105.556379
      ],
      [
        18.675556,
        105.556406
      ],
      [
        18.67559,
        105.556415
      ],
      [
        18.675612,
        105.556477
      ],
      [
        18.675626,
        105.556527
      ],
      [
        18.675807,
        105.55687
      ],
      [
        18.675841,
        105.556875
      ],
      [
        18.675866,
        105.556934
      ],
      [
        18.675989,
        105.557119
      ],
      [
        18.676049,
        105.5572
      ],
      [
        18.6761,
        105.557244
      ],
      [
        18.676204,
        105.557294
      ],
      [
        18.676259,
        105.557306
      ],
      [
        18.676408,
        105.5573
      ],
      [
        18.676433,
        105.557077
      ],
      [
        18.676458,
        105.556853
      ],
      [
        18.676484,
        105.55663
      ],
      [
        18.676517,
        105.556332
      ],
      [
        18.676543,
        105.556108
      ],
      [
        18.676551,
        105.556034
      ],
      [
        18.67636,
        105.556019
      ],
      [
        18.676234,
        105.55601
      ],
      [
        18.676551,
        105.556034
      ],
      [
        18.676569,
        105.555881
      ],
      [
        18.676581,
        105.555751
      ],
      [
        18.6766,
        105.555557
      ],
      [
        18.676479,
        105.555477
      ],
      [
        18.676299,
        105.555356
      ],
      [
        18.676118,
        105.555236
      ],
      [
        18.675877,
        105.555075
      ],
      [
        18.675816,
        105.555035
      ],
      [
        18.675788,
        105.554956
      ],
      [
        18.675696,
        105.554954
      ],
      [
        18.675394,
        105.554754
      ],
      [
        18.675334,
        105.554713
      ],
      [
        18.675344,
        105.554605
      ],
      [
        18.675363,
        105.554597
      ],
      [
        18.67538,
        105.554582
      ],
      [
        18.6754,
        105.554546
      ],
      [
        18.67541,
        105.554515
      ],
      [
        18.675415,
        105.554489
      ],
      [
        18.675394,
        105.554432
      ],
      [
        18.67537,
        105.554348
      ],
      [
        18.675266,
        105.554262
      ],
      [
        18.67511,
        105.554132
      ],
      [
        18.675079,
        105.554124
      ],
      [
        18.675048,
        105.554125
      ],
      [
        18.675034,
        105.554135
      ],
      [
        18.674927,
        105.554139
      ],
      [
        18.674882,
        105.554114
      ],
      [
        18.674863,
        105.554089
      ],
      [
        18.674727,
        105.554041
      ],
      [
        18.674863,
        105.554089
      ],
      [
        18.674944,
        105.554068
      ],
      [
        18.675025,
        105.554014
      ],
      [
        18.675284,
        105.554011
      ],
      [
        18.675459,
        105.554007
      ],
      [
        18.675575,
        105.554004
      ],
      [
        18.675776,
        105.554007
      ],
      [
        18.676045,
        105.554012
      ],
      [
        18.676042,
        105.554307
      ],
      [
        18.67604,
        105.554528
      ],
      [
        18.676039,
        105.554675
      ],
      [
        18.676042,
        105.55438
      ],
      [
        18.676044,
        105.554159
      ],
      [
        18.676045,
        105.554012
      ],
      [
        18.676122,
        105.554015
      ],
      [
        18.676318,
        105.553996
      ],
      [
        18.676514,
        105.553976
      ],
      [
        18.676647,
        105.553976
      ],
      [
        18.67678,
        105.553975
      ],
      [
        18.676777,
        105.554045
      ],
      [
        18.676772,
        105.554114
      ],
      [
        18.677104,
        105.554164
      ],
      [
        18.677437,
        105.554215
      ],
      [
        18.67743,
        105.554435
      ],
      [
        18.677425,
        105.554582
      ],
      [
        18.677432,
        105.554362
      ],
      [
        18.677437,
        105.554215
      ],
      [
        18.677171,
        105.554175
      ],
      [
        18.676772,
        105.554114
      ],
      [
        18.676786,
        105.553908
      ],
      [
        18.676795,
        105.55377
      ],
      [
        18.676849,
        105.553422
      ],
      [
        18.676862,
        105.553319
      ],
      [
        18.676861,
        105.553202
      ],
      [
        18.676861,
        105.553144
      ],
      [
        18.677339,
        105.553102
      ],
      [
        18.676861,
        105.553144
      ],
      [
        18.67659,
        105.55318
      ],
      [
        18.676184,
        105.553235
      ],
      [
        18.676161,
        105.553136
      ],
      [
        18.676123,
        105.552956
      ],
      [
        18.676111,
        105.552896
      ],
      [
        18.676094,
        105.552841
      ],
      [
        18.67605,
        105.55273
      ],
      [
        18.675949,
        105.552509
      ],
      [
        18.675874,
        105.552376
      ],
      [
        18.67581,
        105.552425
      ],
      [
        18.675738,
        105.552484
      ],
      [
        18.67569,
        105.552518
      ],
      [
        18.675603,
        105.552573
      ],
      [
        18.675484,
        105.552637
      ],
      [
        18.675463,
        105.552651
      ],
      [
        18.675455,
        105.552664
      ],
      [
        18.675453,
        105.552688
      ],
      [
        18.675457,
        105.552704
      ],
      [
        18.675487,
        105.552774
      ]
    ],
    "starGlobal3D": {
      "projectId": "212334",
      "tourUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/",
      "defaultStartUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_flycam-view_(1)&startactions=lookat(27.64,27.87,126.52,0,0);",
      "groundOverlay": {
        "uuid": "map-0923828422",
        "imageUrl": "https://sanpham.starglobal3d.vn/smart-heritage-3d/kdt-kim-lien/upload/image/map-kim-lien.png",
        "langSenMapUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/ban-do-cum-di-tich-lang-sen_rev02.jpg",
        "center": [
          18.674956545274892,
          105.55503665730657
        ],
        "bounds": [
          [
            18.671969,
            105.552202
          ],
          [
            18.677976,
            105.558176
          ]
        ]
      },
      "infoGroups": [
        {
          "uuid": "sg3d_478357846",
          "order": 1,
          "title": "Khuôn viên Khu di tích Kim Liên",
          "nameVn": "Khuôn viên Khu di tích Kim Liên",
          "nameEn": "Kim Lien Relic Area campus",
          "scene360": "scene_flycam-view_(1)",
          "audioViNuUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audio/thuyet_minh_kim_lien/Toan_cang_tren_cao_cong_vao.mp3",
          "audioNuVi": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audio/thuyet_minh_kim_lien/Toan_cang_tren_cao_cong_vao.mp3",
          "audioNamVi": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audio/thuyet_minh_kim_lien/Toan_cang_tren_cao_cong_vao.mp3",
          "audioNuEn": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2024-05-15/scene_flycam-view_(1)_Nu_en.mp3",
          "audioNamEn": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2024-05-15/scene_flycam-view_(1)_Nam_en.mp3",
          "thumbnail": "https://s3.hcm-1.cloud.cmctelecom.vn/starglobal-3d/smart-heritage-3d/kdt-kim-lien/gd2/panos/03_khu_hoi_truong_trung_tam_du_lieu_va_nha_luu_niem_cua_nuoc_cong_hoa_dan_chu_nhan_dan_Lao.tiles/thumb.jpg",
          "htmlVn": "<p style=\"text-align:center\"><span style=\"color:#000000\"><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><strong>KHU DI T&Iacute;CH KIM LI&Ecirc;N</strong></span></span></span></p>\n\n<p><span style=\"color:#000000\"><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\">Khu di t&iacute;ch Kim Li&ecirc;n, nằm tr&ecirc;n địa b&agrave;n x&atilde; Kim Li&ecirc;n, huyện Nam Đ&agrave;n, tỉnh Nghệ An, từ l&acirc;u đ&atilde; đi v&agrave;o t&acirc;m thức v&agrave; quen thuộc với triệu triệu người d&acirc;n Việt Nam.</span></span></span></p>\n\n<p><span style=\"color:#000000\"><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\">Đ&acirc;y l&agrave; nơi Chủ tịch Hồ Ch&iacute; Minh sinh ra, nơi hội tụ t&igrave;nh cảm của đồng b&agrave;o, chiến sỹ cả nước v&agrave; bầu bạn năm ch&acirc;u; l&agrave; địa chỉ đỏ trong việc gi&aacute;o dục truyền thống y&ecirc;u nước v&agrave; &yacute; ch&iacute; c&aacute;ch mạng.</span></span></span></p>\n\n<p><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"color:#000000\">Khu di t&iacute;ch Kim Li&ecirc;n được th&agrave;nh lập từ năm 1956, với diện t&iacute;ch 205ha, đ&acirc;y l&agrave; một trong những </span><u><a href=\"https://www.vietnamplus.vn/tags/Di-t%c3%adch-qu%e1%bb%91c-gia-%c4%91%e1%ba%b7c-bi%e1%bb%87t.vnp\">di t&iacute;ch quốc gia đặc biệt</a></u><span style=\"color:#000000\"> tại Việt Nam về Chủ tịch Hồ Ch&iacute; Minh, g&oacute;p phần l&agrave;m phong ph&uacute; kho t&agrave;ng di sản Việt Nam.</span></span></span></p>\n\n<p style=\"text-align:center\">&nbsp;</p>\n\n<p style=\"text-align:center\"><span style=\"color:#000000\"><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><img alt=\"\" src=\"https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/image/anh-thuyet-minh/toan-canh-tren-cao.png\" style=\"height:569px; width:1000px\" /></span></span></span></p>\n\n<p style=\"text-align:center\"><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"color:#000000\">Cre:</span><span style=\"color:#2980b9\"> </span><a href=\"https://sanpham.starglobal3d.com/\">https://sanpham.starglobal3d.com</a></span></span></p>\n\n<p><span style=\"color:#000000\"><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\">Khu di t&iacute;ch Kim Li&ecirc;n l&agrave; nơi lưu giữ nhiều t&agrave;i liệu, hiện vật, kh&ocirc;ng gian văn h&oacute;a-lịch sử về thời ni&ecirc;n thiếu của Chủ tịch Hồ Ch&iacute; Minh v&agrave; hai lần B&aacute;c về thăm qu&ecirc;. C&aacute;c di t&iacute;ch đ&atilde; được bảo tồn v&agrave; t&ocirc;n tạo tại Khu di t&iacute;ch Kim Li&ecirc;n gồm hai cụm di t&iacute;ch ch&iacute;nh v&agrave; h&agrave;ng chục di t&iacute;ch th&agrave;nh phần.</span></span></span></p>\n\n<p><span style=\"color:#000000\"><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\">Đặc biệt, năm 1969, Chủ tịch Hồ Ch&iacute; Minh qua đời, để tưởng nhớ c&ocirc;ng lao của L&atilde;nh tụ k&iacute;nh y&ecirc;u, Tỉnh ủy, Ủy ban Nh&acirc;n d&acirc;n tỉnh Nghệ An đ&atilde; quyết định trưng b&agrave;y chuy&ecirc;n đề về qu&ecirc; hương, gia đ&igrave;nh, thời ni&ecirc;n thiếu của Chủ tịch Hồ Ch&iacute; Minh v&agrave; hai lần Người về thăm qu&ecirc;. Thể theo nguyện vọng của đồng b&agrave;o, đồng ch&iacute;, ng&ocirc;i nh&agrave; tưởng niệm Chủ tịch Hồ Ch&iacute; Minh được x&acirc;y dựng để đồng b&agrave;o trong nước v&agrave; quốc tế c&oacute; thể d&acirc;ng hoa, d&acirc;ng hương tưởng niệm Người.</span></span></span></p>\n\n<p style=\"text-align:center\"><span style=\"color:#000000\"><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><img alt=\"\" src=\"https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/image/anh-thuyet-minh/toan-canh-tren-cao-1.png\" style=\"height:588px; width:1000px\" /></span></span></span></p>\n\n<p style=\"text-align:center\"><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"color:#000000\">Cre:</span><span style=\"color:#2c3e50\"> </span><a href=\"https://sanpham.starglobal3d.com/\">https://sanpham.starglobal3d.com</a></span></span></p>\n\n<p><span style=\"color:#000000\"><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\">Từ khi mở cửa đ&oacute;n kh&aacute;ch tham quan, Khu di t&iacute;ch Kim Li&ecirc;n đ&atilde; đ&oacute;n tiếp tr&ecirc;n 30 triệu lượt người. Trung b&igrave;nh h&agrave;ng năm số lượng kh&aacute;ch tới thăm viếng, b&aacute;o c&ocirc;ng với B&aacute;c ng&agrave;y một tăng cao từ 1,5-1,8 triệu lượt người. Về đ&acirc;y, du kh&aacute;ch được tham quan qu&ecirc; nội v&agrave; qu&ecirc; ngoại của B&aacute;c Hồ, nơi lưu giữ những hiện vật gắn với cuộc sống, sinh hoạt b&igrave;nh dị h&agrave;ng ng&agrave;y của Người thời thơ ấu. Ng&ocirc;i nh&agrave; tranh đơn sơ lợp bằng m&aacute;i l&aacute;, khu vườn y&ecirc;n tĩnh c&oacute; trồng c&aacute;c c&acirc;y ăn quả như ổi, cam...; c&oacute; h&agrave;ng r&agrave;o d&acirc;m bụt v&agrave; tất cả được bao bọc bởi những lũy tre l&agrave;ng &ecirc;m đềm tạo cho du kh&aacute;ch c&oacute; cảm gi&aacute;c gần gũi, th&acirc;n thương.</span></span></span></p>\n\n<p><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"color:#000000\">Cre:</span><a href=\"https://www.vietnamplus.vn/\">https://www.vietnamplus.vn/</a></span></span></p>\n",
          "htmlEn": "<p style=\"text-align:center\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\"><strong>THE KIM LI&Ecirc;N MUSEUM</strong></span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">The Kim Lien historical site, located in Kim Lien commune, Nam Dan district, Nghe An province, has long been ingrained in the consciousness of millions of Vietnamese people. This is where President Ho Chi Minh was born, where the sentiments of the people, soldiers from across the country, and international friends converge; it is also a symbol of patriotic education and revolutionary willpower.</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">The Kim Lien historical site was established in 1956, with an area of 205 hectares, and is one of the special national historical sites in Vietnam dedicated to President Ho Chi Minh, contributing to enriching the treasure trove of Vietnamese cultural heritage.</span></span></p>\n\n<p style=\"text-align:center\">&nbsp;</p>\n\n<p style=\"text-align:center\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\"><img alt=\"\" src=\"https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/image/anh-thuyet-minh/toan-canh-tren-cao.png\" style=\"height:569px; width:1000px\" /></span></span></p>\n\n<p style=\"text-align:center\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Cre: <a href=\"https://sanpham.starglobal3d.com/\">https://sanpham.starglobal3d.com</a></span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">The Kim Lien historical site preserves numerous documents, artifacts, and cultural-historical spaces related to President Ho Chi Minh&#39;s adolescence and his two visits to his hometown. The historical site consists of two main clusters and dozens of component monuments that have been preserved and restored.</span></span></p>\n\n<p>&nbsp;</p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Especially, in 1969, after President Ho Chi Minh passed away, to commemorate the beloved leader&#39;s contributions, the Provincial Party Committee and People&#39;s Committee of Nghe An province decided to display an exhibition on President Ho Chi Minh&#39;s hometown, family, and adolescence as well as his two visits to his hometown. According to the people&#39;s wishes, the memorial house of President Ho Chi Minh was built so that people in Vietnam and around the world can offer flowers and incense to commemorate him.</span></span></p>\n\n<p style=\"text-align:center\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\"><img alt=\"\" src=\"https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/image/anh-thuyet-minh/toan-canh-tren-cao-1.png\" style=\"height:588px; width:1000px\" /></span></span></p>\n\n<p style=\"text-align:center\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Cre: <a href=\"https://sanpham.starglobal3d.com/\">https://sanpham.starglobal3d.com</a></span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Since opening its doors to visitors, the Kim Lien Historical Site has welcomed over 30 million people. The average number of visitors who come to pay tribute to Uncle Ho has been steadily increasing, ranging from 1.5 to 1.8 million people each year. Here, tourists can explore both the homeland and birthplace of Uncle Ho, where artifacts from his childhood and everyday life are preserved. The simple bamboo hut, covered with a thatched roof, the quiet garden with fruit trees such as guava and orange, the fence of bamboo, all surrounded by peaceful village lanes, create a sense of closeness and affection for visitors.</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Cre:<a href=\"https://www.vietnamplus.vn/\">https://www.vietnamplus.vn/</a>&nbsp;</span></span></p>\n",
          "summaryVn": "KHU DI TÍCH KIM LIÊN \n\n Khu di tích Kim Liên, nằm trên địa bàn xã Kim Liên, huyện Nam Đàn, tỉnh Nghệ An, từ lâu đã đi vào tâm thức và quen thuộc với triệu triệu người dân Việt Nam. \n\n Đây là nơi Chủ tịch Hồ Chí Minh sinh ra, nơi hội tụ tình cảm của đồng bào, chiến sỹ cả nước và bầu bạn năm châu; là địa chỉ đỏ trong việc giáo dục truyền thống yêu nước và ý chí cách mạng. \n\n Khu di tích Kim Liên được thành lập từ năm 1956, với diện tích 205ha, đây là một trong những di tích quốc gia đặc biệt tại Việt Nam về Chủ tịch Hồ Chí Minh, góp phần làm phong phú kho tàng di sản Việt Nam. \n\n Cre: https://sanpham.starglobal3d.com \n\n Khu di tích Kim Liên là nơi lưu giữ nhiều tài liệu, hiện vật, không gian văn hóa-lịch sử về thời niên thiếu của Chủ tịch Hồ Chí Minh và hai lần Bác về thăm quê. Các di tích đã được bảo tồn và tôn tạo tại Khu di tích Kim Liên gồm hai cụm di tích chính và hàng chục di tích thành phần. \n\n Đặc biệt, năm 1969, Chủ tịch Hồ Chí Minh qua đời, để tưởng nhớ công lao của Lãnh tụ kính yêu, Tỉnh ủy, Ủy ban Nhân dân tỉnh Nghệ An đã quyết định trưng bày chuyên đề về quê hương, gia đình, thời niên thiếu của Chủ tịch Hồ Chí Minh và hai lần Người về thăm quê. Thể theo nguyện vọng của đồng bào, đồng chí, ngôi nhà tưởng niệm Chủ tịch Hồ Chí Minh được xây dựng để đồng bào trong nước và quốc tế có thể dâng hoa, dâng hương tưởng niệm Người. \n\n Cre: https://sanpham.starglobal3d.com \n\n Từ khi mở cửa đón khách tham quan, Khu di tích Kim Liên đã đón tiếp trên 30 triệu lượt người. Trung bình hàng năm số lượng khách tới thăm viếng, báo công với Bác ngày một tăng cao từ 1,5-1,8 triệu lượt người. Về đây, du khách được tham quan quê nội và quê ngoại của Bác Hồ, nơi lưu giữ những hiện vật gắn với cuộc sống, sinh hoạt bình dị hàng ngày của Người thời thơ ấu. Ngôi nhà tranh đơn sơ lợp bằng mái lá, khu vườn yên tĩnh có trồng các cây ăn quả như ổi, cam...; có hàng rào dâm bụt và tất cả được bao bọc bởi những lũy tre làng êm đềm tạo cho du khách có cảm giác gần gũi, thân thương. \n\n Cre: https://www.vietnamplus.vn/",
          "summaryEn": "THE KIM LIÊN MUSEUM \n\n The Kim Lien historical site, located in Kim Lien commune, Nam Dan district, Nghe An province, has long been ingrained in the consciousness of millions of Vietnamese people. This is where President Ho Chi Minh was born, where the sentiments of the people, soldiers from across the country, and international friends converge; it is also a symbol of patriotic education and revolutionary willpower. \n\n The Kim Lien historical site was established in 1956, with an area of 205 hectares, and is one of the special national historical sites in Vietnam dedicated to President Ho Chi Minh, contributing to enriching the treasure trove of Vietnamese cultural heritage. \n\n Cre: https://sanpham.starglobal3d.com \n\n The Kim Lien historical site preserves numerous documents, artifacts, and cultural-historical spaces related to President Ho Chi Minh's adolescence and his two visits to his hometown. The historical site consists of two main clusters and dozens of component monuments that have been preserved and restored. \n\n Especially, in 1969, after President Ho Chi Minh passed away, to commemorate the beloved leader's contributions, the Provincial Party Committee and People's Committee of Nghe An province decided to display an exhibition on President Ho Chi Minh's hometown, family, and adolescence as well as his two visits to his hometown. According to the people's wishes, the memorial house of President Ho Chi Minh was built so that people in Vietnam and around the world can offer flowers and incense to commemorate him. \n\n Cre: https://sanpham.starglobal3d.com \n\n Since opening its doors to visitors, the Kim Lien Historical Site has welcomed over 30 million people. The average number of visitors who come to pay tribute to Uncle Ho has been steadily increasing, ranging from 1.5 to 1.8 million people each year. Here, tourists can explore both the homeland and birthplace of Uncle Ho, where artifacts from his childhood and everyday life are preserved. The simple bamboo hut, covered with a thatched roof, the quiet garden with fruit trees such as guava and orange, the fence of bamboo, all surrounded by peaceful village lanes, create a sense of closeness and affection for visitors. \n\n Cre: https://www.vietnamplus.vn/"
        },
        {
          "uuid": "sg3d_187576630",
          "order": 2,
          "title": "Các hộ láng giềng của Bác ở Làng Sen",
          "nameVn": "Các hộ láng giềng của Bác ở Làng Sen",
          "nameEn": "Uncle Ho's neighbors in Sen Village",
          "scene360": "scene_05_khu_vuc_Ho_Lang_Gieng",
          "audioViNuUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audio/thuyet_minh_kim_lien/hoang_my_danh_khai_xuan_tieng.mp3",
          "audioNuVi": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audio/thuyet_minh_kim_lien/hoang_my_danh_khai_xuan_tieng.mp3",
          "audioNamVi": null,
          "audioNuEn": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2024-05-16/scene_ho-lang-gieng-nguyen-danh-khai-view_(1)_Nu_en.mp3",
          "audioNamEn": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2024-05-16/scene_ho-lang-gieng-nguyen-danh-khai-view_(1)_Nam_en.mp3",
          "thumbnail": "https://s3.hcm-1.cloud.cmctelecom.vn/starglobal-3d/smart-heritage-3d/kdt-kim-lien/gd2/panos/05_khu_vuc_Ho_Lang_Gieng.tiles/thumb.jpg",
          "htmlVn": "<p style=\"text-align:center\"><span style=\"font-size:22px\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><strong>PHỤC DỰNG C&Aacute;C HỘ L&Aacute;NG GIỀNG</strong></span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Sau một năm khởi c&ocirc;ng phục dựng, 3 ng&ocirc;i nh&agrave; của ba hộ l&aacute;ng giềng Cụ Nguyễn Sinh Sắc - th&acirc;n phụ của B&aacute;c Hồ tại L&agrave;ng Sen, x&atilde; Kim Li&ecirc;n, huyện Nam Đ&agrave;n, tỉnh Nghệ An đ&atilde; ho&agrave;n th&agrave;nh.</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Đ&oacute; l&agrave; nh&agrave; của ba cụ Vương Ho&agrave;ng Mỹ, Nguyễn Danh Khai v&agrave; Ho&agrave;ng Xu&acirc;n Tiệng - những người h&agrave;ng x&oacute;m, l&aacute;ng giềng c&ugrave;ng thời với Cụ Nguyễn Sinh Sắc.</span></span></p>\n\n<p>&nbsp;</p>\n\n<p style=\"text-align:center\"><span style=\"font-size:22px\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><strong>NH&Agrave; &Ocirc;NG VƯƠNG HO&Agrave;NG MỸ</strong></span></span></p>\n\n<p style=\"text-align:center\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\"><img alt=\"\" src=\"https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/image/anh-thuyet-minh/vuong-hoang-my.png\" style=\"height:572px; width:1000px\" /></span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">&Ocirc;ng Vương Ho&agrave;ng Mỹ (1865-1920) l&agrave; con trai của &Ocirc;ng Vương Ho&agrave;ng Ph&uacute;. D&ograve;ng họ Vương vốn từ l&agrave;ng Ho&agrave;ng Tr&ugrave; l&ecirc;n lập nghiệp ở L&agrave;ng Sen v&agrave;o khoảng đầu thế kỷ XIX. Trong d&ograve;ng họ c&oacute; nhiều người đỗ đạt, kh&aacute; giả như gia đ&igrave;nh &ocirc;ng Vương Th&uacute;c Mậu (Th&acirc;n sinh Cử nh&acirc;n Vương Th&uacute;c Qu&yacute;- Thầy dạy học của Chủ tịch Hồ Ch&iacute; Minh thời ni&ecirc;n thiếu). Gia đ&igrave;nh &ocirc;ng c&oacute; 7 người con 3 trai v&agrave; 4 g&aacute;i. Họ sinh sống bằng nghề l&agrave;m ruộng v&agrave; c&oacute; th&ecirc;m nghề thợ mộc.</span></span></p>\n\n<p style=\"text-align:center\"><span style=\"font-size:22px\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><strong>NH&Agrave; &Ocirc;NG NGUYỄN DANH KHAI</strong></span></span></p>\n\n<p style=\"text-align:center\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\"><img alt=\"\" src=\"https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/image/anh-thuyet-minh/nguyen-danh-khai.png\" style=\"height:571px; width:1000px\" /></span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">&Ocirc;ng Nguyễn Danh Khai (1841-1903) thuộc đời thứ 12 chi 3 d&ograve;ng họ Nguyễn Danh tại L&agrave;ng Sen. &Ocirc;ng sinh ra v&agrave; lớn l&ecirc;n trong một gia đ&igrave;nh tương đối kh&aacute; giả. Cha l&agrave; Nguyễn Danh Mậu, l&uacute;c nhỏ &ocirc;ng Mậu được học h&agrave;nh v&agrave; th&ocirc;ng thạo chữ H&aacute;n n&ecirc;n phải đi l&iacute;nh Nam Triều. Trong thời gian ở l&iacute;nh, &ocirc;ng bị bệnh v&agrave; mất tại H&agrave; Nội, được an t&aacute;ng tại đ&oacute;, sau n&agrave;y con ch&aacute;u đưa về qu&ecirc;. Tuy mồ c&ocirc;i Cha, mẹ đi lấy chồng nhưng nhờ &ocirc;ng nội n&ecirc;n &ocirc;ng Nguyễn Danh Khai được học h&agrave;nh tử tế. Khi lập gia đ&igrave;nh, với đức t&iacute;nh chịu kh&oacute;, cần c&ugrave; ngo&agrave;i c&ocirc;ng việc đồng &aacute;ng &ocirc;ng c&ograve;n l&agrave;m th&ecirc;m nghề kẹo che lấy mật n&ecirc;n kinh tế tương đối kh&aacute; giả so với nh&acirc;n d&acirc;n trong v&ugrave;ng. &Ocirc;ng Nguyễn Danh Khai c&oacute; nhiều con, trong đ&oacute; c&oacute; một người con l&agrave; liệt sĩ Nguyễn Danh Ước. Liệt sĩ Nguyễn Danh Ước ( 1900-1931) l&agrave; chiến sĩ c&aacute;ch mạng trong phong tr&agrave;o X&ocirc; Viết Nghệ Tĩnh bị giặc Ph&aacute;p bắt v&agrave; tra tấn d&atilde; man cho đến chết. Hiện phần mộ Liệt sĩ Nguyễn Danh Ước an nghỉ tại nghĩa trang liệt sỹ Huyện Nam Đ&agrave;n.</span></span></p>\n\n<p style=\"text-align:center\"><span style=\"font-size:22px\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><strong>NH&Agrave; &Ocirc;NG HO&Agrave;NG XU&Acirc;N TIỆNG</strong></span></span></p>\n\n<p style=\"text-align:center\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\"><img alt=\"\" src=\"https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/image/anh-thuyet-minh/hoang-xuan-tieng.png\" style=\"height:567px; width:1000px\" /></span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Ph&iacute;a trước nh&agrave; &ocirc;ng Ph&oacute; Bảng, chếch về ph&iacute;a Đ&ocirc;ng Nam l&agrave; nh&agrave; &ocirc;ng Ho&agrave;ng Xu&acirc;n Tiệng. &Ocirc;ng c&oacute; ba người con trai t&ecirc;n l&agrave; Ho&agrave;ng Xu&acirc;n Điền, Ho&agrave;ng Xu&acirc;n Y&ecirc;n v&agrave; Ho&agrave;ng Văn Biền. Gia đ&igrave;nh &ocirc;ng l&agrave;m n&ocirc;ng nhưng thuộc loại kh&aacute; giả trong v&ugrave;ng.</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Ngo&agrave;i ra &ocirc;ng l&agrave;m th&ecirc;m nghề r&egrave;n. Tại đ&acirc;y thường r&egrave;n n&ocirc;ng cụ như c&agrave;y, cuốc, liềm, h&aacute;i...để gi&uacute;p b&agrave; con trong v&ugrave;ng sản xuất.&nbsp;</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">V&igrave; vậy nằm ph&iacute;a T&acirc;y Nam khu vườn của gia đ&igrave;nh c&ograve;n c&oacute; một l&ograve; r&egrave;n m&agrave; d&acirc;n địa phương hay gọi l&agrave; L&ograve; R&egrave;n Cố Điền. Khi c&aacute;c con của &ocirc;ng Ho&agrave;ng Xu&acirc;n Tiệng đ&atilde; trưởng th&agrave;nh, &ocirc;ng chia vườn nh&agrave; m&igrave;nh cho c&aacute;c con ra ở ri&ecirc;ng. Theo phong tục, người con cả được ở lại trong nh&agrave; để thờ c&uacute;ng tổ ti&ecirc;n, tiếp quản L&ograve; R&egrave;n phục vụ nh&acirc;n d&acirc;n trong l&agrave;ng.</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Cre: <a href=\"http://www.khuditichkimlien.gov.vn/\">http://www.khuditichkimlien.gov.vn/</a>&nbsp;</span></span></p>\n",
          "htmlEn": "<p style=\"text-align:center\"><span style=\"font-size:22px\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><strong>Restoring houses of neighboring households Mr. Nguyen Sinh Sac</strong></span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">After a year of reconstruction, the three houses of three neighbors of Uncle Nguyen Sinh Sac - the father of Uncle Ho in Sen Village, Kim Lien commune, Nam Dan district, Nghe An province have been completed. They are the houses of Mr. Vuong Hoang My, Nguyen Danh Khai, and Hoang Xuan Tieng - the neighbors who lived in the same period as Uncle Nguyen Sinh Sac.</span></span></p>\n\n<p style=\"text-align:center\"><span style=\"font-size:22px\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><strong>MR. VƯƠNG HO&Agrave;NG MỸ</strong></span></span></p>\n\n<p style=\"text-align:center\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\"><img alt=\"\" src=\"https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/image/anh-thuyet-minh/vuong-hoang-my.png\" style=\"height:572px; width:1000px\" /></span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Mr. Vuong Hoang My (1865-1920) was the son of Mr. Vuong Hoang Phu. The Vuong family originally came from Hoang Tru village and established their livelihood in Sen Village around the early 19th century. Many members of the Vuong family were prosperous, such as Mr. Vuong Thuc Mau&#39;s family (the father of Bachelor Vuong Thuc Quy - Uncle Ho&#39;s teacher in his adolescence). Mr. Vuong Hoang My&#39;s family had seven children, including three sons and four daughters. They made a living by farming and also had carpentry skills.</span></span></p>\n\n<p style=\"text-align:center\"><span style=\"font-size:22px\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><strong>MR. NGUYỄN DANH KHAI</strong></span></span></p>\n\n<p style=\"text-align:center\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\"><img alt=\"\" src=\"https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/image/anh-thuyet-minh/nguyen-danh-khai.png\" style=\"height:571px; width:1000px\" /></span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Mr. Nguyen Danh Khai (1841-1903) was the twelfth generation of the Nguyen Danh family in Sen Village&#39;s third branch. He was born and raised in a relatively prosperous family. His father, Nguyen Danh Mau, was sent to the Southern Dynasty army when he was young because he learned Chinese and was fluent in Han characters. During his time in the army, he became ill and died in Hanoi, where he was buried, and later his descendants brought him back to his hometown. Although he was orphaned after his father&#39;s death and his mother remarried, he received a good education thanks to his grandfather&#39;s support. When he got married, he worked hard, was diligent in his job, and also made candy from honey, which made his family relatively wealthy compared to others in the area. Mr. Nguyen Danh Khai had many children, one of whom was the martyr Nguyen Danh Uoc. Martyr Nguyen Danh Uoc (1900-1931) was a revolutionary soldier in the Soviet Nghe Tinh movement who was captured and brutally tortured to death by the French. Currently, his grave is located in the cemetery for martyrs in Nam Dan district.</span></span></p>\n\n<p style=\"text-align:center\"><span style=\"font-size:22px\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><strong>MR. HO&Agrave;NG XU&Acirc;N TIỆNG</strong></span></span></p>\n\n<p style=\"text-align:center\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\"><img alt=\"\" src=\"https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/image/anh-thuyet-minh/hoang-xuan-tieng.png\" style=\"height:567px; width:1000px\" /></span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">In front of Mr. Pho Bang&#39;s house, slanting to the southeast is Mr. Hoang Xuan Tieng&#39;s house. He had three sons named Hoang Xuan Dien, Hoang Xuan Yen, and Hoang Van Bien. His family was engaged in farming but was relatively prosperous in the area. In addition, he also worked as a blacksmith. Here, he often forged farming tools such as plows, hoes, sickles, etc. to help people in the area produce crops. Therefore, in the family&#39;s garden, which is located in the southwest, there was also a blacksmith&#39;s forge that locals often called Co Dien Forge. When Mr. Hoang Xuan Tieng&#39;s children grew up, he divided his garden for them to live separately. According to tradition, the eldest child stayed in the house to worship the ancestors and inherit the Co Dien Forge to serve the people in the village.</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Cre: <a href=\"http://www.khuditichkimlien.gov.vn/\">http://www.khuditichkimlien.gov.vn/</a></span></span></p>\n",
          "summaryVn": "PHỤC DỰNG CÁC HỘ LÁNG GIỀNG \n\n Sau một năm khởi công phục dựng, 3 ngôi nhà của ba hộ láng giềng Cụ Nguyễn Sinh Sắc - thân phụ của Bác Hồ tại Làng Sen, xã Kim Liên, huyện Nam Đàn, tỉnh Nghệ An đã hoàn thành. \n\n Đó là nhà của ba cụ Vương Hoàng Mỹ, Nguyễn Danh Khai và Hoàng Xuân Tiệng - những người hàng xóm, láng giềng cùng thời với Cụ Nguyễn Sinh Sắc. \n\n NHÀ ÔNG VƯƠNG HOÀNG MỸ \n\n Ông Vương Hoàng Mỹ (1865-1920) là con trai của Ông Vương Hoàng Phú. Dòng họ Vương vốn từ làng Hoàng Trù lên lập nghiệp ở Làng Sen vào khoảng đầu thế kỷ XIX. Trong dòng họ có nhiều người đỗ đạt, khá giả như gia đình ông Vương Thúc Mậu (Thân sinh Cử nhân Vương Thúc Quý- Thầy dạy học của Chủ tịch Hồ Chí Minh thời niên thiếu). Gia đình ông có 7 người con 3 trai và 4 gái. Họ sinh sống bằng nghề làm ruộng và có thêm nghề thợ mộc. \n\n NHÀ ÔNG NGUYỄN DANH KHAI \n\n Ông Nguyễn Danh Khai (1841-1903) thuộc đời thứ 12 chi 3 dòng họ Nguyễn Danh tại Làng Sen. Ông sinh ra và lớn lên trong một gia đình tương đối khá giả. Cha là Nguyễn Danh Mậu, lúc nhỏ ông Mậu được học hành và thông thạo chữ Hán nên phải đi lính Nam Triều. Trong thời gian ở lính, ông bị bệnh và mất tại Hà Nội, được an táng tại đó, sau này con cháu đưa về quê. Tuy mồ côi Cha, mẹ đi lấy chồng nhưng nhờ ông nội nên ông Nguyễn Danh Khai được học hành tử tế. Khi lập gia đình, với đức tính chịu khó, cần cù ngoài công việc đồng áng ông còn làm thêm nghề kẹo che lấy mật nên kinh tế tương đối khá giả so với nhân dân trong vùng. Ông Nguyễn Danh Khai có nhiều con, trong đó có một người con là liệt sĩ Nguyễn Danh Ước. Liệt sĩ Nguyễn Danh Ước ( 1900-1931) là chiến sĩ cách mạng trong phong trào Xô Viết Nghệ Tĩnh bị giặc Pháp bắt và tra tấn dã man cho đến chết. Hiện phần mộ Liệt sĩ Nguyễn Danh Ước an nghỉ tại nghĩa trang liệt sỹ Huyện Nam Đàn. \n\n NHÀ ÔNG HOÀNG XUÂN TIỆNG \n\n Phía trước nhà ông Phó Bảng, chếch về phía Đông Nam là nhà ông Hoàng Xuân Tiệng. Ông có ba người con trai tên là Hoàng Xuân Điền, Hoàng Xuân Yên và Hoàng Văn Biền. Gia đình ông làm nông nhưng thuộc loại khá giả trong vùng. \n\n Ngoài ra ông làm thêm nghề rèn. Tại đây thường rèn nông cụ như cày, cuốc, liềm, hái...để giúp bà con trong vùng sản xuất. \n\n Vì vậy nằm phía Tây Nam khu vườn của gia đình còn có một lò rèn mà dân địa phương hay gọi là Lò Rèn Cố Điền. Khi các con của ông Hoàng Xuân Tiệng đã trưởng thành, ông chia vườn nhà mình cho các con ra ở riêng. Theo phong tục, người con cả được ở lại trong nhà để thờ cúng tổ tiên, tiếp quản Lò Rèn phục vụ nhân dân trong làng. \n\n Cre: http://www.khuditichkimlien.gov.vn/",
          "summaryEn": "Restoring houses of neighboring households Mr. Nguyen Sinh Sac \n\n After a year of reconstruction, the three houses of three neighbors of Uncle Nguyen Sinh Sac - the father of Uncle Ho in Sen Village, Kim Lien commune, Nam Dan district, Nghe An province have been completed. They are the houses of Mr. Vuong Hoang My, Nguyen Danh Khai, and Hoang Xuan Tieng - the neighbors who lived in the same period as Uncle Nguyen Sinh Sac. \n\n MR. VƯƠNG HOÀNG MỸ \n\n Mr. Vuong Hoang My (1865-1920) was the son of Mr. Vuong Hoang Phu. The Vuong family originally came from Hoang Tru village and established their livelihood in Sen Village around the early 19th century. Many members of the Vuong family were prosperous, such as Mr. Vuong Thuc Mau's family (the father of Bachelor Vuong Thuc Quy - Uncle Ho's teacher in his adolescence). Mr. Vuong Hoang My's family had seven children, including three sons and four daughters. They made a living by farming and also had carpentry skills. \n\n MR. NGUYỄN DANH KHAI \n\n Mr. Nguyen Danh Khai (1841-1903) was the twelfth generation of the Nguyen Danh family in Sen Village's third branch. He was born and raised in a relatively prosperous family. His father, Nguyen Danh Mau, was sent to the Southern Dynasty army when he was young because he learned Chinese and was fluent in Han characters. During his time in the army, he became ill and died in Hanoi, where he was buried, and later his descendants brought him back to his hometown. Although he was orphaned after his father's death and his mother remarried, he received a good education thanks to his grandfather's support. When he got married, he worked hard, was diligent in his job, and also made candy from honey, which made his family relatively wealthy compared to others in the area. Mr. Nguyen Danh Khai had many children, one of whom was the martyr Nguyen Danh Uoc. Martyr Nguyen Danh Uoc (1900-1931) was a revolutionary soldier in the Soviet Nghe Tinh movement who was captured and brutally tortured to death by the French. Currently, his grave is located in the cemetery for martyrs in Nam Dan district. \n\n MR. HOÀNG XUÂN TIỆNG \n\n In front of Mr. Pho Bang's house, slanting to the southeast is Mr. Hoang Xuan Tieng's house. He had three sons named Hoang Xuan Dien, Hoang Xuan Yen, and Hoang Van Bien. His family was engaged in farming but was relatively prosperous in the area. In addition, he also worked as a blacksmith. Here, he often forged farming tools such as plows, hoes, sickles, etc. to help people in the area produce crops. Therefore, in the family's garden, which is located in the southwest, there was also a blacksmith's forge that locals often called Co Dien Forge. When Mr. Hoang Xuan Tieng's children grew up, he divided his garden for them to live separately. According to tradition, the eldest child stayed in the house to worship the ancestors and inherit the Co Dien Forge to serve the people in the village. \n\n Cre: http://www.khuditichkimlien.gov.vn/"
        },
        {
          "uuid": "sg3d_1762802144",
          "order": 3,
          "title": "Khu tưởng niệm chu tích Hồ Chí Minh",
          "nameVn": "Khu tưởng niệm chu tích Hồ Chí Minh",
          "nameEn": "Ho Chi Minh Monument Memorial Area",
          "scene360": "scene_04_khu_tuong_niem_chu_tich_HCM",
          "audioViNuUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audio/thuyet_minh_kim_lien/nha_tuong_niem_chu_ho_chi_minh.mp3",
          "audioNuVi": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audio/thuyet_minh_kim_lien/nha_tuong_niem_chu_ho_chi_minh.mp3",
          "audioNamVi": null,
          "audioNuEn": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2023-05-08/scene_nha-tuong-niem-ho-chi-minh-view_(1)_en.mp3",
          "audioNamEn": null,
          "thumbnail": "https://s3.hcm-1.cloud.cmctelecom.vn/starglobal-3d/smart-heritage-3d/kdt-kim-lien/gd2/panos/04_khu_tuong_niem_chu_tich_HCM.tiles/thumb.jpg",
          "htmlVn": "<p style=\"text-align:center\"><span style=\"font-size:22px\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><strong>NH&Agrave; LƯU NIỆM CHỦ TỊCH HỒ CH&Iacute; MINH</strong></span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Nằm trong khu di t&iacute;ch Kim Li&ecirc;n qu&ecirc; B&aacute;c Hồ, khu trưng b&agrave;y được x&acirc;y dựng từ 1970, l&agrave; bảo t&agrave;ng đầu ti&ecirc;n trong cả nước trưng b&agrave;y tiểu sử của B&aacute;c. Sau khi hệ thống bảo t&agrave;ng Hồ Ch&iacute; Minh ra đời, việc trưng b&agrave;y ở đ&acirc;y chuyển th&agrave;nh trưng b&agrave;y bổ sung di t&iacute;ch với những giải ph&aacute;p mỹ thuật s&aacute;ng tạo nhằm t&ocirc;n vinh c&aacute;c t&agrave;i liệu, hiện vật, tạo được cảm x&uacute;c, hấp dẫn người xem. To&agrave;n bộ ph&ograve;ng trưng b&agrave;y tiểu sử của B&aacute;c trước đ&acirc;y được chuyển sang chủ đề ho&agrave;n to&agrave;n mới mẻ: t&igrave;nh cảm của đồng b&agrave;o, đồng ch&iacute; trong nước v&agrave; bạn b&egrave; quốc tế đối với B&aacute;c.</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Nh&agrave; tưởng niệm Chủ tịch Hồ Ch&iacute; Minh bổ sung th&ecirc;m cho khu di t&iacute;ch lịch sử Kim Li&ecirc;n ho&agrave;n thiện m&ocirc; h&igrave;nh Di t&iacute;ch - bảo t&agrave;ng - tưởng niệm, g&oacute;p phần quan trọng trong việc ph&aacute;t huy t&igrave;nh cảm thi&ecirc;ng li&ecirc;ng của nh&acirc;n d&acirc;n đối với B&aacute;c.</span></span></p>\n\n<p style=\"text-align:center\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\"><span style=\"color:#000000\"><span style=\"background-color:#ffffff\"><img src=\"https://sanpham.starglobal3d.vn/smart-heritage-3d/kdt-kim-lien/upload/image/anh-bac.png\" style=\"height:750px; width:1000px\" /></span></span></span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">- Đặc biệt, bắt đầu từ th&aacute;ng 9/2015, Nam Đ&agrave;n triển khai tr&igrave;nh diễn d&acirc;n ca v&iacute; dặm Nghệ Tĩnh (Di sản văn h&oacute;a phi thể của nh&acirc;n loại) tại Khu di t&iacute;ch Kim Li&ecirc;n v&agrave;o 2 ng&agrave;y thứ 7 v&agrave; Chủ nhật h&agrave;ng tuần để phục vụ du kh&aacute;ch về thăm qu&ecirc; B&aacute;c Hồ.</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Cre: <a href=\"http://www.khuditichkimlien.gov.vn/\">http://www.khuditichkimlien.gov.vn</a>&nbsp;</span></span></p>\n\n<p style=\"text-align:center\">&nbsp;</p>\n",
          "htmlEn": "<p style=\"text-align:center\"><span style=\"font-size:22px\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><strong>MEMORIAL AREA</strong></span></span></p>\n\n<p><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\">Located within the Kim Lien historical site, the exhibition area was built in 1970 and was the first museum in the country to display President Ho Chi Minh&#39;s biography. After the Ho Chi Minh Museum system was established, the exhibition here was transformed into a supplementary display of historical relics with creative artistic solutions aimed at honoring documents and artifacts and creating emotional appeal to attract visitors. The entire room displaying President Ho Chi Minh&#39;s biography was replaced with a completely new theme: the affection of the people, comrades within the country, and international friends towards President Ho Chi Minh.</span></span></p>\n\n<p>&nbsp;</p>\n\n<p><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\">The Ho Chi Minh Memorial House added to the Kim Lien historical site completes the model of Historical Relics - Museums - Memorials, making an important contribution to promoting the sacred sentiment of the people towards President Ho Chi Minh.</span></span></p>\n\n<p style=\"text-align:center\"><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"color:#000000\"><span style=\"background-color:#ffffff\"><img src=\"https://sanpham.starglobal3d.vn/smart-heritage-3d/kdt-kim-lien/upload/image/anh-bac.png\" style=\"height:750px; width:1000px\" /></span></span></span></span></p>\n\n<p><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\">Especially, starting from September 2015, Nam Dan has been performing the Nghệ Tĩnh folk songs (Intangible Cultural Heritage of Humanity) at the Kim Lien historical site every Saturday and Sunday to serve tourists visiting President Ho Chi Minh&#39;s hometown.</span></span></p>\n\n<p><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\">Cre: <a href=\"http://www.khuditichkimlien.gov.vn/\">http://www.khuditichkimlien.gov.vn</a>&nbsp;</span></span></p>\n",
          "summaryVn": "NHÀ LƯU NIỆM CHỦ TỊCH HỒ CHÍ MINH \n\n Nằm trong khu di tích Kim Liên quê Bác Hồ, khu trưng bày được xây dựng từ 1970, là bảo tàng đầu tiên trong cả nước trưng bày tiểu sử của Bác. Sau khi hệ thống bảo tàng Hồ Chí Minh ra đời, việc trưng bày ở đây chuyển thành trưng bày bổ sung di tích với những giải pháp mỹ thuật sáng tạo nhằm tôn vinh các tài liệu, hiện vật, tạo được cảm xúc, hấp dẫn người xem. Toàn bộ phòng trưng bày tiểu sử của Bác trước đây được chuyển sang chủ đề hoàn toàn mới mẻ: tình cảm của đồng bào, đồng chí trong nước và bạn bè quốc tế đối với Bác. \n\n Nhà tưởng niệm Chủ tịch Hồ Chí Minh bổ sung thêm cho khu di tích lịch sử Kim Liên hoàn thiện mô hình Di tích - bảo tàng - tưởng niệm, góp phần quan trọng trong việc phát huy tình cảm thiêng liêng của nhân dân đối với Bác. \n\n - Đặc biệt, bắt đầu từ tháng 9/2015, Nam Đàn triển khai trình diễn dân ca ví dặm Nghệ Tĩnh (Di sản văn hóa phi thể của nhân loại) tại Khu di tích Kim Liên vào 2 ngày thứ 7 và Chủ nhật hàng tuần để phục vụ du khách về thăm quê Bác Hồ. \n\n Cre: http://www.khuditichkimlien.gov.vn",
          "summaryEn": "MEMORIAL AREA \n\n Located within the Kim Lien historical site, the exhibition area was built in 1970 and was the first museum in the country to display President Ho Chi Minh's biography. After the Ho Chi Minh Museum system was established, the exhibition here was transformed into a supplementary display of historical relics with creative artistic solutions aimed at honoring documents and artifacts and creating emotional appeal to attract visitors. The entire room displaying President Ho Chi Minh's biography was replaced with a completely new theme: the affection of the people, comrades within the country, and international friends towards President Ho Chi Minh. \n\n The Ho Chi Minh Memorial House added to the Kim Lien historical site completes the model of Historical Relics - Museums - Memorials, making an important contribution to promoting the sacred sentiment of the people towards President Ho Chi Minh. \n\n Especially, starting from September 2015, Nam Dan has been performing the Nghệ Tĩnh folk songs (Intangible Cultural Heritage of Humanity) at the Kim Lien historical site every Saturday and Sunday to serve tourists visiting President Ho Chi Minh's hometown. \n\n Cre: http://www.khuditichkimlien.gov.vn"
        },
        {
          "uuid": "sg3d_674474037",
          "order": 4,
          "title": "Nhà cụ Phó bảng Nguyễn Sinh Sắc",
          "nameVn": "Nhà cụ Phó bảng Nguyễn Sinh Sắc",
          "nameEn": "Deputy Chief Nguyen Sinh Sac's house",
          "scene360": "scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(6)",
          "audioViNuUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audio/thuyet_minh_kim_lien/nha_go_nha_ruong_nha_khach_nguyen_sinh_sac.mp3",
          "audioNuVi": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audio/thuyet_minh_kim_lien/nha_go_nha_ruong_nha_khach_nguyen_sinh_sac.mp3",
          "audioNamVi": null,
          "audioNuEn": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2023-05-08/scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(1)_en.mp3",
          "audioNamEn": null,
          "thumbnail": "https://s3.hcm-1.cloud.cmctelecom.vn/starglobal-3d/smart-heritage-3d/kdt-kim-lien/upload/panos/nha-cu-pho-bang-nguyen-sinh-sac-view_(6).tiles/thumb.jpg",
          "htmlVn": "<p style=\"text-align:center\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\"><strong>PH&Oacute; BẢNG NGUYỄN SINH SẮC</strong></span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Khoa thi Hội T&acirc;n Sửu năm (1901), Nguyễn Sinh Sắc đậu Ph&oacute; bảng dưới triều Nh&agrave; Nguyễn, lần đầu ti&ecirc;n l&agrave;ng Sen c&oacute; người đậu đại khoa, l&agrave;ng đ&atilde; xuất quỹ c&ocirc;ng mua một ng&ocirc;i nh&agrave; gỗ 5 gian về dựng tr&ecirc;n mảnh đất c&ocirc;ng của l&agrave;ng rộng 4 s&agrave;o 14 thước&nbsp; để mừng &ocirc;ng Ph&oacute; bảng. Khi nh&agrave; cửa vườn tược&nbsp; chu tất, nh&acirc;n d&acirc;n l&agrave;ng Sen đ&atilde; xuống l&agrave;ng Ho&agrave;ng Tr&ugrave; mời &ocirc;ng Ph&oacute; bảng Nguyễn Sinh Sắc c&ugrave;ng c&aacute;c con l&agrave; Nguyễn Thị Thanh, Nguyễn Sinh Khi&ecirc;m v&agrave; Nguyễn Sinh Cung về sống tại l&agrave;ng Sen.</span></span></p>\n\n<p style=\"text-align:center\"><img alt=\"\" src=\"https://sanpham.starglobal3d.vn/smart-heritage-3d/kdt-kim-lien/upload/image/avt_quenoi_636916082021874726.jpg\" style=\"height:266px; width:400px\" /></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Sau hơn 50 năm xa c&aacute;ch qu&ecirc; hương, ng&agrave;y 16-6-1957, Chủ tịch Hồ Ch&iacute; Minh mới c&oacute; dịp về thăm, Người về thăm lại ng&ocirc;i nh&agrave; xưa v&agrave; n&oacute;i với mọi người rằng: &ldquo;Đ&acirc;y l&agrave; ng&ocirc;i nh&agrave; của &ocirc;ng Ph&oacute; bảng&rdquo;, khi đi ra s&acirc;n c&oacute; người đề xuất với B&aacute;c Hồ xin ph&eacute;p được trồng hoa trong vườn cho đẹp B&aacute;c n&oacute;i: &ldquo;Hoa khoai cũng đẹp&rdquo; &yacute; B&aacute;c muốn n&oacute;i rằng trồng khoai lang vừa c&oacute; củ để ăn nhưng cũng c&oacute; hoa để ngắm.</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Cre: <a href=\"http://ngheantourism.com/\">http://ngheantourism.com/</a>&nbsp;</span></span></p>\n\n<p>&nbsp;</p>\n",
          "htmlEn": "<p style=\"text-align:center\"><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><strong>THE HOUSE OF THE VICE NGUYEN SINH SAC</strong></span></span></p>\n\n<p><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\">In the T&acirc;n Sửu examination of 1901, Nguyễn Sinh Sắc passed the provincial exam under the Nguyen Dynasty, and for the first time, the Sen village had a candidate who passed the high-level examination. The village then used its communal fund to purchase a five-compartment wooden house on a piece of land measuring 4 sao 14 thước to celebrate his success. When the house and garden were completed, the villagers of Sen went to the village of Hoang Tru to invite Pho bang Nguyen Sinh Sac and his children, including Nguyen Thi Thanh, Nguyen Sinh Khiem, and Nguyen Sinh Cung to come and live in Sen village.</span></span></p>\n\n<p style=\"text-align:center\"><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><img alt=\"\" src=\"https://sanpham.starglobal3d.vn/smart-heritage-3d/kdt-kim-lien/upload/image/avt_quenoi_636916082021874726.jpg\" style=\"height:266px; width:400px\" /></span></span></p>\n\n<p><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\">After more than 50 years of being away from his homeland, on June 16, 1957, President Ho Chi Minh had the opportunity to visit again. He visited the old house and told everyone that &quot;This is the house of Mr. Pho bang.&quot; When he walked out to the yard, someone suggested to him to plant flowers in the garden to make it beautiful. President Ho Chi Minh replied, &quot;The sweet potato flower is also beautiful.&quot; His point was that planting sweet potato not only provided tubers to eat but also had beautiful flowers to admire.</span></span></p>\n\n<p><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\">Cre: <a href=\"http://ngheantourism.com/\">http://ngheantourism.com/</a>&nbsp;</span></span></p>\n\n<p>&nbsp;</p>\n",
          "summaryVn": "PHÓ BẢNG NGUYỄN SINH SẮC \n\n Khoa thi Hội Tân Sửu năm (1901), Nguyễn Sinh Sắc đậu Phó bảng dưới triều Nhà Nguyễn, lần đầu tiên làng Sen có người đậu đại khoa, làng đã xuất quỹ công mua một ngôi nhà gỗ 5 gian về dựng trên mảnh đất công của làng rộng 4 sào 14 thước để mừng ông Phó bảng. Khi nhà cửa vườn tược chu tất, nhân dân làng Sen đã xuống làng Hoàng Trù mời ông Phó bảng Nguyễn Sinh Sắc cùng các con là Nguyễn Thị Thanh, Nguyễn Sinh Khiêm và Nguyễn Sinh Cung về sống tại làng Sen. \n\n Sau hơn 50 năm xa cách quê hương, ngày 16-6-1957, Chủ tịch Hồ Chí Minh mới có dịp về thăm, Người về thăm lại ngôi nhà xưa và nói với mọi người rằng: “Đây là ngôi nhà của ông Phó bảng”, khi đi ra sân có người đề xuất với Bác Hồ xin phép được trồng hoa trong vườn cho đẹp Bác nói: “Hoa khoai cũng đẹp” ý Bác muốn nói rằng trồng khoai lang vừa có củ để ăn nhưng cũng có hoa để ngắm. \n\n Cre: http://ngheantourism.com/",
          "summaryEn": "THE HOUSE OF THE VICE NGUYEN SINH SAC \n\n In the Tân Sửu examination of 1901, Nguyễn Sinh Sắc passed the provincial exam under the Nguyen Dynasty, and for the first time, the Sen village had a candidate who passed the high-level examination. The village then used its communal fund to purchase a five-compartment wooden house on a piece of land measuring 4 sao 14 thước to celebrate his success. When the house and garden were completed, the villagers of Sen went to the village of Hoang Tru to invite Pho bang Nguyen Sinh Sac and his children, including Nguyen Thi Thanh, Nguyen Sinh Khiem, and Nguyen Sinh Cung to come and live in Sen village. \n\n After more than 50 years of being away from his homeland, on June 16, 1957, President Ho Chi Minh had the opportunity to visit again. He visited the old house and told everyone that \"This is the house of Mr. Pho bang.\" When he walked out to the yard, someone suggested to him to plant flowers in the garden to make it beautiful. President Ho Chi Minh replied, \"The sweet potato flower is also beautiful.\" His point was that planting sweet potato not only provided tubers to eat but also had beautiful flowers to admire. \n\n Cre: http://ngheantourism.com/"
        },
        {
          "uuid": "sg3d_1160620086",
          "order": 5,
          "title": "Nhà cụ Nguyễn Sinh Nhậm",
          "nameVn": "Nhà cụ Nguyễn Sinh Nhậm",
          "nameEn": "Nguyen Sinh Nham's House",
          "scene360": "scene_07_nha_cu_Nguyen_Sinh_Nham",
          "audioViNuUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audio/thuyet_minh_kim_lien/nguyen_sinh_nham.mp3",
          "audioNuVi": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audio/thuyet_minh_kim_lien/nguyen_sinh_nham.mp3",
          "audioNamVi": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2023-05-09/scene_nha-cu-nguyen-sinh-nham-view__(1)_Nam_vn.mp3",
          "audioNuEn": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2023-05-09/scene_nha-cu-nguyen-sinh-nham-view__(1)_en.mp3",
          "audioNamEn": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2023-05-09/scene_nha-cu-nguyen-sinh-nham-view__(1)_Nam_en.mp3",
          "thumbnail": "https://s3.hcm-1.cloud.cmctelecom.vn/starglobal-3d/smart-heritage-3d/kdt-kim-lien/gd2/panos/3_nha_ba_gian_(5).tiles/thumb.jpg",
          "htmlVn": "<p style=\"text-align:center\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\"><strong>NH&Agrave; CỤ NGUYỄN SINH NHẬM</strong></span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Ng&ocirc;i nh&agrave; cụ Nguyễn Sinh Nhậm - &ocirc;ng nội của Chủ tịch Hồ Ch&iacute; Minh thuộc x&oacute;m Phủ Đầm, L&agrave;ng Sen nay gọi l&agrave; x&oacute;m Sen 3, x&atilde; Kim Li&ecirc;n, huyện Nam Đ&agrave;n, tỉnh Nghệ An, c&aacute;ch nh&agrave; &ocirc;ng Ph&oacute; bảng Nguyễn Sinh Sắc khoảng 250m về hướng Đ&ocirc;ng trong khu vườn rộng 3 s&agrave;o, 5 thước Trung bộ tương đương 1.765m2 gồm c&oacute; hai ng&ocirc;i nh&agrave;, ng&ocirc;i nh&agrave; lớn l&agrave; nơi thờ tự v&agrave; tiếp kh&aacute;ch, ng&ocirc;i nh&agrave; ngang l&agrave; nơi sinh hoạt thường ng&agrave;y của gia đ&igrave;nh. Cụ Nguyễn Sinh Nhậm thuộc thế hệ thứ 10, l&agrave; chi họ I của d&ograve;ng họ Nguyễn Sinh đ&acirc;y l&agrave; một chi họ c&oacute; truyền thống học giỏi, y&ecirc;u nước v&agrave; th&agrave;nh đạt.</span></span></p>\n\n<p style=\"text-align:center\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\"><span style=\"color:#000000\"><span style=\"background-color:#ffffff\"><img src=\"https://sanpham.starglobal3d.vn/smart-heritage-3d/kdt-kim-lien/upload/image/anh-thuyet-minh/anh-minh-hoa-nguyen-sin.png\" style=\"height:666px; width:1000px\" /></span></span></span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Thời ni&ecirc;n thiếu ba người con y&ecirc;u nước của &ocirc;ng Ph&oacute; bảng Nguyễn Sinh Sắc l&agrave; Nguyễn Thị Thanh, Nguyễn Tất Đạt, Nguyễn Tất Th&agrave;nh thường sang đ&acirc;y thắp hương tưởng niệm &ocirc;ng b&agrave; nội v&agrave; cũng ch&iacute;nh tại ng&ocirc;i nh&agrave; n&agrave;y anh, chị của B&aacute;c thường lấy l&agrave;m nơi b&iacute; mật để l&agrave;m nơi hoạt động y&ecirc;u nước. Ng&agrave;y 23 th&aacute;ng 8 năm Canh Dần (1950), Nguyễn Sinh Khi&ecirc;m tức Nguyễn Tất Đạt người anh trai rất mẫu mực v&agrave; t&ocirc;n&nbsp; k&iacute;nh của Chủ tịch Hồ Ch&iacute; Minh đ&atilde; mất tại đ&acirc;y. Ng&ocirc;i nh&agrave; n&agrave;y đ&atilde; chứa đựng nhiều gi&aacute; trị lịch sử.</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Năm 1990, ng&ocirc;i nh&agrave; cụ Nguyễn Sinh Nhậm được xếp hạng l&agrave; Di t&iacute;ch lịch sử - văn ho&aacute; Quốc gia.</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Cre: <a href=\"https://www.bqllang.gov.vn/\">https://www.bqllang.gov.vn</a>&nbsp;</span></span></p>\n\n<p>&nbsp;</p>\n",
          "htmlEn": "<p style=\"text-align:center\"><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><strong>HOUSE OF MR. NGUYỄN SINH NHẬM</strong></span></span></p>\n\n<p><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\">The house of Mr. Nguyen Sinh Nham - the grandfather of President Ho Chi Minh is located in Phu Dam hamlet, Sen Village, now called Sen 3 hamlet, Kim Lien commune, Nam Dan district, Nghe An province. It is about 250 meters to the east of Mr. Nguyen Sinh Sac&#39;s house in a garden of 3 sao, 5 thước (equivalent to 1,765m2) which includes two houses. The large house is for worship and receiving guests, while the horizontal house is for daily activities of the family. Mr. Nguyen Sinh Nham was the 10th generation in the Nguyen Sinh family lineage, which was known for its tradition of education, patriotism, and success.</span></span></p>\n\n<p style=\"text-align:center\"><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"color:#000000\"><span style=\"background-color:#ffffff\"><img src=\"https://sanpham.starglobal3d.vn/smart-heritage-3d/kdt-kim-lien/upload/image/anh-thuyet-minh/anh-minh-hoa-nguyen-sin.png\" style=\"height:752px; width:1000px\" /></span></span></span></span></p>\n\n<p><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\">During his youth, the three patriotic children of Mr. Nguyen Sinh Sac, Nguyen Thi Thanh, Nguyen Tat Dat, and Nguyen Tat Thanh, often came here to burn incense to commemorate their grandparents, and it was also in this house that Uncle Ho&#39;s brothers and sisters often came here to burn incense to commemorate their grandparents. used as a secret place for patriotic activities. On August 23, the year of the Tiger (1950), Nguyen Sinh Khiem, also known as Nguyen Tat Dat, the very exemplary and respected brother of President Ho Chi Minh, passed away here. This house has many historical values.</span></span></p>\n\n<p><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\">In 1990, the house of Mr. Nguyen Sinh Nham was ranked as a National Historic and Cultural Monument.</span></span></p>\n\n<p><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\">Cre: <a href=\"https://www.bqllang.gov.vn/\">https://www.bqllang.gov.vn</a>&nbsp;</span></span></p>\n\n<p>&nbsp;</p>\n",
          "summaryVn": "NHÀ CỤ NGUYỄN SINH NHẬM \n\n Ngôi nhà cụ Nguyễn Sinh Nhậm - ông nội của Chủ tịch Hồ Chí Minh thuộc xóm Phủ Đầm, Làng Sen nay gọi là xóm Sen 3, xã Kim Liên, huyện Nam Đàn, tỉnh Nghệ An, cách nhà ông Phó bảng Nguyễn Sinh Sắc khoảng 250m về hướng Đông trong khu vườn rộng 3 sào, 5 thước Trung bộ tương đương 1.765m2 gồm có hai ngôi nhà, ngôi nhà lớn là nơi thờ tự và tiếp khách, ngôi nhà ngang là nơi sinh hoạt thường ngày của gia đình. Cụ Nguyễn Sinh Nhậm thuộc thế hệ thứ 10, là chi họ I của dòng họ Nguyễn Sinh đây là một chi họ có truyền thống học giỏi, yêu nước và thành đạt. \n\n Thời niên thiếu ba người con yêu nước của ông Phó bảng Nguyễn Sinh Sắc là Nguyễn Thị Thanh, Nguyễn Tất Đạt, Nguyễn Tất Thành thường sang đây thắp hương tưởng niệm ông bà nội và cũng chính tại ngôi nhà này anh, chị của Bác thường lấy làm nơi bí mật để làm nơi hoạt động yêu nước. Ngày 23 tháng 8 năm Canh Dần (1950), Nguyễn Sinh Khiêm tức Nguyễn Tất Đạt người anh trai rất mẫu mực và tôn kính của Chủ tịch Hồ Chí Minh đã mất tại đây. Ngôi nhà này đã chứa đựng nhiều giá trị lịch sử. \n\n Năm 1990, ngôi nhà cụ Nguyễn Sinh Nhậm được xếp hạng là Di tích lịch sử - văn hoá Quốc gia. \n\n Cre: https://www.bqllang.gov.vn",
          "summaryEn": "HOUSE OF MR. NGUYỄN SINH NHẬM \n\n The house of Mr. Nguyen Sinh Nham - the grandfather of President Ho Chi Minh is located in Phu Dam hamlet, Sen Village, now called Sen 3 hamlet, Kim Lien commune, Nam Dan district, Nghe An province. It is about 250 meters to the east of Mr. Nguyen Sinh Sac's house in a garden of 3 sao, 5 thước (equivalent to 1,765m2) which includes two houses. The large house is for worship and receiving guests, while the horizontal house is for daily activities of the family. Mr. Nguyen Sinh Nham was the 10th generation in the Nguyen Sinh family lineage, which was known for its tradition of education, patriotism, and success. \n\n During his youth, the three patriotic children of Mr. Nguyen Sinh Sac, Nguyen Thi Thanh, Nguyen Tat Dat, and Nguyen Tat Thanh, often came here to burn incense to commemorate their grandparents, and it was also in this house that Uncle Ho's brothers and sisters often came here to burn incense to commemorate their grandparents. used as a secret place for patriotic activities. On August 23, the year of the Tiger (1950), Nguyen Sinh Khiem, also known as Nguyen Tat Dat, the very exemplary and respected brother of President Ho Chi Minh, passed away here. This house has many historical values. \n\n In 1990, the house of Mr. Nguyen Sinh Nham was ranked as a National Historic and Cultural Monument. \n\n Cre: https://www.bqllang.gov.vn"
        },
        {
          "uuid": "sg3d_1230684686",
          "order": 6,
          "title": "Nhà cụ Vương Thúc Quý",
          "nameVn": "Nhà cụ Vương Thúc Quý",
          "nameEn": "Mr. Vuong Thuc Quy's house",
          "scene360": "scene_nha-cu-vuong-thuc-quy-view_(1)",
          "audioViNuUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audio/thuyet_minh_kim_lien/vuong_thuc_quy.mp3",
          "audioNuVi": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audio/thuyet_minh_kim_lien/vuong_thuc_quy.mp3",
          "audioNamVi": null,
          "audioNuEn": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2023-05-08/scene_nha-cu-vuong-thuc-quy-view_(1)_en.mp3",
          "audioNamEn": null,
          "thumbnail": "https://s3.hcm-1.cloud.cmctelecom.vn/starglobal-3d/smart-heritage-3d/kdt-kim-lien/upload/panos/nha-cu-vuong-thuc-quy-view_(1).tiles/thumb.jpg",
          "htmlVn": "<p style=\"text-align:center\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\"><strong>NH&Agrave; CỬ NH&Acirc;N VƯƠNG TH&Uacute;C QU&Yacute;</strong></span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Ng&ocirc;i nh&agrave; thầy Cử nh&acirc;n Vương Th&uacute;c Qu&yacute; c&aacute;ch Di t&iacute;ch cụ ph&oacute; Bảng Nguyễn Sinh Sắc khoảng 200m về ph&iacute;a T&acirc;y, nằm trong mảnh vườn rộng 3 s&agrave;o 9 thước Trung bộ tương đương 1.775m2 thuộc x&oacute;m Sen 4, x&atilde;&nbsp; Kim Li&ecirc;n, huyện Nam Đ&agrave;n, tỉnh Nghệ An gồm c&oacute; 2 ng&ocirc;i nh&agrave;, ng&ocirc;i nh&agrave; tr&ecirc;n l&agrave;m nơi thờ tự, dạy học, tiếp kh&aacute;ch; ng&ocirc;i nh&agrave; ngang l&agrave; nơi sinh hoạt thường ng&agrave;y của cả gia đ&igrave;nh.</span></span></p>\n\n<p style=\"text-align:center\"><img alt=\"\" src=\"https://sanpham.starglobal3d.vn/smart-heritage-3d/kdt-kim-lien/upload/image/vtquy%202_636873792019196076.jpg\" style=\"height:900px; width:1600px\" /></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Thầy Cử nh&acirc;n Vương Th&uacute;c Qu&yacute; sinh năm Nh&acirc;m Tuất (1862) l&agrave; con trai của T&uacute; t&agrave;i Vương Th&uacute;c Mậu, L&atilde;nh tụ Chung nghĩa binh chống Ph&aacute;p tại Kim Li&ecirc;n v&agrave; đ&atilde; hy sinh anh dũng v&agrave;o năm 1896. Vương Th&uacute;c Qu&yacute; đậu cử nh&acirc;n ở Trường Nghệ, Khoa T&acirc;n M&atilde;o (1981), &ocirc;ng l&agrave; một trong &ldquo;Tứ hổ Nam Đ&agrave;n&rdquo;, &ocirc;ng l&agrave; người t&agrave;i hoa, th&ocirc;ng minh, mẫn tiệp, gi&agrave;u l&ograve;ng y&ecirc;u nước v&agrave; đầy nghĩa kh&iacute;, &ocirc;ng lập ra ng&ocirc;i nh&agrave; n&agrave;y l&agrave; để thờ cha m&igrave;nh l&agrave; L&atilde;nh tụ Chung nghĩa binh Vương Th&uacute;c Mậu, ngo&agrave;i ra c&ograve;n l&agrave; nơi diễn ra nhiều cuộc mật đ&agrave;m quan trọng của c&aacute;c ch&iacute; sĩ y&ecirc;u nước nổi tiếng đương thời như Phan Bội Ch&acirc;u, Đặng Th&aacute;i Th&acirc;n, Nguyễn Sinh Sắc... nơi đ&acirc;y l&agrave; lớp học để &ocirc;ng dạy chữ cho con em trong v&ugrave;ng, đặc biệt v&agrave;o khoảng th&aacute;ng 7 năm 1901, Nguyễn Sinh Cung (t&ecirc;n của Chủ tịch Hồ Ch&iacute; Minh thời ni&ecirc;n thiếu) v&agrave; c&ugrave;ng anh trai l&agrave; Nguyễn Sinh Khi&ecirc;m được Ph&oacute; bảng Nguyễn Sinh Sắc gửi sang đ&acirc;y để học chữ th&aacute;nh hiền. Vốn l&agrave; người th&ocirc;ng minh, ham học, ham hiểu biết v&agrave; c&oacute; ch&iacute; tiến thủ, sau nhiều lần thử t&agrave;i, thầy Cử nh&acirc;n Vương Th&uacute;c Qu&yacute; đ&atilde; ph&aacute;t hiện ra năng lực, &yacute; ch&iacute; hơn người v&agrave; hết sức tin y&ecirc;u v&agrave; quan t&acirc;m đặc biệt, gửi gắm nhiều kỳ vọng lớn lao của m&igrave;nh đối với học tr&ograve; Nguyễn Sinh Cung. Ng&ocirc;i nh&agrave; học đường n&agrave;y c&ugrave;ng người thầy đ&aacute;ng k&iacute;nh Vương Th&uacute;c Qu&yacute; l&agrave; m&ocirc;i trường tư tưởng, văn ho&aacute; tốt đẹp g&oacute;p phần ươm trồng t&agrave;i năng, nghị lực của Nguyễn Sinh Cung. Trong hai lần về thăm qu&ecirc; Chủ tịch Hồ Ch&iacute; Minh đều hỏi thăm gia đ&igrave;nh Cử nh&acirc;n Vương Th&uacute;c Qu&yacute;. Người n&oacute;i: &ldquo;Thầy cử Vương l&agrave; thầy học của B&aacute;c thời ni&ecirc;n thiếu&rdquo;.</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Năm 1990, nh&agrave; thầy Cử nh&acirc;n Vương Th&uacute;c Qu&yacute; được xếp hạng l&agrave; Di t&iacute;ch lịch sử - văn ho&aacute; Quốc gia.</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Cre: <a href=\"https://www.bqllang.gov.vn/\">https://www.bqllang.gov.vn</a>&nbsp;</span></span></p>\n\n<p>&nbsp;</p>\n",
          "htmlEn": "<p style=\"text-align:center\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\"><strong>HOUSE OF BACHELOR VUONG THUC QUY</strong></span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Bachelor Vương Th&uacute;c Qu&yacute;&#39;s house is located about 200m west of the Nguyen Sinh Sac Memorial in a garden measuring 1,775m2 or 3.9 acres in Sen 4 hamlet, Kim Lien commune, Nam Dan district, Nghe An province. The property includes two houses: the one in the front serves as a place of worship, teaching, and entertaining guests, while the wider one in the back is where the family resides.</span></span></p>\n\n<p style=\"text-align:center\"><img alt=\"\" src=\"https://sanpham.starglobal3d.vn/smart-heritage-3d/kdt-kim-lien/upload/image/vtquy%202_636873792019196076.jpg\" style=\"height:900px; width:1600px\" /></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Vương Th&uacute;c Qu&yacute;, born in the year of Nh&acirc;m Tuất (1862), was the son of Vương Th&uacute;c Mậu, a notable figure in the Kim Lien resistance against the French who sacrificed himself in 1896. Vương Th&uacute;c Qu&yacute; passed his bachelor&#39;s degree examination at the Nghệ An School in the T&acirc;n M&atilde;o Department in 1981. He was one of the &quot;Four Tigers of Nam Dan,&quot; known for his talent, intelligence, adaptability, patriotism, and integrity. He built this house to worship his father, the Kim Lien resistance leader Vương Th&uacute;c Mậu, and to host important secret meetings with famous patriots of the time such as Phan Bội Ch&acirc;u, Đặng Th&aacute;i Th&acirc;n, and Nguyen Sinh Sac. This is also where he taught local children to read and write, including Nguyen Sinh Cung (later known as President Ho Chi Minh) and his older brother, Nguyen Sinh Khi&ecirc;m, who came here to learn classical Chinese characters from Nguyen Sinh Sac in July 1901.</span></span></p>\n\n<p>&nbsp;</p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Thanks to Vương Th&uacute;c Qu&yacute;&#39;s exceptional teaching abilities and his unwavering faith in his student, Nguyen Sinh Cung&#39;s intellectual capacity and determination were nurtured, making the house a conducive environment for learning and shaping his character. President Ho Chi Minh visited the house twice during his trips back to his hometown, showing great respect for Vương Th&uacute;c Qu&yacute; and saying, &quot;Bachelor Vương was my teacher when I was a teenager.&quot;</span></span></p>\n\n<p>&nbsp;</p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">In 1990, Bachelor Vương Th&uacute;c Qu&yacute;&#39;s house was recognized as a National Historic and Cultural Site.Vương Th&uacute;c Qu&yacute;, born in the year of Nh&acirc;m Tuất (1862), was the son of Vương Th&uacute;c Mậu, a notable figure in the Kim Lien resistance against the French who sacrificed himself in 1896. Vương Th&uacute;c Qu&yacute; passed his bachelor&#39;s degree examination at the Nghệ An School in the T&acirc;n M&atilde;o Department in 1981. He was one of the &quot;Four Tigers of Nam Dan,&quot; known for his talent, intelligence, adaptability, patriotism, and integrity. He built this house to worship his father, the Kim Lien resistance leader Vương Th&uacute;c Mậu, and to host important secret meetings with famous patriots of the time such as Phan Bội Ch&acirc;u, Đặng Th&aacute;i Th&acirc;n, and Nguyen Sinh Sac. This is also where he taught local children to read and write, including Nguyen Sinh Cung (later known as President Ho Chi Minh) and his older brother, Nguyen Sinh Khi&ecirc;m, who came here to learn classical Chinese characters from Nguyen Sinh Sac in July 1901.</span></span></p>\n\n<p>&nbsp;</p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Thanks to Vương Th&uacute;c Qu&yacute;&#39;s exceptional teaching abilities and his unwavering faith in his student, Nguyen Sinh Cung&#39;s intellectual capacity and determination were nurtured, making the house a conducive environment for learning and shaping his character. President Ho Chi Minh visited the house twice during his trips back to his hometown, showing great respect for Vương Th&uacute;c Qu&yacute; and saying, &quot;Bachelor Vương was my teacher when I was a teenager.&quot;</span></span></p>\n\n<p>&nbsp;</p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">In 1990, Bachelor Vương Th&uacute;c Qu&yacute;&#39;s house was recognized as a National Historic and Cultural Site.</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Cre: <a href=\"https://www.bqllang.gov.vn/\">https://www.bqllang.gov.vn</a></span></span></p>\n",
          "summaryVn": "NHÀ CỬ NHÂN VƯƠNG THÚC QUÝ \n\n Ngôi nhà thầy Cử nhân Vương Thúc Quý cách Di tích cụ phó Bảng Nguyễn Sinh Sắc khoảng 200m về phía Tây, nằm trong mảnh vườn rộng 3 sào 9 thước Trung bộ tương đương 1.775m2 thuộc xóm Sen 4, xã Kim Liên, huyện Nam Đàn, tỉnh Nghệ An gồm có 2 ngôi nhà, ngôi nhà trên làm nơi thờ tự, dạy học, tiếp khách; ngôi nhà ngang là nơi sinh hoạt thường ngày của cả gia đình. \n\n Thầy Cử nhân Vương Thúc Quý sinh năm Nhâm Tuất (1862) là con trai của Tú tài Vương Thúc Mậu, Lãnh tụ Chung nghĩa binh chống Pháp tại Kim Liên và đã hy sinh anh dũng vào năm 1896. Vương Thúc Quý đậu cử nhân ở Trường Nghệ, Khoa Tân Mão (1981), ông là một trong “Tứ hổ Nam Đàn”, ông là người tài hoa, thông minh, mẫn tiệp, giàu lòng yêu nước và đầy nghĩa khí, ông lập ra ngôi nhà này là để thờ cha mình là Lãnh tụ Chung nghĩa binh Vương Thúc Mậu, ngoài ra còn là nơi diễn ra nhiều cuộc mật đàm quan trọng của các chí sĩ yêu nước nổi tiếng đương thời như Phan Bội Châu, Đặng Thái Thân, Nguyễn Sinh Sắc... nơi đây là lớp học để ông dạy chữ cho con em trong vùng, đặc biệt vào khoảng tháng 7 năm 1901, Nguyễn Sinh Cung (tên của Chủ tịch Hồ Chí Minh thời niên thiếu) và cùng anh trai là Nguyễn Sinh Khiêm được Phó bảng Nguyễn Sinh Sắc gửi sang đây để học chữ thánh hiền. Vốn là người thông minh, ham học, ham hiểu biết và có chí tiến thủ, sau nhiều lần thử tài, thầy Cử nhân Vương Thúc Quý đã phát hiện ra năng lực, ý chí hơn người và hết sức tin yêu và quan tâm đặc biệt, gửi gắm nhiều kỳ vọng lớn lao của mình đối với học trò Nguyễn Sinh Cung. Ngôi nhà học đường này cùng người thầy đáng kính Vương Thúc Quý là môi trường tư tưởng, văn hoá tốt đẹp góp phần ươm trồng tài năng, nghị lực của Nguyễn Sinh Cung. Trong hai lần về thăm quê Chủ tịch Hồ Chí Minh đều hỏi thăm gia đình Cử nhân Vương Thúc Quý. Người nói: “Thầy cử Vương là thầy học của Bác thời niên thiếu”. \n\n Năm 1990, nhà thầy Cử nhân Vương Thúc Quý được xếp hạng là Di tích lịch sử - văn hoá Quốc gia. \n\n Cre: https://www.bqllang.gov.vn",
          "summaryEn": "HOUSE OF BACHELOR VUONG THUC QUY \n\n Bachelor Vương Thúc Quý's house is located about 200m west of the Nguyen Sinh Sac Memorial in a garden measuring 1,775m2 or 3.9 acres in Sen 4 hamlet, Kim Lien commune, Nam Dan district, Nghe An province. The property includes two houses: the one in the front serves as a place of worship, teaching, and entertaining guests, while the wider one in the back is where the family resides. \n\n Vương Thúc Quý, born in the year of Nhâm Tuất (1862), was the son of Vương Thúc Mậu, a notable figure in the Kim Lien resistance against the French who sacrificed himself in 1896. Vương Thúc Quý passed his bachelor's degree examination at the Nghệ An School in the Tân Mão Department in 1981. He was one of the \"Four Tigers of Nam Dan,\" known for his talent, intelligence, adaptability, patriotism, and integrity. He built this house to worship his father, the Kim Lien resistance leader Vương Thúc Mậu, and to host important secret meetings with famous patriots of the time such as Phan Bội Châu, Đặng Thái Thân, and Nguyen Sinh Sac. This is also where he taught local children to read and write, including Nguyen Sinh Cung (later known as President Ho Chi Minh) and his older brother, Nguyen Sinh Khiêm, who came here to learn classical Chinese characters from Nguyen Sinh Sac in July 1901. \n\n Thanks to Vương Thúc Quý's exceptional teaching abilities and his unwavering faith in his student, Nguyen Sinh Cung's intellectual capacity and determination were nurtured, making the house a conducive environment for learning and shaping his character. President Ho Chi Minh visited the house twice during his trips back to his hometown, showing great respect for Vương Thúc Quý and saying, \"Bachelor Vương was my teacher when I was a teenager.\" \n\n In 1990, Bachelor Vương Thúc Quý's house was recognized as a National Historic and Cultural Site.Vương Thúc Quý, born in the year of Nhâm Tuất (1862), was the son of Vương Thúc Mậu, a notable figure in the Kim Lien resistance against the French who sacrificed himself in 1896. Vương Thúc Quý passed his bachelor's degree examination at the Nghệ An School in the Tân Mão Department in 1981. He was one of the \"Four Tigers of Nam Dan,\" known for his talent, intelligence, adaptability, patriotism, and integrity. He built this house to worship his father, the Kim Lien resistance leader Vương Thúc Mậu, and to host important secret meetings with famous patriots of the time such as Phan Bội Châu, Đặng Thái Thân, and Nguyen Sinh Sac. This is also where he taught local children to read and write, including Nguyen Sinh Cung (later known as President Ho Chi Minh) and his older brother, Nguyen Sinh Khiêm, who came here to learn classical Chinese characters from Nguyen Sinh Sac in July 1901. \n\n Thanks to Vương Thúc Quý's exceptional teaching abilities and his unwavering faith in his student, Nguyen Sinh Cung's intellectual capacity and determination were nurtured, making the house a conducive environment for learning and shaping his character. President Ho Chi Minh visited the house twice during his trips back to his hometown, showing great respect for Vương Thúc Quý and saying, \"Bachelor Vương was my teacher when I was a teenager.\" \n\n In 1990, Bachelor Vương Thúc Quý's house was recognized as a National Historic and Cultural Site. \n\n Cre: https://www.bqllang.gov.vn"
        },
        {
          "uuid": "sg3d_1898894913",
          "order": 7,
          "title": "Giếng Cốc",
          "nameVn": "Giếng Cốc",
          "nameEn": "Coc Well",
          "scene360": "scene_gieng-coc-view_(4)",
          "audioViNuUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audio/thuyet_minh_kim_lien/gieng_coc.mp3",
          "audioNuVi": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audio/thuyet_minh_kim_lien/gieng_coc.mp3",
          "audioNamVi": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2024-05-15/scene_gieng-coc-view_(1)_Nam_vn.mp3",
          "audioNuEn": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2024-05-16/scene_gieng-coc-view_(2)_Nu_en.mp3",
          "audioNamEn": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2024-05-16/scene_gieng-coc-view_(2)_Nam_en.mp3",
          "thumbnail": "https://s3.hcm-1.cloud.cmctelecom.vn/starglobal-3d/smart-heritage-3d/kdt-kim-lien/upload/panos/gieng-coc-view_(1).tiles/thumb.jpg",
          "htmlVn": "<p style=\"text-align:center\"><span style=\"font-size:22px\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><strong>GIẾNG CỐC</strong></span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Đến L&agrave;ng Sen, đi qua ao sen tỏa hương thơm ng&aacute;t, du kh&aacute;ch sẽ thấy dưới v&ograve;m c&acirc;y xanh tốt một giếng đất h&igrave;nh l&ograve;ng chảo. Đ&oacute; l&agrave; giếng Cốc, nơi ghi dấu nhiều kỷ niệm về thuở thiếu thời của Chủ tịch Hồ Ch&iacute; Minh.</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Giếng l&agrave;ng n&agrave;y do &ocirc;ng Nguyễn Danh Cốc - người x&oacute;m Ph&uacute; Đầm (L&agrave;ng Sen) đ&agrave;o lấy nước d&ugrave;ng c&aacute;ch đ&acirc;y v&agrave;i trăm năm. Nước giếng rất trong v&agrave; ngọt, nấu ch&egrave; xanh v&agrave; l&agrave;m tương ngon nổi tiếng cả v&ugrave;ng. Để ghi nhớ c&ocirc;ng lao người khơi nguồn, b&agrave; con địa phương đ&atilde; đặt t&ecirc;n cho giếng l&agrave; Giếng Cốc.</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">H&agrave;ng năm cứ đến m&ugrave;a nước cạn, b&agrave; con trong l&agrave;ng c&ugrave;ng nhau tổ chức lễ khảo giếng. Đ&oacute; l&agrave; một ng&agrave;y lao động vệ sinh nạo v&eacute;t giếng đ&ocirc;ng vui, nhộn nhịp như ng&agrave;y hội.</span></span></p>\n\n<p style=\"text-align:center\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\"><span style=\"color:#000000\"><span style=\"background-color:#ffffff\"><img src=\"https://sanpham.starglobal3d.vn/smart-heritage-3d/kdt-kim-lien/upload/image/anh-minh-hoa-gieng-coc.png\" style=\"height:750px; width:1000px\" /></span></span></span></span></p>\n\n<p style=\"text-align:justify\">&nbsp;</p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Khi g&oacute;t ch&acirc;n x&acirc;m lược của thực d&acirc;n Ph&aacute;p bắt đầu d&agrave;y x&eacute;o l&ecirc;n mảnh đất qu&ecirc; hương, hưởng ứng chiếu cần vương của Vua h&agrave;m Nghi, t&uacute; t&agrave;i Vương Th&uacute;c Mậu đ&atilde; tập hợp nh&acirc;n d&acirc;n trong v&ugrave;ng lập ra đội Chung nghĩa binh đ&aacute;nh Ph&aacute;p. Sau nhiều phen l&agrave;m cho địch kinh hồn bạt v&iacute;a, cuối năm 1886, nghĩa qu&acirc;n bị đ&agrave;n &aacute;n v&agrave; tan r&atilde;, t&uacute; t&agrave;i Vương Th&uacute;c Mậu hi sinh anh dũng, nghĩa qu&acirc;n phải dấu vũ kh&iacute; xuống giếng Cốc để khỏi lọt v&agrave;o tay qu&acirc;n th&ugrave;.</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Thời ni&ecirc;n thiếu sống ở l&agrave;ng Sen (1901 - 1906) cậu Nguyễn Tất Th&agrave;nh thường g&aacute;nh v&ograve; ra lấy nước về d&ugrave;ng. Dưới t&aacute;n c&acirc;y xanh tốt, cậu c&ugrave;ng c&aacute;c bạn nhỏ L&agrave;ng Sen thường ra h&oacute;ng m&aacute;t v&agrave; tổ chức c&aacute;c tr&ograve; chơi .</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Ng&agrave;y 16-6-1957 Chủ tịch Hồ Ch&iacute; Minh trở về thăm qu&ecirc; hương lần đầu. sau khi đi từ nh&agrave; &ocirc;ng Ph&oacute; bảng Nguyễn Sinh Sắc ra ng&otilde;, bồi hồi nhớ lại kỷ niệm xưa. Người hỏi b&agrave; con: &quot;Giếng Cốc nay c&ograve;n nữa kh&ocirc;ng? nước giếng Cốc trong v&agrave; ngọt, nấu nước ch&egrave; xanh, l&agrave;m tương ngon nổi tiếng cả v&ugrave;ng&quot;.</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Giếng Cốc đ&atilde; trở th&agrave;nh một di t&iacute;ch ghi dấu những kỷ niệm thi&ecirc;ng li&ecirc;ng về thời ni&ecirc;n thiếu v&agrave; những lần về thăm qu&ecirc; hương của Chủ tịch Hồ Ch&iacute; Minh.</span></span></p>\n",
          "htmlEn": "<p style=\"text-align:center\"><span style=\"font-size:22px\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><strong>CỐC WELL</strong></span></span></p>\n\n<p><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\">When coming to Sen Village and passing by the lotus pond, visitors will see a round-shaped well under the shade of lush green trees. That is Coc well, which has marked many memories of President Ho Chi Minh&#39;s childhood.</span></span></p>\n\n<p>&nbsp;</p>\n\n<p><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\">The well was dug up by Mr. Nguyen Danh Coc, who lived in Phu Dam hamlet (Sen Village), hundreds of years ago. The water in the well is very clear and sweet, which is used to cook green bean sweet soup and make famous soy sauce in the region. To commemorate the labor of the person who initiated the well, the locals named it Coc well.</span></span></p>\n\n<p>&nbsp;</p>\n\n<p><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\">Every year, when the dry season comes, people in the village organize a well-inspecting ceremony. It is a day of working together to clean and dredge the well, which is lively and festive.</span></span></p>\n\n<p style=\"text-align:center\"><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"color:#000000\"><span style=\"background-color:#ffffff\"><img src=\"https://sanpham.starglobal3d.vn/smart-heritage-3d/kdt-kim-lien/upload/image/anh-minh-hoa-gieng-coc.png\" style=\"height:750px; width:1000px\" /></span></span></span></span></p>\n\n<p><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\">When the French colonialism invaded the homeland, following the decree of King Ham Nghi, the talented Vương Th&uacute;c Mậu gathered people in the region to establish the Chung Nghia Binh army to fight against the French. After many battles, at the end of 1886, the patriotic army was sentenced to death and disbanded. Vương Th&uacute;c Mậu sacrificed his life for the cause, and his army hid their weapons in Coc well to avoid being captured by the enemy.</span></span></p>\n\n<p>&nbsp;</p>\n\n<p><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\">During his childhood in Sen Village (1901-1906), young Nguyen Tat Thanh (later known as President Ho Chi Minh) used to carry water from Coc well to his house. Under the shade of the trees, he and his friends often enjoyed cool air and organized various games.</span></span></p>\n\n<p>&nbsp;</p>\n\n<p><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\">On June 16, 1957, President Ho Chi Minh returned to his homeland for the first time, and after passing by the house of Mr. Pho Bang Nguyen Sinh Sac, he nostalgically remembered the old memories. He asked the locals, &quot;Is Coc well still there? The water in Coc well is very clear and sweet, which is used to cook green bean sweet soup and make famous soy sauce in the region.&quot;</span></span></p>\n\n<p>&nbsp;</p>\n\n<p><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\">Coc well has become a monument that marks sacred memories of President Ho Chi Minh&#39;s childhood and his visits to his homeland.</span></span></p>\n\n<p>&nbsp;</p>\n",
          "summaryVn": "GIẾNG CỐC \n\n Đến Làng Sen, đi qua ao sen tỏa hương thơm ngát, du khách sẽ thấy dưới vòm cây xanh tốt một giếng đất hình lòng chảo. Đó là giếng Cốc, nơi ghi dấu nhiều kỷ niệm về thuở thiếu thời của Chủ tịch Hồ Chí Minh. \n\n Giếng làng này do ông Nguyễn Danh Cốc - người xóm Phú Đầm (Làng Sen) đào lấy nước dùng cách đây vài trăm năm. Nước giếng rất trong và ngọt, nấu chè xanh và làm tương ngon nổi tiếng cả vùng. Để ghi nhớ công lao người khơi nguồn, bà con địa phương đã đặt tên cho giếng là Giếng Cốc. \n\n Hàng năm cứ đến mùa nước cạn, bà con trong làng cùng nhau tổ chức lễ khảo giếng. Đó là một ngày lao động vệ sinh nạo vét giếng đông vui, nhộn nhịp như ngày hội. \n\n Khi gót chân xâm lược của thực dân Pháp bắt đầu dày xéo lên mảnh đất quê hương, hưởng ứng chiếu cần vương của Vua hàm Nghi, tú tài Vương Thúc Mậu đã tập hợp nhân dân trong vùng lập ra đội Chung nghĩa binh đánh Pháp. Sau nhiều phen làm cho địch kinh hồn bạt vía, cuối năm 1886, nghĩa quân bị đàn án và tan rã, tú tài Vương Thúc Mậu hi sinh anh dũng, nghĩa quân phải dấu vũ khí xuống giếng Cốc để khỏi lọt vào tay quân thù. \n\n Thời niên thiếu sống ở làng Sen (1901 - 1906) cậu Nguyễn Tất Thành thường gánh vò ra lấy nước về dùng. Dưới tán cây xanh tốt, cậu cùng các bạn nhỏ Làng Sen thường ra hóng mát và tổ chức các trò chơi . \n\n Ngày 16-6-1957 Chủ tịch Hồ Chí Minh trở về thăm quê hương lần đầu. sau khi đi từ nhà ông Phó bảng Nguyễn Sinh Sắc ra ngõ, bồi hồi nhớ lại kỷ niệm xưa. Người hỏi bà con: \"Giếng Cốc nay còn nữa không? nước giếng Cốc trong và ngọt, nấu nước chè xanh, làm tương ngon nổi tiếng cả vùng\". \n\n Giếng Cốc đã trở thành một di tích ghi dấu những kỷ niệm thiêng liêng về thời niên thiếu và những lần về thăm quê hương của Chủ tịch Hồ Chí Minh.",
          "summaryEn": "CỐC WELL \n\n When coming to Sen Village and passing by the lotus pond, visitors will see a round-shaped well under the shade of lush green trees. That is Coc well, which has marked many memories of President Ho Chi Minh's childhood. \n\n The well was dug up by Mr. Nguyen Danh Coc, who lived in Phu Dam hamlet (Sen Village), hundreds of years ago. The water in the well is very clear and sweet, which is used to cook green bean sweet soup and make famous soy sauce in the region. To commemorate the labor of the person who initiated the well, the locals named it Coc well. \n\n Every year, when the dry season comes, people in the village organize a well-inspecting ceremony. It is a day of working together to clean and dredge the well, which is lively and festive. \n\n When the French colonialism invaded the homeland, following the decree of King Ham Nghi, the talented Vương Thúc Mậu gathered people in the region to establish the Chung Nghia Binh army to fight against the French. After many battles, at the end of 1886, the patriotic army was sentenced to death and disbanded. Vương Thúc Mậu sacrificed his life for the cause, and his army hid their weapons in Coc well to avoid being captured by the enemy. \n\n During his childhood in Sen Village (1901-1906), young Nguyen Tat Thanh (later known as President Ho Chi Minh) used to carry water from Coc well to his house. Under the shade of the trees, he and his friends often enjoyed cool air and organized various games. \n\n On June 16, 1957, President Ho Chi Minh returned to his homeland for the first time, and after passing by the house of Mr. Pho Bang Nguyen Sinh Sac, he nostalgically remembered the old memories. He asked the locals, \"Is Coc well still there? The water in Coc well is very clear and sweet, which is used to cook green bean sweet soup and make famous soy sauce in the region.\" \n\n Coc well has become a monument that marks sacred memories of President Ho Chi Minh's childhood and his visits to his homeland."
        },
        {
          "uuid": "sg3d_1024654905",
          "order": 8,
          "title": "Hồ Sen",
          "nameVn": "Hồ Sen",
          "nameEn": "Lotus pond",
          "scene360": "scene_ho-sen-view_(1)",
          "audioViNuUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2023-05-07/scene_ho-sen-view_(1)_Nu_vn.mp3",
          "audioNuVi": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2023-05-07/scene_ho-sen-view_(1)_Nu_vn.mp3",
          "audioNamVi": null,
          "audioNuEn": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2023-05-07/scene_ho-sen-view_(1)_en.mp3",
          "audioNamEn": null,
          "thumbnail": "https://s3.hcm-1.cloud.cmctelecom.vn/starglobal-3d/smart-heritage-3d/kdt-kim-lien/upload/panos/ho-sen-view_(1).tiles/thumb.jpg",
          "htmlVn": "<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Hồ sen l&agrave; một hồ nước nh&acirc;n tạo nằm trong Khu di t&iacute;ch lịch sử Kim Li&ecirc;n, x&atilde; Kim Li&ecirc;n, huyện Nam Đ&agrave;n, tỉnh Nghệ An. Ao sen được x&acirc;y dựng từ đầu thế kỷ 20 để phục vụ cho việc tưới ti&ecirc;u cho c&aacute;c ruộng đồng xung quanh. Trước đ&acirc;y Ao sen được xem l&agrave; nguồn t&agrave;i nguy&ecirc;n qu&yacute; gi&aacute; cho đời sống sinh hoạt của người d&acirc;n trong l&agrave;ng. Hiện Ao sen đang được bảo tồn v&agrave; ph&aacute;t triển để trở th&agrave;nh một trong những địa điểm tham quan du lịch thu h&uacute;t kh&aacute;ch đến với khu di t&iacute;ch Kim Li&ecirc;n.</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\"><img alt=\"\" src=\"https://sanpham.starglobal3d.vn/smart-heritage-3d/kdt-kim-lien/upload/image/127d4205149t93431l0.jpg\" style=\"height:341px; width:1024px\" /></span></span></p>\n",
          "htmlEn": "<p><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\">Lotus lake is an artificial lake located in Kim Lien Historical Relic Area, Kim Lien commune, Nam Dan district, Nghe An province. The lotus pond was built in the early 20th century to serve the irrigation of surrounding fields. Previously, lotus ponds were considered a valuable resource for the daily life of people in the village. Currently, the lotus pond is being preserved and developed to become one of the tourist attractions that attracts visitors to the Kim Lien relic site.</span></span></p>\n\n<p><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><img alt=\"\" src=\"https://sanpham.starglobal3d.vn/smart-heritage-3d/kdt-kim-lien/upload/image/127d4205149t93431l0.jpg\" style=\"height:341px; width:1024px\" /></span></span></p>\n",
          "summaryVn": "Hồ sen là một hồ nước nhân tạo nằm trong Khu di tích lịch sử Kim Liên, xã Kim Liên, huyện Nam Đàn, tỉnh Nghệ An. Ao sen được xây dựng từ đầu thế kỷ 20 để phục vụ cho việc tưới tiêu cho các ruộng đồng xung quanh. Trước đây Ao sen được xem là nguồn tài nguyên quý giá cho đời sống sinh hoạt của người dân trong làng. Hiện Ao sen đang được bảo tồn và phát triển để trở thành một trong những địa điểm tham quan du lịch thu hút khách đến với khu di tích Kim Liên.",
          "summaryEn": "Lotus lake is an artificial lake located in Kim Lien Historical Relic Area, Kim Lien commune, Nam Dan district, Nghe An province. The lotus pond was built in the early 20th century to serve the irrigation of surrounding fields. Previously, lotus ponds were considered a valuable resource for the daily life of people in the village. Currently, the lotus pond is being preserved and developed to become one of the tourist attractions that attracts visitors to the Kim Lien relic site."
        },
        {
          "uuid": "sg3d_1520812195",
          "order": 9,
          "title": "Lò ren Cố Điền",
          "nameVn": "Lò ren Cố Điền",
          "nameEn": "Co Dien forge",
          "scene360": "scene_lo-ren-co-dien_(1)",
          "audioViNuUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audio/thuyet_minh_kim_lien/lo_ren_co_dien.mp3",
          "audioNuVi": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audio/thuyet_minh_kim_lien/lo_ren_co_dien.mp3",
          "audioNamVi": null,
          "audioNuEn": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2023-05-08/scene_lo-ren-co-dien_(1)_en.mp3",
          "audioNamEn": null,
          "thumbnail": "https://s3.hcm-1.cloud.cmctelecom.vn/starglobal-3d/smart-heritage-3d/kdt-kim-lien/upload/panos/lo-ren-co-dien_(1).tiles/thumb.jpg",
          "htmlVn": "<p style=\"text-align:center\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\"><strong>L&Ograve; R&Egrave;N CỐ ĐIỀN</strong></span></span></p>\n\n<p style=\"text-align:center\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\"><span style=\"color:#000000\"><span style=\"background-color:#ffffff\"><strong><img alt=\"di tich kim lien phan2 anh 9\" src=\"https://sanpham.starglobal3d.vn/smart-heritage-3d/kdt-kim-lien/upload/image/anh-thuyet-minh/anh-minh-hoa-lo-ren.png\" style=\"height:750px; width:1000px\" /></strong> <strong><img alt=\"di tich kim lien phan2 anh 9\" src=\"https://sanpham.starglobal3d.vn/smart-heritage-3d/kdt-kim-lien/upload/image/anh-thuyet-minh/anh-minh-hoa-lo-ren-2.png\" style=\"height:750px; width:1000px\" /></strong></span></span></span></span></p>\n\n<p style=\"text-align:center\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\"><em>Di t&iacute;ch L&ograve; r&egrave;n Cố Điền, cũng như c&aacute;i giếng Cốc,&ldquo;L&ograve; r&egrave;n n&agrave;y do &ocirc;ng Ho&agrave;ng Xu&acirc;n Luyến (t&ecirc;n thường gọi l&agrave; Cố Điền) dựng cuối thế kỷ XIX</em></span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">L&ograve; r&egrave;n Cố Điền được khởi dựng từ đời &ocirc;ng Ho&agrave;ng Văn Luyến v&agrave;o khoảng năm 1876. Trong thời gian sống ở L&agrave;ng Sen từ năm 11 tuổi đến năm 16 tuổi, cậu Nguyễn Sinh Cung thường ra đ&acirc;y chơi, t&igrave;m hiểu. Người rất qu&yacute; mến cụ Cố Điền v&agrave; ngược lại, cụ Cố Điền rất thương y&ecirc;u cậu. Tại đ&acirc;y, cậu hay gi&uacute;p đỡ Cố Điền thụt bễ, đập đe v&agrave; những việc kh&aacute;c. Nguyễn Sinh Cung thường lắng nghe một c&aacute;ch chăm ch&uacute; những chuyện b&agrave;n luận của kh&aacute;ch h&agrave;ng với cụ Cố Điền, thường đặt ra nhiều c&acirc;u hỏi cho mọi người, b&agrave;n t&aacute;n, trao đổi nhiều chuyện về vận mệnh đất nước v&agrave; nh&acirc;n d&acirc;n.</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Những kỉ niệm s&acirc;u sắc thời ni&ecirc;n thiếu tại L&ograve; r&egrave;n Cố Điền đ&atilde; để lại dấu ấn đậm n&eacute;t trong k&yacute; ức Chủ tịch Hồ Ch&iacute; Minh. V&igrave; vậy, sau 50 năm xa c&aacute;ch qu&ecirc; hương, ng&agrave;y 16/6/1957, trở về thăm qu&ecirc; lần đầu, khi đi từ nh&agrave; m&igrave;nh ra ng&otilde;, Người chỉ tay về ph&iacute;a trước hỏi b&agrave; con đi b&ecirc;n cạnh: <em>&ldquo;Trong n&agrave;y c&oacute; L&ograve; r&egrave;n cụ Cố Điền, mấy l&acirc;u nay c&ograve;n tiếp tục r&egrave;n nữa kh&ocirc;ng?&rdquo;.</em></span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Cre: <a href=\"https://www.bqllang.gov.vn/\">https://www.bqllang.gov.vn</a>&nbsp;</span></span></p>\n\n<p dir=\"ltr\">&nbsp;</p>\n",
          "htmlEn": "<p style=\"text-align:center\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\"><strong>CỐ ĐIỀN FORGE</strong></span></span></p>\n\n<p style=\"text-align:center\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\"><span style=\"color:#000000\"><span style=\"background-color:#ffffff\"><strong><img alt=\"di tich kim lien phan2 anh 9\" src=\"https://sanpham.starglobal3d.vn/smart-heritage-3d/kdt-kim-lien/upload/image/anh-thuyet-minh/anh-minh-hoa-lo-ren.png\" style=\"height:750px; width:1000px\" /></strong> <strong><img alt=\"di tich kim lien phan2 anh 9\" src=\"https://sanpham.starglobal3d.vn/smart-heritage-3d/kdt-kim-lien/upload/image/anh-thuyet-minh/anh-minh-hoa-lo-ren-2.png\" style=\"height:750px; width:1000px\" /></strong></span></span></span></span></p>\n\n<p style=\"text-align:center\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Co Dien Forge relic, as well as Coc well, &ldquo;This forge was built by Mr. Hoang Xuan Luyen (common name Co Dien) at the end of the 19th century.</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">The Co Dien Forge was founded by Mr. Hoang Van Luyen around 1876. During his time living in Sen Village from the age of 11 to 16, Nguyen Sinh Cung often came here to play and learn. He had a great affection for Mr. Co Dien, and vice versa, as Mr. Co Dien loved him very much. Here, Nguyen Sinh Cung often helped Mr. Co Dien with the bellows, hammering and other tasks. He listened attentively to customers&#39; discussions with Mr. Co Dien, often asking many questions, discussing and exchanging many stories about the destiny of the country and the people.</span></span></p>\n\n<p>&nbsp;</p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">The deep memories of his youth at the Co Dien Forge left a strong impression in President Ho Chi Minh&#39;s memory. Therefore, after 50 years of being away from his homeland, on June 16, 1957, when he returned to visit his hometown for the first time, he pointed forward and asked the people next to him, &quot;Is the Co Dien Forge still operating in there?&quot;</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Cre: <a href=\"https://www.bqllang.gov.vn/\">https://www.bqllang.gov.vn</a>&nbsp;</span></span></p>\n\n<p>&nbsp;</p>\n",
          "summaryVn": "LÒ RÈN CỐ ĐIỀN \n\n Di tích Lò rèn Cố Điền, cũng như cái giếng Cốc,“Lò rèn này do ông Hoàng Xuân Luyến (tên thường gọi là Cố Điền) dựng cuối thế kỷ XIX \n\n Lò rèn Cố Điền được khởi dựng từ đời ông Hoàng Văn Luyến vào khoảng năm 1876. Trong thời gian sống ở Làng Sen từ năm 11 tuổi đến năm 16 tuổi, cậu Nguyễn Sinh Cung thường ra đây chơi, tìm hiểu. Người rất quý mến cụ Cố Điền và ngược lại, cụ Cố Điền rất thương yêu cậu. Tại đây, cậu hay giúp đỡ Cố Điền thụt bễ, đập đe và những việc khác. Nguyễn Sinh Cung thường lắng nghe một cách chăm chú những chuyện bàn luận của khách hàng với cụ Cố Điền, thường đặt ra nhiều câu hỏi cho mọi người, bàn tán, trao đổi nhiều chuyện về vận mệnh đất nước và nhân dân. \n\n Những kỉ niệm sâu sắc thời niên thiếu tại Lò rèn Cố Điền đã để lại dấu ấn đậm nét trong ký ức Chủ tịch Hồ Chí Minh. Vì vậy, sau 50 năm xa cách quê hương, ngày 16/6/1957, trở về thăm quê lần đầu, khi đi từ nhà mình ra ngõ, Người chỉ tay về phía trước hỏi bà con đi bên cạnh: “Trong này có Lò rèn cụ Cố Điền, mấy lâu nay còn tiếp tục rèn nữa không?”. \n\n Cre: https://www.bqllang.gov.vn",
          "summaryEn": "CỐ ĐIỀN FORGE \n\n Co Dien Forge relic, as well as Coc well, “This forge was built by Mr. Hoang Xuan Luyen (common name Co Dien) at the end of the 19th century. \n\n The Co Dien Forge was founded by Mr. Hoang Van Luyen around 1876. During his time living in Sen Village from the age of 11 to 16, Nguyen Sinh Cung often came here to play and learn. He had a great affection for Mr. Co Dien, and vice versa, as Mr. Co Dien loved him very much. Here, Nguyen Sinh Cung often helped Mr. Co Dien with the bellows, hammering and other tasks. He listened attentively to customers' discussions with Mr. Co Dien, often asking many questions, discussing and exchanging many stories about the destiny of the country and the people. \n\n The deep memories of his youth at the Co Dien Forge left a strong impression in President Ho Chi Minh's memory. Therefore, after 50 years of being away from his homeland, on June 16, 1957, when he returned to visit his hometown for the first time, he pointed forward and asked the people next to him, \"Is the Co Dien Forge still operating in there?\" \n\n Cre: https://www.bqllang.gov.vn"
        },
        {
          "uuid": "sg3d_1789367715",
          "order": 10,
          "title": "Ao cá của Bác Hồ",
          "nameVn": "Ao cá của Bác Hồ",
          "nameEn": "Uncle Ho's fish pond",
          "scene360": "scene_ao-ca-bac-ho-view_(7)",
          "audioViNuUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2023-05-07/scene_ao-ca-bac-ho-view_(1)_Nu_vn.mp3",
          "audioNuVi": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2023-05-07/scene_ao-ca-bac-ho-view_(1)_Nu_vn.mp3",
          "audioNamVi": null,
          "audioNuEn": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2023-05-07/scene_ao-ca-bac-ho-view_(1)_en.mp3",
          "audioNamEn": null,
          "thumbnail": "https://s3.hcm-1.cloud.cmctelecom.vn/starglobal-3d/smart-heritage-3d/kdt-kim-lien/upload/panos/ao-ca-bac-ho-view_(1).tiles/thumb.jpg",
          "htmlVn": "<p style=\"text-align:center\"><span style=\"font-size:22px\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><strong>AO C&Aacute; B&Aacute;C HỒ - DI SẢN QU&Yacute; GI&Aacute;</strong></span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Ao c&aacute; B&aacute;c Hồ l&agrave; một trong những điểm du lịch y&ecirc;u th&iacute;ch của du kh&aacute;ch khi c&oacute; dịp gh&eacute; thăm quần thể Di t&iacute;ch quốc gia đặc biệt tại Phủ Chủ tịch.</span></span></p>\n\n<p style=\"text-align:center\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\"><img alt=\"o-c-bc-ho113129799\" src=\"https://i.ex-cdn.com/nongnghiep.vn/files/news_old/2019/08/30/o-c-bc-ho113129799-085749.jpg\" style=\"height:665px; width:1000px\" /></span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Ao vốn được đ&agrave;o với mục đ&iacute;ch để chứa nước tại Phủ to&agrave;n quyền Đ&ocirc;ng Dương. Sau khi B&aacute;c Hồ chuyển về nơi n&agrave;y sinh sống, thấy chiếc ao bỏ kh&ocirc;ng, B&aacute;c đ&atilde; đưa ra &yacute; tưởng cải tạo ao, vừa tạo m&ocirc;i trường trong sạch, vừa nu&ocirc;i c&aacute; cải thiện bữa ăn cho c&aacute;n bộ l&agrave;m việc ở đ&acirc;y v&agrave; l&agrave;m qu&agrave; cho c&aacute;c đồng ch&iacute; l&atilde;nh đạo Đảng, Nh&agrave; nước hay để sử dụng mỗi khi B&aacute;c mời cơm c&aacute;c đo&agrave;n kh&aacute;ch trong nước v&agrave; quốc tế. Sau khi ao được dọn sạch, nạo v&eacute;t v&agrave; k&egrave; lại bờ th&agrave;nh ao nu&ocirc;i c&aacute;, Trại c&aacute; giống Đ&igrave;nh Bảng đ&atilde; mang sang những giống c&aacute; tốt thả v&agrave;o ao. C&aacute; được thả nu&ocirc;i trong ao chủ yếu l&agrave; r&ocirc; phi, ch&eacute;p, m&egrave;, tr&ocirc;i, trắm cỏ&hellip; v&agrave; một số lo&agrave;i nhập nội.</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Đ&acirc;y c&ograve;n l&agrave; khởi nguồn cho cả một phong tr&agrave;o ph&aacute;t triển nu&ocirc;i c&aacute; tr&ecirc;n cả nước với t&ecirc;n gọi &ldquo;Ao c&aacute; B&aacute;c Hồ&rdquo;.</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Sinh thời, B&aacute;c lu&ocirc;n ch&uacute; trọng ph&aacute;t triển kinh tế, cải thiện v&agrave; n&acirc;ng cao đời sống cho người d&acirc;n. Trong di ch&uacute;c của m&igrave;nh, B&aacute;c đ&atilde; viết &ldquo;Đảng cần phải c&oacute; kế hoạch thật tốt để ph&aacute;t triển kinh tế v&agrave; văn h&oacute;a, nhằm kh&ocirc;ng ngừng n&acirc;ng cao đời sống của nh&acirc;n d&acirc;n&rdquo;. Thực hiện lời căn dặn của Người v&agrave; nh&acirc;n dịp kỷ niệm 10 năm thực hiện Di ch&uacute;c của Chủ tịch Hồ Ch&iacute; Minh, ng&agrave;y 15/11/1978, Ban B&iacute; thư Trung ương Đảng, Bộ Hải sản, Bộ N&ocirc;ng nghiệp v&agrave; Viện Bảo t&agrave;ng Hồ Ch&iacute; Minh đ&atilde; ph&aacute;t động phong tr&agrave;o &ldquo;Ao c&aacute; B&aacute;c Hồ&rdquo;, lấy ao c&aacute; của B&aacute;c ở Phủ Chủ tịch l&agrave;m kiểu mẫu. Sau cuộc ph&aacute;t động, c&aacute; giống từ ao c&aacute; trong khu Phủ Chủ tịch đ&atilde; được gửi cho nhiều địa phương như Th&aacute;i B&igrave;nh, Hải Hưng, Thanh H&oacute;a, H&agrave; Nội&hellip;</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Tr&ecirc;n khắp cả nước từ Bắc tới Nam, từ miền n&uacute;i tới đồng bằng, nhiều hợp t&aacute;c x&atilde; đ&atilde; đầu tư h&agrave;ng vạn ng&agrave;y c&ocirc;ng cải tạo ao t&ugrave;, đồng cớm th&agrave;nh khu &ldquo;Ruộng cả ao liền&rdquo; nhằm ph&aacute;t huy tiềm năng mặt nước phong ph&uacute; tr&ecirc;n khắp đất nước. Phong tr&agrave;o n&agrave;y đ&atilde; thu h&uacute;t được đ&ocirc;ng đảo c&aacute;c địa phương trong cả nước tham gia v&agrave; gặt h&aacute;i được những th&agrave;nh c&ocirc;ng lớn. Những &ldquo;Ao c&aacute; B&aacute;c Hồ&rdquo; trở th&agrave;nh những &ldquo;kho thực phẩm&rdquo; ở n&ocirc;ng th&ocirc;n gi&uacute;p giải quyết hậu cận tại chỗ. Ri&ecirc;ng miền Bắc, đ&atilde; c&oacute; khoảng 4,5 vạn ha diện t&iacute;ch ao nhỏ được sử dụng l&agrave;m mặt nước nu&ocirc;i c&aacute; cho năng suất cao.</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Trước đ&oacute;, v&agrave;o th&aacute;ng 5/1960, HTX Y&ecirc;n Duy&ecirc;n &ndash; Y&ecirc;n Sở, Thanh Tr&igrave;, H&agrave; Nội l&agrave; đơn vị đầu ti&ecirc;n được B&aacute;c gửi tặng 100 con c&aacute; r&ocirc; phi giống lấy từ &ldquo;Ao c&aacute; nh&agrave; B&aacute;c&rdquo; để nu&ocirc;i, từ đ&oacute; sản lượng c&aacute; của địa phương tăng từ 50 tấn (năm 1962) l&ecirc;n 730 tấn c&aacute; (năm 1975) nhờ tận dụng tốt mặt nước cũng như nguồn thức ăn phong ph&uacute; sẵn c&oacute;. Đến đầu năm 1969, một đồng ch&iacute; trong Thường vụ Tỉnh ủy&nbsp;Quảng B&igrave;nh ra Trung ương họp v&agrave; được v&agrave;o b&aacute;o c&aacute;o với B&aacute;c về th&agrave;nh t&iacute;ch của tỉnh, khi B&aacute;c hỏi thăm t&igrave;nh h&igrave;nh sản xuất v&agrave; đời sống nh&acirc;n d&acirc;n trong tỉnh, đồng ch&iacute; c&aacute;n bộ b&aacute;o c&aacute;o đời sống của nh&acirc;n d&acirc;n kh&oacute; khăn v&igrave; thu nhập ch&iacute;nh l&agrave; nghề c&aacute; th&igrave; bị địch phong tỏa bờ biển, c&aacute; giống kh&ocirc;ng đủ để nu&ocirc;i. B&aacute;c n&oacute;i &ldquo;Nếu thiếu giống th&igrave; B&aacute;c sẽ cho c&aacute; giống.</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Trong l&uacute;c nghề c&aacute; biển gặp nhiều kh&oacute; khăn, c&aacute;c ch&uacute; cần đẩy mạnh nu&ocirc;i c&aacute; để c&oacute; th&ecirc;m thức ăn bồi dưỡng sức d&acirc;n&rdquo;. M&ugrave;a thu năm ấy, B&aacute;c đột ngột qua đời, nhưng theo lời B&aacute;c, nh&acirc;n dịp sinh nhật B&aacute;c 19/5/1970, đại diện tỉnh Quảng B&igrave;nh đ&atilde; đến Văn ph&ograve;ng Phủ Chủ tịch để nhận 1.200 con c&aacute; r&ocirc; phi giống trong ao c&aacute; của B&aacute;c. Đo&agrave;n xe chở c&aacute; đ&atilde; vượt 500km li&ecirc;n tục trong 3 ng&agrave;y đưa c&aacute; về đến Quảng B&igrave;nh.</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Sau khi B&aacute;c qua đời, nhiều địa phương, đơn vị đ&atilde; xin c&aacute; giống ở &ldquo;Ao c&aacute; B&aacute;c Hồ&rdquo; về nu&ocirc;i c&ugrave;ng với số c&aacute; giống tốt ở địa phương. Ng&agrave;y 18/12/1978, chiếc m&aacute;y bay chở c&aacute; giống từ &ldquo;Ao c&aacute; B&aacute;c Hồ&rdquo; đ&atilde; hạ c&aacute;nh xuống s&acirc;n bay T&acirc;n Sơn Nhất. Số c&aacute; giống n&agrave;y được nu&ocirc;i tại Trung t&acirc;m c&aacute; giống Thủ Đức để cung cấp c&aacute; giống cho đồng b&agrave;o miền Nam.</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Theo b&aacute;o c&aacute;o tổng kết năm 1978, nhiệm vụ kế hoạch năm 1979 của Bộ Hải sản, &ldquo;Phong tr&agrave;o x&acirc;y dựng Ao c&aacute; B&aacute;c Hồ vừa c&oacute; &yacute; nghĩa ch&iacute;nh trị thi&ecirc;ng li&ecirc;ng, đời đời nhớ ơn B&aacute;c, vừa c&oacute; hiệu quả thiết thực, nhất l&agrave; trong việc x&acirc;y dựng c&aacute;c v&agrave;nh đai nu&ocirc;i c&aacute; thực phẩm xung quanh c&aacute;c th&agrave;nh phố v&agrave; khu c&ocirc;ng nghiệp lớn. Phong tr&agrave;o vừa mới ph&aacute;t động, khắp nơi đ&atilde; n&ocirc; nức hưởng ứng v&agrave; triển khai hết sức t&iacute;ch cực&hellip; Bộ đ&atilde; quyết định x&acirc;y dựng 3 cơ sở nh&acirc;n giống c&aacute; từ ao c&aacute; B&aacute;c Hồ l&agrave; Trung t&acirc;m Đ&igrave;nh Bảng ở H&agrave; Nội, cơ sở Thủ Đức ở TP.Hồ Ch&iacute; Minh v&agrave; 1 cơ sở ở Đ&agrave; Nẵng&rdquo;.</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Ngo&agrave;i ra, b&aacute;o c&aacute;o cũng n&ecirc;u r&otilde;: &ldquo;Cần ph&aacute;t triển mạnh phong tr&agrave;o x&acirc;y dựng Ao c&aacute; B&aacute;c Hồ theo phương ph&aacute;p nu&ocirc;i ti&ecirc;n tiến v&agrave; học tập những kinh nghiệm hay của nh&acirc;n d&acirc;n&rdquo;.</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Nhiều địa phương sau khi nhận c&aacute; giống từ &ldquo;Ao c&aacute; B&aacute;c Hồ&rdquo; đ&atilde; kết hợp c&ugrave;ng một số c&aacute; giống tốt của địa phương tạo nguồn c&aacute; giống chất lượng cung cấp cho cơ sở. Viện Bảo t&agrave;ng Hồ Ch&iacute; Minh, Bộ Hải sản v&agrave; Bộ N&ocirc;ng nghiệp đ&atilde; tổ chức 9 lễ giao nhận c&aacute; giống từ &ldquo;Ao c&aacute; B&aacute;c Hồ&rdquo; cho 31 đo&agrave;n của c&aacute;c địa phương, đơn vị.</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Từ phong tr&agrave;o n&agrave;y, nhiều địa phương đ&atilde; tập trung chỉ đạo chặt chẽ, x&acirc;y dựng y&ecirc;u cầu nu&ocirc;i theo ti&ecirc;u chuẩn kỹ thuật, đảm bảo hiệu quả kinh tế thiết thực. Ng&agrave;nh thủy sản x&aacute;c định lấy phong tr&agrave;o ph&aacute;t triển &ldquo;Ao c&aacute; B&aacute;c Hồ&rdquo; l&agrave;m động lực, ph&aacute;t động mọi nơi, mọi cơ quan, đơn vị gia đ&igrave;nh đều nu&ocirc;i c&aacute;&hellip;</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Phong tr&agrave;o x&acirc;y dựng &ldquo;Ao c&aacute; B&aacute;c Hồ&rdquo; đ&atilde; đặt nền m&oacute;ng cho sự ph&aacute;t triển của ng&agrave;nh nu&ocirc;i trồng thủy sản nước ta theo chiều s&acirc;u. Đặc biệt trong thời kỳ t&igrave;nh h&igrave;nh khai th&aacute;c thủy sản gặp kh&oacute; khăn, nước ta đ&atilde; x&aacute;c định đẩy mạnh nghề nu&ocirc;i thủy sản cho tương xứng với vị tr&iacute;, tầm quan trọng v&agrave; tiềm năng của đất nước.</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Từ&nbsp;phong tr&agrave;o &ldquo;Ao c&aacute; B&aacute;c Hồ&rdquo;, năng suất c&aacute; của nhiều địa phương đ&atilde; tăng l&ecirc;n vượt bậc. Tại H&agrave; Nội, hệ thống hồ thuộc vườn hoa Thống Nhất đ&atilde; được cải tạo th&agrave;nh &ldquo;Ao c&aacute; B&aacute;c Hồ&rdquo; v&agrave; đưa năng suất c&aacute; ở khu vực n&agrave;y từ 3 tấn/ha (năm 1977) l&ecirc;n 7 tấn/ha (năm 1979).</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Tại H&agrave; Sơn B&igrave;nh, sau 8 th&aacute;ng thả nu&ocirc;i 15kg c&aacute; giống &ldquo;Ao c&aacute; B&aacute;c Hồ&rdquo; tr&ecirc;n diện t&iacute;ch 0,6ha, Hợp t&aacute;c x&atilde; Song Phượng (Đan Phượng) thu được 3.132kg c&aacute;, vượt chỉ ti&ecirc;u 5 tấn c&aacute;/ha ao hồ. Tại Th&aacute;i B&igrave;nh, gần như 100% hợp t&aacute;c x&atilde; đều c&oacute; &ldquo;Ao c&aacute; B&aacute;c Hồ&rdquo; v&agrave;o những năm 1980.</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Người d&acirc;n x&atilde; An Ấp, huyện Quỳnh Phụ đ&atilde; từng bước vươn l&ecirc;n gi&agrave;u mạnh từ nghề nu&ocirc;i c&aacute;. Tại An Ấp, &ldquo;Ao c&aacute; B&aacute;c Hồ&rdquo; kh&ocirc;ng chỉ l&agrave; ao nu&ocirc;i c&aacute; m&agrave; c&ograve;n l&agrave; &ldquo;kh&ocirc;ng gian văn h&oacute;a&rdquo; của nhiều sinh hoạt cộng đồng, nhất l&agrave; v&agrave;o c&aacute;c dịp Quốc kh&aacute;nh 2/9 v&agrave; rằm trung thu, khi Đo&agrave;n thanh ni&ecirc;n tổ chức cắm trại, thi văn nghệ ven Ao c&aacute; B&aacute;c Hồ.</span></span></p>\n\n<p style=\"text-align:center\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\"><img alt=\"tinngn-093407-473237372-13113106802\" src=\"https://i.ex-cdn.com/nongnghiep.vn/files/news_old/2019/08/30/tinngn-093407-473237372-13113106802-085752.jpg\" style=\"height:749px; width:1000px\" /></span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Nền kinh tế đất nước ph&aacute;t triển k&eacute;o theo nhiều thay đổi khiến phong tr&agrave;o &ldquo;Ao c&aacute; B&aacute;c Hồ&rdquo; kh&ocirc;ng c&ograve;n duy tr&igrave; được sự ph&aacute;t triển rầm rộ như thời gian đầu. Tuy nhi&ecirc;n, tại một số địa phương, &ldquo;Ao c&aacute; B&aacute;c Hồ&rdquo; vẫn c&ograve;n được duy tr&igrave; v&agrave; đ&atilde; dần được t&ocirc;n tạo, kh&ocirc;i phục lại.</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Tại Khu di t&iacute;ch Kim Li&ecirc;n, Nam Đ&agrave;n, Nghệ An, c&ugrave;ng với c&aacute;c di t&iacute;ch lịch sử quen thuộc, thu h&uacute;t đ&ocirc;ng đảo nh&acirc;n d&acirc;n cả nước như Cụm di t&iacute;ch Ho&agrave;ng Tr&ugrave;, Cụm di t&iacute;ch L&agrave;ng Sen, khu lăng mộ b&agrave; Ho&agrave;ng Thị Loan, &ldquo;Ao c&aacute; B&aacute;c Hồ&rdquo; tại Khu di t&iacute;ch Kim Li&ecirc;n cũng l&agrave; một địa điểm thu h&uacute;t du kh&aacute;ch tới tham quan qu&ecirc; B&aacute;c. Ao c&aacute; nằm tr&ecirc;n tuyến đường dẫn sang qu&ecirc; nội của B&aacute;c tại L&agrave;ng Sen, được c&aacute;c nh&acirc;n vi&ecirc;n tại Khu di t&iacute;ch Kim Li&ecirc;n chăm s&oacute;c v&agrave; tu bổ, t&ocirc;n tạo. Đặc biệt, số c&aacute; ch&eacute;p nu&ocirc;i trong ao được đưa về từ &ldquo;Ao c&aacute; B&aacute;c Hồ&rdquo; tại Khu di t&iacute;ch trong khu&ocirc;n vi&ecirc;n Phủ Chủ tịch.</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Tại Sơn La, &ldquo;Ao c&aacute; B&aacute;c Hồ&rdquo; vẫn được người d&acirc;n, ch&iacute;nh quyền địa phương bảo tồn v&agrave; duy tr&igrave;. Ao c&aacute; nằm ở vị tr&iacute; đắc địa ngay trung t&acirc;m th&agrave;nh phố Sơn La dọc theo quốc lộ 6. Ch&iacute;nh quyền tỉnh đ&atilde; c&oacute; chủ trương cải tạo, chỉnh trang &ldquo;Ao c&aacute; B&aacute;c Hồ&rdquo; gắn liền với quần thể Quảng trường, Tượng đ&agrave;i B&aacute;c Hồ với đồng b&agrave;o c&aacute;c d&acirc;n tộc T&acirc;y Bắc v&agrave; khu trụ sở h&agrave;nh ch&iacute;nh của tỉnh. Ao c&aacute; c&oacute; h&igrave;nh d&aacute;ng c&aacute;ch điệu c&aacute;nh hoa ban đặc trưng của miền T&acirc;y Bắc, với diện t&iacute;ch mặt nước 13.552 m&sup2;; c&oacute; đường dạo quanh ao rộng 3m, s&acirc;n tưởng niệm, vỉa h&egrave;, khu&ocirc;n vi&ecirc;n trồng c&acirc;y xanh, thảm cỏ, đ&agrave;i phun nước v&agrave; hệ thống chiếu s&aacute;ng hiện đại... v&agrave; Th&aacute;p giếng nước lịch sử b&ecirc;n bờ ao vẫn được giữ nguy&ecirc;n.</span></span></p>\n",
          "htmlEn": "<p style=\"text-align:center\"><span style=\"font-size:22px\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><strong>UNCLE HO&#39;S FISH POND</strong></span></span></p>\n\n<p><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\">Uncle Ho&#39;s fish pond is one of the favorite tourist attractions of tourists when they have the opportunity to visit the special national relic complex at the Presidential Palace.</span></span></p>\n\n<p style=\"text-align:center\"><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><img alt=\"o-c-bc-ho113129799\" src=\"https://i.ex-cdn.com/nongnghiep.vn/files/news_old/2019/08/30/o-c-bc-ho113129799-085749.jpg\" style=\"height:665px; width:1000px\" /></span></span></p>\n\n<p><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\">The pond was originally dug for the purpose of storing water at the Governor General of Indochina. After Uncle Ho moved to this place to live, seeing that the pond was empty, Uncle Ho came up with the idea of renovating the pond, creating a clean environment while raising fish to improve meals for officials working here and working. gifts for Party and State leaders or to use whenever Uncle Ho invites domestic and international delegations to dinner. After the pond was cleaned, dredging and embankment of the fish pond, Dinh Bang Fish Farm brought in good varieties of fish and released them into the pond. Fish stocked in ponds are mainly tilapia, carp, sesame, driftwood, grass carp, etc. and some imported species.</span></span></p>\n\n<p><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\">This is also the beginning of a movement to develop fish farming across the country called &quot;Uncle Ho&#39;s fish pond&quot;.</span></span></p>\n\n<p><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\">During his lifetime, Uncle Ho always focused on economic development, improving and improving people&#39;s lives. In his will, Uncle Ho wrote &quot;The Party needs to have a good plan for economic and cultural development, in order to constantly improve the people&#39;s living standards&quot;. To carry out his instructions and on the occasion of the 10th anniversary of the implementation of President Ho Chi Minh&#39;s testament, on November 15, 1978, the Secretariat of the Party Central Committee, the Ministry of Fisheries, the Ministry of Agriculture and the Museum Ho Chi Minh launched the movement &quot;Uncle Ho&#39;s fish pond&quot;, taking Uncle Ho&#39;s fish pond in the Presidential Palace as a model. After the launch, fingerlings from fish ponds in the Presidential Palace were sent to many localities such as Thai Binh, Hai Hung, Thanh Hoa, and Hanoi.</span></span></p>\n\n<p><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\">Across the country from the North to the South, from the mountains to the plains, many cooperatives have invested tens of thousands of man-days to renovate prison ponds and cop fields into a &quot;Red and pond&quot; area in order to promote the potential of the wind surface. rich across the country. This movement has attracted a large number of localities across the country to participate and achieved great success. The &quot;Uncle Ho&#39;s fish ponds&quot; became &quot;food warehouses&quot; in the countryside to help solve the problem on the spot. Particularly in the North, there are about 4.5 thousand hectares of small ponds used as water surface for raising fish with high productivity.</span></span></p>\n\n<p><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\">Previously, in May 1960, Yen Duyen Cooperative - Yen So, Thanh Tri, Hanoi was the first unit to be donated 100 tilapia fingerlings from &quot;Uncle&#39;s fish pond&quot; to raise, thereby producing local fish production increased from 50 tons (in 1962) to 730 tons of fish (1975) thanks to good use of the water surface as well as the abundant food available. At the beginning of 1969, a comrade in the Standing Committee of the Quang Binh Provincial Party Committee went to the Central Committee to meet and report to Uncle Ho about the achievements of the province, when Uncle asked about the production situation and people&#39;s life in the province, Mr. officials reported that people&#39;s lives were difficult because the main source of income was fishery, the enemy blocked the coast, and the fingerlings were not enough for farming. Uncle said, &quot;If there is a shortage of seed, then I will give fish seed.</span></span></p>\n\n<p><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\">While marine fisheries are facing many difficulties, they need to promote fish farming to have more food to nourish the people&#39;s strength.&quot; In the autumn of that year, Uncle suddenly passed away, but according to Uncle Ho, on the occasion of Uncle Ho&#39;s birthday May 19, 1970, the representative of Quang Binh province went to the Presidential Palace Office to receive 1,200 tilapia fingerlings in the fish pond. of Uncle. The convoy carrying fish has crossed 500km continuously in 3 days to bring the fish back to Quang Binh.</span></span></p>\n\n<p><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\">After Uncle Ho&#39;s death, many localities and units asked for fingerlings from &quot;Uncle Ho&#39;s fish pond&quot; to raise with a number of good seed fish in the locality. On December 18, 1978, an aircraft carrying fish fry from &quot;Uncle Ho&#39;s fish pond&quot; landed at Tan Son Nhat airport. These fingerlings are raised at Thu Duc Breeding Center to provide fingerlings for the southern people.</span></span></p>\n\n<p><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\">According to the 1978 summary report, the 1979 planning task of the Ministry of Fisheries, &quot;The movement to build Uncle Ho&#39;s Fish Pond has both sacred political significance, eternal gratitude to Uncle Ho, and practical effects. especially in the construction of food fish farming belts around major cities and industrial zones. The movement has just been launched, everywhere has eagerly responded and implemented it very actively&hellip; The ministry has decided to build 3 fish breeding facilities from Uncle Ho&#39;s fish pond, Dinh Bang Center in Hanoi, the base. Thu Duc in Ho Chi Minh City and 1 establishment in Da Nang&rdquo;.</span></span></p>\n\n<p><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\">In addition, the report also states: &quot;It is necessary to strongly develop the movement to build Uncle Ho&#39;s fish pond according to advanced farming methods and learn from the good experiences of the people&quot;.</span></span></p>\n\n<p><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\">Many localities, after receiving fingerlings from &quot;Uncle Ho&#39;s Fish Pond&quot;, combined with some good local fingerlings to create a source of quality fingerlings for the establishment. The Ho Chi Minh Museum, the Ministry of Fisheries and the Ministry of Agriculture held 9 ceremonies to deliver fingerlings from &quot;Uncle Ho&#39;s fish pond&quot; to 31 delegations of localities and units.</span></span></p>\n\n<p><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\">From this movement, many localities have focused on closely directing and building farming requirements according to technical standards, ensuring practical economic efficiency. The fisheries industry determined to take the development movement &quot;Uncle Ho&#39;s fish pond&quot; as the driving force, launching everywhere, every agency and family unit raised fish...</span></span></p>\n\n<p><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\">The movement to build &quot;Uncle Ho&#39;s fish pond&quot; has laid the foundation for the development of our country&#39;s aquaculture industry in depth. Especially in the difficult period of fishing, our country has determined to promote aquaculture to match the position, importance and potential of the country.</span></span></p>\n\n<p><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\">From the movement &quot;Uncle Ho&#39;s fish pond&quot;, fish productivity of many localities has increased dramatically. In Hanoi, the lake system of Thong Nhat flower garden was renovated into &quot;Uncle Ho&#39;s fish pond&quot; and brought fish productivity in this area from 3 tons/ha (1977) to 7 tons/ha (1979).&nbsp;</span></span></p>\n\n<p><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\">In Ha Son Binh, after 8 months of stocking 15kg of &quot;Uncle Ho&#39;s pond&quot; fingerlings on an area of 0.6ha, Song Phuong Cooperative (Dan Phuong) obtained 3,132kg of fish, exceeding the target of 5 tons of fish/ha of pond. lake. In Thai Binh, almost 100% of cooperatives had &quot;Uncle Ho&#39;s Fish Pond&quot; in the 1980s.</span></span></p>\n\n<p><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\">The people of An Ap commune, Quynh Phu district have gradually grown rich from fish farming. In An Ap, &quot;Uncle Ho&#39;s fish pond&quot; is not only a fish pond but also a &quot;cultural space&quot; of many community activities, especially on the occasion of the National Day September 2 and the full moon, when the Youth Union celebrates. Organized camping and cultural contests along Uncle Ho&#39;s fish pond.</span></span></p>\n\n<p style=\"text-align:center\"><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><img alt=\"tinngn-093407-473237372-13113106802\" src=\"https://i.ex-cdn.com/nongnghiep.vn/files/news_old/2019/08/30/tinngn-093407-473237372-13113106802-085752.jpg\" style=\"height:749px; width:1000px\" /></span></span></p>\n\n<p><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\">The development of the country&#39;s economy has led to many changes, making the movement &quot;Uncle Ho&#39;s fish pond&quot; no longer maintain the rapid development as at the beginning. However, in some localities, &quot;Uncle Ho&#39;s Fish Pond&quot; is still maintained and has been gradually embellished and restored.</span></span></p>\n\n<p><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\">At Kim Lien relic site, Nam Dan, Nghe An, along with familiar historical sites, attracting a large number of people across the country such as Hoang Tru relic complex, Sen Lang Sen relics cluster, and Mrs. Hoang Thi&#39;s tomb area Loan, &quot;Uncle Ho&#39;s fish pond&quot; at Kim Lien relic site is also a place to attract tourists to visit Uncle Ho&#39;s hometown. The fish pond is located on the road leading to Uncle Ho&#39;s hometown at Sen Village, and is cared for and restored by the staff at Kim Lien relic site. In particular, the number of carp raised in the pond was brought back from &quot;Uncle Ho&#39;s Fish Pond&quot; at the relic site in the Presidential Palace.</span></span></p>\n\n<p><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\">In Son La, &quot;Uncle Ho&#39;s fish pond&quot; is still preserved and maintained by local people and authorities. The fish pond is located in a prime location right in the center of Son La city along National Highway 6. The provincial government has a policy of renovating and embellishing &quot;Uncle Ho&#39;s fish pond&quot; associated with the complex of Uncle Ho&#39;s Square and Monument. Ho with ethnic minorities in the Northwest and the administrative headquarters of the province. The fish pond has a stylized petal shape typical of the Northwest, with a water surface area of 13,552 m&sup2;; there is a 3m wide pond walkway, memorial courtyard, sidewalks, green planting grounds, lawns, fountains and modern lighting systems... and the historic Well Tower on the banks of the pond remains intact. .</span></span></p>\n",
          "summaryVn": "AO CÁ BÁC HỒ - DI SẢN QUÝ GIÁ \n\n Ao cá Bác Hồ là một trong những điểm du lịch yêu thích của du khách khi có dịp ghé thăm quần thể Di tích quốc gia đặc biệt tại Phủ Chủ tịch. \n\n Ao vốn được đào với mục đích để chứa nước tại Phủ toàn quyền Đông Dương. Sau khi Bác Hồ chuyển về nơi này sinh sống, thấy chiếc ao bỏ không, Bác đã đưa ra ý tưởng cải tạo ao, vừa tạo môi trường trong sạch, vừa nuôi cá cải thiện bữa ăn cho cán bộ làm việc ở đây và làm quà cho các đồng chí lãnh đạo Đảng, Nhà nước hay để sử dụng mỗi khi Bác mời cơm các đoàn khách trong nước và quốc tế. Sau khi ao được dọn sạch, nạo vét và kè lại bờ thành ao nuôi cá, Trại cá giống Đình Bảng đã mang sang những giống cá tốt thả vào ao. Cá được thả nuôi trong ao chủ yếu là rô phi, chép, mè, trôi, trắm cỏ và một số loài nhập nội. \n\n Đây còn là khởi nguồn cho cả một phong trào phát triển nuôi cá trên cả nước với tên gọi “Ao cá Bác Hồ”. \n\n Sinh thời, Bác luôn chú trọng phát triển kinh tế, cải thiện và nâng cao đời sống cho người dân. Trong di chúc của mình, Bác đã viết “Đảng cần phải có kế hoạch thật tốt để phát triển kinh tế và văn hóa, nhằm không ngừng nâng cao đời sống của nhân dân”. Thực hiện lời căn dặn của Người và nhân dịp kỷ niệm 10 năm thực hiện Di chúc của Chủ tịch Hồ Chí Minh, ngày 15/11/1978, Ban Bí thư Trung ương Đảng, Bộ Hải sản, Bộ Nông nghiệp và Viện Bảo tàng Hồ Chí Minh đã phát động phong trào “Ao cá Bác Hồ”, lấy ao cá của Bác ở Phủ Chủ tịch làm kiểu mẫu. Sau cuộc phát động, cá giống từ ao cá trong khu Phủ Chủ tịch đã được gửi cho nhiều địa phương như Thái Bình, Hải Hưng, Thanh Hóa, Hà Nội \n\n Trên khắp cả nước từ Bắc tới Nam, từ miền núi tới đồng bằng, nhiều hợp tác xã đã đầu tư hàng vạn ngày công cải tạo ao tù, đồng cớm thành khu “Ruộng cả ao liền” nhằm phát huy tiềm năng mặt nước phong phú trên khắp đất nước. Phong trào này đã thu hút được đông đảo các địa phương trong cả nước tham gia và gặt hái được những thành công lớn. Những “Ao cá Bác Hồ” trở thành những “kho thực phẩm” ở nông thôn giúp giải quyết hậu cận tại chỗ. Riêng miền Bắc, đã có khoảng 4,5 vạn ha diện tích ao nhỏ được sử dụng làm mặt nước nuôi cá cho năng suất cao. \n\n Trước đó, vào tháng 5/1960, HTX Yên Duyên – Yên Sở, Thanh Trì, Hà Nội là đơn vị đầu tiên được Bác gửi tặng 100 con cá rô phi giống lấy từ “Ao cá nhà Bác” để nuôi, từ đó sản lượng cá của địa phương tăng từ 50 tấn (năm 1962) lên 730 tấn cá (năm 1975) nhờ tận dụng tốt mặt nước cũng như nguồn thức ăn phong phú sẵn có. Đến đầu năm 1969, một đồng chí trong Thường vụ Tỉnh ủy Quảng Bình ra Trung ương họp và được vào báo cáo với Bác về thành tích của tỉnh, khi Bác hỏi thăm tình hình sản xuất và đời sống nhân dân trong tỉnh, đồng chí cán bộ báo cáo đời sống của nhân dân khó khăn vì thu nhập chính là nghề cá thì bị địch phong tỏa bờ biển, cá giống không đủ để nuôi. Bác nói “Nếu thiếu giống thì Bác sẽ cho cá giống. \n\n Trong lúc nghề cá biển gặp nhiều khó khăn, các chú cần đẩy mạnh nuôi cá để có thêm thức ăn bồi dưỡng sức dân”. Mùa thu năm ấy, Bác đột ngột qua đời, nhưng theo lời Bác, nhân dịp sinh nhật Bác 19/5/1970, đại diện tỉnh Quảng Bình đã đến Văn phòng Phủ Chủ tịch để nhận 1.200 con cá rô phi giống trong ao cá của Bác. Đoàn xe chở cá đã vượt 500km liên tục trong 3 ngày đưa cá về đến Quảng Bình. \n\n Sau khi Bác qua đời, nhiều địa phương, đơn vị đã xin cá giống ở “Ao cá Bác Hồ” về nuôi cùng với số cá giống tốt ở địa phương. Ngày 18/12/1978, chiếc máy bay chở cá giống từ “Ao cá Bác Hồ” đã hạ cánh xuống sân bay Tân Sơn Nhất. Số cá giống này được nuôi tại Trung tâm cá giống Thủ Đức để cung cấp cá giống cho đồng bào miền Nam. \n\n Theo báo cáo tổng kết năm 1978, nhiệm vụ kế hoạch năm 1979 của Bộ Hải sản, “Phong trào xây dựng Ao cá Bác Hồ vừa có ý nghĩa chính trị thiêng liêng, đời đời nhớ ơn Bác, vừa có hiệu quả thiết thực, nhất là trong việc xây dựng các vành đai nuôi cá thực phẩm xung quanh các thành phố và khu công nghiệp lớn. Phong trào vừa mới phát động, khắp nơi đã nô nức hưởng ứng và triển khai hết sức tích cực Bộ đã quyết định xây dựng 3 cơ sở nhân giống cá từ ao cá Bác Hồ là Trung tâm Đình Bảng ở Hà Nội, cơ sở Thủ Đức ở TP.Hồ Chí Minh và 1 cơ sở ở Đà Nẵng”. \n\n Ngoài ra, báo cáo cũng nêu rõ: “Cần phát triển mạnh phong trào xây dựng Ao cá Bác Hồ theo phương pháp nuôi tiên tiến và học tập những kinh nghiệm hay của nhân dân”. \n\n Nhiều địa phương sau khi nhận cá giống từ “Ao cá Bác Hồ” đã kết hợp cùng một số cá giống tốt của địa phương tạo nguồn cá giống chất lượng cung cấp cho cơ sở. Viện Bảo tàng Hồ Chí Minh, Bộ Hải sản và Bộ Nông nghiệp đã tổ chức 9 lễ giao nhận cá giống từ “Ao cá Bác Hồ” cho 31 đoàn của các địa phương, đơn vị. \n\n Từ phong trào này, nhiều địa phương đã tập trung chỉ đạo chặt chẽ, xây dựng yêu cầu nuôi theo tiêu chuẩn kỹ thuật, đảm bảo hiệu quả kinh tế thiết thực. Ngành thủy sản xác định lấy phong trào phát triển “Ao cá Bác Hồ” làm động lực, phát động mọi nơi, mọi cơ quan, đơn vị gia đình đều nuôi cá \n\n Phong trào xây dựng “Ao cá Bác Hồ” đã đặt nền móng cho sự phát triển của ngành nuôi trồng thủy sản nước ta theo chiều sâu. Đặc biệt trong thời kỳ tình hình khai thác thủy sản gặp khó khăn, nước ta đã xác định đẩy mạnh nghề nuôi thủy sản cho tương xứng với vị trí, tầm quan trọng và tiềm năng của đất nước. \n\n Từ phong trào “Ao cá Bác Hồ”, năng suất cá của nhiều địa phương đã tăng lên vượt bậc. Tại Hà Nội, hệ thống hồ thuộc vườn hoa Thống Nhất đã được cải tạo thành “Ao cá Bác Hồ” và đưa năng suất cá ở khu vực này từ 3 tấn/ha (năm 1977) lên 7 tấn/ha (năm 1979). \n\n Tại Hà Sơn Bình, sau 8 tháng thả nuôi 15kg cá giống “Ao cá Bác Hồ” trên diện tích 0,6ha, Hợp tác xã Song Phượng (Đan Phượng) thu được 3.132kg cá, vượt chỉ tiêu 5 tấn cá/ha ao hồ. Tại Thái Bình, gần như 100% hợp tác xã đều có “Ao cá Bác Hồ” vào những năm 1980. \n\n Người dân xã An Ấp, huyện Quỳnh Phụ đã từng bước vươn lên giàu mạnh từ nghề nuôi cá. Tại An Ấp, “Ao cá Bác Hồ” không chỉ là ao nuôi cá mà còn là “không gian văn hóa” của nhiều sinh hoạt cộng đồng, nhất là vào các dịp Quốc khánh 2/9 và rằm trung thu, khi Đoàn thanh niên tổ chức cắm trại, thi văn nghệ ven Ao cá Bác Hồ. \n\n Nền kinh tế đất nước phát triển kéo theo nhiều thay đổi khiến phong trào “Ao cá Bác Hồ” không còn duy trì được sự phát triển rầm rộ như thời gian đầu. Tuy nhiên, tại một số địa phương, “Ao cá Bác Hồ” vẫn còn được duy trì và đã dần được tôn tạo, khôi phục lại. \n\n Tại Khu di tích Kim Liên, Nam Đàn, Nghệ An, cùng với các di tích lịch sử quen thuộc, thu hút đông đảo nhân dân cả nước như Cụm di tích Hoàng Trù, Cụm di tích Làng Sen, khu lăng mộ bà Hoàng Thị Loan, “Ao cá Bác Hồ” tại Khu di tích Kim Liên cũng là một địa điểm thu hút du khách tới tham quan quê Bác. Ao cá nằm trên tuyến đường dẫn sang quê nội của Bác tại Làng Sen, được các nhân viên tại Khu di tích Kim Liên chăm sóc và tu bổ, tôn tạo. Đặc biệt, số cá chép nuôi trong ao được đưa về từ “Ao cá Bác Hồ” tại Khu di tích trong khuôn viên Phủ Chủ tịch. \n\n Tại Sơn La, “Ao cá Bác Hồ” vẫn được người dân, chính quyền địa phương bảo tồn và duy trì. Ao cá nằm ở vị trí đắc địa ngay trung tâm thành phố Sơn La dọc theo quốc lộ 6. Chính quyền tỉnh đã có chủ trương cải tạo, chỉnh trang “Ao cá Bác Hồ” gắn liền với quần thể Quảng trường, Tượng đài Bác Hồ với đồng bào các dân tộc Tây Bắc và khu trụ sở hành chính của tỉnh. Ao cá có hình dáng cách điệu cánh hoa ban đặc trưng của miền Tây Bắc, với diện tích mặt nước 13.552 m ; có đường dạo quanh ao rộng 3m, sân tưởng niệm, vỉa hè, khuôn viên trồng cây xanh, thảm cỏ, đài phun nước và hệ thống chiếu sáng hiện đại... và Tháp giếng nước lịch sử bên bờ ao vẫn được giữ nguyên.",
          "summaryEn": "UNCLE HO'S FISH POND \n\n Uncle Ho's fish pond is one of the favorite tourist attractions of tourists when they have the opportunity to visit the special national relic complex at the Presidential Palace. \n\n The pond was originally dug for the purpose of storing water at the Governor General of Indochina. After Uncle Ho moved to this place to live, seeing that the pond was empty, Uncle Ho came up with the idea of renovating the pond, creating a clean environment while raising fish to improve meals for officials working here and working. gifts for Party and State leaders or to use whenever Uncle Ho invites domestic and international delegations to dinner. After the pond was cleaned, dredging and embankment of the fish pond, Dinh Bang Fish Farm brought in good varieties of fish and released them into the pond. Fish stocked in ponds are mainly tilapia, carp, sesame, driftwood, grass carp, etc. and some imported species. \n\n This is also the beginning of a movement to develop fish farming across the country called \"Uncle Ho's fish pond\". \n\n During his lifetime, Uncle Ho always focused on economic development, improving and improving people's lives. In his will, Uncle Ho wrote \"The Party needs to have a good plan for economic and cultural development, in order to constantly improve the people's living standards\". To carry out his instructions and on the occasion of the 10th anniversary of the implementation of President Ho Chi Minh's testament, on November 15, 1978, the Secretariat of the Party Central Committee, the Ministry of Fisheries, the Ministry of Agriculture and the Museum Ho Chi Minh launched the movement \"Uncle Ho's fish pond\", taking Uncle Ho's fish pond in the Presidential Palace as a model. After the launch, fingerlings from fish ponds in the Presidential Palace were sent to many localities such as Thai Binh, Hai Hung, Thanh Hoa, and Hanoi. \n\n Across the country from the North to the South, from the mountains to the plains, many cooperatives have invested tens of thousands of man-days to renovate prison ponds and cop fields into a \"Red and pond\" area in order to promote the potential of the wind surface. rich across the country. This movement has attracted a large number of localities across the country to participate and achieved great success. The \"Uncle Ho's fish ponds\" became \"food warehouses\" in the countryside to help solve the problem on the spot. Particularly in the North, there are about 4.5 thousand hectares of small ponds used as water surface for raising fish with high productivity. \n\n Previously, in May 1960, Yen Duyen Cooperative - Yen So, Thanh Tri, Hanoi was the first unit to be donated 100 tilapia fingerlings from \"Uncle's fish pond\" to raise, thereby producing local fish production increased from 50 tons (in 1962) to 730 tons of fish (1975) thanks to good use of the water surface as well as the abundant food available. At the beginning of 1969, a comrade in the Standing Committee of the Quang Binh Provincial Party Committee went to the Central Committee to meet and report to Uncle Ho about the achievements of the province, when Uncle asked about the production situation and people's life in the province, Mr. officials reported that people's lives were difficult because the main source of income was fishery, the enemy blocked the coast, and the fingerlings were not enough for farming. Uncle said, \"If there is a shortage of seed, then I will give fish seed. \n\n While marine fisheries are facing many difficulties, they need to promote fish farming to have more food to nourish the people's strength.\" In the autumn of that year, Uncle suddenly passed away, but according to Uncle Ho, on the occasion of Uncle Ho's birthday May 19, 1970, the representative of Quang Binh province went to the Presidential Palace Office to receive 1,200 tilapia fingerlings in the fish pond. of Uncle. The convoy carrying fish has crossed 500km continuously in 3 days to bring the fish back to Quang Binh. \n\n After Uncle Ho's death, many localities and units asked for fingerlings from \"Uncle Ho's fish pond\" to raise with a number of good seed fish in the locality. On December 18, 1978, an aircraft carrying fish fry from \"Uncle Ho's fish pond\" landed at Tan Son Nhat airport. These fingerlings are raised at Thu Duc Breeding Center to provide fingerlings for the southern people. \n\n According to the 1978 summary report, the 1979 planning task of the Ministry of Fisheries, \"The movement to build Uncle Ho's Fish Pond has both sacred political significance, eternal gratitude to Uncle Ho, and practical effects. especially in the construction of food fish farming belts around major cities and industrial zones. The movement has just been launched, everywhere has eagerly responded and implemented it very actively The ministry has decided to build 3 fish breeding facilities from Uncle Ho's fish pond, Dinh Bang Center in Hanoi, the base. Thu Duc in Ho Chi Minh City and 1 establishment in Da Nang”. \n\n In addition, the report also states: \"It is necessary to strongly develop the movement to build Uncle Ho's fish pond according to advanced farming methods and learn from the good experiences of the people\". \n\n Many localities, after receiving fingerlings from \"Uncle Ho's Fish Pond\", combined with some good local fingerlings to create a source of quality fingerlings for the establishment. The Ho Chi Minh Museum, the Ministry of Fisheries and the Ministry of Agriculture held 9 ceremonies to deliver fingerlings from \"Uncle Ho's fish pond\" to 31 delegations of localities and units. \n\n From this movement, many localities have focused on closely directing and building farming requirements according to technical standards, ensuring practical economic efficiency. The fisheries industry determined to take the development movement \"Uncle Ho's fish pond\" as the driving force, launching everywhere, every agency and family unit raised fish... \n\n The movement to build \"Uncle Ho's fish pond\" has laid the foundation for the development of our country's aquaculture industry in depth. Especially in the difficult period of fishing, our country has determined to promote aquaculture to match the position, importance and potential of the country. \n\n From the movement \"Uncle Ho's fish pond\", fish productivity of many localities has increased dramatically. In Hanoi, the lake system of Thong Nhat flower garden was renovated into \"Uncle Ho's fish pond\" and brought fish productivity in this area from 3 tons/ha (1977) to 7 tons/ha (1979). \n\n In Ha Son Binh, after 8 months of stocking 15kg of \"Uncle Ho's pond\" fingerlings on an area of 0.6ha, Song Phuong Cooperative (Dan Phuong) obtained 3,132kg of fish, exceeding the target of 5 tons of fish/ha of pond. lake. In Thai Binh, almost 100% of cooperatives had \"Uncle Ho's Fish Pond\" in the 1980s. \n\n The people of An Ap commune, Quynh Phu district have gradually grown rich from fish farming. In An Ap, \"Uncle Ho's fish pond\" is not only a fish pond but also a \"cultural space\" of many community activities, especially on the occasion of the National Day September 2 and the full moon, when the Youth Union celebrates. Organized camping and cultural contests along Uncle Ho's fish pond. \n\n The development of the country's economy has led to many changes, making the movement \"Uncle Ho's fish pond\" no longer maintain the rapid development as at the beginning. However, in some localities, \"Uncle Ho's Fish Pond\" is still maintained and has been gradually embellished and restored. \n\n At Kim Lien relic site, Nam Dan, Nghe An, along with familiar historical sites, attracting a large number of people across the country such as Hoang Tru relic complex, Sen Lang Sen relics cluster, and Mrs. Hoang Thi's tomb area Loan, \"Uncle Ho's fish pond\" at Kim Lien relic site is also a place to attract tourists to visit Uncle Ho's hometown. The fish pond is located on the road leading to Uncle Ho's hometown at Sen Village, and is cared for and restored by the staff at Kim Lien relic site. In particular, the number of carp raised in the pond was brought back from \"Uncle Ho's Fish Pond\" at the relic site in the Presidential Palace. \n\n In Son La, \"Uncle Ho's fish pond\" is still preserved and maintained by local people and authorities. The fish pond is located in a prime location right in the center of Son La city along National Highway 6. The provincial government has a policy of renovating and embellishing \"Uncle Ho's fish pond\" associated with the complex of Uncle Ho's Square and Monument. Ho with ethnic minorities in the Northwest and the administrative headquarters of the province. The fish pond has a stylized petal shape typical of the Northwest, with a water surface area of 13,552 m ; there is a 3m wide pond walkway, memorial courtyard, sidewalks, green planting grounds, lawns, fountains and modern lighting systems... and the historic Well Tower on the banks of the pond remains intact. ."
        },
        {
          "uuid": "sg3d_1997180976",
          "order": 11,
          "title": "Nhà lưu niệm nước CHND Lào",
          "nameVn": "Nhà lưu niệm nước CHND Lào",
          "nameEn": "Memorial house of the Lao People's Republic",
          "scene360": "scene_nha-luu-niem-nuoc-chnd-lao-view_(1)",
          "audioViNuUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2023-05-07/scene_nha-luu-niem-nuoc-chnd-lao-view_(1)_Nu_vn.mp3",
          "audioNuVi": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2023-05-07/scene_nha-luu-niem-nuoc-chnd-lao-view_(1)_Nu_vn.mp3",
          "audioNamVi": null,
          "audioNuEn": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2023-05-07/scene_nha-luu-niem-nuoc-chnd-lao-view_(1)_en.mp3",
          "audioNamEn": null,
          "thumbnail": "https://s3.hcm-1.cloud.cmctelecom.vn/starglobal-3d/smart-heritage-3d/kdt-kim-lien/upload/panos/nha-luu-niem-nuoc-chnd-lao-view_(1).tiles/thumb.jpg",
          "htmlVn": "<p style=\"text-align:center\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\"><strong>NH&Agrave; LƯU NIỆM NƯỚC CHND L&Agrave;O</strong></span></span></p>\n\n<p style=\"text-align:center\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\"><img alt=\"\" src=\"https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/image/anh-thuyet-minh/lao.png\" style=\"height:667px; width:1000px\" /></span></span></p>\n\n<p style=\"text-align:center\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Cre: <a href=\"http://www.khuditichkimlien.gov.vn/\">http://www.khuditichkimlien.gov.vn/</a>&nbsp;</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Quan hệ hữu nghị, đo&agrave;n kết đặc biệt, hợp t&aacute;c to&agrave;n diện giữa Việt Nam &ndash; L&agrave;o ph&aacute;t triển từ mối quan hệ truyền thống, do Chủ tịch Hồ Ch&iacute; Minh c&ugrave;ng Ho&agrave;ng th&acirc;n Xu pha nu v&ocirc;ng, Chủ tịch Cay-xỏn Ph&ocirc;m-vi-hản v&agrave; c&aacute;c nh&agrave; l&atilde;nh đạo của 2 nước x&acirc;y dựng nền m&oacute;ng, d&agrave;y c&ocirc;ng vun đắp; được c&aacute;c thế hệ l&atilde;nh đạo, c&aacute;c chiến sĩ c&aacute;ch mạng v&agrave; Nh&acirc;n d&acirc;n hai nước ph&aacute;t triển th&agrave;nh mối quan hệ thủy chung, trong s&aacute;ng. Đặc biệt, từ khi 2 nước thực hiện c&ocirc;ng cuộc đổi mới với nhiều kh&oacute; khăn v&agrave; th&aacute;ch thức, nhưng với truyền thống tốt đẹp của &ldquo;mối quan hệ đặc biệt&rdquo; v&agrave; dưới sự l&atilde;nh đạo của Đảng Cộng sản Việt Nam v&agrave; Đảng Nh&acirc;n d&acirc;n c&aacute;ch mạng L&agrave;o, quan hệ 2 nước ng&agrave;y c&agrave;ng được tăng cường, mở rộng v&agrave; gi&agrave;nh được những thắng lợi to lớn.</span></span></p>\n\n<p style=\"text-align:center\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\"><span style=\"color:#000000\"><span style=\"background-color:#ffffff\"><img src=\"https://sanpham.starglobal3d.vn/smart-heritage-3d/kdt-kim-lien/upload/image/anh-bac.png\" style=\"height:667px; width:1000px\" /></span></span></span></span></p>\n\n<p style=\"text-align:center\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Cre: <a href=\"http://www.khuditichkimlien.gov.vn/\">http://www.khuditichkimlien.gov.vn/</a>&nbsp;</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">C&ocirc;ng tr&igrave;nh c&oacute; quy m&ocirc; nh&agrave; 02 tầng kiểu kiến tr&uacute;c nh&agrave; s&agrave;n cổ mang đậm bản sắc văn h&oacute;a c&aacute;c d&acirc;n tộc L&agrave;o. Trụ b&ecirc; t&ocirc;ng cốt th&eacute;p, ph&iacute;a ngo&agrave;i ốp gỗ G&otilde; Đỏ, tường x&acirc;y bằng gạch đặc, ph&iacute;a trong nh&agrave; tầng 2 ốp Pan&ocirc; gỗ Đinh Hương, b&ecirc;n ngo&agrave;i đắp ph&agrave;o chỉ bằng vữa xi măng sơn giả gỗ, s&agrave;n tầng 2 l&aacute;t gỗ Đinh Hương, trần ốp gỗ v&agrave; thạch cao. Diện t&iacute;ch s&agrave;n x&acirc;y dựng 315m2. M&aacute;i đổ b&ecirc; t&ocirc;ng cốt th&eacute;p, lợp ng&oacute;i kiểu kiến tr&uacute;c L&agrave;o, s&acirc;n đường l&aacute;t đ&aacute; tự nhi&ecirc;n, xung quanh trồng cỏ, 02 c&acirc;y hoa Chăm Pa v&agrave; 02 Muồng Ho&agrave;ng yến theo đặc trưng của L&agrave;o.</span></span></p>\n\n<p>&nbsp;</p>\n",
          "htmlEn": "<p style=\"text-align:center\"><strong>LAO PDR SOUVENIR HOUSE</strong></p>\n\n<p style=\"text-align:center\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\"><img alt=\"\" src=\"https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/image/anh-thuyet-minh/lao.png\" style=\"height:667px; width:1000px\" /></span></span></p>\n\n<p style=\"text-align:center\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Cre: <a href=\"http://www.khuditichkimlien.gov.vn/\">http://www.khuditichkimlien.gov.vn/</a>&nbsp;</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Friendly relations, special solidarity, and comprehensive cooperation between Vietnam and Laos have developed from the traditional relationship established by President Ho Chi Minh and Prince Souphanouvong, President Kaysone Phomvihane, and the leaders of the two countries. It was built on a solid foundation and carefully nurtured by generations of leaders, revolutionaries, and people of both countries to become a loyal and transparent relationship. In particular, since the two countries embarked on the renewal process with many difficulties and challenges, but with the good tradition of the &quot;special relationship&quot; and under the leadership of the Communist Party of Vietnam and the Lao People&#39;s Revolutionary Party, the relationship between the two countries has been increasingly strengthened, expanded, and achieved great victories.</span></span></p>\n\n<p style=\"text-align:center\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\"><span style=\"color:#000000\"><span style=\"background-color:#ffffff\"><img src=\"https://sanpham.starglobal3d.vn/smart-heritage-3d/kdt-kim-lien/upload/image/anh-bac.png\" style=\"height:667px; width:1000px\" /></span></span></span></span></p>\n\n<p style=\"text-align:center\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Cre: <a href=\"http://www.khuditichkimlien.gov.vn/\">http://www.khuditichkimlien.gov.vn/</a>&nbsp;</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">The building is a two-story house in the style of the traditional Lao stilt house architecture that strongly reflects the cultural identity of the Lao ethnic groups. The reinforced concrete column is covered with Red G&otilde; wood on the outside, the walls are made of solid bricks, the interior of the second floor is covered with Đinh Hương wood panels, and the outside is decorated with cement painted to look like wood. The second floor has Đinh Hương wood flooring, wood and gypsum board ceiling. The building has a total floor area of 315m2. The roof is made of reinforced concrete and covered with Lao-style tiles, while the surrounding area is paved with natural stone, with grass, 02 Champa trees, and 02 Muong Hoang Yen trees planted according to Lao characteristics.</span></span></p>\n\n<p>&nbsp;</p>\n",
          "summaryVn": "NHÀ LƯU NIỆM NƯỚC CHND LÀO \n\n Cre: http://www.khuditichkimlien.gov.vn/ \n\n Quan hệ hữu nghị, đoàn kết đặc biệt, hợp tác toàn diện giữa Việt Nam – Lào phát triển từ mối quan hệ truyền thống, do Chủ tịch Hồ Chí Minh cùng Hoàng thân Xu pha nu vông, Chủ tịch Cay-xỏn Phôm-vi-hản và các nhà lãnh đạo của 2 nước xây dựng nền móng, dày công vun đắp; được các thế hệ lãnh đạo, các chiến sĩ cách mạng và Nhân dân hai nước phát triển thành mối quan hệ thủy chung, trong sáng. Đặc biệt, từ khi 2 nước thực hiện công cuộc đổi mới với nhiều khó khăn và thách thức, nhưng với truyền thống tốt đẹp của “mối quan hệ đặc biệt” và dưới sự lãnh đạo của Đảng Cộng sản Việt Nam và Đảng Nhân dân cách mạng Lào, quan hệ 2 nước ngày càng được tăng cường, mở rộng và giành được những thắng lợi to lớn. \n\n Cre: http://www.khuditichkimlien.gov.vn/ \n\n Công trình có quy mô nhà 02 tầng kiểu kiến trúc nhà sàn cổ mang đậm bản sắc văn hóa các dân tộc Lào. Trụ bê tông cốt thép, phía ngoài ốp gỗ Gõ Đỏ, tường xây bằng gạch đặc, phía trong nhà tầng 2 ốp Panô gỗ Đinh Hương, bên ngoài đắp phào chỉ bằng vữa xi măng sơn giả gỗ, sàn tầng 2 lát gỗ Đinh Hương, trần ốp gỗ và thạch cao. Diện tích sàn xây dựng 315m2. Mái đổ bê tông cốt thép, lợp ngói kiểu kiến trúc Lào, sân đường lát đá tự nhiên, xung quanh trồng cỏ, 02 cây hoa Chăm Pa và 02 Muồng Hoàng yến theo đặc trưng của Lào.",
          "summaryEn": "LAO PDR SOUVENIR HOUSE \n\n Cre: http://www.khuditichkimlien.gov.vn/ \n\n Friendly relations, special solidarity, and comprehensive cooperation between Vietnam and Laos have developed from the traditional relationship established by President Ho Chi Minh and Prince Souphanouvong, President Kaysone Phomvihane, and the leaders of the two countries. It was built on a solid foundation and carefully nurtured by generations of leaders, revolutionaries, and people of both countries to become a loyal and transparent relationship. In particular, since the two countries embarked on the renewal process with many difficulties and challenges, but with the good tradition of the \"special relationship\" and under the leadership of the Communist Party of Vietnam and the Lao People's Revolutionary Party, the relationship between the two countries has been increasingly strengthened, expanded, and achieved great victories. \n\n Cre: http://www.khuditichkimlien.gov.vn/ \n\n The building is a two-story house in the style of the traditional Lao stilt house architecture that strongly reflects the cultural identity of the Lao ethnic groups. The reinforced concrete column is covered with Red Gõ wood on the outside, the walls are made of solid bricks, the interior of the second floor is covered with Đinh Hương wood panels, and the outside is decorated with cement painted to look like wood. The second floor has Đinh Hương wood flooring, wood and gypsum board ceiling. The building has a total floor area of 315m2. The roof is made of reinforced concrete and covered with Lao-style tiles, while the surrounding area is paved with natural stone, with grass, 02 Champa trees, and 02 Muong Hoang Yen trees planted according to Lao characteristics."
        },
        {
          "uuid": "sg3d_371969291",
          "order": 12,
          "title": "Nhà khách đón Bác về thăm",
          "nameVn": "Nhà khách đón Bác về thăm",
          "nameEn": "The guest house welcomed Uncle Ho to visit",
          "scene360": "scene_nha-khach-don-bac-ve-tham-view__(2)",
          "audioViNuUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audio/thuyet_minh_kim_lien/nha_khach_don_bac.MP3",
          "audioNuVi": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audio/thuyet_minh_kim_lien/nha_khach_don_bac.MP3",
          "audioNamVi": null,
          "audioNuEn": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2023-05-08/scene_2_khuon_vien_(1)_en.mp3",
          "audioNamEn": null,
          "thumbnail": "https://s3.hcm-1.cloud.cmctelecom.vn/starglobal-3d/smart-heritage-3d/kdt-kim-lien/gd2/panos/2_khuon_vien_(1).tiles/thumb.jpg",
          "htmlVn": "<p style=\"text-align:center\"><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><strong>B&Aacute;C VỀ THĂM QU&Ecirc; NH&Agrave;</strong></span></span></p>\n\n<p><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\">Ng&agrave;y 16 th&aacute;ng 6 năm 1957, sau hơn 50 năm b&ocirc;n ba t&igrave;m đường cứu nước, Chủ tịch Hồ Ch&iacute; Minh mới c&oacute; dịp trở về thăm qu&ecirc;, thăm nh&agrave;. Ng&agrave;y về thăm nh&agrave; Người nhớ rất nhiều kỷ niệm tại qu&ecirc; hương, Người n&oacute;i: Trước cổng nh&agrave; c&oacute; c&acirc;y ổi đ&agrave;o quả sai v&agrave; ngọt, trước s&acirc;n c&oacute; c&acirc;y bưởi, đầu hồi nh&agrave; ngang c&oacute; c&acirc;y cam v&agrave; sau nh&agrave; c&oacute; vườn cau đẹp</span></span></p>\n\n<p><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\">Ng&agrave;y đ&oacute;n Chủ tịch Hồ Ch&iacute; Minh về thăm qu&ecirc; l&atilde;nh đạo tỉnh đi c&ugrave;ng xin ph&eacute;p Người trồng hoa trong vườn, Người cười v&agrave; bảo: &quot; B&aacute;c đồng &yacute; trồng hoa, nhưng hoa khoai lang vẫn đẹp&quot;, &yacute; Người muốn b&agrave; con trồng c&aacute;c loại c&acirc;y hoa m&agrave;u, c&oacute; rau v&agrave; củ để ăn.&nbsp;</span></span></p>\n\n<p><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\">Ng&agrave;y 9 th&aacute;ng 12 năm 1961, Người về thăm qu&ecirc; lần thứ hai. Kh&ocirc;ng ai c&oacute; thể ngờ rằng đ&oacute; l&agrave; lần cuối c&ugrave;ng Chủ tịch Hồ Ch&iacute; Minh về thăm qu&ecirc; hương. Ng&agrave;y Người về thăm th&igrave; di t&iacute;ch L&agrave;ng Sen đ&oacute; được phục hồi đ&uacute;ng như b&acirc;y giờ.</span></span></p>\n\n<p style=\"text-align:center\"><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"color:#000000\"><span style=\"background-color:#ffffff\"><img alt=\"\" src=\"https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/image/anh-thuyet-minh/nha-khach.png\" style=\"height:663px; width:1000px\" /></span></span></span></span></p>\n\n<p><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\">Di t&iacute;ch L&agrave;ng Sen nơi Chủ tịch Hồ Ch&iacute; Minh gắn b&oacute; với gia đ&igrave;nh trong khoảng thời gian 5 năm thời ni&ecirc;n thiếu, nơi g&oacute;p phần h&igrave;nh th&agrave;nh tư tưởng y&ecirc;u nước, thương d&acirc;n, &yacute; ch&iacute; giải ph&oacute;ng d&acirc;n tộc v&agrave; cũng l&agrave; nơi c&ograve;n lưu giữ nhiều kỷ niệm trong hai lần Người về thăm qu&ecirc; ng&agrave;y 16/6/1957 v&agrave; 9/12/1961.</span></span></p>\n",
          "htmlEn": "<p style=\"text-align:center\"><span style=\"font-size:20px\"><span style=\"font-family:Arial, Helvetica, sans-serif\"><strong>UNCLE HO COME HOME</strong></span></span></p>\n\n<p><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\">On June 16, 1957, after more than 50 years of wandering to find a way to save the country, President Ho Chi Minh had the opportunity to return to his hometown and home. On the day he returned home, he remembered many memories of his hometown. He said: In front of the house there was a guava tree with sweet and fruitful fruit, in the front yard there was a grapefruit tree, at the gable of the house there was an orange tree and behind the house there was a beautiful areca garden.</span></span></p>\n\n<p><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\">On the day President Ho Chi Minh visited his hometown, the provincial leaders went with him to ask for permission to plant flowers in the garden. He smiled and said: &quot;I agree to plant flowers, but sweet potato flowers are still beautiful&quot;, meaning he wanted people to plant crops, to have vegetables and tubers to eat.</span></span></p>\n\n<p><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\">On December 9, 1961, he returned to his hometown for the second time. No one could have guessed that it would be the last time President Ho Chi Minh would visit his hometown. On the day he returned, the Sen Village relic was restored to its present state.</span></span></p>\n\n<p style=\"text-align:center\"><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"color:#000000\"><span style=\"background-color:#ffffff\"><img alt=\"\" src=\"https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/image/anh-thuyet-minh/nha-khach.png\" style=\"height:663px; width:1000px\" /></span></span></span></span></p>\n\n<p><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\">Sen Village relic where President Ho Chi Minh was attached to his family for 5 years during his childhood, the place that contributed to the formation of patriotism, love for the people, the will to liberate the nation and is also the place that still holds many memories of the two times he visited his hometown on June 16, 1957 and December 9, 1961.</span></span></p>\n",
          "summaryVn": "BÁC VỀ THĂM QUÊ NHÀ \n\n Ngày 16 tháng 6 năm 1957, sau hơn 50 năm bôn ba tìm đường cứu nước, Chủ tịch Hồ Chí Minh mới có dịp trở về thăm quê, thăm nhà. Ngày về thăm nhà Người nhớ rất nhiều kỷ niệm tại quê hương, Người nói: Trước cổng nhà có cây ổi đào quả sai và ngọt, trước sân có cây bưởi, đầu hồi nhà ngang có cây cam và sau nhà có vườn cau đẹp \n\n Ngày đón Chủ tịch Hồ Chí Minh về thăm quê lãnh đạo tỉnh đi cùng xin phép Người trồng hoa trong vườn, Người cười và bảo: \" Bác đồng ý trồng hoa, nhưng hoa khoai lang vẫn đẹp\", ý Người muốn bà con trồng các loại cây hoa màu, có rau và củ để ăn. \n\n Ngày 9 tháng 12 năm 1961, Người về thăm quê lần thứ hai. Không ai có thể ngờ rằng đó là lần cuối cùng Chủ tịch Hồ Chí Minh về thăm quê hương. Ngày Người về thăm thì di tích Làng Sen đó được phục hồi đúng như bây giờ. \n\n Di tích Làng Sen nơi Chủ tịch Hồ Chí Minh gắn bó với gia đình trong khoảng thời gian 5 năm thời niên thiếu, nơi góp phần hình thành tư tưởng yêu nước, thương dân, ý chí giải phóng dân tộc và cũng là nơi còn lưu giữ nhiều kỷ niệm trong hai lần Người về thăm quê ngày 16/6/1957 và 9/12/1961.",
          "summaryEn": "UNCLE HO COME HOME \n\n On June 16, 1957, after more than 50 years of wandering to find a way to save the country, President Ho Chi Minh had the opportunity to return to his hometown and home. On the day he returned home, he remembered many memories of his hometown. He said: In front of the house there was a guava tree with sweet and fruitful fruit, in the front yard there was a grapefruit tree, at the gable of the house there was an orange tree and behind the house there was a beautiful areca garden. \n\n On the day President Ho Chi Minh visited his hometown, the provincial leaders went with him to ask for permission to plant flowers in the garden. He smiled and said: \"I agree to plant flowers, but sweet potato flowers are still beautiful\", meaning he wanted people to plant crops, to have vegetables and tubers to eat. \n\n On December 9, 1961, he returned to his hometown for the second time. No one could have guessed that it would be the last time President Ho Chi Minh would visit his hometown. On the day he returned, the Sen Village relic was restored to its present state. \n\n Sen Village relic where President Ho Chi Minh was attached to his family for 5 years during his childhood, the place that contributed to the formation of patriotism, love for the people, the will to liberate the nation and is also the place that still holds many memories of the two times he visited his hometown on June 16, 1957 and December 9, 1961."
        },
        {
          "uuid": "sg3d_1993532742",
          "order": 13,
          "title": "Nhà thờ họ Nguyễn Sinh",
          "nameVn": "Nhà thờ họ Nguyễn Sinh",
          "nameEn": "Nguyen Sinh family church",
          "scene360": "scene_nha-tho-ho-nguyen-sinh-view_(3)",
          "audioViNuUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audio/thuyet_minh_kim_lien/nha_tho_ho_nguyen_sinh.mp3",
          "audioNuVi": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audio/thuyet_minh_kim_lien/nha_tho_ho_nguyen_sinh.mp3",
          "audioNamVi": null,
          "audioNuEn": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2023-05-08/scene_nha-tho-ho-nguyen-sinh-view_(1)_en.mp3",
          "audioNamEn": null,
          "thumbnail": "https://s3.hcm-1.cloud.cmctelecom.vn/starglobal-3d/smart-heritage-3d/kdt-kim-lien/upload/panos/nha-tho-ho-nguyen-sinh-view_(3).tiles/thumb.jpg",
          "htmlVn": "<p style=\"text-align:center\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\"><strong>&nbsp;NH&Agrave; THỜ HỌ NGUYỄN SINH</strong></span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">D&ograve;ng họ Nguyễn Sinh đến sinh cơ lập nghiệp ở Cồn Sen (t&ecirc;n L&agrave;ng Sen ng&agrave;y xưa), c&aacute;ch đ&acirc;y tr&ecirc;n 400 năm. Thủy tổ d&ograve;ng họ Nguyễn Sinh ở L&agrave;ng Sen l&agrave; cụ Nguyễn B&aacute; Phổ. M&atilde;i đến đời thứ 4, mới đổi t&ecirc;n l&oacute;t th&agrave;nh Nguyễn Sinh v&agrave; t&ecirc;n đ&oacute; tồn tại đến ng&agrave;y nay.</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Họ Nguyễn Sinh l&agrave; một trong 4 d&ograve;ng họ lớn ở Kim Li&ecirc;n, trải qua nhiều năm th&aacute;ng g&acirc;y dựng, phấn đấu, c&aacute;c thế hệ kế tiếp nhau t&ocirc; điểm th&ecirc;m cho uy danh của d&ograve;ng tộc ng&agrave;y th&ecirc;m nổi tiếng. Nghề nghiệp ch&iacute;nh của b&agrave; con trong họ l&agrave; l&agrave;m ruộng, nhưng từ nhiều đời đ&atilde; c&oacute; nhiều người đi học v&agrave; nổi tiếng l&agrave; hay chữ.&nbsp;</span></span></p>\n\n<p style=\"text-align:center\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\"><span style=\"color:#000000\"><span style=\"background-color:#ffffff\"><img src=\"https://sanpham.starglobal3d.vn/smart-heritage-3d/kdt-kim-lien/upload/image/anh-thuyet-minh/anh-minh-hoa-nguyen-sin.png\" style=\"height:499px; width:1000px\" /></span></span></span></span></p>\n\n<p style=\"text-align:center\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Cre: <a href=\"https://visitnghean.com/\">https://visitnghean.com</a></span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Gian giữa b&agrave;i tr&iacute; c&aacute;c đồ tế kh&iacute;, thờ c&uacute;ng c&aacute;c vị ti&ecirc;n tổ của d&ograve;ng họ. Gian tr&aacute;i từ khi Chủ tịch Hồ Ch&iacute; Minh từ trần, b&agrave; con đ&atilde; lập b&agrave;n thờ ri&ecirc;ng để tưởng nhớ người con vĩ đại nhất của d&acirc;n tộc v&agrave; d&ograve;ng họ.</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Nh&agrave; thờ quanh năm thơm m&ugrave;i hương kh&oacute;i. Cứ đến rằm th&aacute;ng 11 h&agrave;ng năm, b&agrave; con lại tổ chức lễ tế tổ, nhằm &ocirc;n lại truyền thống của cha &ocirc;ng, kh&iacute;ch lệ sự s&aacute;ng tạo vươn l&ecirc;n của thế hệ trẻ. Những kỷ niệm về &ocirc;ng Nguyễn Sinh Sắc v&agrave; Nguyễn Sinh Cung - Hồ Ch&iacute; Minh lu&ocirc;n được nhắc tới với niềm k&iacute;nh trọng s&acirc;u sắc.</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Chuyện kể rằng thuở b&igrave;nh sinh, &ocirc;ng Nguyễn Sinh Sắc l&agrave; người th&ocirc;ng minh, chăm chỉ v&agrave; trọng đạo l&yacute;. C&aacute;i lẽ &quot;uống nước nhớ nguồn&quot; lu&ocirc;n được &ocirc;ng coi trọng v&agrave; thực hiện. Lớn l&ecirc;n v&agrave; th&agrave;nh đạt từ qu&ecirc; ngoại nhưng một trong những việc đầu ti&ecirc;n &ocirc;ng l&agrave;m l&agrave; đ&oacute;ng g&oacute;p, tu sửa nh&agrave; thờ họ khang trang hơn. T&agrave;i đức ấy đ&atilde; chắp c&aacute;nh cho &ocirc;ng nh&igrave;n xa tr&ocirc;ng rộng, nối tr&iacute; để &ocirc;ng khắc tạc v&agrave;o đ&ocirc;i quyết nh&agrave; thờ đ&ocirc;i c&acirc;u đối, n&ecirc;u cao niềm tự h&agrave;o v&agrave; &yacute; ch&iacute; mạnh mẽ nhằm gi&aacute;o dục con ch&aacute;u trong họ.</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">&quot;Hồng Lạc giang san kinh thi&ecirc;n trụ thạch</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Li&ecirc;n Ho&agrave;ng tả hữu bạt địa văn minh&quot;.</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Nghĩa l&agrave;:</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">&quot;N&uacute;i s&ocirc;ng Hồng Lạc như cột đ&aacute; chống trời</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Con ch&aacute;u Kim Li&ecirc;n quyết x&acirc;y đắp văn minh&quot;.</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Khi đậu Ph&oacute; bảng (1901) &ocirc;ng được vua Th&agrave;nh Th&aacute;i ban biển &quot;&Acirc;n tứ ninh gia&quot; v&agrave; cờ &quot;Ph&oacute; bảng ph&aacute;t khoa&quot;. Ng&agrave;y vinh quy b&aacute;i tổ, &ocirc;ng đ&atilde; trịnh trọng d&acirc;ng l&ecirc;n c&aacute;c bậc tổ ti&ecirc;n c&aacute;c bằng sắc, chứng tỏ sự th&agrave;nh đạt của m&igrave;nh tr&ecirc;n con đường cử nghiệp, l&agrave;m rạng danh cho họ tộc, qu&ecirc; hương.</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Thấm nhuần đạo l&yacute; truyền thống v&agrave; đạo đức của người cha, thời ni&ecirc;n thiếu Nguyễn Tất Th&agrave;nh thường theo cha đến đ&acirc;y tưởng niệm tổ ti&ecirc;n, được nghe những lời dạy bảo của c&aacute;c bậc cha, ch&uacute;, t&igrave;m về cội nguồn với những ấn tượng tốt đẹp, những cảm x&uacute;c thi&ecirc;ng li&ecirc;ng.</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Ng&agrave;y 16/6/1957, sau khi thăm nh&agrave; &ocirc;ng Ph&oacute; bảng, Chủ tịch Hồ Ch&iacute; Minh đ&atilde; v&agrave;o thăm nh&agrave; thờ họ. Người đốt n&eacute;n hương thơm tưởng nhớ tổ ti&ecirc;n, sau đ&oacute; &acirc;n cần hỏi thăm t&igrave;nh h&igrave;nh mọi mặt của b&agrave; con trong họ, động vi&ecirc;n mọi người cố gắng tăng gia sản xuất, đo&agrave;n kết x&acirc;y dựng qu&ecirc; hương.</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">M&ugrave;a thu năm 1969, nh&acirc;n d&acirc;n cả nước v&agrave; bạn b&egrave; quốc tế đau đớn vĩnh biệt Chủ tịch Hồ Ch&iacute; Minh. H&ograve;a trong nỗi đau chung của d&acirc;n tộc, b&agrave; con c&agrave;ng x&oacute;t đau hơn bởi sự ra đi của người con ưu t&uacute; nhất trong d&ograve;ng họ. B&agrave; con đ&atilde; cử một đo&agrave;n đại biểu ra Thủ đ&ocirc; H&agrave; Nội dự lễ tang Người v&agrave; lập b&agrave;n thờ ri&ecirc;ng trong nh&agrave; thờ để quanh năm hương kh&oacute;i tưởng nhớ Người.</span></span></p>\n\n<p dir=\"ltr\">&nbsp;</p>\n",
          "htmlEn": "<p style=\"text-align:center\"><span style=\"font-size:20px\"><span style=\"font-family:Arial, Helvetica, sans-serif\"><strong>NGUYEN SINH FAMILY CHURCH</strong></span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">The Nguyen Sinh family lineage started their entrepreneurial journey in Con Sen (formerly known as Sen Village) over 400 years ago. The founder of the Nguyen Sinh family lineage in Sen Village was Nguyen Ba Pho. It was only in the fourth generation that the family name was changed to Nguyen Sinh, which has remained until today.</span></span></p>\n\n<p>&nbsp;</p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">The Nguyen Sinh family lineage is one of the four major lineages in Kim Lien. After many years of hard work and perseverance, each successive generation has contributed to enhancing the reputation of the family lineage, although their main profession is farming, many have also become renowned for their literacy skills since many generations.</span></span></p>\n\n<p style=\"text-align:center\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\"><span style=\"color:#000000\"><span style=\"background-color:#ffffff\"><img src=\"https://sanpham.starglobal3d.vn/smart-heritage-3d/kdt-kim-lien/upload/image/anh-thuyet-minh/anh-minh-hoa-nguyen-sin.png\" style=\"height:499px; width:1000px\" /></span></span></span></span></p>\n\n<p style=\"text-align:center\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Cre: <a href=\"https://visitnghean.com/\">https://visitnghean.com</a></span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">In the central hall, there are various offerings and ancestral altars of the family lineage. Since President Ho Chi Minh passed away, a separate altar has been set up to commemorate the greatest son of the nation and the family lineage.</span></span></p>\n\n<p>&nbsp;</p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">The church is always filled with the scent of incense. Every year, on the 11th day of the lunar month, the family lineage members organize a ceremony to honor their ancestors, to keep alive their traditions and to encourage the creativity of the younger generation. Memories of Nguyen Sinh Sac and Nguyen Sinh Cung - Ho Chi Minh are always mentioned with profound respect.</span></span></p>\n\n<p>&nbsp;</p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Legend has it that Nguyen Sinh Sac was an intelligent, diligent, and morally upright person. He always valued the concept of &quot;remembering one&#39;s roots&quot; and contributed to renovating the church to make it more magnificent despite his success and status. This talent enabled him to have a broader vision and to inscribe a couplet on the church altar that raised the sense of pride and strong will of educating his descendants in the family lineage.</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">&quot;Hồng Lạc giang san kinh thi&ecirc;n trụ thạch</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Li&ecirc;n Ho&agrave;ng tả hữu bạt địa văn minh&quot;.</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Mean:</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">&quot;N&uacute;i s&ocirc;ng Hồng Lạc như cột đ&aacute; chống trời</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Con ch&aacute;u Kim Li&ecirc;n quyết x&acirc;y đắp văn minh&quot;.</span></span></p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">When Mr. Pho Bang passed the imperial examination in 1901, King Thanh Thai conferred upon him the title &quot;n tu ninh gia&quot; and the flag &quot;Pho bang phat khoa&quot;. On the day of ancestral worship, he solemnly offered his certificates to his ancestors, demonstrating his success in the path of the civil service, and bringing honor to his family and homeland.</span></span></p>\n\n<p>&nbsp;</p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Imbued with the traditional morality and ethics of his father, during his youth, Nguyen Tat Thanh often accompanied his father to this place to pay respects to their ancestors, hearing the teachings of the elders, seeking the roots with beautiful impressions and sacred emotions.</span></span></p>\n\n<p>&nbsp;</p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">On June 16, 1957, after visiting Mr. Pho Bang&#39;s house, President Ho Chi Minh went to visit the family&#39;s ancestral temple. He burned incense to remember the ancestors, then kindly inquired about the situation of the family and encouraged everyone to increase production and unite to build their homeland.</span></span></p>\n\n<p>&nbsp;</p>\n\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">In the autumn of 1969, the people of the country and international friends mourned the departure of President Ho Chi Minh. In the midst of the nation&#39;s grief, the family was even more heartbroken by the loss of the most outstanding son in the family. They sent a delegation to the capital city of Hanoi to attend his funeral and set up a separate altar in the ancestral temple to remember him throughout the year.</span></span></p>\n\n<p>&nbsp;</p>\n",
          "summaryVn": "NHÀ THỜ HỌ NGUYỄN SINH \n\n Dòng họ Nguyễn Sinh đến sinh cơ lập nghiệp ở Cồn Sen (tên Làng Sen ngày xưa), cách đây trên 400 năm. Thủy tổ dòng họ Nguyễn Sinh ở Làng Sen là cụ Nguyễn Bá Phổ. Mãi đến đời thứ 4, mới đổi tên lót thành Nguyễn Sinh và tên đó tồn tại đến ngày nay. \n\n Họ Nguyễn Sinh là một trong 4 dòng họ lớn ở Kim Liên, trải qua nhiều năm tháng gây dựng, phấn đấu, các thế hệ kế tiếp nhau tô điểm thêm cho uy danh của dòng tộc ngày thêm nổi tiếng. Nghề nghiệp chính của bà con trong họ là làm ruộng, nhưng từ nhiều đời đã có nhiều người đi học và nổi tiếng là hay chữ. \n\n Cre: https://visitnghean.com \n\n Gian giữa bài trí các đồ tế khí, thờ cúng các vị tiên tổ của dòng họ. Gian trái từ khi Chủ tịch Hồ Chí Minh từ trần, bà con đã lập bàn thờ riêng để tưởng nhớ người con vĩ đại nhất của dân tộc và dòng họ. \n\n Nhà thờ quanh năm thơm mùi hương khói. Cứ đến rằm tháng 11 hàng năm, bà con lại tổ chức lễ tế tổ, nhằm ôn lại truyền thống của cha ông, khích lệ sự sáng tạo vươn lên của thế hệ trẻ. Những kỷ niệm về ông Nguyễn Sinh Sắc và Nguyễn Sinh Cung - Hồ Chí Minh luôn được nhắc tới với niềm kính trọng sâu sắc. \n\n Chuyện kể rằng thuở bình sinh, ông Nguyễn Sinh Sắc là người thông minh, chăm chỉ và trọng đạo lý. Cái lẽ \"uống nước nhớ nguồn\" luôn được ông coi trọng và thực hiện. Lớn lên và thành đạt từ quê ngoại nhưng một trong những việc đầu tiên ông làm là đóng góp, tu sửa nhà thờ họ khang trang hơn. Tài đức ấy đã chắp cánh cho ông nhìn xa trông rộng, nối trí để ông khắc tạc vào đôi quyết nhà thờ đôi câu đối, nêu cao niềm tự hào và ý chí mạnh mẽ nhằm giáo dục con cháu trong họ. \n\n \"Hồng Lạc giang san kinh thiên trụ thạch \n\n Liên Hoàng tả hữu bạt địa văn minh\". \n\n Nghĩa là: \n\n \"Núi sông Hồng Lạc như cột đá chống trời \n\n Con cháu Kim Liên quyết xây đắp văn minh\". \n\n Khi đậu Phó bảng (1901) ông được vua Thành Thái ban biển \"Ân tứ ninh gia\" và cờ \"Phó bảng phát khoa\". Ngày vinh quy bái tổ, ông đã trịnh trọng dâng lên các bậc tổ tiên các bằng sắc, chứng tỏ sự thành đạt của mình trên con đường cử nghiệp, làm rạng danh cho họ tộc, quê hương. \n\n Thấm nhuần đạo lý truyền thống và đạo đức của người cha, thời niên thiếu Nguyễn Tất Thành thường theo cha đến đây tưởng niệm tổ tiên, được nghe những lời dạy bảo của các bậc cha, chú, tìm về cội nguồn với những ấn tượng tốt đẹp, những cảm xúc thiêng liêng. \n\n Ngày 16/6/1957, sau khi thăm nhà ông Phó bảng, Chủ tịch Hồ Chí Minh đã vào thăm nhà thờ họ. Người đốt nén hương thơm tưởng nhớ tổ tiên, sau đó ân cần hỏi thăm tình hình mọi mặt của bà con trong họ, động viên mọi người cố gắng tăng gia sản xuất, đoàn kết xây dựng quê hương. \n\n Mùa thu năm 1969, nhân dân cả nước và bạn bè quốc tế đau đớn vĩnh biệt Chủ tịch Hồ Chí Minh. Hòa trong nỗi đau chung của dân tộc, bà con càng xót đau hơn bởi sự ra đi của người con ưu tú nhất trong dòng họ. Bà con đã cử một đoàn đại biểu ra Thủ đô Hà Nội dự lễ tang Người và lập bàn thờ riêng trong nhà thờ để quanh năm hương khói tưởng nhớ Người.",
          "summaryEn": "NGUYEN SINH FAMILY CHURCH \n\n The Nguyen Sinh family lineage started their entrepreneurial journey in Con Sen (formerly known as Sen Village) over 400 years ago. The founder of the Nguyen Sinh family lineage in Sen Village was Nguyen Ba Pho. It was only in the fourth generation that the family name was changed to Nguyen Sinh, which has remained until today. \n\n The Nguyen Sinh family lineage is one of the four major lineages in Kim Lien. After many years of hard work and perseverance, each successive generation has contributed to enhancing the reputation of the family lineage, although their main profession is farming, many have also become renowned for their literacy skills since many generations. \n\n Cre: https://visitnghean.com \n\n In the central hall, there are various offerings and ancestral altars of the family lineage. Since President Ho Chi Minh passed away, a separate altar has been set up to commemorate the greatest son of the nation and the family lineage. \n\n The church is always filled with the scent of incense. Every year, on the 11th day of the lunar month, the family lineage members organize a ceremony to honor their ancestors, to keep alive their traditions and to encourage the creativity of the younger generation. Memories of Nguyen Sinh Sac and Nguyen Sinh Cung - Ho Chi Minh are always mentioned with profound respect. \n\n Legend has it that Nguyen Sinh Sac was an intelligent, diligent, and morally upright person. He always valued the concept of \"remembering one's roots\" and contributed to renovating the church to make it more magnificent despite his success and status. This talent enabled him to have a broader vision and to inscribe a couplet on the church altar that raised the sense of pride and strong will of educating his descendants in the family lineage. \n\n \"Hồng Lạc giang san kinh thiên trụ thạch \n\n Liên Hoàng tả hữu bạt địa văn minh\". \n\n Mean: \n\n \"Núi sông Hồng Lạc như cột đá chống trời \n\n Con cháu Kim Liên quyết xây đắp văn minh\". \n\n When Mr. Pho Bang passed the imperial examination in 1901, King Thanh Thai conferred upon him the title \"n tu ninh gia\" and the flag \"Pho bang phat khoa\". On the day of ancestral worship, he solemnly offered his certificates to his ancestors, demonstrating his success in the path of the civil service, and bringing honor to his family and homeland. \n\n Imbued with the traditional morality and ethics of his father, during his youth, Nguyen Tat Thanh often accompanied his father to this place to pay respects to their ancestors, hearing the teachings of the elders, seeking the roots with beautiful impressions and sacred emotions. \n\n On June 16, 1957, after visiting Mr. Pho Bang's house, President Ho Chi Minh went to visit the family's ancestral temple. He burned incense to remember the ancestors, then kindly inquired about the situation of the family and encouraged everyone to increase production and unite to build their homeland. \n\n In the autumn of 1969, the people of the country and international friends mourned the departure of President Ho Chi Minh. In the midst of the nation's grief, the family was even more heartbroken by the loss of the most outstanding son in the family. They sent a delegation to the capital city of Hanoi to attend his funeral and set up a separate altar in the ancestral temple to remember him throughout the year."
        },
        {
          "uuid": "sg3d_346659207",
          "order": 14,
          "title": "Phòng tiếp khác và Hội trường",
          "nameVn": "Phòng tiếp khác và Hội trường",
          "nameEn": "Reception room and conference hall",
          "scene360": "scene_phong-tiep-khach-va-hoi-truong-view_(6)",
          "audioViNuUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2023-05-07/scene_phong-tiep-khach-va-hoi-truong-view_(1)_Nu_vn.mp3",
          "audioNuVi": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2023-05-07/scene_phong-tiep-khach-va-hoi-truong-view_(1)_Nu_vn.mp3",
          "audioNamVi": null,
          "audioNuEn": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2023-05-07/scene_phong-tiep-khach-va-hoi-truong-view_(1)_en.mp3",
          "audioNamEn": null,
          "thumbnail": "https://s3.hcm-1.cloud.cmctelecom.vn/starglobal-3d/smart-heritage-3d/kdt-kim-lien/upload/panos/phong-tiep-khach-va-hoi-truong-view_(3).tiles/thumb.jpg",
          "htmlVn": "<p style=\"text-align:center\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\"><strong>HỘI TRƯỜNG KHU DI T&Iacute;CH KIM LI&Ecirc;N</strong></span></span></p>\r\n\r\n<p style=\"text-align:center\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\"><img alt=\"\" src=\"https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/image/anh-thuyet-minh/hoi-truong.png\" style=\"height:750px; width:1000px\" /></span></span></p>\r\n\r\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Cre: <a href=\"http://www.khuditichkimlien.gov.vn/\">http://www.khuditichkimlien.gov.vn</a></span></span></p>\r\n\r\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Khu di t&iacute;ch lịch sử Kim Li&ecirc;n c&oacute; một hội trường lớn với sức chứa khoảng 500 người. Hội trường n&agrave;y thường được sử dụng để tổ chức c&aacute;c buổi lễ, hội nghị, đại hội v&agrave; c&aacute;c sự kiện quan trọng kh&aacute;c. Hội trường c&oacute; kiến tr&uacute;c đặc biệt, thiết kế với c&aacute;c trần v&agrave; cột đẹp mắt v&agrave; c&oacute; khả năng điều chỉnh &aacute;nh s&aacute;ng t&ugrave;y theo mục đ&iacute;ch sử dụng.</span></span></p>\r\n\r\n<p style=\"text-align:center\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\"><img alt=\"\" src=\"https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/image/anh-thuyet-minh/hoi-truong-1.png\" style=\"height:674px; width:1000px\" /></span></span></p>\r\n\r\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Cre: <a href=\"https://sanpham.starglobal3d.com/\">https://sanpham.starglobal3d.com</a></span></span></p>\r\n\r\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Khu lưu niệm Chủ tịch Hồ Ch&iacute; Minh tại Kim Li&ecirc;n (gọi tắt Khu di t&iacute;ch Kim Li&ecirc;n), nơi lưu giữ những di sản v&ocirc; gi&aacute; về Chủ tịch Hồ Ch&iacute; Minh tại qu&ecirc; hương; l&agrave; niềm tự h&agrave;o của Đảng bộ, ch&iacute;nh quyền v&agrave; nh&acirc;n d&acirc;n Nghệ An, l&agrave; điểm đến của đồng b&agrave;o, du kh&aacute;ch trong nước v&agrave; bạn b&egrave; quốc tế.</span></span></p>\r\n\r\n<p>&nbsp;</p>\r\n",
          "htmlEn": "<p style=\"text-align:center\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\"><strong>HALL OF THE KIM LIEN AREA</strong></span></span></p>\r\n\r\n<p style=\"text-align:center\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\"><img alt=\"\" src=\"https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/image/anh-thuyet-minh/hoi-truong.png\" style=\"height:750px; width:1000px\" /></span></span></p>\r\n\r\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Cre: <a href=\"http://www.khuditichkimlien.gov.vn/\">http://www.khuditichkimlien.gov.vn</a></span></span></p>\r\n\r\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">The historical site of Kim Lien has a large hall with a capacity of about 500 people. This hall is often used to organize ceremonies, conferences, congresses, and other important events. The hall has a special architecture, designed with beautiful ceilings and columns, and has the ability to adjust lighting according to the intended use.</span></span></p>\r\n\r\n<p style=\"text-align:center\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\"><img alt=\"\" src=\"https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/image/anh-thuyet-minh/hoi-truong-1.png\" style=\"height:674px; width:1000px\" /></span></span></p>\r\n\r\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">Cre: <a href=\"https://sanpham.starglobal3d.com/\">https://sanpham.starglobal3d.com</a></span></span></p>\r\n\r\n<p><span style=\"font-family:Arial,Helvetica,sans-serif\"><span style=\"font-size:20px\">The Ho Chi Minh Memorial Area in Kim Lien (abbreviated as Kim Lien historical site), where priceless heritage about Ho Chi Minh in his hometown is preserved, is a source of pride for the Party, government, and people of Nghe An province. It is also a destination for locals, domestic tourists, and international friends.</span></span></p>\r\n\r\n<p>&nbsp;</p>\r\n",
          "summaryVn": "HỘI TRƯỜNG KHU DI TÍCH KIM LIÊN \n\n Cre: http://www.khuditichkimlien.gov.vn \n\n Khu di tích lịch sử Kim Liên có một hội trường lớn với sức chứa khoảng 500 người. Hội trường này thường được sử dụng để tổ chức các buổi lễ, hội nghị, đại hội và các sự kiện quan trọng khác. Hội trường có kiến trúc đặc biệt, thiết kế với các trần và cột đẹp mắt và có khả năng điều chỉnh ánh sáng tùy theo mục đích sử dụng. \n\n Cre: https://sanpham.starglobal3d.com \n\n Khu lưu niệm Chủ tịch Hồ Chí Minh tại Kim Liên (gọi tắt Khu di tích Kim Liên), nơi lưu giữ những di sản vô giá về Chủ tịch Hồ Chí Minh tại quê hương; là niềm tự hào của Đảng bộ, chính quyền và nhân dân Nghệ An, là điểm đến của đồng bào, du khách trong nước và bạn bè quốc tế.",
          "summaryEn": "HALL OF THE KIM LIEN AREA \n\n Cre: http://www.khuditichkimlien.gov.vn \n\n The historical site of Kim Lien has a large hall with a capacity of about 500 people. This hall is often used to organize ceremonies, conferences, congresses, and other important events. The hall has a special architecture, designed with beautiful ceilings and columns, and has the ability to adjust lighting according to the intended use. \n\n Cre: https://sanpham.starglobal3d.com \n\n The Ho Chi Minh Memorial Area in Kim Lien (abbreviated as Kim Lien historical site), where priceless heritage about Ho Chi Minh in his hometown is preserved, is a source of pride for the Party, government, and people of Nghe An province. It is also a destination for locals, domestic tourists, and international friends."
        },
        {
          "uuid": "sg3d_1587840717",
          "order": 15,
          "title": "Sân vận động, Cây đa",
          "nameVn": "Sân vận động, Cây đa",
          "nameEn": "Stadium, Bayan tree",
          "scene360": "scene_san-van-dong-cay-da-den-sen-view_(1)",
          "audioViNuUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2024-05-16/scene_san-van-dong-cay-da-den-sen-view_(1)_Nu_vn.mp3",
          "audioNuVi": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2024-05-16/scene_san-van-dong-cay-da-den-sen-view_(1)_Nu_vn.mp3",
          "audioNamVi": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2024-05-16/scene_san-van-dong-cay-da-den-sen-view_(1)_Nam_vn.mp3",
          "audioNuEn": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2024-05-16/scene_san-van-dong-cay-da-den-sen-view_(1)_Nu_en.mp3",
          "audioNamEn": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/audios/text-to-speech/2024-05-16/scene_san-van-dong-cay-da-den-sen-view_(1)_Nam_en.mp3",
          "thumbnail": "https://s3.hcm-1.cloud.cmctelecom.vn/starglobal-3d/smart-heritage-3d/kdt-kim-lien/gd2/panos/08_khu_vuc_nha_tho_Ho_Nguyen_Sinh_va_cac_diem_xung_quanh.tiles/thumb.jpg",
          "htmlVn": "<p style=\"text-align:center\">&nbsp;</p>\n\n<p style=\"text-align:center\"><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><img alt=\"\" src=\"https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/image/anh-thuyet-minh/cay-da.jpeg\" style=\"height:750px; width:1000px\" /><br />\n<em>Di t&iacute;ch C&acirc;y Đa, S&acirc;n vận động L&agrave;ng Sen</em></span></span></p>\n\n<p><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\">C&acirc;y đa, S&acirc;n vận động, Đền L&agrave;ng Sen nằm ở trung t&acirc;m L&agrave;ng Sen thuộc x&oacute;m Sen 3 v&agrave; Sen 4 x&atilde; Kim Li&ecirc;n, Nam Đ&agrave;n, Nghệ An nằm ở ph&iacute;a T&acirc;y Bắc, c&aacute;ch nh&agrave; cụ Ph&oacute; bảng gần 200m, cạnh đường tham quan v&agrave; trước mặt Đền l&agrave;ng Sen. Đ&acirc;y l&agrave; trung t&acirc;m của L&agrave;ng Sen, địa thế đẹp đẽ, xung quanh c&oacute; Trường học, trụ sở Hợp t&aacute;c x&atilde;... nơi đ&acirc;y thường diễn ra c&aacute;c hoạt động văn ho&aacute; d&acirc;n gian, in đậm trong t&acirc;m thức của nhiều thế hệ d&acirc;n l&agrave;ng.</span></span></p>\n\n<p><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\">Địa điểm S&acirc;n vận động L&agrave;ng Sen trước đ&acirc;y l&agrave; một rừng c&acirc;y rậm rạp, gần đền v&agrave; đ&igrave;nh l&agrave;ng n&ecirc;n rất linh thi&ecirc;ng. Khu rừng n&agrave;y l&agrave; t&agrave;i sản chung của l&agrave;ng, cứ ba năm một lần được khai th&aacute;c để lấy c&ocirc;ng quỹ chi ti&ecirc;u việc l&agrave;ng, tế lễ đ&igrave;nh đ&aacute;m. Sau C&aacute;ch mạnh Th&aacute;ng T&aacute;m, ch&iacute;nh quyền x&atilde; Nam Li&ecirc;n mới x&acirc;y dựng th&agrave;nh s&acirc;n vận động để tổ chức c&aacute;c hoạt động ch&iacute;nh trị, x&atilde; hội, văn h&oacute;a, thể thao. Năm 1961, khi B&aacute;c Hồ về thăm qu&ecirc; lần thứ hai, nh&acirc;n d&acirc;n x&atilde; Nam Li&ecirc;n đ&atilde; tập trung ở đ&acirc;y &ndash; dưới gốc C&acirc;y đa n&agrave;y để được nghe Người n&oacute;i chuyện. Hiện nay, S&acirc;n vận động L&agrave;ng Sen l&agrave; địa điểm ch&iacute;nh để tổ chức Lễ hội L&agrave;ng Sen h&agrave;ng năm.</span></span></p>\n\n<p style=\"text-align:center\"><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><img alt=\"\" src=\"https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/image/anh-thuyet-minh/cay-da-1.jpeg\" style=\"height:673px; width:1000px\" /><br />\n<em>B&aacute;c Hồ n&oacute;i chuyện với nh&acirc;n d&acirc;n Kim Li&ecirc;n, Nam Đ&agrave;n nh&acirc;n dịp Người về thăm qu&ecirc; năm 1961.</em></span></span></p>\n\n<p><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\">C&acirc;y đa, S&acirc;n vận động, Đền L&agrave;ng Sen đ&atilde; được xếp hạng l&agrave; Di t&iacute;ch lịch sử - văn ho&aacute; Quốc gia năm 1991.</span></span></p>\n\n<p><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\">Cre: <a href=\"https://www.bqllang.gov.vn\"><u>https://www.bqllang.gov.vn</u></a>&nbsp;</span></span></p>\n",
          "htmlEn": "<p style=\"text-align:center\">&nbsp;</p>\n\n<p style=\"text-align:center\"><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><img alt=\"\" src=\"https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/image/anh-thuyet-minh/cay-da.jpeg\" style=\"height:750px; width:1000px\" /></span></span></p>\n\n<p style=\"text-align:center\"><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><em>Banyan Tree Relics, Lang Sen Stadium</em></span></span></p>\n\n<p><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\">Banyan tree, Stadium, Lang Sen Temple are located in the center of Sen Village, Sen 3 and Sen 4 hamlets, Kim Lien commune, Nam Dan, Nghe An located in the Northwest, nearly 200m from Mr. Pho Bang&#39;s house, next to the sightseeing road. and in front of Sen Village Temple. This is the center of Lotus Village, beautiful terrain, surrounded by schools, cooperative headquarters... here often take place folk cultural activities, imprinted in the minds of many generations of people. village.</span></span></p>\n\n<p><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\">The location of Lang Sen Stadium was formerly a dense forest, close to temples and village communal houses, so it was very sacred. This forest is the common property of the village, and is exploited every three years to get public funds to spend on village affairs and popular ceremonies. After the August Revolution, the Nam Lien commune government built a stadium to organize political, social, cultural and sports activities. In 1961, when Uncle Ho visited his hometown for the second time, the people of Nam Lien commune gathered here - under this banyan tree to listen to him speak. Currently, Lang Sen Stadium is the main venue for organizing the annual Lotus Village Festival.</span></span></p>\n\n<p style=\"text-align:center\"><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><img alt=\"\" src=\"https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/upload/image/anh-thuyet-minh/cay-da-1.jpeg\" style=\"height:673px; width:1000px\" /></span></span></p>\n\n<p style=\"text-align:center\"><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\"><em>Uncle Ho spoke to the people of Kim Lien, Nam Dan on the occasion of his return to visit his hometown in 1961.</em></span></span></p>\n\n<p><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\">The banyan tree, stadium, and Lang Sen Temple were ranked as National Historical-Cultural Monuments in 1991.</span></span></p>\n\n<p><span style=\"font-size:20px\"><span style=\"font-family:Arial,Helvetica,sans-serif\">Cre: <a href=\"https://www.bqllang.gov.vn\"><u>https://www.bqllang.gov.vn</u></a>&nbsp;</span></span></p>\n",
          "summaryVn": "Di tích Cây Đa, Sân vận động Làng Sen \n\n Cây đa, Sân vận động, Đền Làng Sen nằm ở trung tâm Làng Sen thuộc xóm Sen 3 và Sen 4 xã Kim Liên, Nam Đàn, Nghệ An nằm ở phía Tây Bắc, cách nhà cụ Phó bảng gần 200m, cạnh đường tham quan và trước mặt Đền làng Sen. Đây là trung tâm của Làng Sen, địa thế đẹp đẽ, xung quanh có Trường học, trụ sở Hợp tác xã... nơi đây thường diễn ra các hoạt động văn hoá dân gian, in đậm trong tâm thức của nhiều thế hệ dân làng. \n\n Địa điểm Sân vận động Làng Sen trước đây là một rừng cây rậm rạp, gần đền và đình làng nên rất linh thiêng. Khu rừng này là tài sản chung của làng, cứ ba năm một lần được khai thác để lấy công quỹ chi tiêu việc làng, tế lễ đình đám. Sau Cách mạnh Tháng Tám, chính quyền xã Nam Liên mới xây dựng thành sân vận động để tổ chức các hoạt động chính trị, xã hội, văn hóa, thể thao. Năm 1961, khi Bác Hồ về thăm quê lần thứ hai, nhân dân xã Nam Liên đã tập trung ở đây – dưới gốc Cây đa này để được nghe Người nói chuyện. Hiện nay, Sân vận động Làng Sen là địa điểm chính để tổ chức Lễ hội Làng Sen hàng năm. \n\n Bác Hồ nói chuyện với nhân dân Kim Liên, Nam Đàn nhân dịp Người về thăm quê năm 1961. \n\n Cây đa, Sân vận động, Đền Làng Sen đã được xếp hạng là Di tích lịch sử - văn hoá Quốc gia năm 1991. \n\n Cre: https://www.bqllang.gov.vn",
          "summaryEn": "Banyan Tree Relics, Lang Sen Stadium \n\n Banyan tree, Stadium, Lang Sen Temple are located in the center of Sen Village, Sen 3 and Sen 4 hamlets, Kim Lien commune, Nam Dan, Nghe An located in the Northwest, nearly 200m from Mr. Pho Bang's house, next to the sightseeing road. and in front of Sen Village Temple. This is the center of Lotus Village, beautiful terrain, surrounded by schools, cooperative headquarters... here often take place folk cultural activities, imprinted in the minds of many generations of people. village. \n\n The location of Lang Sen Stadium was formerly a dense forest, close to temples and village communal houses, so it was very sacred. This forest is the common property of the village, and is exploited every three years to get public funds to spend on village affairs and popular ceremonies. After the August Revolution, the Nam Lien commune government built a stadium to organize political, social, cultural and sports activities. In 1961, when Uncle Ho visited his hometown for the second time, the people of Nam Lien commune gathered here - under this banyan tree to listen to him speak. Currently, Lang Sen Stadium is the main venue for organizing the annual Lotus Village Festival. \n\n Uncle Ho spoke to the people of Kim Lien, Nam Dan on the occasion of his return to visit his hometown in 1961. \n\n The banyan tree, stadium, and Lang Sen Temple were ranked as National Historical-Cultural Monuments in 1991. \n\n Cre: https://www.bqllang.gov.vn"
        }
      ],
      "models3D": [
        {
          "uuid": "matterport_61b230b0d41cb",
          "parentScene": "scene_nha-tuong-niem-ho-chi-minh-view_(9)",
          "type": "matterport",
          "itemId": "rB5DSCqtAUz",
          "nameVn": "Nhà trưng bày số 2",
          "nameEn": "",
          "embedUrl": "https://sanpham.starglobal3d.vn/managements/user/assets/Load-Model-3D/php/load_matterport.php?id=212334&model_id=rB5DSCqtAUz&lang=vn",
          "sceneUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_nha-tuong-niem-ho-chi-minh-view_(9)"
        },
        {
          "uuid": "matterport_61b2328869e13",
          "parentScene": "scene_nha-tuong-niem-ho-chi-minh-view_(1)",
          "type": "matterport",
          "itemId": "rB5DSCqtAUz",
          "nameVn": "Nhà trưng bày số 2",
          "nameEn": "",
          "embedUrl": "https://sanpham.starglobal3d.vn/managements/user/assets/Load-Model-3D/php/load_matterport.php?id=212334&model_id=rB5DSCqtAUz&lang=vn",
          "sceneUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_nha-tuong-niem-ho-chi-minh-view_(1)"
        },
        {
          "uuid": "matterport_61b233e2b9dd9",
          "parentScene": "scene_nha-tuong-niem-ho-chi-minh-view_(2)",
          "type": "matterport",
          "itemId": "9P2doqZwohg",
          "nameVn": "Nhà trưng bày số 1",
          "nameEn": "",
          "embedUrl": "https://sanpham.starglobal3d.vn/managements/user/assets/Load-Model-3D/php/load_matterport.php?id=212334&model_id=9P2doqZwohg&lang=vn",
          "sceneUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_nha-tuong-niem-ho-chi-minh-view_(2)"
        },
        {
          "uuid": "matterport_61b23664c637f",
          "parentScene": "scene_nha-tuong-niem-ho-chi-minh-view_(9)",
          "type": "matterport",
          "itemId": "9P2doqZwohg",
          "nameVn": "Nhà trưng bày số 1",
          "nameEn": "",
          "embedUrl": "https://sanpham.starglobal3d.vn/managements/user/assets/Load-Model-3D/php/load_matterport.php?id=212334&model_id=9P2doqZwohg&lang=vn",
          "sceneUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_nha-tuong-niem-ho-chi-minh-view_(9)"
        },
        {
          "uuid": "model_6645d99189f1f",
          "parentScene": "scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(7)",
          "type": "model",
          "itemId": "model-645931b7626530919eb17509",
          "nameVn": "Giường bà Nguyễn Thị Thanh",
          "nameEn": "Nguyen Thi Thanh wooden bed",
          "embedUrl": "https://sanpham.starglobal3d.vn/managements/user/assets/Load-Model-3D/php/load_model.php?id=212334&model_id=model-645931b7626530919eb17509&lang=vn&css=museum",
          "sceneUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(7)"
        },
        {
          "uuid": "model_664703799bbb0",
          "parentScene": "scene_ho-lang-gienh-hoang-xuan-tien-view_(9)",
          "type": "model",
          "itemId": "model-645a1703626530d29a3e6ef3",
          "nameVn": "Sảo",
          "nameEn": "Sao",
          "embedUrl": "https://sanpham.starglobal3d.vn/managements/user/assets/Load-Model-3D/php/load_model.php?id=212334&model_id=model-645a1703626530d29a3e6ef3&lang=vn&css=museum",
          "sceneUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_ho-lang-gienh-hoang-xuan-tien-view_(9)"
        },
        {
          "uuid": "model_6647049d5e315",
          "parentScene": "scene_nha-cu-nguyen-sinh-nham-view__(4)",
          "type": "model",
          "itemId": "model-6459f1796265301480fc2a07",
          "nameVn": "Mủng",
          "nameEn": "Old Basket",
          "embedUrl": "https://sanpham.starglobal3d.vn/managements/user/assets/Load-Model-3D/php/load_model.php?id=212334&model_id=model-6459f1796265301480fc2a07&lang=vn&css=museum",
          "sceneUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_nha-cu-nguyen-sinh-nham-view__(4)"
        },
        {
          "uuid": "model_6647056f4e007",
          "parentScene": "scene_nha-cu-nguyen-sinh-nham-view__(4)",
          "type": "model",
          "itemId": "model-6458ca10626530f456f910b3",
          "nameVn": "Mâm gỗ",
          "nameEn": "Wooden tray",
          "embedUrl": "https://sanpham.starglobal3d.vn/managements/user/assets/Load-Model-3D/php/load_model.php?id=212334&model_id=model-6458ca10626530f456f910b3&lang=vn&css=museum",
          "sceneUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_nha-cu-nguyen-sinh-nham-view__(4)"
        },
        {
          "uuid": "model_664705a65561a",
          "parentScene": "scene_nha-cu-nguyen-sinh-nham-view__(4)",
          "type": "model",
          "itemId": "model-64592f7f6265309434535649",
          "nameVn": "Bát trái hồng",
          "nameEn": "Bowl of persimmons ",
          "embedUrl": "https://sanpham.starglobal3d.vn/managements/user/assets/Load-Model-3D/php/load_model.php?id=212334&model_id=model-64592f7f6265309434535649&lang=vn&css=museum",
          "sceneUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_nha-cu-nguyen-sinh-nham-view__(4)"
        },
        {
          "uuid": "model_6647064418907",
          "parentScene": "scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(8)",
          "type": "model",
          "itemId": "model-6459f1796265301480fc2a07",
          "nameVn": "Mủng",
          "nameEn": "Old Basket",
          "embedUrl": "https://sanpham.starglobal3d.vn/managements/user/assets/Load-Model-3D/php/load_model.php?id=212334&model_id=model-6459f1796265301480fc2a07&lang=vn&css=museum",
          "sceneUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(8)"
        },
        {
          "uuid": "model_664706d4aefbe",
          "parentScene": "scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(8)",
          "type": "model",
          "itemId": "model-6459325d62653090ec8b5401",
          "nameVn": "Nồi đồng",
          "nameEn": "Copper Pot",
          "embedUrl": "https://sanpham.starglobal3d.vn/managements/user/assets/Load-Model-3D/php/load_model.php?id=212334&model_id=model-6459325d62653090ec8b5401&lang=vn&css=museum",
          "sceneUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(8)"
        },
        {
          "uuid": "model_66470a2b358e0",
          "parentScene": "scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(8)",
          "type": "model",
          "itemId": "model-6458ca95626530f8566a7fa9",
          "nameVn": "Lư đồng",
          "nameEn": "Copper Pot",
          "embedUrl": "https://sanpham.starglobal3d.vn/managements/user/assets/Load-Model-3D/php/load_model.php?id=212334&model_id=model-6458ca95626530f8566a7fa9&lang=vn&css=museum",
          "sceneUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(8)"
        },
        {
          "uuid": "model_66470a6ec6e62",
          "parentScene": "scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(9)",
          "type": "model",
          "itemId": "model-6459f1796265301480fc2a07",
          "nameVn": "Mủng",
          "nameEn": "Old Basket",
          "embedUrl": "https://sanpham.starglobal3d.vn/managements/user/assets/Load-Model-3D/php/load_model.php?id=212334&model_id=model-6459f1796265301480fc2a07&lang=vn&css=museum",
          "sceneUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(9)"
        },
        {
          "uuid": "model_66470aa783438",
          "parentScene": "scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(9)",
          "type": "model",
          "itemId": "model-6458ca95626530f8566a7fa9",
          "nameVn": "Lư đồng",
          "nameEn": "Copper Pot",
          "embedUrl": "https://sanpham.starglobal3d.vn/managements/user/assets/Load-Model-3D/php/load_model.php?id=212334&model_id=model-6458ca95626530f8566a7fa9&lang=vn&css=museum",
          "sceneUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(9)"
        },
        {
          "uuid": "model_66470b851963b",
          "parentScene": "scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(10)",
          "type": "model",
          "itemId": "model-645931b7626530919eb17509",
          "nameVn": "Hiện vật 3D",
          "nameEn": "",
          "embedUrl": "https://sanpham.starglobal3d.vn/managements/user/assets/Load-Model-3D/php/load_model.php?id=212334&model_id=model-645931b7626530919eb17509&lang=vn&css=museum",
          "sceneUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(10)"
        },
        {
          "uuid": "model_66470c090091c",
          "parentScene": "scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(10)",
          "type": "model",
          "itemId": "model-6458ca10626530f456f910b3",
          "nameVn": "Mâm gỗ",
          "nameEn": "Wooden tray",
          "embedUrl": "https://sanpham.starglobal3d.vn/managements/user/assets/Load-Model-3D/php/load_model.php?id=212334&model_id=model-6458ca10626530f456f910b3&lang=vn&css=museum",
          "sceneUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(10)"
        },
        {
          "uuid": "model_66470ddaf3ad5",
          "parentScene": "scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(7)",
          "type": "model",
          "itemId": "model-6458ca10626530f456f910b3",
          "nameVn": "Mâm gỗ",
          "nameEn": "Wooden tray",
          "embedUrl": "https://sanpham.starglobal3d.vn/managements/user/assets/Load-Model-3D/php/load_model.php?id=212334&model_id=model-6458ca10626530f456f910b3&lang=vn&css=museum",
          "sceneUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(7)"
        },
        {
          "uuid": "model_66470e6c72b95",
          "parentScene": "scene_nha-cu-nguyen-sinh-nham-view__(4)",
          "type": "model",
          "itemId": "model-6459cea662653041ebbe6766",
          "nameVn": "Khay gỗ đựng ấm chén",
          "nameEn": "Teapot and cup Wooden Tray",
          "embedUrl": "https://sanpham.starglobal3d.vn/managements/user/assets/Load-Model-3D/php/load_model.php?id=212334&model_id=model-6459cea662653041ebbe6766&lang=vn&css=museum",
          "sceneUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_nha-cu-nguyen-sinh-nham-view__(4)"
        },
        {
          "uuid": "model_66472bb5b4d9b",
          "parentScene": "scene_nha-cu-vuong-thuc-quy-view_(2)",
          "type": "model",
          "itemId": "model-6459cea662653041ebbe6766",
          "nameVn": "Khay gỗ đựng ấm chén",
          "nameEn": "Teapot and cup Wooden Tray",
          "embedUrl": "https://sanpham.starglobal3d.vn/managements/user/assets/Load-Model-3D/php/load_model.php?id=212334&model_id=model-6459cea662653041ebbe6766&lang=vn&css=museum",
          "sceneUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_nha-cu-vuong-thuc-quy-view_(2)"
        },
        {
          "uuid": "model_66472c692a410",
          "parentScene": "scene_nha-cu-vuong-thuc-quy-view_(3)",
          "type": "model",
          "itemId": "model-64592f2c62653096de569522",
          "nameVn": "Bát Yêu",
          "nameEn": "Porcelain bowl",
          "embedUrl": "https://sanpham.starglobal3d.vn/managements/user/assets/Load-Model-3D/php/load_model.php?id=212334&model_id=model-64592f2c62653096de569522&lang=vn&css=museum",
          "sceneUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_nha-cu-vuong-thuc-quy-view_(3)"
        },
        {
          "uuid": "model_66472ed9607ee",
          "parentScene": "scene_1_nha_tranh_(3)",
          "type": "model",
          "itemId": "model-645a1703626530d29a3e6ef3",
          "nameVn": "Sảo",
          "nameEn": "Sao",
          "embedUrl": "https://sanpham.starglobal3d.vn/managements/user/assets/Load-Model-3D/php/load_model.php?id=212334&model_id=model-645a1703626530d29a3e6ef3&lang=vn&css=museum",
          "sceneUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_1_nha_tranh_(3)"
        },
        {
          "uuid": "model601a21d8a3b61",
          "parentScene": "scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(10)",
          "type": "writing",
          "itemId": "5f9cd282626530227e506b41",
          "nameVn": "Hoành phi – Câu đối chữ Hán",
          "nameEn": "",
          "embedUrl": "https://sanpham.starglobal3d.vn/managements/user/assets/Load-Model-3D/php/load_writing.php?id=212334&model_id=5f9cd282626530227e506b41&lang=vn&css=museum",
          "sceneUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(10)"
        }
      ],
      "googleMapMarkers": [
        {
          "google_map_title": "Ao cá Bác Hồ",
          "title_en": "",
          "google_map_lat": "18.675364466948782",
          "google_map_long": "105.55633242462066",
          "UUID_google_map": "google_map6000183b1f39d",
          "google_map_scene": "scene_ao-ca-bac-ho-view_(7)"
        },
        {
          "google_map_title": "Bãi đỗ xe 2",
          "title_en": "",
          "google_map_lat": "18.673333",
          "google_map_long": "105.555006",
          "UUID_google_map": "google_map60048707b3aa1",
          "google_map_scene": "scene_khu-vuc-cong-ra-vao-view_(4)"
        },
        {
          "google_map_title": "Bãi đỗ xe và Phòng tiếp khách",
          "title_en": "",
          "google_map_lat": "18.673951886285654",
          "google_map_long": "105.55395034905278",
          "UUID_google_map": "google_map60014830859b0",
          "google_map_scene": "scene_khu-vuc-cong-ra-vao-view_(6)"
        },
        {
          "google_map_title": "Đường quanh bờ ao",
          "title_en": "",
          "google_map_lat": "18.674788013676675",
          "google_map_long": "105.55600274669818",
          "UUID_google_map": "google_map61b055130cc4a",
          "google_map_scene": "scene_ao-ca-bac-ho-view_(1)"
        },
        {
          "google_map_title": "Giếng Cốc",
          "title_en": "",
          "google_map_lat": "18.675308520526137",
          "google_map_long": "105.55447809292231",
          "UUID_google_map": "google_map60001e557e6cd",
          "google_map_scene": "scene_gieng-coc-view_(4)"
        },
        {
          "google_map_title": "Hộ láng giềng Hoàng Xuân Tiềng",
          "title_en": "",
          "google_map_lat": "18.67603936671532",
          "google_map_long": "105.55467460204243",
          "UUID_google_map": "google_map600487bda3017",
          "google_map_scene": "scene_ho-lang-gienh-hoang-xuan-tien-view_(2)"
        },
        {
          "google_map_title": "Hộ láng giềng Nguyễn Danh Khai",
          "title_en": "",
          "google_map_lat": "18.67557504602034",
          "google_map_long": "105.55400418697194",
          "UUID_google_map": "google_map6004885f1cb58",
          "google_map_scene": "scene_ho-lang-gieng-nguyen-danh-khai-view_(5)"
        },
        {
          "google_map_title": "Hộ láng giềng Vương Hoàng Mỹ",
          "title_en": "",
          "google_map_lat": "18.675283945496986",
          "google_map_long": "105.55401113899667",
          "UUID_google_map": "google_map60048839a2d83",
          "google_map_scene": "scene_ho-lang-gieng-vuong-hoang-my-view_(3)"
        },
        {
          "google_map_title": "Khu nhà tưởng niệm Chu tịch Hồ Chí Minh",
          "title_en": "",
          "google_map_lat": "18.67524554570989",
          "google_map_long": "105.55522557143051",
          "UUID_google_map": "google_map61b1e36f33eeb",
          "google_map_scene": "scene_nha-tuong-niem-ho-chi-minh-view_(5)"
        },
        {
          "google_map_title": "Khu vực trước nhà tưởng niiệm",
          "title_en": "",
          "google_map_lat": "18.67476082308735",
          "google_map_long": "105.5549078351398",
          "UUID_google_map": "google_map61b07e724512e",
          "google_map_scene": "scene_nha-tuong-niem-ho-chi-minh-view_(13)"
        },
        {
          "google_map_title": "Lò rèn Cố Điền",
          "title_en": "",
          "google_map_lat": "18.675788164135117",
          "google_map_long": "105.55495639961092",
          "UUID_google_map": "google_map60001e001cf91",
          "google_map_scene": "scene_lo-ren-co-dien_(1)"
        },
        {
          "google_map_title": "Nhà cụ Nguyễn Sinh Nhậm",
          "title_en": "",
          "google_map_lat": "18.676133558724437",
          "google_map_long": "105.55580739938357",
          "UUID_google_map": "google_map60001a0dc871c",
          "google_map_scene": "scene_nha-cu-nguyen-sinh-nham-view__(5)"
        },
        {
          "google_map_title": "Nhà cụ Phó bảng Nguyễn Sinh Sắc",
          "title_en": "",
          "google_map_lat": "18.676038893383133",
          "google_map_long": "105.5539679361805",
          "UUID_google_map": "google_map600019b795824",
          "google_map_scene": "scene_nha-cu-pho-bang-nguyen-sinh-sac-view_(6)"
        },
        {
          "google_map_title": "Nhà cụ Vương Thúc Quý",
          "title_en": "",
          "google_map_lat": "18.675580890986364",
          "google_map_long": "105.55283324854817",
          "UUID_google_map": "google_map60001ff51923d",
          "google_map_scene": "scene_nha-cu-vuong-thuc-quy-view_(1)"
        },
        {
          "google_map_title": "Nhà khách đón Bác về thăm",
          "title_en": "",
          "google_map_lat": "18.67651440342783",
          "google_map_long": "105.55397579377271",
          "UUID_google_map": "google_map60001790ec12c",
          "google_map_scene": "scene_nha-khach-don-bac-ve-tham-view__(2)"
        },
        {
          "google_map_title": "Nhà lưu niệm nước CHDCND Lào",
          "title_en": "",
          "google_map_lat": "18.67397092665853",
          "google_map_long": "105.55569871008933",
          "UUID_google_map": "google_map600018aab4a65",
          "google_map_scene": "scene_nha-luu-niem-nuoc-chnd-lao-view_(1)"
        },
        {
          "google_map_title": "Nhà thờ Họ Nguyễn Sinh",
          "title_en": "",
          "google_map_lat": "18.677253675775965",
          "google_map_long": "105.55456942349421",
          "UUID_google_map": "google_map60001ba271307",
          "google_map_scene": "scene_nha-tho-ho-nguyen-sinh-view_(3)"
        },
        {
          "google_map_title": "Nhà trưng bày số 1",
          "title_en": "",
          "google_map_lat": "18.67523829698734",
          "google_map_long": "105.55503321830464",
          "UUID_google_map": "google_map6000fa099b11c",
          "google_map_scene": "scene_nha-trung-bay-so-1-view_(1)"
        },
        {
          "google_map_title": "Nhà trưng bày số 2",
          "title_en": "",
          "google_map_lat": "18.67505026381867",
          "google_map_long": "105.55532826129628",
          "UUID_google_map": "google_map6000fa1dd6d10",
          "google_map_scene": "scene_nha-trung-bay-so-2-view_(1)"
        },
        {
          "google_map_title": "Nhà tưởng niệm Chủ tịch HCM",
          "title_en": "",
          "google_map_lat": "18.675084567182562",
          "google_map_long": "105.5551338011427",
          "UUID_google_map": "google_map600016d579616",
          "google_map_scene": "scene_nha-tuong-niem-ho-chi-minh-view_(2)"
        },
        {
          "google_map_title": "Phòng tiếp khách và Hội trường tham trung tâm dữ liệu",
          "title_en": "",
          "google_map_lat": "18.674153822536265",
          "google_map_long": "105.55485897771833",
          "UUID_google_map": "google_map600147cd4869f",
          "google_map_scene": "scene_phong-tiep-khach-va-hoi-truong-view_(6)"
        },
        {
          "google_map_title": "Sân vận động",
          "title_en": "",
          "google_map_lat": "18.677285856915525",
          "google_map_long": "105.5526904183256",
          "UUID_google_map": "google_map60001943e0419",
          "google_map_scene": "scene_san-van-dong-cay-da-den-sen-view_(1)"
        }
      ]
    },
    "digitalResources": {
      "vr360Url": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/?startscene=scene_flycam-view_(1)&startactions=lookat(27.64,27.87,126.52,0,0);",
      "officialMapUrl": "https://khuditichkimlien.com.vn/so-do-tham-quan/",
      "onlineExhibitionUrl": "https://khuditichkimlien.com.vn/trung-bay/trung-bay-online/",
      "audioGuideUrl": "https://khuditichkimlien.com.vn/thuyet-minh-tu-dong/",
      "rulesUrl": "https://khuditichkimlien.com.vn/noi-quy-tham-quan/",
      "groundOverlay": {
        "uuid": "map-0923828422",
        "imageUrl": "https://sanpham.starglobal3d.vn/smart-heritage-3d/kdt-kim-lien/upload/image/map-kim-lien.png",
        "langSenMapUrl": "https://sanpham.starglobal3d.com/smart-heritage-3d/kdt-kim-lien/ban-do-cum-di-tich-lang-sen_rev02.jpg",
        "center": [
          18.674956545274892,
          105.55503665730657
        ],
        "bounds": [
          [
            18.671969,
            105.552202
          ],
          [
            18.677976,
            105.558176
          ]
        ]
      }
    }
  },
  "NA-T1-002": {
    "areaHa": "3.54 ha (đo từ ranh giới đường thật PostGIS)",
    "boundarySource": "ROADS",
    "boundaryRoads": [
      "Bình Minh",
      "Đường Dương Thanh",
      "Đường Nguyễn Sư Hồi",
      "Đường Sào Nam",
      "Nguyễn Thức Tự",
      "Sào Nam"
    ],
    "boundaryPolygon": [
      [
        18.805612,
        105.72347
      ],
      [
        18.805997,
        105.724206
      ],
      [
        18.806129,
        105.72446
      ],
      [
        18.805601,
        105.724745
      ],
      [
        18.804721,
        105.72526
      ],
      [
        18.804274,
        105.725522
      ],
      [
        18.80378,
        105.725797
      ],
      [
        18.803506,
        105.725276
      ],
      [
        18.803257,
        105.724786
      ],
      [
        18.803809,
        105.724479
      ],
      [
        18.80463,
        105.724019
      ],
      [
        18.80503,
        105.723802
      ],
      [
        18.805612,
        105.72347
      ]
    ],
    "internalRoute": [
      [
        18.813153,
        105.7207
      ],
      [
        18.813234,
        105.720657
      ],
      [
        18.813579,
        105.720474
      ],
      [
        18.815124,
        105.719643
      ],
      [
        18.815054,
        105.719504
      ],
      [
        18.813801,
        105.720173
      ],
      [
        18.813509,
        105.720331
      ],
      [
        18.813289,
        105.720453
      ],
      [
        18.812334,
        105.721008
      ],
      [
        18.811476,
        105.721474
      ],
      [
        18.810632,
        105.721912
      ],
      [
        18.810013,
        105.722259
      ],
      [
        18.809471,
        105.722567
      ],
      [
        18.808936,
        105.722873
      ],
      [
        18.808331,
        105.723197
      ],
      [
        18.807967,
        105.723403
      ],
      [
        18.807695,
        105.723557
      ],
      [
        18.807634,
        105.723593
      ],
      [
        18.80728,
        105.7238
      ],
      [
        18.806886,
        105.724022
      ],
      [
        18.806129,
        105.72446
      ],
      [
        18.805601,
        105.724745
      ],
      [
        18.804721,
        105.72526
      ],
      [
        18.804274,
        105.725522
      ],
      [
        18.80378,
        105.725797
      ],
      [
        18.803506,
        105.725277
      ],
      [
        18.803257,
        105.724786
      ],
      [
        18.803442,
        105.724683
      ],
      [
        18.803809,
        105.724479
      ],
      [
        18.80463,
        105.724019
      ],
      [
        18.80503,
        105.723802
      ],
      [
        18.805612,
        105.72347
      ],
      [
        18.805997,
        105.724206
      ],
      [
        18.806129,
        105.72446
      ],
      [
        18.80619,
        105.724583
      ],
      [
        18.806631,
        105.724335
      ],
      [
        18.807351,
        105.723925
      ],
      [
        18.807621,
        105.723763
      ],
      [
        18.807726,
        105.723707
      ],
      [
        18.80803,
        105.723538
      ],
      [
        18.808373,
        105.723344
      ],
      [
        18.808407,
        105.723324
      ],
      [
        18.809006,
        105.72299
      ],
      [
        18.810358,
        105.722234
      ],
      [
        18.8107,
        105.722052
      ],
      [
        18.811533,
        105.721597
      ],
      [
        18.812397,
        105.721129
      ],
      [
        18.812841,
        105.720868
      ],
      [
        18.813234,
        105.720657
      ],
      [
        18.813579,
        105.720474
      ],
      [
        18.815124,
        105.719643
      ],
      [
        18.815221,
        105.719589
      ],
      [
        18.816107,
        105.719105
      ],
      [
        18.816569,
        105.718852
      ],
      [
        18.817239,
        105.7185
      ],
      [
        18.817519,
        105.71835
      ],
      [
        18.81786,
        105.718166
      ],
      [
        18.818253,
        105.717951
      ],
      [
        18.818701,
        105.717691
      ],
      [
        18.81864,
        105.717541
      ],
      [
        18.818462,
        105.717128
      ],
      [
        18.818235,
        105.716601
      ],
      [
        18.818128,
        105.716354
      ],
      [
        18.817951,
        105.716423
      ],
      [
        18.817775,
        105.716478
      ],
      [
        18.81764,
        105.716508
      ],
      [
        18.817567,
        105.71652
      ],
      [
        18.817402,
        105.716533
      ],
      [
        18.817331,
        105.716541
      ],
      [
        18.817219,
        105.716565
      ],
      [
        18.817208,
        105.716566
      ],
      [
        18.817144,
        105.716575
      ],
      [
        18.81693,
        105.716573
      ],
      [
        18.816796,
        105.716567
      ],
      [
        18.81673,
        105.71657
      ],
      [
        18.816849,
        105.717035
      ],
      [
        18.816878,
        105.717153
      ],
      [
        18.816938,
        105.717377
      ],
      [
        18.816975,
        105.717505
      ],
      [
        18.817045,
        105.717709
      ],
      [
        18.817094,
        105.717836
      ],
      [
        18.817256,
        105.718302
      ],
      [
        18.816501,
        105.718708
      ],
      [
        18.815884,
        105.71904
      ],
      [
        18.815155,
        105.719448
      ],
      [
        18.815054,
        105.719504
      ],
      [
        18.813801,
        105.720173
      ],
      [
        18.813509,
        105.720331
      ],
      [
        18.813289,
        105.720453
      ],
      [
        18.812334,
        105.721008
      ],
      [
        18.811476,
        105.721474
      ],
      [
        18.811431,
        105.721497
      ],
      [
        18.810632,
        105.721912
      ],
      [
        18.810013,
        105.722259
      ],
      [
        18.809471,
        105.722567
      ],
      [
        18.808936,
        105.722873
      ],
      [
        18.808331,
        105.723197
      ],
      [
        18.807967,
        105.723403
      ],
      [
        18.807695,
        105.723557
      ],
      [
        18.807634,
        105.723593
      ],
      [
        18.80728,
        105.7238
      ],
      [
        18.806886,
        105.724022
      ],
      [
        18.806129,
        105.72446
      ],
      [
        18.805601,
        105.724745
      ],
      [
        18.804721,
        105.72526
      ],
      [
        18.804274,
        105.725522
      ],
      [
        18.80378,
        105.725797
      ],
      [
        18.803222,
        105.726151
      ],
      [
        18.803032,
        105.726268
      ],
      [
        18.802181,
        105.726818
      ],
      [
        18.801678,
        105.727143
      ],
      [
        18.800709,
        105.727744
      ],
      [
        18.800113,
        105.728119
      ],
      [
        18.799695,
        105.72838
      ],
      [
        18.79966,
        105.728505
      ],
      [
        18.799605,
        105.728546
      ],
      [
        18.798507,
        105.729403
      ],
      [
        18.797692,
        105.730059
      ],
      [
        18.797236,
        105.730424
      ],
      [
        18.797091,
        105.730431
      ],
      [
        18.79669,
        105.730742
      ],
      [
        18.796262,
        105.731094
      ],
      [
        18.795098,
        105.731997
      ],
      [
        18.794082,
        105.732775
      ],
      [
        18.793042,
        105.733618
      ],
      [
        18.792398,
        105.734148
      ],
      [
        18.791644,
        105.734783
      ],
      [
        18.791068,
        105.735272
      ],
      [
        18.791008,
        105.735323
      ],
      [
        18.790962,
        105.735362
      ],
      [
        18.790108,
        105.736088
      ],
      [
        18.789783,
        105.736364
      ],
      [
        18.788979,
        105.737083
      ],
      [
        18.78774,
        105.738168
      ],
      [
        18.786589,
        105.739178
      ],
      [
        18.786526,
        105.739234
      ],
      [
        18.785349,
        105.740243
      ],
      [
        18.785276,
        105.740316
      ],
      [
        18.784094,
        105.741335
      ],
      [
        18.783998,
        105.741424
      ],
      [
        18.782866,
        105.7424
      ],
      [
        18.782822,
        105.742441
      ],
      [
        18.781794,
        105.743329
      ],
      [
        18.781507,
        105.743533
      ],
      [
        18.780989,
        105.743901
      ],
      [
        18.780716,
        105.744102
      ],
      [
        18.78023,
        105.744449
      ],
      [
        18.779379,
        105.745049
      ],
      [
        18.778451,
        105.745738
      ],
      [
        18.776868,
        105.743508
      ],
      [
        18.7765,
        105.742987
      ],
      [
        18.776153,
        105.742492
      ],
      [
        18.775885,
        105.74211
      ],
      [
        18.775651,
        105.741779
      ],
      [
        18.775467,
        105.741929
      ],
      [
        18.775142,
        105.742197
      ],
      [
        18.774909,
        105.742384
      ],
      [
        18.775069,
        105.742621
      ],
      [
        18.774632,
        105.742979
      ]
    ]
  },
  "NA-T1-004": {
    "areaHa": "29.53 ha (đo từ ranh giới đường thật PostGIS)",
    "boundarySource": "ROADS",
    "boundaryRoads": [],
    "boundaryPolygon": [
      [
        18.634196,
        105.633465
      ],
      [
        18.634476,
        105.633596
      ],
      [
        18.634662,
        105.633692
      ],
      [
        18.634858,
        105.633835
      ],
      [
        18.635066,
        105.633948
      ],
      [
        18.635399,
        105.634112
      ],
      [
        18.635609,
        105.634225
      ],
      [
        18.635747,
        105.634287
      ],
      [
        18.635908,
        105.634367
      ],
      [
        18.636143,
        105.634462
      ],
      [
        18.636233,
        105.634488
      ],
      [
        18.636259,
        105.634488
      ],
      [
        18.636244,
        105.634532
      ],
      [
        18.636155,
        105.634738
      ],
      [
        18.635836,
        105.635435
      ],
      [
        18.635692,
        105.635764
      ],
      [
        18.635584,
        105.635976
      ],
      [
        18.635362,
        105.636438
      ],
      [
        18.635193,
        105.636804
      ],
      [
        18.634868,
        105.637486
      ],
      [
        18.634284,
        105.638738
      ],
      [
        18.633789,
        105.639843
      ],
      [
        18.633648,
        105.640157
      ],
      [
        18.633297,
        105.640874
      ],
      [
        18.633156,
        105.641142
      ],
      [
        18.633107,
        105.641128
      ],
      [
        18.63304,
        105.641116
      ],
      [
        18.630854,
        105.641064
      ],
      [
        18.630361,
        105.64101
      ],
      [
        18.630324,
        105.641014
      ],
      [
        18.629987,
        105.641081
      ],
      [
        18.629867,
        105.641097
      ],
      [
        18.629715,
        105.641118
      ],
      [
        18.629693,
        105.641125
      ],
      [
        18.629658,
        105.641148
      ],
      [
        18.629604,
        105.641208
      ],
      [
        18.62957,
        105.641176
      ],
      [
        18.629143,
        105.640762
      ],
      [
        18.628516,
        105.64016
      ],
      [
        18.628484,
        105.640129
      ],
      [
        18.628626,
        105.639949
      ],
      [
        18.62866,
        105.639925
      ],
      [
        18.628685,
        105.639908
      ],
      [
        18.628744,
        105.639887
      ],
      [
        18.628988,
        105.639843
      ],
      [
        18.629085,
        105.639805
      ],
      [
        18.629205,
        105.639746
      ],
      [
        18.629476,
        105.639564
      ],
      [
        18.62961,
        105.639436
      ],
      [
        18.629759,
        105.639253
      ],
      [
        18.629923,
        105.63907
      ],
      [
        18.630186,
        105.638758
      ],
      [
        18.630494,
        105.638303
      ],
      [
        18.630995,
        105.6376
      ],
      [
        18.631398,
        105.637034
      ],
      [
        18.631606,
        105.636821
      ],
      [
        18.631924,
        105.63653
      ],
      [
        18.632596,
        105.635865
      ],
      [
        18.632605,
        105.635861
      ],
      [
        18.63263,
        105.635861
      ],
      [
        18.632643,
        105.635867
      ],
      [
        18.633223,
        105.636232
      ],
      [
        18.633241,
        105.636235
      ],
      [
        18.633255,
        105.636224
      ],
      [
        18.633262,
        105.636214
      ],
      [
        18.633432,
        105.635734
      ],
      [
        18.63352,
        105.635475
      ],
      [
        18.633918,
        105.634308
      ],
      [
        18.634196,
        105.633465
      ]
    ],
    "internalRoute": [
      [
        18.631384,
        105.633302
      ],
      [
        18.631384,
        105.633302
      ],
      [
        18.631601,
        105.633264
      ],
      [
        18.631672,
        105.633241
      ],
      [
        18.631765,
        105.633206
      ],
      [
        18.631969,
        105.63316
      ],
      [
        18.632163,
        105.633127
      ],
      [
        18.632549,
        105.63309
      ],
      [
        18.632605,
        105.633085
      ],
      [
        18.632644,
        105.633079
      ],
      [
        18.632684,
        105.63307
      ],
      [
        18.632858,
        105.632995
      ],
      [
        18.632982,
        105.632955
      ],
      [
        18.63308,
        105.632929
      ],
      [
        18.633449,
        105.632857
      ],
      [
        18.633608,
        105.632849
      ],
      [
        18.633736,
        105.632826
      ],
      [
        18.634267,
        105.632701
      ],
      [
        18.634205,
        105.633015
      ],
      [
        18.634169,
        105.633274
      ],
      [
        18.634161,
        105.633396
      ],
      [
        18.634168,
        105.633428
      ],
      [
        18.634179,
        105.633448
      ],
      [
        18.634196,
        105.633465
      ],
      [
        18.634476,
        105.633596
      ],
      [
        18.634662,
        105.633692
      ],
      [
        18.634858,
        105.633835
      ],
      [
        18.635066,
        105.633948
      ],
      [
        18.635399,
        105.634112
      ],
      [
        18.635609,
        105.634225
      ],
      [
        18.635747,
        105.634287
      ],
      [
        18.635908,
        105.634367
      ],
      [
        18.636143,
        105.634462
      ],
      [
        18.636143,
        105.634462
      ],
      [
        18.636233,
        105.634488
      ],
      [
        18.636259,
        105.634488
      ],
      [
        18.636271,
        105.634482
      ],
      [
        18.636285,
        105.634467
      ],
      [
        18.636485,
        105.634022
      ],
      [
        18.636814,
        105.633284
      ],
      [
        18.637056,
        105.632736
      ],
      [
        18.637344,
        105.632131
      ],
      [
        18.637048,
        105.631928
      ],
      [
        18.635329,
        105.630801
      ],
      [
        18.634317,
        105.630147
      ],
      [
        18.634266,
        105.630076
      ],
      [
        18.634747,
        105.629774
      ],
      [
        18.635044,
        105.629593
      ],
      [
        18.636431,
        105.628772
      ],
      [
        18.636876,
        105.628517
      ],
      [
        18.637199,
        105.628346
      ],
      [
        18.637721,
        105.628114
      ],
      [
        18.638092,
        105.627938
      ],
      [
        18.638176,
        105.627904
      ],
      [
        18.638214,
        105.627892
      ],
      [
        18.638309,
        105.627875
      ],
      [
        18.639116,
        105.627839
      ],
      [
        18.639467,
        105.627831
      ],
      [
        18.64031,
        105.627798
      ],
      [
        18.640372,
        105.627789
      ],
      [
        18.640408,
        105.627775
      ],
      [
        18.640449,
        105.62775
      ],
      [
        18.640495,
        105.627927
      ],
      [
        18.640526,
        105.628125
      ],
      [
        18.640543,
        105.628191
      ],
      [
        18.640709,
        105.628939
      ],
      [
        18.641039,
        105.629109
      ],
      [
        18.641356,
        105.629233
      ],
      [
        18.641569,
        105.629339
      ],
      [
        18.641696,
        105.629393
      ],
      [
        18.641827,
        105.629434
      ],
      [
        18.641976,
        105.629467
      ],
      [
        18.64209,
        105.629488
      ],
      [
        18.642216,
        105.629483
      ],
      [
        18.642568,
        105.629455
      ],
      [
        18.643061,
        105.62946
      ],
      [
        18.643158,
        105.629469
      ],
      [
        18.643366,
        105.629514
      ],
      [
        18.643645,
        105.62957
      ],
      [
        18.643906,
        105.629631
      ],
      [
        18.644298,
        105.629861
      ],
      [
        18.644645,
        105.630042
      ],
      [
        18.645107,
        105.630289
      ],
      [
        18.645602,
        105.630552
      ],
      [
        18.645651,
        105.630571
      ],
      [
        18.645896,
        105.630668
      ],
      [
        18.645915,
        105.63068
      ],
      [
        18.645941,
        105.630695
      ],
      [
        18.646099,
        105.630757
      ],
      [
        18.646257,
        105.630806
      ],
      [
        18.646274,
        105.630819
      ],
      [
        18.646284,
        105.630833
      ],
      [
        18.646287,
        105.630855
      ],
      [
        18.646295,
        105.630968
      ],
      [
        18.646304,
        105.631239
      ],
      [
        18.646302,
        105.631795
      ],
      [
        18.646311,
        105.631947
      ],
      [
        18.646321,
        105.63202
      ],
      [
        18.646335,
        105.632086
      ],
      [
        18.646363,
        105.63217
      ],
      [
        18.646534,
        105.632542
      ],
      [
        18.646553,
        105.632589
      ],
      [
        18.646807,
        105.63342
      ],
      [
        18.646992,
        105.634008
      ],
      [
        18.647041,
        105.63418
      ],
      [
        18.647044,
        105.634198
      ],
      [
        18.647042,
        105.634229
      ],
      [
        18.647039,
        105.634238
      ],
      [
        18.647018,
        105.634264
      ],
      [
        18.646957,
        105.63431
      ],
      [
        18.646918,
        105.634334
      ],
      [
        18.646873,
        105.634376
      ],
      [
        18.646855,
        105.634399
      ],
      [
        18.646831,
        105.63444
      ],
      [
        18.646804,
        105.634505
      ],
      [
        18.646631,
        105.635096
      ],
      [
        18.646461,
        105.635642
      ],
      [
        18.646444,
        105.635731
      ],
      [
        18.646426,
        105.635894
      ],
      [
        18.646407,
        105.63617
      ],
      [
        18.646372,
        105.636493
      ],
      [
        18.646341,
        105.636834
      ],
      [
        18.646304,
        105.63716
      ],
      [
        18.646164,
        105.637105
      ],
      [
        18.646115,
        105.637092
      ],
      [
        18.646075,
        105.637087
      ],
      [
        18.646065,
        105.637088
      ],
      [
        18.646053,
        105.637097
      ],
      [
        18.645844,
        105.637427
      ],
      [
        18.645774,
        105.637545
      ],
      [
        18.645668,
        105.637737
      ],
      [
        18.645645,
        105.637791
      ],
      [
        18.645627,
        105.637851
      ],
      [
        18.64562,
        105.637893
      ],
      [
        18.645606,
        105.63802
      ],
      [
        18.645597,
        105.638166
      ],
      [
        18.645555,
        105.638405
      ],
      [
        18.645471,
        105.638952
      ],
      [
        18.645445,
        105.639191
      ],
      [
        18.64544,
        105.6394
      ],
      [
        18.645444,
        105.639625
      ],
      [
        18.645472,
        105.639893
      ],
      [
        18.645487,
        105.64001
      ],
      [
        18.645485,
        105.640077
      ],
      [
        18.645464,
        105.64023
      ],
      [
        18.645429,
        105.640329
      ],
      [
        18.645387,
        105.640332
      ],
      [
        18.6453,
        105.640335
      ],
      [
        18.645213,
        105.640344
      ],
      [
        18.645168,
        105.640358
      ],
      [
        18.645124,
        105.640363
      ],
      [
        18.645072,
        105.64036
      ],
      [
        18.644803,
        105.640319
      ],
      [
        18.64479,
        105.640321
      ],
      [
        18.644777,
        105.640331
      ],
      [
        18.644767,
        105.640344
      ],
      [
        18.64475,
        105.640419
      ],
      [
        18.644676,
        105.640928
      ],
      [
        18.644656,
        105.64097
      ],
      [
        18.644632,
        105.640983
      ],
      [
        18.644585,
        105.641004
      ],
      [
        18.642387,
        105.641602
      ],
      [
        18.642134,
        105.641671
      ],
      [
        18.641876,
        105.641738
      ],
      [
        18.64155,
        105.64184
      ],
      [
        18.641291,
        105.641915
      ],
      [
        18.641212,
        105.641947
      ],
      [
        18.64111,
        105.642001
      ],
      [
        18.641027,
        105.642054
      ],
      [
        18.640812,
        105.642195
      ],
      [
        18.640657,
        105.642282
      ],
      [
        18.640639,
        105.642302
      ],
      [
        18.640631,
        105.642321
      ],
      [
        18.640617,
        105.64241
      ],
      [
        18.640601,
        105.642431
      ],
      [
        18.640426,
        105.642538
      ],
      [
        18.640259,
        105.642341
      ],
      [
        18.640121,
        105.64217
      ],
      [
        18.640106,
        105.642144
      ],
      [
        18.640106,
        105.642144
      ]
    ]
  },
  "NA-T1-006": {
    "areaHa": "28.17 ha (đo từ ranh giới đường thật PostGIS)",
    "boundarySource": "ROADS",
    "boundaryRoads": [
      "Cầu vượt đường sắt",
      "Đường N2"
    ],
    "boundaryPolygon": [
      [
        18.919466,
        105.593305
      ],
      [
        18.919688,
        105.593678
      ],
      [
        18.919765,
        105.593848
      ],
      [
        18.919792,
        105.593917
      ],
      [
        18.919858,
        105.594116
      ],
      [
        18.919949,
        105.594438
      ],
      [
        18.920109,
        105.595022
      ],
      [
        18.920322,
        105.595833
      ],
      [
        18.920539,
        105.596521
      ],
      [
        18.920833,
        105.597426
      ],
      [
        18.921082,
        105.598211
      ],
      [
        18.92115,
        105.598417
      ],
      [
        18.921302,
        105.598907
      ],
      [
        18.920743,
        105.599107
      ],
      [
        18.920717,
        105.599109
      ],
      [
        18.920686,
        105.599105
      ],
      [
        18.920662,
        105.59909
      ],
      [
        18.920649,
        105.599087
      ],
      [
        18.920611,
        105.599094
      ],
      [
        18.920556,
        105.599114
      ],
      [
        18.920466,
        105.599148
      ],
      [
        18.920535,
        105.599376
      ],
      [
        18.920601,
        105.599588
      ],
      [
        18.920176,
        105.599752
      ],
      [
        18.920075,
        105.599792
      ],
      [
        18.919958,
        105.599831
      ],
      [
        18.919769,
        105.599899
      ],
      [
        18.919734,
        105.599911
      ],
      [
        18.919516,
        105.599988
      ],
      [
        18.919481,
        105.599823
      ],
      [
        18.919421,
        105.599555
      ],
      [
        18.91939,
        105.599396
      ],
      [
        18.919146,
        105.599497
      ],
      [
        18.918733,
        105.599648
      ],
      [
        18.91847,
        105.599732
      ],
      [
        18.91821,
        105.599816
      ],
      [
        18.918097,
        105.599848
      ],
      [
        18.917806,
        105.59994
      ],
      [
        18.917562,
        105.60001
      ],
      [
        18.917525,
        105.59995
      ],
      [
        18.917479,
        105.599898
      ],
      [
        18.917435,
        105.59986
      ],
      [
        18.917333,
        105.599794
      ],
      [
        18.917298,
        105.599762
      ],
      [
        18.917265,
        105.599739
      ],
      [
        18.917219,
        105.599694
      ],
      [
        18.917198,
        105.599666
      ],
      [
        18.917173,
        105.599624
      ],
      [
        18.917155,
        105.599582
      ],
      [
        18.916955,
        105.599027
      ],
      [
        18.916822,
        105.598638
      ],
      [
        18.916655,
        105.598185
      ],
      [
        18.916635,
        105.598123
      ],
      [
        18.916606,
        105.598062
      ],
      [
        18.916513,
        105.597952
      ],
      [
        18.916524,
        105.597618
      ],
      [
        18.916508,
        105.597529
      ],
      [
        18.916479,
        105.59751
      ],
      [
        18.916448,
        105.597508
      ],
      [
        18.916468,
        105.596863
      ],
      [
        18.916479,
        105.596004
      ],
      [
        18.9165,
        105.596
      ],
      [
        18.916533,
        105.595978
      ],
      [
        18.916552,
        105.595893
      ],
      [
        18.916603,
        105.593917
      ],
      [
        18.917414,
        105.593671
      ],
      [
        18.917843,
        105.593526
      ],
      [
        18.918472,
        105.593311
      ],
      [
        18.918901,
        105.593168
      ],
      [
        18.918965,
        105.593152
      ],
      [
        18.919008,
        105.593151
      ],
      [
        18.919151,
        105.593158
      ],
      [
        18.919311,
        105.593172
      ],
      [
        18.919353,
        105.593182
      ],
      [
        18.919386,
        105.593202
      ],
      [
        18.919416,
        105.593231
      ],
      [
        18.919448,
        105.593272
      ],
      [
        18.919466,
        105.593305
      ]
    ],
    "internalRoute": [
      [
        18.917926,
        105.592283
      ],
      [
        18.917866,
        105.59253
      ],
      [
        18.917847,
        105.592623
      ],
      [
        18.917811,
        105.59283
      ],
      [
        18.91778,
        105.592881
      ],
      [
        18.917719,
        105.592958
      ],
      [
        18.917695,
        105.593001
      ],
      [
        18.917686,
        105.593038
      ],
      [
        18.917688,
        105.593078
      ],
      [
        18.917843,
        105.593526
      ],
      [
        18.918473,
        105.593311
      ],
      [
        18.918901,
        105.593168
      ],
      [
        18.918965,
        105.593152
      ],
      [
        18.919008,
        105.593151
      ],
      [
        18.919151,
        105.593158
      ],
      [
        18.919311,
        105.593172
      ],
      [
        18.919353,
        105.593182
      ],
      [
        18.919386,
        105.593202
      ],
      [
        18.919416,
        105.593231
      ],
      [
        18.919448,
        105.593272
      ],
      [
        18.919466,
        105.593305
      ],
      [
        18.919688,
        105.593678
      ],
      [
        18.919765,
        105.593848
      ],
      [
        18.919792,
        105.593917
      ],
      [
        18.919858,
        105.594116
      ],
      [
        18.919949,
        105.594438
      ],
      [
        18.920109,
        105.595022
      ],
      [
        18.920322,
        105.595833
      ],
      [
        18.920506,
        105.596415
      ],
      [
        18.920539,
        105.596521
      ],
      [
        18.920833,
        105.597426
      ],
      [
        18.921082,
        105.598211
      ],
      [
        18.92115,
        105.598417
      ],
      [
        18.921302,
        105.598907
      ],
      [
        18.921408,
        105.599274
      ],
      [
        18.921676,
        105.59917
      ],
      [
        18.9218,
        105.599126
      ],
      [
        18.92197,
        105.599057
      ],
      [
        18.922135,
        105.598997
      ],
      [
        18.922292,
        105.598932
      ],
      [
        18.922404,
        105.598898
      ],
      [
        18.922629,
        105.598816
      ],
      [
        18.923002,
        105.598682
      ],
      [
        18.923087,
        105.598655
      ],
      [
        18.923394,
        105.598546
      ],
      [
        18.923557,
        105.598486
      ],
      [
        18.923693,
        105.598442
      ],
      [
        18.924245,
        105.59827
      ],
      [
        18.924476,
        105.59915
      ],
      [
        18.924551,
        105.599433
      ],
      [
        18.924431,
        105.599466
      ],
      [
        18.924371,
        105.599483
      ]
    ]
  },
  "NA-T2-003": {
    "areaHa": "2.03 ha (đo từ ranh giới đường thật PostGIS)",
    "boundarySource": "ROADS",
    "boundaryRoads": [],
    "boundaryPolygon": [
      [
        18.882636,
        105.383307
      ],
      [
        18.883259,
        105.383762
      ],
      [
        18.883456,
        105.383931
      ],
      [
        18.883212,
        105.384345
      ],
      [
        18.882982,
        105.384738
      ],
      [
        18.882783,
        105.385033
      ],
      [
        18.882388,
        105.38543
      ],
      [
        18.882274,
        105.385426
      ],
      [
        18.881682,
        105.385089
      ],
      [
        18.882194,
        105.38437
      ],
      [
        18.882344,
        105.384062
      ],
      [
        18.88245,
        105.383763
      ],
      [
        18.882636,
        105.383307
      ]
    ],
    "internalRoute": [
      [
        18.879422,
        105.380164
      ],
      [
        18.879626,
        105.380282
      ],
      [
        18.880228,
        105.380599
      ],
      [
        18.881084,
        105.381039
      ],
      [
        18.880811,
        105.382135
      ],
      [
        18.880966,
        105.382213
      ],
      [
        18.881461,
        105.382427
      ],
      [
        18.881789,
        105.382678
      ],
      [
        18.88216,
        105.38295
      ],
      [
        18.882295,
        105.383039
      ],
      [
        18.882636,
        105.383307
      ],
      [
        18.88245,
        105.383763
      ],
      [
        18.882344,
        105.384062
      ],
      [
        18.882324,
        105.384104
      ],
      [
        18.882194,
        105.38437
      ],
      [
        18.881682,
        105.385089
      ],
      [
        18.882274,
        105.385426
      ],
      [
        18.882388,
        105.38543
      ],
      [
        18.882364,
        105.385486
      ],
      [
        18.882346,
        105.385527
      ],
      [
        18.882114,
        105.38587
      ],
      [
        18.88199,
        105.386062
      ],
      [
        18.881908,
        105.386231
      ],
      [
        18.881724,
        105.38664
      ],
      [
        18.881689,
        105.38674
      ],
      [
        18.88161,
        105.386931
      ],
      [
        18.881498,
        105.387208
      ],
      [
        18.881451,
        105.387338
      ],
      [
        18.881336,
        105.387693
      ],
      [
        18.881623,
        105.387804
      ],
      [
        18.881801,
        105.387881
      ],
      [
        18.882021,
        105.38795
      ],
      [
        18.882251,
        105.387954
      ],
      [
        18.882288,
        105.387959
      ],
      [
        18.882311,
        105.387972
      ],
      [
        18.882329,
        105.387992
      ],
      [
        18.882349,
        105.388027
      ],
      [
        18.882407,
        105.388154
      ],
      [
        18.882471,
        105.388264
      ],
      [
        18.882534,
        105.388359
      ],
      [
        18.882666,
        105.388583
      ],
      [
        18.882801,
        105.388793
      ],
      [
        18.882881,
        105.388895
      ],
      [
        18.882982,
        105.389004
      ],
      [
        18.883098,
        105.389087
      ],
      [
        18.88324,
        105.389184
      ],
      [
        18.883301,
        105.389209
      ],
      [
        18.883511,
        105.389258
      ],
      [
        18.883566,
        105.389278
      ],
      [
        18.883635,
        105.389309
      ],
      [
        18.883718,
        105.389356
      ],
      [
        18.883978,
        105.389519
      ],
      [
        18.884341,
        105.389703
      ],
      [
        18.884462,
        105.38975
      ],
      [
        18.884651,
        105.389817
      ],
      [
        18.884731,
        105.389847
      ],
      [
        18.884764,
        105.389851
      ],
      [
        18.884797,
        105.389849
      ],
      [
        18.88483,
        105.389845
      ],
      [
        18.884853,
        105.389832
      ],
      [
        18.884903,
        105.389777
      ],
      [
        18.885019,
        105.389643
      ],
      [
        18.885048,
        105.389601
      ],
      [
        18.88507,
        105.389582
      ],
      [
        18.885084,
        105.389576
      ],
      [
        18.885121,
        105.389572
      ],
      [
        18.885202,
        105.389565
      ],
      [
        18.885306,
        105.389539
      ],
      [
        18.885479,
        105.3895
      ],
      [
        18.885523,
        105.389497
      ]
    ]
  },
  "NA-T3-003": {
    "areaHa": "163.35 ha (đo từ ranh giới đường thật PostGIS)",
    "boundarySource": "ROADS",
    "boundaryRoads": [
      "Đường Mai Giang",
      "Đường Nguyễn Tất Thành",
      "Đường Phạm Văn Đồng",
      "Đường Trần Anh Tông",
      "Đường Trần Định"
    ],
    "boundaryPolygon": [
      [
        19.250554,
        105.710406
      ],
      [
        19.250597,
        105.710422
      ],
      [
        19.251114,
        105.710618
      ],
      [
        19.251648,
        105.710789
      ],
      [
        19.25218,
        105.710962
      ],
      [
        19.25257,
        105.711085
      ],
      [
        19.253758,
        105.711487
      ],
      [
        19.255436,
        105.712024
      ],
      [
        19.256623,
        105.712405
      ],
      [
        19.257501,
        105.712707
      ],
      [
        19.257304,
        105.713427
      ],
      [
        19.256595,
        105.715926
      ],
      [
        19.256407,
        105.716181
      ],
      [
        19.255996,
        105.716505
      ],
      [
        19.254942,
        105.717129
      ],
      [
        19.253745,
        105.717838
      ],
      [
        19.249057,
        105.720614
      ],
      [
        19.246819,
        105.721965
      ],
      [
        19.246789,
        105.721984
      ],
      [
        19.246752,
        105.722006
      ],
      [
        19.244374,
        105.723417
      ],
      [
        19.243608,
        105.723858
      ],
      [
        19.243523,
        105.723922
      ],
      [
        19.243004,
        105.72423
      ],
      [
        19.241938,
        105.724863
      ],
      [
        19.241409,
        105.725177
      ],
      [
        19.241057,
        105.725386
      ],
      [
        19.24031,
        105.725831
      ],
      [
        19.239735,
        105.726167
      ],
      [
        19.239502,
        105.726303
      ],
      [
        19.238088,
        105.72713
      ],
      [
        19.237613,
        105.727397
      ],
      [
        19.235114,
        105.728805
      ],
      [
        19.234912,
        105.728934
      ],
      [
        19.234826,
        105.729025
      ],
      [
        19.234882,
        105.728885
      ],
      [
        19.234988,
        105.72866
      ],
      [
        19.235286,
        105.728012
      ],
      [
        19.235534,
        105.727437
      ],
      [
        19.235655,
        105.72719
      ],
      [
        19.235794,
        105.726891
      ],
      [
        19.235797,
        105.726884
      ],
      [
        19.235859,
        105.726743
      ],
      [
        19.235921,
        105.726596
      ],
      [
        19.23602,
        105.726383
      ],
      [
        19.23611,
        105.726187
      ],
      [
        19.236179,
        105.726008
      ],
      [
        19.236294,
        105.725722
      ],
      [
        19.236361,
        105.725557
      ],
      [
        19.236509,
        105.725269
      ],
      [
        19.236649,
        105.724988
      ],
      [
        19.236766,
        105.724735
      ],
      [
        19.23692,
        105.724403
      ],
      [
        19.236992,
        105.724251
      ],
      [
        19.23713,
        105.723966
      ],
      [
        19.237286,
        105.723631
      ],
      [
        19.237439,
        105.723282
      ],
      [
        19.237692,
        105.722753
      ],
      [
        19.238552,
        105.720884
      ],
      [
        19.238568,
        105.720843
      ],
      [
        19.238623,
        105.720738
      ],
      [
        19.238736,
        105.720526
      ],
      [
        19.23893,
        105.720143
      ],
      [
        19.239019,
        105.719958
      ],
      [
        19.239115,
        105.71977
      ],
      [
        19.239356,
        105.719249
      ],
      [
        19.23941,
        105.71914
      ],
      [
        19.23945,
        105.719065
      ],
      [
        19.239488,
        105.719001
      ],
      [
        19.23951,
        105.71897
      ],
      [
        19.239559,
        105.718911
      ],
      [
        19.239597,
        105.71887
      ],
      [
        19.239659,
        105.718814
      ],
      [
        19.239751,
        105.71874
      ],
      [
        19.239814,
        105.718698
      ],
      [
        19.239876,
        105.718648
      ],
      [
        19.240268,
        105.71835
      ],
      [
        19.24029,
        105.718337
      ],
      [
        19.240395,
        105.718278
      ],
      [
        19.240464,
        105.718228
      ],
      [
        19.240593,
        105.718132
      ],
      [
        19.240737,
        105.718013
      ],
      [
        19.240846,
        105.717937
      ],
      [
        19.240969,
        105.717861
      ],
      [
        19.241105,
        105.717782
      ],
      [
        19.241377,
        105.717638
      ],
      [
        19.241504,
        105.717579
      ],
      [
        19.241698,
        105.717497
      ],
      [
        19.242707,
        105.717042
      ],
      [
        19.242878,
        105.716968
      ],
      [
        19.243308,
        105.716793
      ],
      [
        19.243503,
        105.71671
      ],
      [
        19.243638,
        105.716648
      ],
      [
        19.243707,
        105.716614
      ],
      [
        19.244489,
        105.716272
      ],
      [
        19.244703,
        105.716178
      ],
      [
        19.244975,
        105.716054
      ],
      [
        19.245198,
        105.715959
      ],
      [
        19.245378,
        105.715886
      ],
      [
        19.245397,
        105.716575
      ],
      [
        19.245394,
        105.716777
      ],
      [
        19.245397,
        105.716857
      ],
      [
        19.245654,
        105.716789
      ],
      [
        19.245755,
        105.716768
      ],
      [
        19.245969,
        105.716734
      ],
      [
        19.246141,
        105.716703
      ],
      [
        19.246329,
        105.716679
      ],
      [
        19.246558,
        105.716639
      ],
      [
        19.246686,
        105.716617
      ],
      [
        19.24683,
        105.716594
      ],
      [
        19.247137,
        105.716542
      ],
      [
        19.247286,
        105.716522
      ],
      [
        19.247276,
        105.716456
      ],
      [
        19.247251,
        105.716354
      ],
      [
        19.247208,
        105.716218
      ],
      [
        19.247161,
        105.716036
      ],
      [
        19.247134,
        105.715904
      ],
      [
        19.24708,
        105.715738
      ],
      [
        19.247038,
        105.715576
      ],
      [
        19.247043,
        105.715212
      ],
      [
        19.247049,
        105.715113
      ],
      [
        19.247046,
        105.714903
      ],
      [
        19.247044,
        105.714803
      ],
      [
        19.246736,
        105.71471
      ],
      [
        19.246673,
        105.714682
      ],
      [
        19.246699,
        105.714652
      ],
      [
        19.247409,
        105.713836
      ],
      [
        19.247579,
        105.713641
      ],
      [
        19.247804,
        105.713834
      ],
      [
        19.247846,
        105.713846
      ],
      [
        19.247934,
        105.713831
      ],
      [
        19.247963,
        105.713816
      ],
      [
        19.247993,
        105.71381
      ],
      [
        19.248027,
        105.71381
      ],
      [
        19.24828,
        105.713816
      ],
      [
        19.248479,
        105.713816
      ],
      [
        19.24862,
        105.713825
      ],
      [
        19.248793,
        105.71384
      ],
      [
        19.249078,
        105.713853
      ],
      [
        19.249094,
        105.713851
      ],
      [
        19.249104,
        105.713846
      ],
      [
        19.249111,
        105.713839
      ],
      [
        19.249119,
        105.713819
      ],
      [
        19.249144,
        105.713716
      ],
      [
        19.249192,
        105.713486
      ],
      [
        19.249196,
        105.713446
      ],
      [
        19.249187,
        105.713431
      ],
      [
        19.249174,
        105.713418
      ],
      [
        19.249149,
        105.713403
      ],
      [
        19.249104,
        105.713378
      ],
      [
        19.248995,
        105.713324
      ],
      [
        19.248818,
        105.713269
      ],
      [
        19.248783,
        105.713263
      ],
      [
        19.248768,
        105.713263
      ],
      [
        19.248747,
        105.713276
      ],
      [
        19.248726,
        105.713302
      ],
      [
        19.248698,
        105.713367
      ],
      [
        19.248686,
        105.713379
      ],
      [
        19.24867,
        105.713389
      ],
      [
        19.248561,
        105.713382
      ],
      [
        19.248451,
        105.713381
      ],
      [
        19.248312,
        105.713386
      ],
      [
        19.248261,
        105.713379
      ],
      [
        19.24822,
        105.713369
      ],
      [
        19.248196,
        105.713357
      ],
      [
        19.248161,
        105.713331
      ],
      [
        19.248069,
        105.713281
      ],
      [
        19.248016,
        105.713246
      ],
      [
        19.247979,
        105.713226
      ],
      [
        19.24795,
        105.71321
      ],
      [
        19.247966,
        105.71319
      ],
      [
        19.248241,
        105.712863
      ],
      [
        19.248394,
        105.712681
      ],
      [
        19.248686,
        105.712332
      ],
      [
        19.248736,
        105.712273
      ],
      [
        19.24889,
        105.712015
      ],
      [
        19.249042,
        105.711801
      ],
      [
        19.249333,
        105.711175
      ],
      [
        19.24939,
        105.711081
      ],
      [
        19.249448,
        105.711034
      ],
      [
        19.249511,
        105.710996
      ],
      [
        19.249836,
        105.710897
      ],
      [
        19.250062,
        105.710822
      ],
      [
        19.250173,
        105.710775
      ],
      [
        19.250267,
        105.710723
      ],
      [
        19.250356,
        105.710658
      ],
      [
        19.250449,
        105.710569
      ],
      [
        19.250554,
        105.710406
      ]
    ],
    "internalRoute": [
      [
        19.24868,
        105.71041
      ],
      [
        19.248649,
        105.710692
      ],
      [
        19.248636,
        105.710817
      ],
      [
        19.24862,
        105.710904
      ],
      [
        19.248669,
        105.710908
      ],
      [
        19.248796,
        105.710924
      ],
      [
        19.249226,
        105.710983
      ],
      [
        19.249269,
        105.710996
      ],
      [
        19.249319,
        105.711025
      ],
      [
        19.24939,
        105.711081
      ],
      [
        19.249448,
        105.711035
      ],
      [
        19.249511,
        105.710996
      ],
      [
        19.249837,
        105.710897
      ],
      [
        19.250062,
        105.710822
      ],
      [
        19.250173,
        105.710775
      ],
      [
        19.250267,
        105.710723
      ],
      [
        19.250356,
        105.710658
      ],
      [
        19.250449,
        105.710569
      ],
      [
        19.250554,
        105.710406
      ],
      [
        19.250597,
        105.710422
      ],
      [
        19.251114,
        105.710618
      ],
      [
        19.251648,
        105.710789
      ],
      [
        19.25218,
        105.710962
      ],
      [
        19.25257,
        105.711085
      ],
      [
        19.253758,
        105.711487
      ],
      [
        19.255436,
        105.712024
      ],
      [
        19.256623,
        105.712405
      ],
      [
        19.257501,
        105.712707
      ],
      [
        19.257304,
        105.713427
      ],
      [
        19.256595,
        105.715926
      ],
      [
        19.251757,
        105.714348
      ],
      [
        19.249434,
        105.71359
      ],
      [
        19.256595,
        105.715926
      ],
      [
        19.256407,
        105.716181
      ],
      [
        19.255996,
        105.716505
      ],
      [
        19.254942,
        105.717129
      ],
      [
        19.253745,
        105.717838
      ],
      [
        19.253809,
        105.717951
      ],
      [
        19.254666,
        105.717445
      ]
    ]
  },
  "NA-T1-003": {
    "lat": 18.6484,
    "lng": 105.6971,
    "areaHa": "58.90 ha (Ranh giới thực tế OSM)",
    "boundarySource": "OSM_AREA",
    "boundaryRoads": [
      "Đường Dũng Quyết",
      "Đường Bùi Thị Xuân",
      "Đường Phượng Hoàng Trung Đô",
      "Hồ Quý Ly"
    ],
    "boundaryPolygon": [
      [
        18.652931,
        105.690881
      ],
      [
        18.652341,
        105.691117
      ],
      [
        18.651765,
        105.691634
      ],
      [
        18.651708,
        105.691686
      ],
      [
        18.651642,
        105.691745
      ],
      [
        18.651573,
        105.691806
      ],
      [
        18.650979,
        105.69234
      ],
      [
        18.649088,
        105.693412
      ],
      [
        18.648743,
        105.693584
      ],
      [
        18.646669,
        105.695987
      ],
      [
        18.645917,
        105.696245
      ],
      [
        18.645632,
        105.696588
      ],
      [
        18.645632,
        105.697232
      ],
      [
        18.645144,
        105.698155
      ],
      [
        18.644392,
        105.698326
      ],
      [
        18.643944,
        105.698562
      ],
      [
        18.643619,
        105.69912
      ],
      [
        18.64364,
        105.699335
      ],
      [
        18.644412,
        105.699914
      ],
      [
        18.644453,
        105.700279
      ],
      [
        18.64431,
        105.700644
      ],
      [
        18.643192,
        105.701974
      ],
      [
        18.643111,
        105.702232
      ],
      [
        18.643558,
        105.702532
      ],
      [
        18.644168,
        105.703197
      ],
      [
        18.644616,
        105.70324
      ],
      [
        18.645388,
        105.70309
      ],
      [
        18.647157,
        105.703197
      ],
      [
        18.648052,
        105.703047
      ],
      [
        18.648804,
        105.70221
      ],
      [
        18.648519,
        105.701416
      ],
      [
        18.649027,
        105.700193
      ],
      [
        18.648824,
        105.699485
      ],
      [
        18.648905,
        105.69897
      ],
      [
        18.649475,
        105.697704
      ],
      [
        18.64978,
        105.697039
      ],
      [
        18.650532,
        105.695859
      ],
      [
        18.651752,
        105.695172
      ],
      [
        18.652382,
        105.694743
      ],
      [
        18.653643,
        105.693112
      ],
      [
        18.652931,
        105.690881
      ]
    ],
    "subZones": [
      {
        "zoneId": "NQ-Z1",
        "name": "Khu Lâm viên Núi Dũng Quyết & Đền thờ Hoàng đế Quang Trung",
        "color": "#dc2626",
        "area": "58.90 ha",
        "description": "Ranh giới thực tế của Lâm viên Núi Quyết trên OpenStreetMap (way/208934338), giới hạn bởi Đường Dũng Quyết, Đường Bùi Thị Xuân và Đường Phượng Hoàng Trung Đô.",
        "polygon": [
          [
            18.652931,
            105.690881
          ],
          [
            18.652341,
            105.691117
          ],
          [
            18.651765,
            105.691634
          ],
          [
            18.651708,
            105.691686
          ],
          [
            18.651642,
            105.691745
          ],
          [
            18.651573,
            105.691806
          ],
          [
            18.650979,
            105.69234
          ],
          [
            18.649088,
            105.693412
          ],
          [
            18.648743,
            105.693584
          ],
          [
            18.646669,
            105.695987
          ],
          [
            18.645917,
            105.696245
          ],
          [
            18.645632,
            105.696588
          ],
          [
            18.645632,
            105.697232
          ],
          [
            18.645144,
            105.698155
          ],
          [
            18.644392,
            105.698326
          ],
          [
            18.643944,
            105.698562
          ],
          [
            18.643619,
            105.69912
          ],
          [
            18.64364,
            105.699335
          ],
          [
            18.644412,
            105.699914
          ],
          [
            18.644453,
            105.700279
          ],
          [
            18.64431,
            105.700644
          ],
          [
            18.643192,
            105.701974
          ],
          [
            18.643111,
            105.702232
          ],
          [
            18.643558,
            105.702532
          ],
          [
            18.644168,
            105.703197
          ],
          [
            18.644616,
            105.70324
          ],
          [
            18.645388,
            105.70309
          ],
          [
            18.647157,
            105.703197
          ],
          [
            18.648052,
            105.703047
          ],
          [
            18.648804,
            105.70221
          ],
          [
            18.648519,
            105.701416
          ],
          [
            18.649027,
            105.700193
          ],
          [
            18.648824,
            105.699485
          ],
          [
            18.648905,
            105.69897
          ],
          [
            18.649475,
            105.697704
          ],
          [
            18.64978,
            105.697039
          ],
          [
            18.650532,
            105.695859
          ],
          [
            18.651752,
            105.695172
          ],
          [
            18.652382,
            105.694743
          ],
          [
            18.653643,
            105.693112
          ],
          [
            18.652931,
            105.690881
          ]
        ]
      }
    ],
    "subLandmarks": [
      {
        "code": "NQ-01",
        "order": 1,
        "name": "Đền thờ Hoàng đế Quang Trung (Đỉnh núi Dũng Quyết)",
        "zoneName": "Đỉnh núi Quyết",
        "type": "Di tích tâm linh - lịch sử",
        "lat": 18.6484,
        "lng": 105.6971,
        "color": "#dc2626",
        "icon": "fa-landmark",
        "description": "Quần thể Thượng - Trung - Hạ điện bằng gỗ lim trên đỉnh núi Dũng Quyết thờ Hoàng đế Quang Trung (Nguyễn Huệ).",
        "artifacts": "Tượng đồng Hoàng đế Quang Trung, chiêng trống đại, bia dẫn tích Phượng Hoàng Trung Đô."
      },
      {
        "code": "NQ-02",
        "order": 2,
        "name": "Dấu tích Kinh đô Phượng Hoàng Trung Đô (1788)",
        "zoneName": "Chân núi Bắc Núi Quyết",
        "type": "Di tích khảo cổ - lịch sử",
        "lat": 18.6515,
        "lng": 105.6952,
        "color": "#d97706",
        "icon": "fa-archway",
        "description": "Khu vực thành nội Phượng Hoàng Trung Đô tiếp giáp đường Phượng Hoàng và đường Bùi Thị Xuân.",
        "artifacts": "Dấu tích lũy thành cổ, nền móng kiến trúc thời Tây Sơn."
      },
      {
        "code": "NQ-03",
        "order": 3,
        "name": "Lầu Vọng Cảnh Sông Lam & Đường Dũng Quyết",
        "zoneName": "Sườn Đông Nam Núi Quyết",
        "type": "Điểm ngắm cảnh toàn vùng",
        "lat": 18.6462,
        "lng": 105.7002,
        "color": "#059669",
        "icon": "fa-binoculars",
        "description": "Điểm ngắm toàn cảnh sông Lam, cầu Bến Thủy và núi Hồng Lĩnh từ sườn Đông Nam núi Quyết.",
        "artifacts": "Đài quan sát, rừng thông Lâm viên Núi Quyết."
      }
    ],
    "internalRoute": [
      [
        18.648027,
        105.696729
      ],
      [
        18.647977,
        105.696785
      ],
      [
        18.647923,
        105.696817
      ],
      [
        18.647891,
        105.69685
      ],
      [
        18.64785,
        105.696905
      ],
      [
        18.647748,
        105.69701
      ],
      [
        18.647703,
        105.69712
      ],
      [
        18.64755,
        105.6973
      ],
      [
        18.64748,
        105.697414
      ],
      [
        18.647441,
        105.697462
      ],
      [
        18.647368,
        105.697517
      ],
      [
        18.647257,
        105.697557
      ],
      [
        18.647191,
        105.697614
      ],
      [
        18.647085,
        105.697737
      ],
      [
        18.64701,
        105.697847
      ],
      [
        18.646914,
        105.698118
      ],
      [
        18.646882,
        105.698187
      ],
      [
        18.64683,
        105.698263
      ],
      [
        18.646798,
        105.698279
      ],
      [
        18.646764,
        105.698284
      ],
      [
        18.646743,
        105.698283
      ],
      [
        18.646718,
        105.698264
      ],
      [
        18.646705,
        105.698239
      ],
      [
        18.646699,
        105.698214
      ],
      [
        18.64672,
        105.697817
      ],
      [
        18.646706,
        105.697537
      ],
      [
        18.646694,
        105.697447
      ],
      [
        18.646664,
        105.697346
      ],
      [
        18.646623,
        105.697296
      ],
      [
        18.646564,
        105.697276
      ],
      [
        18.646513,
        105.697284
      ],
      [
        18.646478,
        105.697306
      ],
      [
        18.646446,
        105.697353
      ],
      [
        18.646438,
        105.69742
      ],
      [
        18.646464,
        105.697508
      ],
      [
        18.646476,
        105.697588
      ],
      [
        18.64647,
        105.697694
      ],
      [
        18.646442,
        105.69784
      ],
      [
        18.646414,
        105.697964
      ],
      [
        18.646387,
        105.698047
      ],
      [
        18.646348,
        105.698149
      ],
      [
        18.64629,
        105.698236
      ],
      [
        18.646245,
        105.698293
      ],
      [
        18.64615,
        105.698397
      ],
      [
        18.645991,
        105.698529
      ],
      [
        18.645856,
        105.698618
      ],
      [
        18.64569,
        105.698705
      ],
      [
        18.645466,
        105.698737
      ],
      [
        18.645287,
        105.698745
      ],
      [
        18.645103,
        105.698747
      ],
      [
        18.645045,
        105.698753
      ],
      [
        18.644991,
        105.69877
      ],
      [
        18.644965,
        105.698789
      ],
      [
        18.644938,
        105.698819
      ],
      [
        18.644922,
        105.698851
      ],
      [
        18.644913,
        105.698893
      ],
      [
        18.644915,
        105.698937
      ],
      [
        18.644925,
        105.698972
      ],
      [
        18.644939,
        105.698997
      ],
      [
        18.644975,
        105.699035
      ],
      [
        18.645023,
        105.69907
      ],
      [
        18.645089,
        105.699141
      ],
      [
        18.645114,
        105.699176
      ],
      [
        18.645119,
        105.699209
      ],
      [
        18.645121,
        105.699353
      ],
      [
        18.645129,
        105.699451
      ],
      [
        18.645162,
        105.699635
      ],
      [
        18.645211,
        105.699728
      ],
      [
        18.645382,
        105.699928
      ],
      [
        18.645581,
        105.700152
      ],
      [
        18.64565,
        105.700247
      ],
      [
        18.645675,
        105.700292
      ],
      [
        18.645684,
        105.700326
      ],
      [
        18.645686,
        105.700359
      ],
      [
        18.64568,
        105.700396
      ],
      [
        18.645659,
        105.700443
      ],
      [
        18.64563,
        105.700476
      ],
      [
        18.645462,
        105.700638
      ],
      [
        18.645395,
        105.700695
      ],
      [
        18.645343,
        105.700726
      ],
      [
        18.645226,
        105.700773
      ],
      [
        18.645095,
        105.700812
      ],
      [
        18.644998,
        105.700822
      ],
      [
        18.644953,
        105.700819
      ],
      [
        18.644891,
        105.700803
      ],
      [
        18.644836,
        105.700777
      ],
      [
        18.644771,
        105.700738
      ],
      [
        18.644318,
        105.700396
      ],
      [
        18.644229,
        105.700558
      ],
      [
        18.644113,
        105.700716
      ],
      [
        18.643922,
        105.700963
      ],
      [
        18.643607,
        105.70134
      ],
      [
        18.643452,
        105.701532
      ],
      [
        18.643251,
        105.701794
      ],
      [
        18.642964,
        105.702114
      ],
      [
        18.643102,
        105.702339
      ],
      [
        18.643259,
        105.702517
      ],
      [
        18.643394,
        105.702684
      ],
      [
        18.643772,
        105.703079
      ],
      [
        18.643919,
        105.703226
      ],
      [
        18.644057,
        105.703323
      ],
      [
        18.644102,
        105.703345
      ],
      [
        18.644174,
        105.703381
      ],
      [
        18.6443,
        105.703415
      ],
      [
        18.644472,
        105.70342
      ],
      [
        18.645097,
        105.703349
      ],
      [
        18.645452,
        105.703325
      ],
      [
        18.645894,
        105.703325
      ],
      [
        18.646277,
        105.703366
      ],
      [
        18.646637,
        105.703406
      ],
      [
        18.646843,
        105.703415
      ],
      [
        18.647165,
        105.70337
      ],
      [
        18.647301,
        105.703323
      ],
      [
        18.647496,
        105.703237
      ],
      [
        18.647596,
        105.703211
      ],
      [
        18.647698,
        105.7032
      ],
      [
        18.64777,
        105.703192
      ],
      [
        18.647926,
        105.703202
      ],
      [
        18.64812,
        105.703299
      ],
      [
        18.648272,
        105.703397
      ],
      [
        18.648414,
        105.703513
      ],
      [
        18.648468,
        105.703572
      ],
      [
        18.648655,
        105.703778
      ],
      [
        18.648902,
        105.704048
      ],
      [
        18.648975,
        105.704129
      ],
      [
        18.649031,
        105.704037
      ],
      [
        18.64922,
        105.703782
      ],
      [
        18.649284,
        105.7037
      ],
      [
        18.649788,
        105.703047
      ],
      [
        18.649888,
        105.702917
      ],
      [
        18.650395,
        105.702368
      ],
      [
        18.651033,
        105.701754
      ],
      [
        18.651213,
        105.701599
      ],
      [
        18.651556,
        105.701299
      ],
      [
        18.651746,
        105.701125
      ],
      [
        18.651849,
        105.70103
      ],
      [
        18.652653,
        105.7003
      ],
      [
        18.652562,
        105.700183
      ],
      [
        18.652232,
        105.699737
      ],
      [
        18.652149,
        105.699627
      ],
      [
        18.651594,
        105.69887
      ],
      [
        18.651325,
        105.698591
      ],
      [
        18.651216,
        105.698484
      ],
      [
        18.650889,
        105.698283
      ],
      [
        18.650438,
        105.697918
      ],
      [
        18.650134,
        105.697684
      ],
      [
        18.650344,
        105.697352
      ],
      [
        18.650531,
        105.697073
      ],
      [
        18.650721,
        105.69679
      ],
      [
        18.650937,
        105.696467
      ],
      [
        18.651126,
        105.696182
      ],
      [
        18.651335,
        105.6959
      ],
      [
        18.651435,
        105.69573
      ],
      [
        18.651515,
        105.695593
      ],
      [
        18.651637,
        105.695355
      ],
      [
        18.651597,
        105.695366
      ],
      [
        18.651573,
        105.695377
      ],
      [
        18.651355,
        105.695477
      ],
      [
        18.651167,
        105.695577
      ],
      [
        18.65102,
        105.695663
      ],
      [
        18.650822,
        105.695776
      ],
      [
        18.650701,
        105.695865
      ],
      [
        18.650599,
        105.695971
      ],
      [
        18.650541,
        105.696052
      ],
      [
        18.650485,
        105.696148
      ],
      [
        18.650367,
        105.696289
      ],
      [
        18.650283,
        105.696439
      ],
      [
        18.650088,
        105.696757
      ],
      [
        18.64991,
        105.697019
      ],
      [
        18.649782,
        105.697208
      ],
      [
        18.649685,
        105.697306
      ],
      [
        18.649468,
        105.697816
      ],
      [
        18.649358,
        105.698128
      ],
      [
        18.649109,
        105.698615
      ],
      [
        18.648942,
        105.698928
      ],
      [
        18.648912,
        105.69904
      ],
      [
        18.648876,
        105.699235
      ],
      [
        18.648861,
        105.699406
      ],
      [
        18.648875,
        105.699548
      ],
      [
        18.648911,
        105.699665
      ],
      [
        18.648924,
        105.699753
      ],
      [
        18.648957,
        105.699869
      ],
      [
        18.648995,
        105.699974
      ],
      [
        18.649048,
        105.700097
      ],
      [
        18.64914,
        105.700276
      ],
      [
        18.649193,
        105.700363
      ],
      [
        18.649331,
        105.700589
      ],
      [
        18.649539,
        105.700957
      ],
      [
        18.650066,
        105.701925
      ],
      [
        18.650269,
        105.702241
      ],
      [
        18.649702,
        105.702907
      ],
      [
        18.649177,
        105.703594
      ],
      [
        18.649054,
        105.703708
      ],
      [
        18.648983,
        105.703741
      ],
      [
        18.648907,
        105.703761
      ],
      [
        18.648837,
        105.70376
      ],
      [
        18.648775,
        105.703743
      ],
      [
        18.648719,
        105.703715
      ],
      [
        18.648463,
        105.703451
      ],
      [
        18.648317,
        105.703331
      ],
      [
        18.648123,
        105.703254
      ],
      [
        18.647926,
        105.703202
      ],
      [
        18.64777,
        105.703192
      ],
      [
        18.647698,
        105.7032
      ],
      [
        18.647596,
        105.703211
      ],
      [
        18.647496,
        105.703237
      ],
      [
        18.647301,
        105.703323
      ],
      [
        18.647165,
        105.70337
      ],
      [
        18.646843,
        105.703415
      ],
      [
        18.646637,
        105.703406
      ],
      [
        18.646277,
        105.703366
      ],
      [
        18.645894,
        105.703325
      ],
      [
        18.645452,
        105.703325
      ],
      [
        18.645097,
        105.703349
      ],
      [
        18.644472,
        105.70342
      ],
      [
        18.6443,
        105.703415
      ],
      [
        18.644174,
        105.703381
      ],
      [
        18.644102,
        105.703345
      ],
      [
        18.644057,
        105.703323
      ],
      [
        18.643919,
        105.703226
      ],
      [
        18.643772,
        105.703079
      ],
      [
        18.643394,
        105.702684
      ],
      [
        18.643259,
        105.702517
      ],
      [
        18.643102,
        105.702339
      ],
      [
        18.642964,
        105.702114
      ],
      [
        18.643251,
        105.701794
      ],
      [
        18.643452,
        105.701532
      ],
      [
        18.643607,
        105.70134
      ],
      [
        18.643922,
        105.700963
      ],
      [
        18.644113,
        105.700716
      ],
      [
        18.644229,
        105.700558
      ],
      [
        18.644318,
        105.700396
      ],
      [
        18.644771,
        105.700738
      ],
      [
        18.644836,
        105.700777
      ],
      [
        18.644891,
        105.700803
      ],
      [
        18.644953,
        105.700819
      ],
      [
        18.644998,
        105.700822
      ],
      [
        18.645095,
        105.700812
      ],
      [
        18.645226,
        105.700773
      ],
      [
        18.645343,
        105.700726
      ],
      [
        18.645395,
        105.700695
      ],
      [
        18.645462,
        105.700638
      ],
      [
        18.64563,
        105.700476
      ],
      [
        18.645659,
        105.700443
      ],
      [
        18.64568,
        105.700396
      ],
      [
        18.645686,
        105.700359
      ],
      [
        18.645684,
        105.700326
      ]
    ]
  },
  "NA-T1-007": {
    "internalRoute": [
      [
        18.715484,
        105.508454
      ],
      [
        18.715675,
        105.508723
      ],
      [
        18.716151,
        105.509454
      ],
      [
        18.716174,
        105.509486
      ],
      [
        18.71627,
        105.509404
      ],
      [
        18.716515,
        105.509129
      ],
      [
        18.716888,
        105.508671
      ],
      [
        18.717014,
        105.508516
      ],
      [
        18.717055,
        105.508449
      ],
      [
        18.717086,
        105.508354
      ],
      [
        18.717155,
        105.508099
      ],
      [
        18.717244,
        105.507709
      ],
      [
        18.717308,
        105.507377
      ],
      [
        18.717388,
        105.507065
      ],
      [
        18.717426,
        105.507001
      ],
      [
        18.717442,
        105.506978
      ],
      [
        18.717468,
        105.506969
      ],
      [
        18.717504,
        105.506968
      ],
      [
        18.717603,
        105.50698
      ],
      [
        18.717868,
        105.50702
      ],
      [
        18.718048,
        105.507052
      ],
      [
        18.718138,
        105.507051
      ],
      [
        18.718208,
        105.507045
      ],
      [
        18.718256,
        105.507036
      ],
      [
        18.718339,
        105.507024
      ],
      [
        18.718396,
        105.50702
      ],
      [
        18.718584,
        105.507022
      ],
      [
        18.718611,
        105.507059
      ],
      [
        18.719261,
        105.507555
      ],
      [
        18.719643,
        105.507855
      ],
      [
        18.720548,
        105.508578
      ],
      [
        18.720727,
        105.508727
      ],
      [
        18.720784,
        105.508785
      ],
      [
        18.720821,
        105.508828
      ],
      [
        18.720911,
        105.508962
      ],
      [
        18.721079,
        105.509225
      ],
      [
        18.721349,
        105.509603
      ],
      [
        18.721377,
        105.509657
      ],
      [
        18.721383,
        105.509709
      ],
      [
        18.721372,
        105.509801
      ],
      [
        18.721368,
        105.509879
      ],
      [
        18.721366,
        105.51022
      ],
      [
        18.721306,
        105.51092
      ],
      [
        18.721284,
        105.511051
      ],
      [
        18.721241,
        105.511179
      ],
      [
        18.721164,
        105.511311
      ],
      [
        18.721047,
        105.511467
      ],
      [
        18.72088,
        105.511622
      ],
      [
        18.720803,
        105.51166
      ],
      [
        18.720331,
        105.511799
      ],
      [
        18.71947,
        105.512765
      ],
      [
        18.71947,
        105.512765
      ]
    ]
  },
  "NA-T1-008": {
    "internalRoute": [
      [
        18.692245,
        105.488973
      ],
      [
        18.692246,
        105.488987
      ],
      [
        18.69227,
        105.489289
      ],
      [
        18.692319,
        105.489776
      ],
      [
        18.692361,
        105.490259
      ],
      [
        18.692387,
        105.490601
      ],
      [
        18.692418,
        105.491136
      ],
      [
        18.692431,
        105.491446
      ],
      [
        18.692455,
        105.492722
      ],
      [
        18.692451,
        105.493233
      ],
      [
        18.692814,
        105.493088
      ],
      [
        18.692863,
        105.493073
      ],
      [
        18.69293,
        105.493057
      ],
      [
        18.693005,
        105.493045
      ],
      [
        18.69306,
        105.49304
      ],
      [
        18.693156,
        105.493039
      ],
      [
        18.693226,
        105.493044
      ],
      [
        18.69329,
        105.493053
      ],
      [
        18.693341,
        105.493064
      ],
      [
        18.693423,
        105.493086
      ],
      [
        18.693616,
        105.493179
      ],
      [
        18.693821,
        105.493318
      ],
      [
        18.694287,
        105.493731
      ],
      [
        18.694326,
        105.493771
      ],
      [
        18.695053,
        105.494415
      ],
      [
        18.696877,
        105.49605
      ],
      [
        18.69724,
        105.496423
      ],
      [
        18.697254,
        105.495966
      ],
      [
        18.697325,
        105.495492
      ],
      [
        18.697342,
        105.495406
      ],
      [
        18.697424,
        105.495087
      ],
      [
        18.697448,
        105.494995
      ],
      [
        18.697484,
        105.49479
      ],
      [
        18.697655,
        105.494517
      ],
      [
        18.697724,
        105.494369
      ],
      [
        18.697831,
        105.494272
      ],
      [
        18.698019,
        105.494154
      ],
      [
        18.698461,
        105.493983
      ],
      [
        18.698629,
        105.493891
      ],
      [
        18.698629,
        105.493891
      ],
      [
        18.698796,
        105.493838
      ],
      [
        18.699081,
        105.493693
      ],
      [
        18.699147,
        105.493623
      ],
      [
        18.699294,
        105.493559
      ],
      [
        18.699462,
        105.493548
      ],
      [
        18.699609,
        105.493527
      ],
      [
        18.699742,
        105.493543
      ],
      [
        18.699955,
        105.493548
      ],
      [
        18.700077,
        105.493569
      ],
      [
        18.700234,
        105.493602
      ],
      [
        18.700459,
        105.493624
      ],
      [
        18.700456,
        105.49367
      ],
      [
        18.700477,
        105.493925
      ],
      [
        18.700512,
        105.494149
      ],
      [
        18.700522,
        105.494212
      ],
      [
        18.700611,
        105.494474
      ],
      [
        18.700724,
        105.494698
      ],
      [
        18.700776,
        105.494802
      ],
      [
        18.700972,
        105.495134
      ],
      [
        18.701141,
        105.495353
      ],
      [
        18.701334,
        105.495605
      ],
      [
        18.701451,
        105.495687
      ],
      [
        18.701172,
        105.496078
      ]
    ]
  },
  "NA-T2-001": {
    "internalRoute": [
      [
        18.96456,
        104.80465
      ],
      [
        18.96456,
        104.80465
      ],
      [
        18.964518,
        104.804757
      ],
      [
        18.96446,
        104.804856
      ],
      [
        18.964175,
        104.805177
      ],
      [
        18.964139,
        104.805249
      ],
      [
        18.96411,
        104.805339
      ],
      [
        18.964053,
        104.805636
      ],
      [
        18.964016,
        104.805782
      ],
      [
        18.963959,
        104.805937
      ],
      [
        18.963875,
        104.806092
      ],
      [
        18.963279,
        104.807113
      ],
      [
        18.962998,
        104.807527
      ],
      [
        18.962703,
        104.807854
      ],
      [
        18.962407,
        104.808205
      ],
      [
        18.962232,
        104.808444
      ],
      [
        18.962138,
        104.808605
      ],
      [
        18.962064,
        104.808798
      ],
      [
        18.961937,
        104.809085
      ],
      [
        18.961681,
        104.809527
      ],
      [
        18.96142,
        104.809939
      ],
      [
        18.961345,
        104.810077
      ],
      [
        18.961324,
        104.810182
      ],
      [
        18.961311,
        104.810299
      ],
      [
        18.961288,
        104.811166
      ],
      [
        18.961294,
        104.811307
      ],
      [
        18.961344,
        104.811425
      ],
      [
        18.961396,
        104.811484
      ],
      [
        18.961502,
        104.811562
      ],
      [
        18.961601,
        104.81162
      ],
      [
        18.962173,
        104.811695
      ],
      [
        18.962218,
        104.811714
      ],
      [
        18.962256,
        104.811746
      ],
      [
        18.962285,
        104.811791
      ],
      [
        18.962306,
        104.811864
      ],
      [
        18.962365,
        104.81229
      ],
      [
        18.962452,
        104.812876
      ],
      [
        18.96246,
        104.812977
      ],
      [
        18.962443,
        104.813044
      ],
      [
        18.962405,
        104.813151
      ],
      [
        18.96236,
        104.813222
      ],
      [
        18.962315,
        104.813273
      ],
      [
        18.962267,
        104.813293
      ],
      [
        18.962222,
        104.813303
      ],
      [
        18.962165,
        104.813293
      ],
      [
        18.962001,
        104.813234
      ],
      [
        18.961946,
        104.813228
      ],
      [
        18.9619,
        104.81323
      ],
      [
        18.961861,
        104.813239
      ],
      [
        18.961809,
        104.813263
      ],
      [
        18.961756,
        104.813308
      ],
      [
        18.961597,
        104.81347
      ],
      [
        18.961097,
        104.813781
      ],
      [
        18.961021,
        104.813883
      ],
      [
        18.961011,
        104.814012
      ],
      [
        18.961052,
        104.814076
      ],
      [
        18.961163,
        104.814125
      ],
      [
        18.96129,
        104.814119
      ],
      [
        18.961493,
        104.814066
      ],
      [
        18.961579,
        104.814066
      ],
      [
        18.961681,
        104.814098
      ],
      [
        18.961782,
        104.814173
      ],
      [
        18.961874,
        104.814329
      ],
      [
        18.961942,
        104.814468
      ],
      [
        18.962017,
        104.814759
      ],
      [
        18.962069,
        104.814872
      ],
      [
        18.962287,
        104.815188
      ],
      [
        18.962404,
        104.815392
      ],
      [
        18.962502,
        104.815591
      ],
      [
        18.962527,
        104.815686
      ],
      [
        18.96257,
        104.815797
      ],
      [
        18.962564,
        104.815926
      ],
      [
        18.962528,
        104.816054
      ],
      [
        18.962462,
        104.816172
      ],
      [
        18.96234,
        104.816328
      ],
      [
        18.962112,
        104.816542
      ],
      [
        18.962016,
        104.816693
      ],
      [
        18.96199,
        104.816779
      ],
      [
        18.96199,
        104.816854
      ],
      [
        18.962051,
        104.817154
      ],
      [
        18.962051,
        104.817229
      ],
      [
        18.962007,
        104.817326
      ],
      [
        18.961574,
        104.817819
      ],
      [
        18.961224,
        104.818425
      ],
      [
        18.961123,
        104.81871
      ],
      [
        18.961082,
        104.819021
      ],
      [
        18.961107,
        104.819193
      ],
      [
        18.961163,
        104.819337
      ],
      [
        18.961346,
        104.819541
      ],
      [
        18.961529,
        104.819681
      ],
      [
        18.961711,
        104.819783
      ],
      [
        18.962011,
        104.819895
      ],
      [
        18.962183,
        104.820029
      ],
      [
        18.962635,
        104.820577
      ],
      [
        18.963015,
        104.820914
      ],
      [
        18.96367,
        104.821606
      ],
      [
        18.963751,
        104.821708
      ],
      [
        18.963928,
        104.822003
      ],
      [
        18.964035,
        104.822138
      ],
      [
        18.964197,
        104.822261
      ],
      [
        18.964395,
        104.82232
      ],
      [
        18.964613,
        104.822427
      ],
      [
        18.964836,
        104.822626
      ],
      [
        18.964984,
        104.822878
      ],
      [
        18.965055,
        104.823092
      ],
      [
        18.965105,
        104.82343
      ],
      [
        18.96511,
        104.823645
      ],
      [
        18.96509,
        104.823704
      ],
      [
        18.964932,
        104.82377
      ],
      [
        18.964803,
        104.823803
      ],
      [
        18.964664,
        104.823835
      ],
      [
        18.96452,
        104.823861
      ],
      [
        18.964146,
        104.823854
      ],
      [
        18.964019,
        104.823886
      ],
      [
        18.963751,
        104.824026
      ],
      [
        18.9637,
        104.824085
      ],
      [
        18.963639,
        104.824203
      ],
      [
        18.963522,
        104.824616
      ],
      [
        18.963446,
        104.825024
      ],
      [
        18.963421,
        104.825362
      ],
      [
        18.963426,
        104.825571
      ],
      [
        18.963456,
        104.825667
      ],
      [
        18.963573,
        104.825828
      ],
      [
        18.96372,
        104.826118
      ],
      [
        18.963837,
        104.826456
      ],
      [
        18.963944,
        104.827003
      ],
      [
        18.96405,
        104.827239
      ],
      [
        18.964126,
        104.827341
      ],
      [
        18.964187,
        104.827384
      ],
      [
        18.964283,
        104.8274
      ],
      [
        18.964649,
        104.827379
      ],
      [
        18.964852,
        104.827411
      ],
      [
        18.964953,
        104.827448
      ],
      [
        18.965222,
        104.827593
      ],
      [
        18.965405,
        104.827625
      ],
      [
        18.965633,
        104.827695
      ],
      [
        18.96575,
        104.827765
      ],
      [
        18.965831,
        104.827872
      ],
      [
        18.965836,
        104.827942
      ],
      [
        18.965709,
        104.82821
      ],
      [
        18.965709,
        104.828328
      ],
      [
        18.9658,
        104.828747
      ],
      [
        18.9658,
        104.828891
      ],
      [
        18.96576,
        104.829042
      ],
      [
        18.965663,
        104.829197
      ],
      [
        18.96541,
        104.829385
      ],
      [
        18.965287,
        104.829465
      ],
      [
        18.965149,
        104.829497
      ],
      [
        18.96498,
        104.829516
      ],
      [
        18.964811,
        104.829484
      ],
      [
        18.964406,
        104.829318
      ],
      [
        18.964292,
        104.829318
      ],
      [
        18.964162,
        104.829412
      ],
      [
        18.964121,
        104.829476
      ],
      [
        18.964081,
        104.829632
      ],
      [
        18.964075,
        104.82976
      ],
      [
        18.964121,
        104.830007
      ],
      [
        18.964212,
        104.83019
      ],
      [
        18.964365,
        104.830367
      ],
      [
        18.964628,
        104.830624
      ],
      [
        18.965009,
        104.831155
      ],
      [
        18.965181,
        104.83145
      ],
      [
        18.965232,
        104.83167
      ],
      [
        18.965227,
        104.831885
      ],
      [
        18.965192,
        104.832067
      ],
      [
        18.96507,
        104.832308
      ],
      [
        18.96506,
        104.83241
      ],
      [
        18.965232,
        104.832925
      ],
      [
        18.96544,
        104.83344
      ],
      [
        18.965679,
        104.833966
      ],
      [
        18.965755,
        104.834202
      ],
      [
        18.965821,
        104.834599
      ],
      [
        18.965821,
        104.834781
      ],
      [
        18.965755,
        104.835275
      ],
      [
        18.965755,
        104.835865
      ],
      [
        18.965775,
        104.835967
      ],
      [
        18.965834,
        104.836057
      ],
      [
        18.965929,
        104.83617
      ],
      [
        18.96603,
        104.836265
      ],
      [
        18.966194,
        104.836335
      ],
      [
        18.966346,
        104.836353
      ],
      [
        18.96654,
        104.836351
      ],
      [
        18.966715,
        104.83631
      ],
      [
        18.96692,
        104.836244
      ],
      [
        18.96734,
        104.836057
      ],
      [
        18.967652,
        104.835935
      ],
      [
        18.96822,
        104.835758
      ],
      [
        18.968616,
        104.835656
      ],
      [
        18.96891,
        104.835554
      ],
      [
        18.969108,
        104.835447
      ],
      [
        18.969209,
        104.835366
      ],
      [
        18.969285,
        104.835275
      ],
      [
        18.969443,
        104.835018
      ],
      [
        18.969514,
        104.834942
      ],
      [
        18.969585,
        104.834926
      ],
      [
        18.969656,
        104.834932
      ],
      [
        18.969748,
        104.834963
      ],
      [
        18.970066,
        104.835138
      ],
      [
        18.970283,
        104.835563
      ],
      [
        18.970432,
        104.835717
      ],
      [
        18.970549,
        104.835755
      ],
      [
        18.970682,
        104.835744
      ],
      [
        18.970782,
        104.835683
      ],
      [
        18.970873,
        104.835436
      ],
      [
        18.970909,
        104.835038
      ],
      [
        18.971068,
        104.834723
      ],
      [
        18.971249,
        104.834524
      ],
      [
        18.971557,
        104.834479
      ],
      [
        18.971862,
        104.834442
      ],
      [
        18.972099,
        104.834497
      ],
      [
        18.972258,
        104.83462
      ],
      [
        18.972527,
        104.835011
      ],
      [
        18.97276,
        104.835453
      ],
      [
        18.972885,
        104.835825
      ],
      [
        18.97312,
        104.836323
      ],
      [
        18.973326,
        104.836596
      ],
      [
        18.973892,
        104.837184
      ],
      [
        18.974115,
        104.837404
      ],
      [
        18.97467,
        104.837901
      ],
      [
        18.974861,
        104.838006
      ],
      [
        18.97492,
        104.838004
      ],
      [
        18.974987,
        104.837988
      ],
      [
        18.975052,
        104.837937
      ],
      [
        18.975119,
        104.837834
      ],
      [
        18.975211,
        104.83763
      ],
      [
        18.97531,
        104.837475
      ],
      [
        18.975492,
        104.837219
      ],
      [
        18.975623,
        104.837011
      ],
      [
        18.975689,
        104.836889
      ],
      [
        18.975739,
        104.836771
      ],
      [
        18.97576,
        104.83669
      ],
      [
        18.975767,
        104.836615
      ],
      [
        18.975755,
        104.836531
      ],
      [
        18.975715,
        104.836432
      ],
      [
        18.975637,
        104.836295
      ],
      [
        18.975614,
        104.836203
      ],
      [
        18.975611,
        104.836092
      ],
      [
        18.975632,
        104.836004
      ],
      [
        18.975747,
        104.835832
      ],
      [
        18.975816,
        104.835776
      ],
      [
        18.975918,
        104.835749
      ],
      [
        18.976031,
        104.835749
      ],
      [
        18.976185,
        104.835796
      ],
      [
        18.976348,
        104.835865
      ],
      [
        18.976545,
        104.835969
      ],
      [
        18.976821,
        104.836092
      ],
      [
        18.976991,
        104.836138
      ],
      [
        18.977283,
        104.836167
      ],
      [
        18.977805,
        104.836151
      ],
      [
        18.978564,
        104.836194
      ],
      [
        18.97902,
        104.836207
      ],
      [
        18.979226,
        104.836253
      ],
      [
        18.979353,
        104.836301
      ],
      [
        18.979743,
        104.836529
      ],
      [
        18.979903,
        104.836677
      ],
      [
        18.979964,
        104.836822
      ],
      [
        18.979984,
        104.837004
      ],
      [
        18.979956,
        104.837361
      ],
      [
        18.979875,
        104.837948
      ],
      [
        18.979847,
        104.838131
      ],
      [
        18.979804,
        104.838333
      ],
      [
        18.979675,
        104.838686
      ],
      [
        18.979606,
        104.838946
      ],
      [
        18.979606,
        104.839171
      ],
      [
        18.97968,
        104.839402
      ],
      [
        18.979766,
        104.83952
      ],
      [
        18.980035,
        104.839748
      ],
      [
        18.980268,
        104.839917
      ],
      [
        18.980702,
        104.840188
      ],
      [
        18.981836,
        104.840928
      ],
      [
        18.982198,
        104.84121
      ],
      [
        18.982371,
        104.841322
      ],
      [
        18.982716,
        104.841491
      ],
      [
        18.983098,
        104.841692
      ],
      [
        18.983201,
        104.841752
      ],
      [
        18.983312,
        104.84176
      ],
      [
        18.983482,
        104.841743
      ],
      [
        18.983749,
        104.841691
      ],
      [
        18.983922,
        104.841691
      ],
      [
        18.984123,
        104.841717
      ],
      [
        18.984288,
        104.841792
      ],
      [
        18.984625,
        104.841993
      ],
      [
        18.984798,
        104.842047
      ],
      [
        18.984988,
        104.842068
      ],
      [
        18.985181,
        104.84203
      ],
      [
        18.985328,
        104.841941
      ],
      [
        18.985416,
        104.841835
      ],
      [
        18.98547,
        104.841703
      ],
      [
        18.985521,
        104.841548
      ],
      [
        18.985549,
        104.841401
      ],
      [
        18.985531,
        104.841266
      ],
      [
        18.985456,
        104.841
      ],
      [
        18.985459,
        104.840852
      ],
      [
        18.985477,
        104.840728
      ],
      [
        18.985545,
        104.840578
      ],
      [
        18.985678,
        104.840343
      ],
      [
        18.985761,
        104.840192
      ],
      [
        18.985822,
        104.840044
      ],
      [
        18.985939,
        104.839697
      ],
      [
        18.986045,
        104.839461
      ],
      [
        18.986111,
        104.839354
      ],
      [
        18.986223,
        104.839241
      ],
      [
        18.986319,
        104.839198
      ],
      [
        18.986482,
        104.839171
      ],
      [
        18.986583,
        104.839182
      ],
      [
        18.986669,
        104.839236
      ],
      [
        18.9867,
        104.839305
      ],
      [
        18.9867,
        104.839343
      ],
      [
        18.986669,
        104.839439
      ],
      [
        18.986502,
        104.839681
      ],
      [
        18.986441,
        104.839831
      ],
      [
        18.986421,
        104.84003
      ],
      [
        18.986456,
        104.840158
      ],
      [
        18.986502,
        104.840233
      ],
      [
        18.986618,
        104.840341
      ],
      [
        18.986791,
        104.840416
      ],
      [
        18.987192,
        104.840502
      ],
      [
        18.987283,
        104.840571
      ],
      [
        18.987334,
        104.840663
      ],
      [
        18.987344,
        104.840738
      ],
      [
        18.987323,
        104.840802
      ],
      [
        18.987263,
        104.840877
      ],
      [
        18.987086,
        104.841027
      ],
      [
        18.987043,
        104.841101
      ],
      [
        18.987021,
        104.841212
      ],
      [
        18.987026,
        104.841359
      ],
      [
        18.987131,
        104.841719
      ],
      [
        18.987192,
        104.841875
      ],
      [
        18.987263,
        104.841977
      ],
      [
        18.987364,
        104.842063
      ],
      [
        18.987481,
        104.842132
      ],
      [
        18.987684,
        104.842208
      ],
      [
        18.988105,
        104.842326
      ],
      [
        18.988426,
        104.842485
      ],
      [
        18.988533,
        104.842531
      ],
      [
        18.988649,
        104.842548
      ],
      [
        18.988745,
        104.842545
      ],
      [
        18.988835,
        104.842533
      ],
      [
        18.989006,
        104.842485
      ],
      [
        18.989134,
        104.842441
      ],
      [
        18.98928,
        104.84238
      ],
      [
        18.989352,
        104.842332
      ],
      [
        18.989447,
        104.842224
      ],
      [
        18.989513,
        104.842122
      ],
      [
        18.989613,
        104.841945
      ],
      [
        18.989702,
        104.841801
      ],
      [
        18.99001,
        104.841393
      ],
      [
        18.990331,
        104.841009
      ],
      [
        18.990505,
        104.840826
      ],
      [
        18.990657,
        104.840679
      ],
      [
        18.990982,
        104.840374
      ],
      [
        18.991124,
        104.840223
      ],
      [
        18.991153,
        104.840186
      ],
      [
        18.991183,
        104.840142
      ],
      [
        18.991217,
        104.840085
      ],
      [
        18.991327,
        104.839886
      ],
      [
        18.991471,
        104.839537
      ],
      [
        18.991491,
        104.83948
      ],
      [
        18.991501,
        104.839439
      ],
      [
        18.991517,
        104.839354
      ],
      [
        18.991518,
        104.83931
      ],
      [
        18.991514,
        104.839244
      ],
      [
        18.991497,
        104.839114
      ],
      [
        18.991485,
        104.839055
      ],
      [
        18.991462,
        104.838987
      ],
      [
        18.991418,
        104.838912
      ],
      [
        18.991382,
        104.83887
      ],
      [
        18.991322,
        104.838833
      ],
      [
        18.99129,
        104.838822
      ],
      [
        18.991257,
        104.838816
      ],
      [
        18.991211,
        104.838816
      ],
      [
        18.99098,
        104.83885
      ],
      [
        18.99077,
        104.838857
      ],
      [
        18.990648,
        104.838845
      ],
      [
        18.990502,
        104.838824
      ],
      [
        18.990364,
        104.838793
      ],
      [
        18.99024,
        104.838754
      ],
      [
        18.990181,
        104.838707
      ],
      [
        18.990148,
        104.838647
      ],
      [
        18.990155,
        104.838585
      ],
      [
        18.990176,
        104.838534
      ],
      [
        18.990252,
        104.83851
      ],
      [
        18.990368,
        104.83851
      ],
      [
        18.99062,
        104.838553
      ],
      [
        18.990716,
        104.838566
      ],
      [
        18.990772,
        104.838566
      ],
      [
        18.990855,
        104.838554
      ],
      [
        18.990979,
        104.838529
      ],
      [
        18.991253,
        104.838431
      ],
      [
        18.991391,
        104.838397
      ],
      [
        18.991458,
        104.838399
      ],
      [
        18.991534,
        104.838408
      ],
      [
        18.99166,
        104.838405
      ],
      [
        18.991755,
        104.838391
      ],
      [
        18.99182,
        104.838377
      ],
      [
        18.991898,
        104.83833
      ],
      [
        18.991955,
        104.838287
      ],
      [
        18.992035,
        104.838184
      ],
      [
        18.992157,
        104.837999
      ],
      [
        18.992265,
        104.837716
      ],
      [
        18.992283,
        104.837677
      ],
      [
        18.992303,
        104.837645
      ],
      [
        18.992324,
        104.83762
      ],
      [
        18.99235,
        104.837596
      ],
      [
        18.99238,
        104.837579
      ],
      [
        18.99243,
        104.837557
      ],
      [
        18.992648,
        104.837481
      ],
      [
        18.992745,
        104.837463
      ],
      [
        18.992829,
        104.837452
      ],
      [
        18.992926,
        104.837448
      ],
      [
        18.993003,
        104.837451
      ],
      [
        18.993331,
        104.837496
      ],
      [
        18.993633,
        104.837538
      ],
      [
        18.993754,
        104.837535
      ],
      [
        18.993855,
        104.837528
      ],
      [
        18.994134,
        104.837487
      ],
      [
        18.994838,
        104.837304
      ],
      [
        18.995417,
        104.83716
      ],
      [
        18.995515,
        104.83713
      ],
      [
        18.99561,
        104.83709
      ],
      [
        18.995655,
        104.837066
      ],
      [
        18.995725,
        104.837023
      ],
      [
        18.995773,
        104.836988
      ],
      [
        18.995842,
        104.83693
      ],
      [
        18.995928,
        104.836839
      ],
      [
        18.995961,
        104.836798
      ],
      [
        18.996001,
        104.836706
      ],
      [
        18.996198,
        104.836252
      ],
      [
        18.996273,
        104.836063
      ],
      [
        18.996317,
        104.835978
      ],
      [
        18.996373,
        104.835902
      ],
      [
        18.996439,
        104.835843
      ],
      [
        18.996517,
        104.835785
      ],
      [
        18.996582,
        104.835742
      ],
      [
        18.996662,
        104.835703
      ],
      [
        18.996824,
        104.835648
      ],
      [
        18.997273,
        104.835566
      ],
      [
        18.997659,
        104.835486
      ],
      [
        18.998411,
        104.835362
      ],
      [
        18.998615,
        104.835322
      ],
      [
        18.999178,
        104.835231
      ],
      [
        18.999345,
        104.835207
      ],
      [
        18.999519,
        104.835192
      ],
      [
        18.99969,
        104.835184
      ],
      [
        18.999828,
        104.835191
      ],
      [
        18.999997,
        104.835212
      ],
      [
        19.000356,
        104.83527
      ],
      [
        19.00075,
        104.835314
      ],
      [
        19.000886,
        104.835333
      ],
      [
        19.000992,
        104.835358
      ],
      [
        19.001068,
        104.835385
      ],
      [
        19.001534,
        104.835577
      ],
      [
        19.001972,
        104.835767
      ],
      [
        19.002146,
        104.835847
      ],
      [
        19.002259,
        104.835884
      ],
      [
        19.002326,
        104.835892
      ],
      [
        19.002386,
        104.835898
      ],
      [
        19.002473,
        104.835886
      ],
      [
        19.002587,
        104.835864
      ],
      [
        19.002889,
        104.835766
      ],
      [
        19.003039,
        104.835735
      ],
      [
        19.003124,
        104.835723
      ],
      [
        19.003325,
        104.835718
      ],
      [
        19.004022,
        104.835758
      ],
      [
        19.004304,
        104.835762
      ],
      [
        19.004545,
        104.835774
      ],
      [
        19.004971,
        104.8358
      ],
      [
        19.005054,
        104.83581
      ],
      [
        19.005099,
        104.835824
      ],
      [
        19.005131,
        104.835841
      ],
      [
        19.00522,
        104.835935
      ],
      [
        19.005337,
        104.836079
      ],
      [
        19.005529,
        104.83635
      ],
      [
        19.005763,
        104.836669
      ],
      [
        19.005786,
        104.83671
      ],
      [
        19.005797,
        104.836744
      ],
      [
        19.005803,
        104.836784
      ],
      [
        19.005804,
        104.836815
      ],
      [
        19.005797,
        104.836888
      ],
      [
        19.005738,
        104.837131
      ],
      [
        19.005711,
        104.837215
      ],
      [
        19.005681,
        104.837293
      ],
      [
        19.005576,
        104.837522
      ],
      [
        19.005435,
        104.837799
      ],
      [
        19.005404,
        104.837878
      ],
      [
        19.005387,
        104.837936
      ],
      [
        19.00538,
        104.837978
      ],
      [
        19.005374,
        104.838086
      ],
      [
        19.005382,
        104.838305
      ],
      [
        19.005386,
        104.838725
      ],
      [
        19.005391,
        104.83882
      ],
      [
        19.005398,
        104.8389
      ],
      [
        19.005409,
        104.83896
      ],
      [
        19.005422,
        104.839014
      ],
      [
        19.005439,
        104.839065
      ],
      [
        19.005466,
        104.839131
      ],
      [
        19.005492,
        104.839182
      ],
      [
        19.005533,
        104.839245
      ],
      [
        19.005985,
        104.839845
      ],
      [
        19.006116,
        104.840046
      ],
      [
        19.006222,
        104.840221
      ],
      [
        19.00626,
        104.840294
      ],
      [
        19.006293,
        104.840367
      ],
      [
        19.006311,
        104.84042
      ],
      [
        19.006462,
        104.84095
      ],
      [
        19.006551,
        104.841212
      ],
      [
        19.006612,
        104.841326
      ],
      [
        19.006679,
        104.841419
      ],
      [
        19.006905,
        104.841664
      ],
      [
        19.007123,
        104.841884
      ],
      [
        19.007211,
        104.841969
      ],
      [
        19.007305,
        104.842089
      ],
      [
        19.007334,
        104.842137
      ],
      [
        19.007356,
        104.842182
      ],
      [
        19.007374,
        104.842227
      ],
      [
        19.007408,
        104.842348
      ],
      [
        19.007488,
        104.84271
      ],
      [
        19.007625,
        104.843479
      ],
      [
        19.00775,
        104.844227
      ],
      [
        19.007864,
        104.844919
      ],
      [
        19.007989,
        104.845672
      ],
      [
        19.008122,
        104.846408
      ],
      [
        19.008138,
        104.846458
      ],
      [
        19.008182,
        104.846576
      ],
      [
        19.008288,
        104.84683
      ],
      [
        19.008382,
        104.847035
      ],
      [
        19.008744,
        104.847628
      ],
      [
        19.008761,
        104.847662
      ],
      [
        19.008917,
        104.84799
      ],
      [
        19.009066,
        104.848226
      ],
      [
        19.009123,
        104.848324
      ],
      [
        19.009238,
        104.848433
      ],
      [
        19.009342,
        104.848524
      ],
      [
        19.009632,
        104.848779
      ],
      [
        19.009875,
        104.848977
      ],
      [
        19.010384,
        104.849324
      ],
      [
        19.010524,
        104.849402
      ],
      [
        19.010956,
        104.849663
      ],
      [
        19.011022,
        104.849693
      ],
      [
        19.011128,
        104.849731
      ],
      [
        19.01183,
        104.84976
      ],
      [
        19.012332,
        104.849778
      ],
      [
        19.012422,
        104.849803
      ],
      [
        19.012784,
        104.850012
      ],
      [
        19.012835,
        104.850043
      ],
      [
        19.013132,
        104.850201
      ],
      [
        19.013961,
        104.850718
      ],
      [
        19.014818,
        104.851194
      ],
      [
        19.015103,
        104.851361
      ],
      [
        19.015232,
        104.851475
      ],
      [
        19.015448,
        104.85171
      ],
      [
        19.015818,
        104.852158
      ],
      [
        19.016106,
        104.852549
      ],
      [
        19.016255,
        104.852793
      ],
      [
        19.016412,
        104.853061
      ],
      [
        19.016685,
        104.853661
      ],
      [
        19.016781,
        104.853808
      ],
      [
        19.017396,
        104.854662
      ],
      [
        19.017925,
        104.85543
      ],
      [
        19.018348,
        104.856119
      ],
      [
        19.018523,
        104.856367
      ],
      [
        19.018659,
        104.856549
      ],
      [
        19.019006,
        104.856927
      ],
      [
        19.019207,
        104.857099
      ],
      [
        19.019975,
        104.857733
      ],
      [
        19.02043,
        104.85809
      ],
      [
        19.020916,
        104.858479
      ],
      [
        19.021231,
        104.858717
      ],
      [
        19.021467,
        104.858915
      ],
      [
        19.02156,
        104.859007
      ],
      [
        19.021725,
        104.859222
      ],
      [
        19.021845,
        104.859408
      ],
      [
        19.021998,
        104.859698
      ],
      [
        19.022126,
        104.859958
      ],
      [
        19.02222,
        104.860131
      ],
      [
        19.022361,
        104.860523
      ],
      [
        19.022424,
        104.860688
      ],
      [
        19.022486,
        104.860827
      ],
      [
        19.022565,
        104.860961
      ],
      [
        19.022677,
        104.861096
      ],
      [
        19.022774,
        104.861186
      ],
      [
        19.022928,
        104.861257
      ],
      [
        19.023017,
        104.861286
      ],
      [
        19.024424,
        104.861486
      ],
      [
        19.024969,
        104.861616
      ],
      [
        19.025832,
        104.861777
      ],
      [
        19.026156,
        104.861852
      ],
      [
        19.02626,
        104.861892
      ],
      [
        19.027445,
        104.86254
      ],
      [
        19.028011,
        104.862856
      ],
      [
        19.028345,
        104.863047
      ],
      [
        19.028539,
        104.863137
      ],
      [
        19.028747,
        104.863217
      ],
      [
        19.028991,
        104.863274
      ],
      [
        19.029104,
        104.863279
      ],
      [
        19.029442,
        104.863243
      ],
      [
        19.029844,
        104.863131
      ],
      [
        19.030081,
        104.863022
      ],
      [
        19.030601,
        104.862783
      ],
      [
        19.031074,
        104.86264
      ],
      [
        19.031128,
        104.86263
      ],
      [
        19.031238,
        104.862623
      ],
      [
        19.0313,
        104.862626
      ],
      [
        19.031373,
        104.862635
      ],
      [
        19.031657,
        104.862681
      ],
      [
        19.034105,
        104.86292
      ],
      [
        19.034508,
        104.862984
      ],
      [
        19.034847,
        104.863059
      ],
      [
        19.035056,
        104.863083
      ],
      [
        19.035449,
        104.863123
      ],
      [
        19.035852,
        104.863145
      ],
      [
        19.036094,
        104.863171
      ],
      [
        19.036298,
        104.863198
      ],
      [
        19.036443,
        104.863228
      ],
      [
        19.036567,
        104.863279
      ],
      [
        19.036704,
        104.863346
      ],
      [
        19.037115,
        104.863612
      ],
      [
        19.037492,
        104.863896
      ],
      [
        19.037987,
        104.864236
      ],
      [
        19.038388,
        104.864525
      ],
      [
        19.038758,
        104.864762
      ],
      [
        19.039084,
        104.86495
      ],
      [
        19.039465,
        104.865165
      ],
      [
        19.039719,
        104.865299
      ],
      [
        19.039822,
        104.865347
      ],
      [
        19.040023,
        104.865441
      ],
      [
        19.040317,
        104.865589
      ],
      [
        19.040479,
        104.865681
      ],
      [
        19.040682,
        104.865838
      ],
      [
        19.041458,
        104.86657
      ],
      [
        19.041823,
        104.866908
      ],
      [
        19.042189,
        104.867216
      ],
      [
        19.042442,
        104.86744
      ],
      [
        19.042748,
        104.86771
      ],
      [
        19.043235,
        104.868144
      ],
      [
        19.043519,
        104.868413
      ],
      [
        19.04377,
        104.868668
      ],
      [
        19.044043,
        104.868963
      ],
      [
        19.044289,
        104.869239
      ],
      [
        19.044524,
        104.86948
      ],
      [
        19.045002,
        104.869979
      ],
      [
        19.045228,
        104.87023
      ],
      [
        19.045621,
        104.869781
      ],
      [
        19.045688,
        104.869711
      ],
      [
        19.045621,
        104.869781
      ],
      [
        19.045228,
        104.87023
      ],
      [
        19.045002,
        104.869979
      ],
      [
        19.044524,
        104.86948
      ],
      [
        19.044289,
        104.869239
      ],
      [
        19.044043,
        104.868963
      ],
      [
        19.04377,
        104.868668
      ],
      [
        19.043519,
        104.868413
      ],
      [
        19.043235,
        104.868144
      ],
      [
        19.042748,
        104.86771
      ],
      [
        19.042189,
        104.867216
      ],
      [
        19.041823,
        104.866908
      ],
      [
        19.041458,
        104.86657
      ],
      [
        19.040682,
        104.865838
      ],
      [
        19.040479,
        104.865681
      ],
      [
        19.040317,
        104.865589
      ],
      [
        19.040023,
        104.865441
      ],
      [
        19.039822,
        104.865347
      ],
      [
        19.039719,
        104.865299
      ],
      [
        19.039465,
        104.865165
      ],
      [
        19.039084,
        104.86495
      ],
      [
        19.038758,
        104.864762
      ],
      [
        19.038388,
        104.864525
      ],
      [
        19.037987,
        104.864236
      ],
      [
        19.037492,
        104.863896
      ],
      [
        19.037115,
        104.863612
      ],
      [
        19.036704,
        104.863346
      ],
      [
        19.036567,
        104.863279
      ],
      [
        19.036443,
        104.863228
      ],
      [
        19.036298,
        104.863198
      ],
      [
        19.036094,
        104.863171
      ],
      [
        19.035852,
        104.863145
      ],
      [
        19.035449,
        104.863123
      ],
      [
        19.035056,
        104.863083
      ],
      [
        19.034847,
        104.863059
      ],
      [
        19.034508,
        104.862984
      ],
      [
        19.034105,
        104.86292
      ],
      [
        19.031657,
        104.862681
      ],
      [
        19.031373,
        104.862635
      ],
      [
        19.0313,
        104.862626
      ],
      [
        19.031238,
        104.862623
      ],
      [
        19.031128,
        104.86263
      ],
      [
        19.031074,
        104.86264
      ],
      [
        19.030601,
        104.862783
      ],
      [
        19.030081,
        104.863022
      ],
      [
        19.029844,
        104.863131
      ],
      [
        19.029442,
        104.863243
      ],
      [
        19.029104,
        104.863279
      ],
      [
        19.028991,
        104.863274
      ],
      [
        19.028747,
        104.863217
      ],
      [
        19.028539,
        104.863137
      ],
      [
        19.028345,
        104.863047
      ],
      [
        19.028011,
        104.862856
      ],
      [
        19.027445,
        104.86254
      ],
      [
        19.02626,
        104.861892
      ],
      [
        19.026156,
        104.861852
      ],
      [
        19.025832,
        104.861777
      ],
      [
        19.024969,
        104.861616
      ],
      [
        19.024424,
        104.861486
      ],
      [
        19.023017,
        104.861286
      ],
      [
        19.022928,
        104.861257
      ],
      [
        19.022774,
        104.861186
      ],
      [
        19.022677,
        104.861096
      ],
      [
        19.022565,
        104.860961
      ],
      [
        19.022486,
        104.860827
      ],
      [
        19.022424,
        104.860688
      ],
      [
        19.022361,
        104.860523
      ],
      [
        19.02222,
        104.860131
      ],
      [
        19.022126,
        104.859958
      ],
      [
        19.021998,
        104.859698
      ],
      [
        19.021845,
        104.859408
      ],
      [
        19.021725,
        104.859222
      ],
      [
        19.02156,
        104.859007
      ],
      [
        19.021467,
        104.858915
      ],
      [
        19.021231,
        104.858717
      ],
      [
        19.021868,
        104.857979
      ],
      [
        19.021876,
        104.857966
      ],
      [
        19.021882,
        104.857942
      ],
      [
        19.021881,
        104.857917
      ],
      [
        19.021871,
        104.857889
      ],
      [
        19.021612,
        104.857523
      ],
      [
        19.021594,
        104.857461
      ],
      [
        19.021589,
        104.857395
      ],
      [
        19.021597,
        104.857336
      ],
      [
        19.021802,
        104.856682
      ],
      [
        19.021819,
        104.856647
      ],
      [
        19.021882,
        104.856567
      ],
      [
        19.021895,
        104.856543
      ],
      [
        19.021907,
        104.856506
      ],
      [
        19.021913,
        104.856467
      ],
      [
        19.021913,
        104.856427
      ],
      [
        19.021893,
        104.85587
      ],
      [
        19.02266,
        104.855605
      ],
      [
        19.023176,
        104.85538
      ],
      [
        19.024089,
        104.854975
      ]
    ]
  },
  "NA-T2-002": {
    "internalRoute": [
      [
        18.754871,
        105.310597
      ],
      [
        18.754824,
        105.310604
      ],
      [
        18.754804,
        105.310613
      ],
      [
        18.754496,
        105.310919
      ],
      [
        18.754579,
        105.31107
      ],
      [
        18.754599,
        105.311089
      ],
      [
        18.754626,
        105.311109
      ],
      [
        18.754669,
        105.31113
      ],
      [
        18.754727,
        105.311149
      ],
      [
        18.75523,
        105.311236
      ],
      [
        18.755265,
        105.311234
      ],
      [
        18.755297,
        105.311225
      ],
      [
        18.755313,
        105.311217
      ],
      [
        18.755537,
        105.311025
      ],
      [
        18.755561,
        105.311002
      ],
      [
        18.755583,
        105.310973
      ],
      [
        18.755602,
        105.310939
      ],
      [
        18.755633,
        105.310864
      ],
      [
        18.755733,
        105.310596
      ],
      [
        18.755758,
        105.310549
      ],
      [
        18.755861,
        105.310392
      ],
      [
        18.756044,
        105.310151
      ],
      [
        18.756163,
        105.310033
      ],
      [
        18.756359,
        105.309864
      ],
      [
        18.756383,
        105.309851
      ],
      [
        18.756408,
        105.309843
      ],
      [
        18.756736,
        105.309765
      ],
      [
        18.75686,
        105.309706
      ],
      [
        18.7572,
        105.309567
      ],
      [
        18.757575,
        105.309357
      ],
      [
        18.757837,
        105.309172
      ],
      [
        18.758007,
        105.308979
      ],
      [
        18.758117,
        105.308818
      ],
      [
        18.758214,
        105.309078
      ],
      [
        18.75831,
        105.309279
      ],
      [
        18.758489,
        105.309575
      ],
      [
        18.758452,
        105.309802
      ],
      [
        18.758571,
        105.310082
      ],
      [
        18.75895,
        105.310972
      ],
      [
        18.758938,
        105.311085
      ],
      [
        18.758907,
        105.311355
      ],
      [
        18.758671,
        105.311664
      ],
      [
        18.758534,
        105.31194
      ],
      [
        18.758503,
        105.312935
      ],
      [
        18.758389,
        105.313118
      ],
      [
        18.758107,
        105.313568
      ],
      [
        18.757904,
        105.313788
      ],
      [
        18.756957,
        105.31411
      ],
      [
        18.756591,
        105.314196
      ],
      [
        18.756304,
        105.314091
      ],
      [
        18.756296,
        105.314062
      ],
      [
        18.756294,
        105.314036
      ],
      [
        18.756299,
        105.314003
      ],
      [
        18.75666,
        105.313151
      ],
      [
        18.75667,
        105.313115
      ],
      [
        18.756675,
        105.313078
      ],
      [
        18.756677,
        105.313056
      ],
      [
        18.756673,
        105.313037
      ],
      [
        18.756664,
        105.313019
      ],
      [
        18.756651,
        105.313005
      ],
      [
        18.75644,
        105.312884
      ],
      [
        18.756651,
        105.313005
      ],
      [
        18.756664,
        105.313019
      ],
      [
        18.756673,
        105.313037
      ],
      [
        18.756677,
        105.313056
      ],
      [
        18.756675,
        105.313078
      ],
      [
        18.75667,
        105.313115
      ],
      [
        18.75666,
        105.313151
      ],
      [
        18.756299,
        105.314003
      ],
      [
        18.756294,
        105.314036
      ],
      [
        18.756296,
        105.314062
      ],
      [
        18.756304,
        105.314091
      ],
      [
        18.756591,
        105.314196
      ],
      [
        18.756957,
        105.31411
      ],
      [
        18.757904,
        105.313788
      ],
      [
        18.757904,
        105.313788
      ],
      [
        18.758107,
        105.313568
      ],
      [
        18.758389,
        105.313118
      ],
      [
        18.758503,
        105.312935
      ],
      [
        18.758534,
        105.31194
      ],
      [
        18.758671,
        105.311664
      ],
      [
        18.758907,
        105.311355
      ],
      [
        18.758938,
        105.311085
      ],
      [
        18.75895,
        105.310972
      ],
      [
        18.758571,
        105.310082
      ],
      [
        18.758452,
        105.309802
      ],
      [
        18.758489,
        105.309575
      ],
      [
        18.758498,
        105.309515
      ],
      [
        18.758648,
        105.309271
      ],
      [
        18.759931,
        105.308591
      ],
      [
        18.760086,
        105.30851
      ],
      [
        18.760387,
        105.308272
      ],
      [
        18.760454,
        105.30822
      ],
      [
        18.760794,
        105.307898
      ],
      [
        18.761668,
        105.306675
      ],
      [
        18.762064,
        105.30623
      ],
      [
        18.762215,
        105.306111
      ],
      [
        18.762272,
        105.306066
      ],
      [
        18.76248,
        105.30602
      ],
      [
        18.762966,
        105.30616
      ],
      [
        18.763453,
        105.306307
      ],
      [
        18.763712,
        105.306281
      ],
      [
        18.764011,
        105.306129
      ],
      [
        18.764162,
        105.306055
      ],
      [
        18.764868,
        105.305674
      ],
      [
        18.765122,
        105.30557
      ],
      [
        18.765731,
        105.305497
      ],
      [
        18.766085,
        105.305414
      ],
      [
        18.766397,
        105.305229
      ],
      [
        18.767131,
        105.304575
      ],
      [
        18.767397,
        105.30439
      ],
      [
        18.767531,
        105.304337
      ],
      [
        18.768703,
        105.304191
      ],
      [
        18.768911,
        105.304183
      ],
      [
        18.769703,
        105.30415
      ],
      [
        18.770302,
        105.304159
      ],
      [
        18.770701,
        105.304167
      ],
      [
        18.770973,
        105.304054
      ],
      [
        18.771138,
        105.303952
      ],
      [
        18.771582,
        105.303628
      ],
      [
        18.771867,
        105.303416
      ],
      [
        18.772426,
        105.303097
      ],
      [
        18.772959,
        105.302944
      ],
      [
        18.773289,
        105.302855
      ],
      [
        18.773614,
        105.302743
      ],
      [
        18.773832,
        105.302646
      ],
      [
        18.774152,
        105.302453
      ],
      [
        18.77435,
        105.302274
      ],
      [
        18.774802,
        105.301863
      ],
      [
        18.775087,
        105.301586
      ],
      [
        18.775508,
        105.301198
      ],
      [
        18.775646,
        105.301123
      ],
      [
        18.775747,
        105.301104
      ],
      [
        18.775841,
        105.301101
      ],
      [
        18.776176,
        105.301198
      ],
      [
        18.777464,
        105.301587
      ],
      [
        18.777657,
        105.301635
      ],
      [
        18.778002,
        105.301665
      ],
      [
        18.778266,
        105.301707
      ],
      [
        18.779673,
        105.301702
      ],
      [
        18.779975,
        105.301769
      ],
      [
        18.780166,
        105.301855
      ],
      [
        18.780392,
        105.302005
      ],
      [
        18.78066,
        105.302194
      ],
      [
        18.781058,
        105.302501
      ],
      [
        18.781702,
        105.302999
      ],
      [
        18.781796,
        105.303075
      ],
      [
        18.782162,
        105.303341
      ],
      [
        18.782883,
        105.303928
      ],
      [
        18.783299,
        105.304073
      ],
      [
        18.783609,
        105.304124
      ],
      [
        18.783898,
        105.304197
      ],
      [
        18.783949,
        105.30421
      ],
      [
        18.784308,
        105.304328
      ],
      [
        18.784658,
        105.304368
      ],
      [
        18.785074,
        105.30445
      ],
      [
        18.785397,
        105.304489
      ],
      [
        18.785803,
        105.304564
      ],
      [
        18.786027,
        105.304613
      ],
      [
        18.786321,
        105.304662
      ],
      [
        18.786455,
        105.30467
      ],
      [
        18.786771,
        105.304652
      ],
      [
        18.787102,
        105.304642
      ],
      [
        18.787962,
        105.304521
      ],
      [
        18.788971,
        105.304212
      ],
      [
        18.78918,
        105.304148
      ],
      [
        18.789894,
        105.303915
      ],
      [
        18.790065,
        105.303818
      ],
      [
        18.790156,
        105.303963
      ],
      [
        18.790183,
        105.305022
      ],
      [
        18.790214,
        105.306514
      ],
      [
        18.790168,
        105.307291
      ],
      [
        18.790137,
        105.307814
      ],
      [
        18.790115,
        105.308501
      ],
      [
        18.790103,
        105.30889
      ],
      [
        18.790096,
        105.309001
      ],
      [
        18.790018,
        105.310258
      ],
      [
        18.79001,
        105.3105
      ],
      [
        18.79001,
        105.310662
      ],
      [
        18.79002,
        105.310843
      ],
      [
        18.790039,
        105.311024
      ],
      [
        18.7901,
        105.311379
      ],
      [
        18.790113,
        105.311456
      ],
      [
        18.790213,
        105.31198
      ],
      [
        18.790236,
        105.312156
      ],
      [
        18.790392,
        105.313196
      ],
      [
        18.79044,
        105.313439
      ],
      [
        18.790474,
        105.313579
      ],
      [
        18.790509,
        105.313696
      ],
      [
        18.790547,
        105.313783
      ],
      [
        18.790594,
        105.313875
      ],
      [
        18.790629,
        105.31393
      ],
      [
        18.79068,
        105.313999
      ],
      [
        18.790978,
        105.314321
      ],
      [
        18.791065,
        105.31442
      ],
      [
        18.791079,
        105.314442
      ],
      [
        18.791129,
        105.31452
      ],
      [
        18.791152,
        105.314599
      ],
      [
        18.791165,
        105.314687
      ],
      [
        18.791165,
        105.314821
      ],
      [
        18.791137,
        105.31518
      ],
      [
        18.791132,
        105.315298
      ],
      [
        18.791091,
        105.315659
      ],
      [
        18.791075,
        105.315837
      ],
      [
        18.791019,
        105.31629
      ],
      [
        18.790968,
        105.316666
      ],
      [
        18.790958,
        105.3168
      ],
      [
        18.790954,
        105.316925
      ],
      [
        18.790953,
        105.317024
      ],
      [
        18.790958,
        105.31709
      ],
      [
        18.790964,
        105.317157
      ],
      [
        18.79099,
        105.317329
      ],
      [
        18.791056,
        105.317696
      ],
      [
        18.79113,
        105.317956
      ],
      [
        18.791274,
        105.318742
      ],
      [
        18.791285,
        105.318804
      ],
      [
        18.791291,
        105.319475
      ],
      [
        18.791291,
        105.319508
      ],
      [
        18.791273,
        105.321503
      ],
      [
        18.791231,
        105.321699
      ],
      [
        18.791147,
        105.321905
      ],
      [
        18.791036,
        105.322096
      ],
      [
        18.79093,
        105.32224
      ],
      [
        18.788387,
        105.325495
      ],
      [
        18.788122,
        105.325845
      ],
      [
        18.787858,
        105.326211
      ],
      [
        18.787612,
        105.326607
      ],
      [
        18.787398,
        105.327039
      ],
      [
        18.787292,
        105.327248
      ],
      [
        18.785911,
        105.329967
      ],
      [
        18.785146,
        105.331348
      ],
      [
        18.78495,
        105.331646
      ],
      [
        18.784856,
        105.33179
      ],
      [
        18.784289,
        105.332525
      ],
      [
        18.784104,
        105.332737
      ],
      [
        18.784062,
        105.332589
      ],
      [
        18.783969,
        105.332496
      ],
      [
        18.783828,
        105.332393
      ],
      [
        18.783626,
        105.332308
      ],
      [
        18.783448,
        105.332252
      ],
      [
        18.782889,
        105.332157
      ],
      [
        18.782566,
        105.33207
      ],
      [
        18.782531,
        105.332052
      ],
      [
        18.782495,
        105.331962
      ],
      [
        18.782438,
        105.331276
      ],
      [
        18.782329,
        105.330727
      ],
      [
        18.782285,
        105.330503
      ],
      [
        18.782253,
        105.330235
      ],
      [
        18.782281,
        105.330085
      ],
      [
        18.782275,
        105.330048
      ],
      [
        18.782276,
        105.329973
      ],
      [
        18.782343,
        105.329801
      ],
      [
        18.782364,
        105.329724
      ],
      [
        18.782366,
        105.329669
      ],
      [
        18.782355,
        105.329617
      ],
      [
        18.782329,
        105.329576
      ],
      [
        18.782288,
        105.329542
      ],
      [
        18.782232,
        105.329504
      ],
      [
        18.782131,
        105.329445
      ],
      [
        18.781984,
        105.329352
      ],
      [
        18.781882,
        105.32929
      ],
      [
        18.781792,
        105.329218
      ],
      [
        18.781742,
        105.329169
      ],
      [
        18.781701,
        105.329116
      ],
      [
        18.781665,
        105.329049
      ],
      [
        18.781599,
        105.328903
      ],
      [
        18.781566,
        105.328839
      ],
      [
        18.781511,
        105.328766
      ],
      [
        18.781458,
        105.328717
      ],
      [
        18.781359,
        105.328661
      ],
      [
        18.78109,
        105.328524
      ],
      [
        18.780942,
        105.328444
      ],
      [
        18.780498,
        105.328108
      ],
      [
        18.780205,
        105.327988
      ],
      [
        18.780168,
        105.327976
      ],
      [
        18.779942,
        105.327879
      ],
      [
        18.779518,
        105.327703
      ],
      [
        18.779142,
        105.327553
      ],
      [
        18.778803,
        105.327422
      ],
      [
        18.778641,
        105.327345
      ],
      [
        18.777961,
        105.327081
      ],
      [
        18.777595,
        105.326936
      ],
      [
        18.777384,
        105.326815
      ],
      [
        18.776502,
        105.326254
      ],
      [
        18.775498,
        105.325593
      ],
      [
        18.775371,
        105.325499
      ],
      [
        18.774807,
        105.325016
      ],
      [
        18.774289,
        105.324608
      ],
      [
        18.772359,
        105.323423
      ],
      [
        18.771115,
        105.322307
      ],
      [
        18.770536,
        105.321883
      ],
      [
        18.769718,
        105.321363
      ],
      [
        18.768149,
        105.320445
      ],
      [
        18.767143,
        105.319839
      ],
      [
        18.766924,
        105.319732
      ],
      [
        18.766706,
        105.319662
      ],
      [
        18.765939,
        105.319415
      ],
      [
        18.765337,
        105.31926
      ],
      [
        18.765009,
        105.319201
      ],
      [
        18.764339,
        105.319088
      ],
      [
        18.763846,
        105.319013
      ],
      [
        18.763029,
        105.318906
      ],
      [
        18.762282,
        105.318836
      ],
      [
        18.761119,
        105.318683
      ]
    ]
  },
  "NA-T2-004": {
    "internalRoute": [
      [
        19.033443,
        104.860316
      ],
      [
        19.033786,
        104.860463
      ],
      [
        19.034084,
        104.860582
      ],
      [
        19.034169,
        104.860644
      ],
      [
        19.034206,
        104.860687
      ],
      [
        19.034288,
        104.860818
      ],
      [
        19.03442,
        104.861047
      ],
      [
        19.034429,
        104.861094
      ],
      [
        19.034418,
        104.861141
      ],
      [
        19.034362,
        104.861258
      ],
      [
        19.034264,
        104.861477
      ],
      [
        19.034246,
        104.861544
      ],
      [
        19.034228,
        104.861641
      ],
      [
        19.034206,
        104.861778
      ],
      [
        19.034196,
        104.861898
      ],
      [
        19.034192,
        104.862012
      ],
      [
        19.034184,
        104.862138
      ],
      [
        19.034166,
        104.862284
      ],
      [
        19.034121,
        104.862576
      ],
      [
        19.034113,
        104.862667
      ],
      [
        19.034105,
        104.86292
      ],
      [
        19.034508,
        104.862984
      ],
      [
        19.034847,
        104.863059
      ],
      [
        19.035056,
        104.863083
      ],
      [
        19.035449,
        104.863123
      ],
      [
        19.035769,
        104.86314
      ],
      [
        19.035852,
        104.863145
      ],
      [
        19.036094,
        104.863171
      ],
      [
        19.036298,
        104.863198
      ],
      [
        19.036443,
        104.863228
      ],
      [
        19.036567,
        104.863279
      ],
      [
        19.036704,
        104.863346
      ],
      [
        19.037115,
        104.863612
      ],
      [
        19.037492,
        104.863896
      ],
      [
        19.037987,
        104.864236
      ],
      [
        19.038388,
        104.864525
      ],
      [
        19.038758,
        104.864762
      ],
      [
        19.039084,
        104.86495
      ],
      [
        19.038955,
        104.865105
      ],
      [
        19.038859,
        104.865237
      ],
      [
        19.038659,
        104.865468
      ],
      [
        19.038527,
        104.865612
      ],
      [
        19.038478,
        104.865665
      ]
    ]
  },
  "NA-T2-005": {
    "internalRoute": [
      [
        19.178936,
        104.61493
      ],
      [
        19.179015,
        104.614864
      ],
      [
        19.179202,
        104.614684
      ],
      [
        19.179382,
        104.614478
      ],
      [
        19.179505,
        104.614347
      ],
      [
        19.179633,
        104.614236
      ],
      [
        19.179769,
        104.614145
      ],
      [
        19.17993,
        104.614045
      ],
      [
        19.18009,
        104.613951
      ],
      [
        19.180264,
        104.613841
      ],
      [
        19.180429,
        104.613748
      ],
      [
        19.180478,
        104.613789
      ],
      [
        19.180533,
        104.613843
      ],
      [
        19.180569,
        104.613894
      ],
      [
        19.180569,
        104.613894
      ],
      [
        19.180533,
        104.613843
      ],
      [
        19.180478,
        104.613789
      ],
      [
        19.180429,
        104.613748
      ],
      [
        19.180445,
        104.613738
      ],
      [
        19.180558,
        104.613675
      ],
      [
        19.180916,
        104.613468
      ],
      [
        19.181222,
        104.613274
      ],
      [
        19.18149,
        104.613068
      ],
      [
        19.181584,
        104.61298
      ],
      [
        19.181688,
        104.612857
      ],
      [
        19.181814,
        104.612705
      ],
      [
        19.181929,
        104.612547
      ],
      [
        19.182096,
        104.612303
      ],
      [
        19.182214,
        104.612105
      ],
      [
        19.182256,
        104.612002
      ],
      [
        19.182271,
        104.611932
      ],
      [
        19.182273,
        104.611886
      ],
      [
        19.182272,
        104.611769
      ],
      [
        19.18225,
        104.611594
      ],
      [
        19.182216,
        104.611374
      ],
      [
        19.182117,
        104.61065
      ],
      [
        19.182097,
        104.610447
      ],
      [
        19.182104,
        104.610191
      ],
      [
        19.182133,
        104.609991
      ],
      [
        19.182142,
        104.609949
      ],
      [
        19.182223,
        104.609573
      ],
      [
        19.182307,
        104.609207
      ],
      [
        19.182332,
        104.609014
      ],
      [
        19.182327,
        104.608812
      ],
      [
        19.182302,
        104.608642
      ],
      [
        19.182277,
        104.608456
      ],
      [
        19.182228,
        104.608041
      ],
      [
        19.182212,
        104.607879
      ],
      [
        19.182177,
        104.607744
      ],
      [
        19.182121,
        104.607616
      ],
      [
        19.182069,
        104.60752
      ],
      [
        19.182029,
        104.60746
      ],
      [
        19.181985,
        104.607394
      ],
      [
        19.181788,
        104.60714
      ],
      [
        19.181725,
        104.607058
      ],
      [
        19.18156,
        104.606865
      ],
      [
        19.181367,
        104.606623
      ],
      [
        19.181255,
        104.606462
      ],
      [
        19.181178,
        104.606323
      ],
      [
        19.181157,
        104.606231
      ],
      [
        19.181146,
        104.606117
      ],
      [
        19.18116,
        104.605972
      ],
      [
        19.181206,
        104.605672
      ],
      [
        19.181219,
        104.605532
      ],
      [
        19.181222,
        104.605377
      ],
      [
        19.181208,
        104.605279
      ],
      [
        19.181183,
        104.605195
      ],
      [
        19.181099,
        104.605002
      ],
      [
        19.180966,
        104.604716
      ],
      [
        19.180802,
        104.604381
      ],
      [
        19.180681,
        104.604122
      ],
      [
        19.180608,
        104.603929
      ],
      [
        19.180576,
        104.603791
      ],
      [
        19.180531,
        104.603523
      ],
      [
        19.180455,
        104.602844
      ],
      [
        19.180399,
        104.602253
      ],
      [
        19.180393,
        104.601989
      ],
      [
        19.180654,
        104.602006
      ],
      [
        19.180868,
        104.602045
      ],
      [
        19.181097,
        104.602107
      ],
      [
        19.181326,
        104.602202
      ],
      [
        19.181509,
        104.602313
      ],
      [
        19.181612,
        104.602433
      ],
      [
        19.181783,
        104.602582
      ],
      [
        19.181939,
        104.602662
      ],
      [
        19.182362,
        104.602804
      ],
      [
        19.182675,
        104.602882
      ],
      [
        19.18278,
        104.602909
      ],
      [
        19.182986,
        104.60293
      ],
      [
        19.183163,
        104.602964
      ],
      [
        19.183288,
        104.602989
      ],
      [
        19.18341,
        104.603032
      ],
      [
        19.18358,
        104.603142
      ],
      [
        19.183708,
        104.603264
      ],
      [
        19.183792,
        104.603377
      ],
      [
        19.183825,
        104.603453
      ],
      [
        19.183846,
        104.603569
      ],
      [
        19.183843,
        104.603802
      ],
      [
        19.183863,
        104.603968
      ],
      [
        19.183946,
        104.604212
      ],
      [
        19.184018,
        104.604385
      ],
      [
        19.184129,
        104.604545
      ],
      [
        19.184362,
        104.604746
      ],
      [
        19.184505,
        104.604866
      ],
      [
        19.184972,
        104.605419
      ],
      [
        19.185328,
        104.605772
      ],
      [
        19.185587,
        104.605909
      ],
      [
        19.185648,
        104.605959
      ],
      [
        19.185739,
        104.606101
      ],
      [
        19.18592,
        104.606314
      ],
      [
        19.185979,
        104.606392
      ],
      [
        19.186005,
        104.606449
      ],
      [
        19.186066,
        104.606671
      ],
      [
        19.186105,
        104.606899
      ],
      [
        19.186284,
        104.607556
      ],
      [
        19.186365,
        104.608252
      ],
      [
        19.18638,
        104.608642
      ],
      [
        19.186381,
        104.609169
      ],
      [
        19.186413,
        104.609511
      ],
      [
        19.18646,
        104.609602
      ],
      [
        19.186519,
        104.60968
      ],
      [
        19.186569,
        104.609743
      ],
      [
        19.18665,
        104.609816
      ],
      [
        19.186732,
        104.609845
      ],
      [
        19.186847,
        104.609871
      ],
      [
        19.187068,
        104.609884
      ],
      [
        19.187458,
        104.60985
      ],
      [
        19.187533,
        104.609836
      ],
      [
        19.187568,
        104.609816
      ],
      [
        19.187599,
        104.609778
      ],
      [
        19.187607,
        104.609716
      ],
      [
        19.187611,
        104.609613
      ],
      [
        19.187585,
        104.608944
      ],
      [
        19.187581,
        104.60874
      ],
      [
        19.187677,
        104.608532
      ],
      [
        19.187744,
        104.608433
      ],
      [
        19.187815,
        104.60835
      ],
      [
        19.187882,
        104.608279
      ],
      [
        19.188172,
        104.608013
      ],
      [
        19.1883,
        104.607917
      ],
      [
        19.188357,
        104.607894
      ],
      [
        19.188427,
        104.607896
      ],
      [
        19.188467,
        104.607907
      ],
      [
        19.188552,
        104.607972
      ],
      [
        19.18886,
        104.608285
      ],
      [
        19.188894,
        104.608301
      ],
      [
        19.188937,
        104.608296
      ],
      [
        19.188978,
        104.608263
      ],
      [
        19.189011,
        104.60822
      ],
      [
        19.189029,
        104.608114
      ],
      [
        19.189016,
        104.608024
      ],
      [
        19.189001,
        104.607943
      ],
      [
        19.188974,
        104.607882
      ],
      [
        19.188816,
        104.607584
      ],
      [
        19.188788,
        104.607503
      ],
      [
        19.188782,
        104.607432
      ],
      [
        19.188788,
        104.607367
      ],
      [
        19.188815,
        104.607288
      ],
      [
        19.189134,
        104.606798
      ],
      [
        19.189234,
        104.606676
      ],
      [
        19.189634,
        104.606302
      ],
      [
        19.189852,
        104.60618
      ],
      [
        19.189944,
        104.606153
      ],
      [
        19.1901,
        104.606118
      ],
      [
        19.1902,
        104.606119
      ],
      [
        19.190327,
        104.606176
      ],
      [
        19.190447,
        104.606317
      ],
      [
        19.190638,
        104.606609
      ],
      [
        19.190836,
        104.607038
      ],
      [
        19.190984,
        104.607569
      ],
      [
        19.191235,
        104.608195
      ],
      [
        19.191307,
        104.608336
      ],
      [
        19.19134,
        104.608366
      ],
      [
        19.191394,
        104.608403
      ],
      [
        19.191443,
        104.608426
      ],
      [
        19.191497,
        104.608442
      ],
      [
        19.191585,
        104.608427
      ],
      [
        19.19194,
        104.608326
      ],
      [
        19.192332,
        104.608242
      ],
      [
        19.192417,
        104.608233
      ],
      [
        19.192488,
        104.608234
      ],
      [
        19.192557,
        104.608248
      ],
      [
        19.192635,
        104.608284
      ],
      [
        19.192856,
        104.608504
      ],
      [
        19.193164,
        104.608689
      ],
      [
        19.193202,
        104.608729
      ],
      [
        19.193259,
        104.608807
      ],
      [
        19.193335,
        104.608938
      ],
      [
        19.193413,
        104.609003
      ],
      [
        19.193468,
        104.609035
      ],
      [
        19.19379,
        104.609099
      ],
      [
        19.194258,
        104.609211
      ],
      [
        19.194367,
        104.6092
      ],
      [
        19.194414,
        104.609174
      ],
      [
        19.194542,
        104.609003
      ],
      [
        19.194572,
        104.608973
      ],
      [
        19.194595,
        104.608959
      ],
      [
        19.194631,
        104.608952
      ],
      [
        19.194693,
        104.608964
      ],
      [
        19.194771,
        104.609028
      ],
      [
        19.194936,
        104.609217
      ],
      [
        19.195345,
        104.60948
      ],
      [
        19.195844,
        104.609766
      ],
      [
        19.195931,
        104.609789
      ],
      [
        19.196016,
        104.609778
      ],
      [
        19.196062,
        104.609762
      ],
      [
        19.196086,
        104.609743
      ],
      [
        19.196112,
        104.609702
      ],
      [
        19.196152,
        104.609545
      ],
      [
        19.196191,
        104.609362
      ],
      [
        19.196213,
        104.609309
      ],
      [
        19.196247,
        104.609275
      ],
      [
        19.196277,
        104.609251
      ],
      [
        19.196316,
        104.609242
      ],
      [
        19.196348,
        104.609244
      ],
      [
        19.196377,
        104.609267
      ],
      [
        19.196404,
        104.609333
      ],
      [
        19.19641,
        104.609457
      ],
      [
        19.196424,
        104.609547
      ],
      [
        19.196459,
        104.609685
      ],
      [
        19.196513,
        104.609845
      ],
      [
        19.196704,
        104.610187
      ],
      [
        19.196846,
        104.610364
      ],
      [
        19.197019,
        104.610533
      ],
      [
        19.197083,
        104.610575
      ],
      [
        19.197174,
        104.61062
      ],
      [
        19.197383,
        104.610698
      ],
      [
        19.19757,
        104.610713
      ],
      [
        19.197642,
        104.610703
      ],
      [
        19.197768,
        104.610675
      ],
      [
        19.197944,
        104.610671
      ],
      [
        19.19813,
        104.610678
      ],
      [
        19.198507,
        104.610737
      ],
      [
        19.198564,
        104.610756
      ],
      [
        19.19862,
        104.610795
      ],
      [
        19.198754,
        104.610941
      ],
      [
        19.198849,
        104.611036
      ],
      [
        19.1989,
        104.611076
      ],
      [
        19.198932,
        104.611122
      ],
      [
        19.198943,
        104.61117
      ],
      [
        19.198955,
        104.611252
      ],
      [
        19.198953,
        104.611527
      ],
      [
        19.198937,
        104.611609
      ],
      [
        19.198903,
        104.611693
      ],
      [
        19.198716,
        104.612065
      ],
      [
        19.198606,
        104.612264
      ],
      [
        19.198491,
        104.612408
      ],
      [
        19.198334,
        104.612616
      ],
      [
        19.198301,
        104.6127
      ],
      [
        19.198286,
        104.612821
      ],
      [
        19.198287,
        104.612893
      ],
      [
        19.198323,
        104.612975
      ],
      [
        19.198361,
        104.61305
      ],
      [
        19.198632,
        104.613391
      ],
      [
        19.19879,
        104.613614
      ],
      [
        19.198911,
        104.613825
      ],
      [
        19.198991,
        104.613997
      ],
      [
        19.199036,
        104.614084
      ],
      [
        19.199052,
        104.614169
      ],
      [
        19.199061,
        104.614279
      ],
      [
        19.199096,
        104.614429
      ],
      [
        19.199148,
        104.614568
      ],
      [
        19.199183,
        104.614642
      ],
      [
        19.199215,
        104.61474
      ],
      [
        19.199236,
        104.614845
      ],
      [
        19.199245,
        104.61492
      ],
      [
        19.199248,
        104.615035
      ],
      [
        19.199248,
        104.615197
      ],
      [
        19.19921,
        104.615487
      ],
      [
        19.199165,
        104.615636
      ],
      [
        19.19912,
        104.615728
      ],
      [
        19.199076,
        104.615802
      ],
      [
        19.199001,
        104.615889
      ],
      [
        19.198708,
        104.616202
      ],
      [
        19.198639,
        104.616302
      ],
      [
        19.198613,
        104.616379
      ],
      [
        19.1986,
        104.616454
      ],
      [
        19.198595,
        104.616553
      ],
      [
        19.1986,
        104.616631
      ],
      [
        19.198678,
        104.616918
      ],
      [
        19.198684,
        104.617039
      ],
      [
        19.198652,
        104.61722
      ],
      [
        19.198487,
        104.617996
      ],
      [
        19.198374,
        104.618456
      ],
      [
        19.198374,
        104.61855
      ],
      [
        19.198383,
        104.618628
      ],
      [
        19.198411,
        104.61868
      ],
      [
        19.198515,
        104.618857
      ],
      [
        19.198659,
        104.619053
      ],
      [
        19.198719,
        104.619142
      ],
      [
        19.198759,
        104.619218
      ],
      [
        19.198794,
        104.619368
      ],
      [
        19.198813,
        104.619514
      ],
      [
        19.198816,
        104.619771
      ],
      [
        19.198803,
        104.619953
      ],
      [
        19.198751,
        104.620154
      ],
      [
        19.198711,
        104.620249
      ],
      [
        19.198549,
        104.620208
      ],
      [
        19.198385,
        104.620158
      ],
      [
        19.198369,
        104.620149
      ],
      [
        19.198349,
        104.620122
      ],
      [
        19.19834,
        104.620104
      ],
      [
        19.198326,
        104.620058
      ],
      [
        19.198313,
        104.620045
      ],
      [
        19.1981,
        104.619964
      ],
      [
        19.198068,
        104.619962
      ],
      [
        19.198019,
        104.619965
      ],
      [
        19.19792,
        104.619984
      ],
      [
        19.1978,
        104.619995
      ],
      [
        19.197765,
        104.620054
      ],
      [
        19.1977,
        104.620194
      ],
      [
        19.197687,
        104.620253
      ],
      [
        19.197667,
        104.620286
      ],
      [
        19.197639,
        104.620317
      ],
      [
        19.197604,
        104.620334
      ],
      [
        19.197501,
        104.620336
      ],
      [
        19.197371,
        104.620328
      ],
      [
        19.197314,
        104.620317
      ],
      [
        19.197295,
        104.620308
      ],
      [
        19.197271,
        104.620304
      ],
      [
        19.197258,
        104.620305
      ],
      [
        19.197228,
        104.620326
      ],
      [
        19.197152,
        104.620428
      ],
      [
        19.197069,
        104.62056
      ],
      [
        19.197009,
        104.620649
      ],
      [
        19.196991,
        104.620671
      ],
      [
        19.196977,
        104.620676
      ],
      [
        19.196895,
        104.620646
      ],
      [
        19.196862,
        104.620642
      ],
      [
        19.196798,
        104.620644
      ],
      [
        19.196756,
        104.620652
      ],
      [
        19.196709,
        104.620668
      ],
      [
        19.196591,
        104.620746
      ],
      [
        19.19653,
        104.620778
      ],
      [
        19.196495,
        104.620811
      ],
      [
        19.196484,
        104.620834
      ],
      [
        19.196484,
        104.620851
      ]
    ]
  },
  "NA-T2-006": {
    "internalRoute": [
      [
        19.409732,
        104.185332
      ],
      [
        19.409833,
        104.185355
      ],
      [
        19.409892,
        104.18539
      ],
      [
        19.409949,
        104.185481
      ],
      [
        19.41006,
        104.185755
      ],
      [
        19.410257,
        104.185975
      ],
      [
        19.410556,
        104.186074
      ],
      [
        19.410794,
        104.186101
      ],
      [
        19.410995,
        104.18604
      ],
      [
        19.411112,
        104.185978
      ],
      [
        19.411259,
        104.185835
      ],
      [
        19.411337,
        104.18582
      ],
      [
        19.411499,
        104.185836
      ],
      [
        19.411639,
        104.185825
      ],
      [
        19.411805,
        104.185758
      ],
      [
        19.411871,
        104.185699
      ],
      [
        19.411939,
        104.18563
      ],
      [
        19.411998,
        104.185516
      ],
      [
        19.412043,
        104.185227
      ],
      [
        19.412114,
        104.185066
      ],
      [
        19.412182,
        104.184937
      ],
      [
        19.412177,
        104.184781
      ],
      [
        19.412099,
        104.18458
      ],
      [
        19.412023,
        104.184371
      ],
      [
        19.412069,
        104.184296
      ],
      [
        19.412352,
        104.184167
      ],
      [
        19.412433,
        104.184076
      ],
      [
        19.412448,
        104.183937
      ],
      [
        19.412519,
        104.183867
      ],
      [
        19.41264,
        104.183894
      ],
      [
        19.412873,
        104.18392
      ],
      [
        19.41306,
        104.183915
      ],
      [
        19.413222,
        104.183861
      ],
      [
        19.413591,
        104.18355
      ],
      [
        19.41389,
        104.18333
      ],
      [
        19.414117,
        104.183157
      ],
      [
        19.414237,
        104.183086
      ],
      [
        19.414396,
        104.183046
      ],
      [
        19.414553,
        104.182933
      ],
      [
        19.414649,
        104.182746
      ],
      [
        19.414669,
        104.182587
      ],
      [
        19.414641,
        104.182413
      ],
      [
        19.414606,
        104.182311
      ],
      [
        19.414636,
        104.182247
      ],
      [
        19.414937,
        104.181995
      ],
      [
        19.415225,
        104.181477
      ],
      [
        19.415271,
        104.181412
      ],
      [
        19.415327,
        104.18138
      ],
      [
        19.415386,
        104.181394
      ],
      [
        19.41547,
        104.181437
      ],
      [
        19.41564,
        104.181394
      ],
      [
        19.415892,
        104.181352
      ],
      [
        19.416133,
        104.181363
      ],
      [
        19.416358,
        104.181405
      ],
      [
        19.416615,
        104.181441
      ],
      [
        19.416726,
        104.181471
      ],
      [
        19.416986,
        104.181676
      ],
      [
        19.417068,
        104.181797
      ],
      [
        19.417114,
        104.181906
      ],
      [
        19.417129,
        104.182042
      ],
      [
        19.41713,
        104.182119
      ],
      [
        19.417169,
        104.182192
      ],
      [
        19.417282,
        104.182435
      ],
      [
        19.417346,
        104.18261
      ],
      [
        19.417442,
        104.18276
      ],
      [
        19.41756,
        104.182893
      ],
      [
        19.417642,
        104.182961
      ],
      [
        19.417701,
        104.182994
      ],
      [
        19.417793,
        104.182992
      ],
      [
        19.41788,
        104.182944
      ],
      [
        19.41801,
        104.182779
      ],
      [
        19.418188,
        104.182581
      ],
      [
        19.418324,
        104.182509
      ],
      [
        19.418391,
        104.182483
      ],
      [
        19.41846,
        104.182496
      ],
      [
        19.418534,
        104.182563
      ],
      [
        19.418616,
        104.182671
      ],
      [
        19.418662,
        104.182739
      ],
      [
        19.41872,
        104.182775
      ],
      [
        19.41885,
        104.18279
      ],
      [
        19.419092,
        104.182762
      ],
      [
        19.419146,
        104.182765
      ],
      [
        19.419205,
        104.182787
      ],
      [
        19.419303,
        104.18287
      ],
      [
        19.419478,
        104.183044
      ],
      [
        19.419585,
        104.183127
      ],
      [
        19.419745,
        104.183244
      ],
      [
        19.419855,
        104.183357
      ],
      [
        19.419921,
        104.183459
      ],
      [
        19.41998,
        104.183814
      ],
      [
        19.420116,
        104.184036
      ],
      [
        19.420258,
        104.1843
      ],
      [
        19.420436,
        104.184776
      ],
      [
        19.420508,
        104.185083
      ],
      [
        19.42065,
        104.185458
      ],
      [
        19.420798,
        104.185788
      ],
      [
        19.420941,
        104.186026
      ],
      [
        19.420982,
        104.186148
      ],
      [
        19.421001,
        104.186303
      ],
      [
        19.42109,
        104.186489
      ],
      [
        19.421193,
        104.18663
      ],
      [
        19.421291,
        104.186812
      ],
      [
        19.421387,
        104.187014
      ],
      [
        19.421494,
        104.187176
      ],
      [
        19.421568,
        104.187209
      ],
      [
        19.421655,
        104.187219
      ],
      [
        19.421853,
        104.18722
      ],
      [
        19.421995,
        104.187212
      ],
      [
        19.422188,
        104.187211
      ],
      [
        19.422523,
        104.187255
      ],
      [
        19.422837,
        104.187303
      ],
      [
        19.423095,
        104.187319
      ],
      [
        19.423203,
        104.187303
      ],
      [
        19.423283,
        104.187252
      ],
      [
        19.423348,
        104.187178
      ],
      [
        19.42345,
        104.187045
      ],
      [
        19.423633,
        104.186763
      ],
      [
        19.423798,
        104.186593
      ],
      [
        19.423953,
        104.186468
      ],
      [
        19.424129,
        104.186417
      ],
      [
        19.42431,
        104.186353
      ],
      [
        19.424468,
        104.186269
      ],
      [
        19.424621,
        104.18612
      ],
      [
        19.424667,
        104.186007
      ],
      [
        19.424704,
        104.185812
      ],
      [
        19.424703,
        104.185659
      ],
      [
        19.424655,
        104.185547
      ],
      [
        19.424582,
        104.185457
      ],
      [
        19.424534,
        104.185338
      ],
      [
        19.424536,
        104.185258
      ],
      [
        19.424527,
        104.185156
      ],
      [
        19.4245,
        104.185083
      ],
      [
        19.424453,
        104.185026
      ],
      [
        19.424344,
        104.184942
      ],
      [
        19.424279,
        104.184771
      ],
      [
        19.424269,
        104.184588
      ],
      [
        19.424294,
        104.184504
      ],
      [
        19.424371,
        104.184394
      ],
      [
        19.424449,
        104.184297
      ],
      [
        19.42457,
        104.184244
      ],
      [
        19.424794,
        104.184166
      ],
      [
        19.425067,
        104.184108
      ],
      [
        19.425654,
        104.18379
      ],
      [
        19.425771,
        104.183674
      ],
      [
        19.425981,
        104.18351
      ],
      [
        19.426175,
        104.183375
      ],
      [
        19.42641,
        104.183227
      ],
      [
        19.426614,
        104.183148
      ],
      [
        19.42673,
        104.183067
      ],
      [
        19.426779,
        104.183011
      ],
      [
        19.426828,
        104.182932
      ],
      [
        19.426888,
        104.182801
      ],
      [
        19.427029,
        104.182582
      ],
      [
        19.427143,
        104.182422
      ],
      [
        19.427321,
        104.182249
      ],
      [
        19.427534,
        104.182122
      ],
      [
        19.427676,
        104.181809
      ],
      [
        19.427886,
        104.181495
      ],
      [
        19.427923,
        104.181405
      ],
      [
        19.427922,
        104.181321
      ],
      [
        19.427879,
        104.181251
      ],
      [
        19.427783,
        104.181184
      ],
      [
        19.427709,
        104.181139
      ],
      [
        19.427647,
        104.181083
      ],
      [
        19.427628,
        104.18105
      ],
      [
        19.427609,
        104.180985
      ],
      [
        19.427605,
        104.180835
      ],
      [
        19.427618,
        104.180722
      ],
      [
        19.427638,
        104.180654
      ],
      [
        19.42774,
        104.180493
      ],
      [
        19.427871,
        104.180276
      ],
      [
        19.427954,
        104.180121
      ],
      [
        19.428035,
        104.180006
      ],
      [
        19.42819,
        104.17988
      ],
      [
        19.428452,
        104.179684
      ],
      [
        19.428551,
        104.179582
      ],
      [
        19.428632,
        104.179465
      ],
      [
        19.428706,
        104.179261
      ],
      [
        19.428818,
        104.178822
      ],
      [
        19.428882,
        104.178709
      ],
      [
        19.428988,
        104.178623
      ],
      [
        19.429081,
        104.178582
      ],
      [
        19.429232,
        104.178526
      ],
      [
        19.429521,
        104.178429
      ],
      [
        19.429673,
        104.178341
      ],
      [
        19.429767,
        104.178277
      ],
      [
        19.429903,
        104.178158
      ],
      [
        19.430014,
        104.178085
      ],
      [
        19.430164,
        104.178027
      ],
      [
        19.430468,
        104.177894
      ],
      [
        19.430606,
        104.177825
      ],
      [
        19.430673,
        104.177751
      ],
      [
        19.430706,
        104.177645
      ],
      [
        19.43071,
        104.177546
      ],
      [
        19.430679,
        104.177357
      ],
      [
        19.430604,
        104.176989
      ],
      [
        19.430564,
        104.176741
      ],
      [
        19.430528,
        104.176567
      ],
      [
        19.430513,
        104.176515
      ],
      [
        19.430504,
        104.176486
      ],
      [
        19.430499,
        104.176472
      ],
      [
        19.430493,
        104.176461
      ],
      [
        19.430482,
        104.176444
      ],
      [
        19.430469,
        104.176427
      ],
      [
        19.430457,
        104.176413
      ],
      [
        19.430444,
        104.176401
      ],
      [
        19.43043,
        104.176391
      ],
      [
        19.43041,
        104.17638
      ],
      [
        19.43035,
        104.176361
      ],
      [
        19.430303,
        104.176344
      ],
      [
        19.430277,
        104.176328
      ],
      [
        19.430257,
        104.176311
      ],
      [
        19.43024,
        104.176293
      ],
      [
        19.430228,
        104.176275
      ],
      [
        19.430215,
        104.176252
      ],
      [
        19.430203,
        104.176226
      ],
      [
        19.43019,
        104.176187
      ],
      [
        19.43018,
        104.176143
      ],
      [
        19.430178,
        104.176112
      ],
      [
        19.430177,
        104.176085
      ],
      [
        19.430178,
        104.176047
      ],
      [
        19.430183,
        104.175911
      ],
      [
        19.430189,
        104.17585
      ],
      [
        19.430195,
        104.175772
      ],
      [
        19.430212,
        104.175645
      ],
      [
        19.430244,
        104.175473
      ],
      [
        19.430288,
        104.1753
      ],
      [
        19.430339,
        104.175072
      ],
      [
        19.430345,
        104.175031
      ],
      [
        19.430347,
        104.175
      ],
      [
        19.430346,
        104.174961
      ],
      [
        19.43034,
        104.174886
      ],
      [
        19.430333,
        104.174815
      ],
      [
        19.430324,
        104.174683
      ],
      [
        19.430322,
        104.174645
      ],
      [
        19.430322,
        104.174621
      ],
      [
        19.430326,
        104.174583
      ],
      [
        19.430334,
        104.174545
      ],
      [
        19.430356,
        104.174475
      ],
      [
        19.43037,
        104.174415
      ],
      [
        19.43038,
        104.17437
      ],
      [
        19.430382,
        104.174344
      ],
      [
        19.430383,
        104.174321
      ],
      [
        19.430381,
        104.17425
      ],
      [
        19.430379,
        104.174223
      ],
      [
        19.430374,
        104.174202
      ],
      [
        19.430366,
        104.174175
      ],
      [
        19.430352,
        104.174135
      ],
      [
        19.430321,
        104.174076
      ],
      [
        19.430245,
        104.173982
      ],
      [
        19.43021,
        104.173925
      ],
      [
        19.430113,
        104.173756
      ],
      [
        19.43005,
        104.173517
      ],
      [
        19.430029,
        104.173383
      ],
      [
        19.430051,
        104.173317
      ],
      [
        19.430076,
        104.173259
      ],
      [
        19.430138,
        104.173192
      ],
      [
        19.430182,
        104.173176
      ],
      [
        19.430236,
        104.173181
      ],
      [
        19.430482,
        104.173315
      ],
      [
        19.430592,
        104.173329
      ],
      [
        19.430668,
        104.173302
      ],
      [
        19.430712,
        104.173345
      ],
      [
        19.43079,
        104.173357
      ],
      [
        19.430948,
        104.173334
      ],
      [
        19.431045,
        104.17331
      ],
      [
        19.431118,
        104.173309
      ],
      [
        19.431219,
        104.173335
      ],
      [
        19.431268,
        104.173345
      ],
      [
        19.431219,
        104.173335
      ],
      [
        19.431118,
        104.173309
      ],
      [
        19.431045,
        104.17331
      ],
      [
        19.430948,
        104.173334
      ],
      [
        19.43079,
        104.173357
      ],
      [
        19.430712,
        104.173345
      ],
      [
        19.430668,
        104.173302
      ],
      [
        19.430592,
        104.173329
      ],
      [
        19.430482,
        104.173315
      ],
      [
        19.430236,
        104.173181
      ],
      [
        19.430182,
        104.173176
      ],
      [
        19.430138,
        104.173192
      ],
      [
        19.430076,
        104.173259
      ],
      [
        19.430051,
        104.173317
      ],
      [
        19.430029,
        104.173383
      ],
      [
        19.43005,
        104.173517
      ],
      [
        19.430113,
        104.173756
      ],
      [
        19.43021,
        104.173925
      ],
      [
        19.430245,
        104.173982
      ],
      [
        19.430321,
        104.174076
      ],
      [
        19.430352,
        104.174135
      ],
      [
        19.430366,
        104.174175
      ],
      [
        19.430374,
        104.174202
      ],
      [
        19.430379,
        104.174223
      ],
      [
        19.430381,
        104.17425
      ],
      [
        19.430383,
        104.174321
      ],
      [
        19.430382,
        104.174344
      ],
      [
        19.43038,
        104.17437
      ],
      [
        19.43037,
        104.174415
      ],
      [
        19.430356,
        104.174475
      ],
      [
        19.430334,
        104.174545
      ],
      [
        19.430326,
        104.174583
      ],
      [
        19.430322,
        104.174621
      ],
      [
        19.430322,
        104.174645
      ],
      [
        19.430324,
        104.174683
      ],
      [
        19.430333,
        104.174815
      ],
      [
        19.43034,
        104.174886
      ],
      [
        19.430346,
        104.174961
      ],
      [
        19.430347,
        104.175
      ],
      [
        19.430345,
        104.175031
      ],
      [
        19.430339,
        104.175072
      ],
      [
        19.430288,
        104.1753
      ],
      [
        19.430244,
        104.175473
      ],
      [
        19.430212,
        104.175645
      ],
      [
        19.430195,
        104.175772
      ],
      [
        19.430189,
        104.17585
      ],
      [
        19.430183,
        104.175911
      ],
      [
        19.430178,
        104.176047
      ],
      [
        19.430177,
        104.176085
      ],
      [
        19.430178,
        104.176112
      ],
      [
        19.43018,
        104.176143
      ],
      [
        19.43019,
        104.176187
      ],
      [
        19.430203,
        104.176226
      ],
      [
        19.430215,
        104.176252
      ],
      [
        19.430228,
        104.176275
      ],
      [
        19.43024,
        104.176293
      ],
      [
        19.430257,
        104.176311
      ],
      [
        19.430277,
        104.176328
      ],
      [
        19.430303,
        104.176344
      ],
      [
        19.43035,
        104.176361
      ],
      [
        19.43041,
        104.17638
      ],
      [
        19.43043,
        104.176391
      ],
      [
        19.430444,
        104.176401
      ],
      [
        19.430457,
        104.176413
      ],
      [
        19.430469,
        104.176427
      ],
      [
        19.430482,
        104.176444
      ],
      [
        19.430493,
        104.176461
      ],
      [
        19.430499,
        104.176472
      ],
      [
        19.430504,
        104.176486
      ],
      [
        19.430513,
        104.176515
      ],
      [
        19.430528,
        104.176567
      ],
      [
        19.430564,
        104.176741
      ],
      [
        19.430604,
        104.176989
      ],
      [
        19.430679,
        104.177357
      ],
      [
        19.43071,
        104.177546
      ],
      [
        19.430706,
        104.177645
      ],
      [
        19.430673,
        104.177751
      ],
      [
        19.430606,
        104.177825
      ],
      [
        19.430468,
        104.177894
      ],
      [
        19.430164,
        104.178027
      ],
      [
        19.430014,
        104.178085
      ],
      [
        19.429903,
        104.178158
      ],
      [
        19.429767,
        104.178277
      ],
      [
        19.429673,
        104.178341
      ],
      [
        19.429521,
        104.178429
      ],
      [
        19.429232,
        104.178526
      ],
      [
        19.429081,
        104.178582
      ],
      [
        19.428988,
        104.178623
      ],
      [
        19.428882,
        104.178709
      ],
      [
        19.428818,
        104.178822
      ],
      [
        19.428706,
        104.179261
      ],
      [
        19.428632,
        104.179465
      ],
      [
        19.428551,
        104.179582
      ],
      [
        19.428452,
        104.179684
      ],
      [
        19.42819,
        104.17988
      ],
      [
        19.428035,
        104.180006
      ],
      [
        19.427954,
        104.180121
      ],
      [
        19.427871,
        104.180276
      ],
      [
        19.42774,
        104.180493
      ],
      [
        19.427638,
        104.180654
      ],
      [
        19.427618,
        104.180722
      ],
      [
        19.427605,
        104.180835
      ],
      [
        19.427609,
        104.180985
      ],
      [
        19.427628,
        104.18105
      ],
      [
        19.427647,
        104.181083
      ],
      [
        19.427709,
        104.181139
      ],
      [
        19.427783,
        104.181184
      ],
      [
        19.427879,
        104.181251
      ],
      [
        19.427922,
        104.181321
      ],
      [
        19.427923,
        104.181405
      ],
      [
        19.427886,
        104.181495
      ],
      [
        19.427676,
        104.181809
      ],
      [
        19.427534,
        104.182122
      ],
      [
        19.427321,
        104.182249
      ],
      [
        19.427143,
        104.182422
      ],
      [
        19.427029,
        104.182582
      ],
      [
        19.426888,
        104.182801
      ],
      [
        19.426828,
        104.182932
      ],
      [
        19.426779,
        104.183011
      ],
      [
        19.42673,
        104.183067
      ],
      [
        19.426614,
        104.183148
      ],
      [
        19.42641,
        104.183227
      ],
      [
        19.426175,
        104.183375
      ],
      [
        19.425981,
        104.18351
      ],
      [
        19.425771,
        104.183674
      ],
      [
        19.425654,
        104.18379
      ],
      [
        19.425067,
        104.184108
      ],
      [
        19.424794,
        104.184166
      ],
      [
        19.42457,
        104.184244
      ],
      [
        19.424449,
        104.184297
      ],
      [
        19.424371,
        104.184394
      ],
      [
        19.424294,
        104.184504
      ],
      [
        19.424269,
        104.184588
      ],
      [
        19.424279,
        104.184771
      ],
      [
        19.424344,
        104.184942
      ],
      [
        19.424453,
        104.185026
      ],
      [
        19.4245,
        104.185083
      ],
      [
        19.424527,
        104.185156
      ],
      [
        19.424536,
        104.185258
      ],
      [
        19.424534,
        104.185338
      ],
      [
        19.424582,
        104.185457
      ],
      [
        19.424655,
        104.185547
      ],
      [
        19.424703,
        104.185659
      ],
      [
        19.424704,
        104.185812
      ],
      [
        19.424667,
        104.186007
      ],
      [
        19.424621,
        104.18612
      ],
      [
        19.424468,
        104.186269
      ],
      [
        19.42431,
        104.186353
      ],
      [
        19.424129,
        104.186417
      ],
      [
        19.423953,
        104.186468
      ],
      [
        19.423798,
        104.186593
      ],
      [
        19.423633,
        104.186763
      ],
      [
        19.42345,
        104.187045
      ],
      [
        19.423348,
        104.187178
      ],
      [
        19.423283,
        104.187252
      ],
      [
        19.423203,
        104.187303
      ],
      [
        19.423095,
        104.187319
      ],
      [
        19.422837,
        104.187303
      ],
      [
        19.422523,
        104.187255
      ],
      [
        19.422188,
        104.187211
      ],
      [
        19.421995,
        104.187212
      ],
      [
        19.421853,
        104.18722
      ],
      [
        19.421655,
        104.187219
      ],
      [
        19.421568,
        104.187209
      ],
      [
        19.421494,
        104.187176
      ],
      [
        19.421387,
        104.187014
      ],
      [
        19.421291,
        104.186812
      ],
      [
        19.421193,
        104.18663
      ],
      [
        19.42109,
        104.186489
      ],
      [
        19.421001,
        104.186303
      ],
      [
        19.420982,
        104.186148
      ],
      [
        19.420941,
        104.186026
      ],
      [
        19.420798,
        104.185788
      ],
      [
        19.42065,
        104.185458
      ],
      [
        19.420508,
        104.185083
      ],
      [
        19.420436,
        104.184776
      ],
      [
        19.420258,
        104.1843
      ],
      [
        19.420116,
        104.184036
      ],
      [
        19.41998,
        104.183814
      ],
      [
        19.419921,
        104.183459
      ],
      [
        19.419855,
        104.183357
      ],
      [
        19.419745,
        104.183244
      ],
      [
        19.419585,
        104.183127
      ],
      [
        19.419478,
        104.183044
      ],
      [
        19.419303,
        104.18287
      ],
      [
        19.419205,
        104.182787
      ],
      [
        19.419146,
        104.182765
      ],
      [
        19.419092,
        104.182762
      ],
      [
        19.41885,
        104.18279
      ],
      [
        19.41872,
        104.182775
      ],
      [
        19.418662,
        104.182739
      ],
      [
        19.418616,
        104.182671
      ],
      [
        19.418534,
        104.182563
      ],
      [
        19.41846,
        104.182496
      ],
      [
        19.418391,
        104.182483
      ],
      [
        19.418324,
        104.182509
      ],
      [
        19.418188,
        104.182581
      ],
      [
        19.41801,
        104.182779
      ],
      [
        19.41788,
        104.182944
      ],
      [
        19.417793,
        104.182992
      ],
      [
        19.417701,
        104.182994
      ],
      [
        19.417642,
        104.182961
      ],
      [
        19.41756,
        104.182893
      ],
      [
        19.417442,
        104.18276
      ],
      [
        19.417346,
        104.18261
      ],
      [
        19.417282,
        104.182435
      ],
      [
        19.417169,
        104.182192
      ],
      [
        19.41713,
        104.182119
      ],
      [
        19.417129,
        104.182042
      ],
      [
        19.417114,
        104.181906
      ],
      [
        19.417068,
        104.181797
      ],
      [
        19.416986,
        104.181676
      ],
      [
        19.416726,
        104.181471
      ],
      [
        19.416615,
        104.181441
      ],
      [
        19.416358,
        104.181405
      ],
      [
        19.416133,
        104.181363
      ],
      [
        19.415892,
        104.181352
      ],
      [
        19.41564,
        104.181394
      ],
      [
        19.41547,
        104.181437
      ],
      [
        19.415386,
        104.181394
      ],
      [
        19.415327,
        104.18138
      ],
      [
        19.415271,
        104.181412
      ],
      [
        19.415225,
        104.181477
      ],
      [
        19.414937,
        104.181995
      ],
      [
        19.414636,
        104.182247
      ],
      [
        19.414606,
        104.182311
      ],
      [
        19.414641,
        104.182413
      ],
      [
        19.414669,
        104.182587
      ],
      [
        19.414649,
        104.182746
      ],
      [
        19.414553,
        104.182933
      ],
      [
        19.414396,
        104.183046
      ],
      [
        19.414237,
        104.183086
      ],
      [
        19.414117,
        104.183157
      ],
      [
        19.41389,
        104.18333
      ],
      [
        19.413591,
        104.18355
      ],
      [
        19.413222,
        104.183861
      ],
      [
        19.41306,
        104.183915
      ],
      [
        19.412873,
        104.18392
      ],
      [
        19.41264,
        104.183894
      ],
      [
        19.412519,
        104.183867
      ],
      [
        19.412448,
        104.183937
      ],
      [
        19.412433,
        104.184076
      ],
      [
        19.412352,
        104.184167
      ],
      [
        19.412069,
        104.184296
      ],
      [
        19.412023,
        104.184371
      ],
      [
        19.412099,
        104.18458
      ],
      [
        19.412177,
        104.184781
      ],
      [
        19.412182,
        104.184937
      ],
      [
        19.412152,
        104.184994
      ],
      [
        19.412114,
        104.185066
      ],
      [
        19.412043,
        104.185227
      ],
      [
        19.411998,
        104.185516
      ],
      [
        19.411939,
        104.18563
      ]
    ]
  },
  "NA-T3-001": {
    "internalRoute": [
      [
        19.558622,
        105.111721
      ],
      [
        19.558385,
        105.111665
      ],
      [
        19.558236,
        105.111633
      ],
      [
        19.558185,
        105.111595
      ],
      [
        19.558178,
        105.111525
      ],
      [
        19.5582,
        105.111284
      ],
      [
        19.558291,
        105.110796
      ],
      [
        19.558322,
        105.110621
      ],
      [
        19.558332,
        105.110482
      ],
      [
        19.558332,
        105.110329
      ],
      [
        19.558309,
        105.110216
      ],
      [
        19.558251,
        105.110107
      ],
      [
        19.558165,
        105.109879
      ],
      [
        19.558059,
        105.10964
      ],
      [
        19.557986,
        105.109474
      ],
      [
        19.55792,
        105.109398
      ],
      [
        19.557847,
        105.109326
      ],
      [
        19.557809,
        105.109187
      ],
      [
        19.557791,
        105.108996
      ],
      [
        19.557761,
        105.108701
      ],
      [
        19.557705,
        105.108435
      ],
      [
        19.557642,
        105.108269
      ],
      [
        19.557574,
        105.108127
      ],
      [
        19.557541,
        105.108006
      ],
      [
        19.557548,
        105.10795
      ],
      [
        19.557579,
        105.107878
      ],
      [
        19.557576,
        105.107808
      ],
      [
        19.557526,
        105.10766
      ],
      [
        19.557417,
        105.107478
      ],
      [
        19.557321,
        105.107389
      ],
      [
        19.557225,
        105.107336
      ],
      [
        19.557071,
        105.107237
      ],
      [
        19.556972,
        105.107161
      ],
      [
        19.556911,
        105.107145
      ],
      [
        19.556441,
        105.107089
      ],
      [
        19.556402,
        105.107027
      ],
      [
        19.556368,
        105.106901
      ],
      [
        19.55629,
        105.106212
      ],
      [
        19.556287,
        105.106134
      ],
      [
        19.556275,
        105.105799
      ],
      [
        19.556298,
        105.105648
      ],
      [
        19.556362,
        105.105244
      ],
      [
        19.556389,
        105.104981
      ],
      [
        19.556415,
        105.104737
      ],
      [
        19.556573,
        105.103948
      ],
      [
        19.556831,
        105.102636
      ],
      [
        19.556937,
        105.102099
      ],
      [
        19.557332,
        105.100073
      ],
      [
        19.557461,
        105.100117
      ],
      [
        19.558168,
        105.100143
      ],
      [
        19.55829,
        105.100142
      ],
      [
        19.558949,
        105.09941
      ],
      [
        19.559699,
        105.098175
      ],
      [
        19.559808,
        105.098035
      ],
      [
        19.559846,
        105.097947
      ],
      [
        19.55992,
        105.097777
      ],
      [
        19.560038,
        105.097344
      ],
      [
        19.560179,
        105.097092
      ],
      [
        19.560281,
        105.096964
      ],
      [
        19.560413,
        105.096799
      ],
      [
        19.560748,
        105.096637
      ],
      [
        19.56137,
        105.096077
      ],
      [
        19.562381,
        105.095182
      ],
      [
        19.562951,
        105.094165
      ],
      [
        19.563251,
        105.09324
      ],
      [
        19.5635,
        105.092223
      ],
      [
        19.563316,
        105.090808
      ],
      [
        19.562366,
        105.088922
      ],
      [
        19.561048,
        105.087035
      ],
      [
        19.559653,
        105.086303
      ],
      [
        19.559332,
        105.085897
      ],
      [
        19.558322,
        105.085557
      ],
      [
        19.557284,
        105.08527
      ],
      [
        19.557127,
        105.086187
      ],
      [
        19.557038,
        105.086382
      ],
      [
        19.556934,
        105.086525
      ],
      [
        19.556776,
        105.086738
      ],
      [
        19.556449,
        105.087147
      ],
      [
        19.556237,
        105.087372
      ],
      [
        19.555699,
        105.087898
      ],
      [
        19.555304,
        105.088317
      ],
      [
        19.554852,
        105.088888
      ],
      [
        19.553705,
        105.089917
      ],
      [
        19.553523,
        105.090126
      ],
      [
        19.553427,
        105.090373
      ],
      [
        19.553346,
        105.090763
      ],
      [
        19.55331,
        105.091736
      ],
      [
        19.553245,
        105.091945
      ],
      [
        19.552997,
        105.092556
      ],
      [
        19.552957,
        105.092656
      ],
      [
        19.552891,
        105.092825
      ],
      [
        19.552788,
        105.093441
      ],
      [
        19.552699,
        105.093919
      ],
      [
        19.552618,
        105.094182
      ],
      [
        19.55247,
        105.094462
      ],
      [
        19.552257,
        105.094661
      ],
      [
        19.552147,
        105.094759
      ],
      [
        19.551832,
        105.095142
      ],
      [
        19.551107,
        105.096036
      ],
      [
        19.551069,
        105.096083
      ],
      [
        19.55068,
        105.09656
      ],
      [
        19.550227,
        105.097116
      ],
      [
        19.55006,
        105.097304
      ],
      [
        19.548607,
        105.098804
      ],
      [
        19.548106,
        105.099264
      ],
      [
        19.548056,
        105.099311
      ],
      [
        19.547841,
        105.099514
      ],
      [
        19.547649,
        105.099718
      ],
      [
        19.54748,
        105.100114
      ],
      [
        19.547177,
        105.100828
      ],
      [
        19.546491,
        105.102443
      ],
      [
        19.546461,
        105.102894
      ],
      [
        19.546461,
        105.10328
      ],
      [
        19.546539,
        105.103477
      ],
      [
        19.546648,
        105.103755
      ],
      [
        19.546875,
        105.104331
      ],
      [
        19.547095,
        105.104854
      ],
      [
        19.547242,
        105.105202
      ],
      [
        19.547687,
        105.10626
      ],
      [
        19.548258,
        105.107603
      ],
      [
        19.548411,
        105.107974
      ],
      [
        19.548487,
        105.108159
      ],
      [
        19.548666,
        105.108588
      ],
      [
        19.54917,
        105.109782
      ],
      [
        19.549185,
        105.110012
      ],
      [
        19.548978,
        105.11094
      ],
      [
        19.548948,
        105.111176
      ],
      [
        19.549059,
        105.11153
      ],
      [
        19.549759,
        105.112209
      ],
      [
        19.550464,
        105.112893
      ],
      [
        19.551599,
        105.113681
      ],
      [
        19.551855,
        105.113859
      ],
      [
        19.552165,
        105.114108
      ],
      [
        19.552415,
        105.114352
      ],
      [
        19.55275,
        105.114698
      ],
      [
        19.552987,
        105.114942
      ],
      [
        19.553508,
        105.115849
      ],
      [
        19.554675,
        105.118247
      ],
      [
        19.554827,
        105.118595
      ],
      [
        19.55488,
        105.119131
      ],
      [
        19.554963,
        105.119128
      ],
      [
        19.555009,
        105.11913
      ],
      [
        19.555064,
        105.119137
      ],
      [
        19.555145,
        105.119166
      ],
      [
        19.555234,
        105.119204
      ],
      [
        19.555709,
        105.119397
      ],
      [
        19.556266,
        105.119567
      ],
      [
        19.556325,
        105.119579
      ],
      [
        19.556365,
        105.119587
      ],
      [
        19.556882,
        105.119557
      ],
      [
        19.556929,
        105.119545
      ],
      [
        19.556977,
        105.119528
      ],
      [
        19.55746,
        105.119349
      ],
      [
        19.557527,
        105.119328
      ],
      [
        19.557806,
        105.11928
      ],
      [
        19.558983,
        105.119051
      ],
      [
        19.558983,
        105.119051
      ],
      [
        19.557806,
        105.11928
      ],
      [
        19.557527,
        105.119328
      ],
      [
        19.55746,
        105.119349
      ],
      [
        19.556977,
        105.119528
      ],
      [
        19.556929,
        105.119545
      ],
      [
        19.556882,
        105.119557
      ],
      [
        19.556365,
        105.119587
      ],
      [
        19.556325,
        105.119579
      ],
      [
        19.556266,
        105.119567
      ],
      [
        19.555709,
        105.119397
      ],
      [
        19.555234,
        105.119204
      ],
      [
        19.555145,
        105.119166
      ],
      [
        19.555064,
        105.119137
      ],
      [
        19.555009,
        105.11913
      ],
      [
        19.554963,
        105.119128
      ],
      [
        19.55488,
        105.119131
      ],
      [
        19.554898,
        105.119942
      ],
      [
        19.554923,
        105.120795
      ],
      [
        19.55468,
        105.121401
      ],
      [
        19.554549,
        105.122576
      ],
      [
        19.554498,
        105.123187
      ],
      [
        19.554483,
        105.125204
      ],
      [
        19.554448,
        105.125902
      ],
      [
        19.554362,
        105.126293
      ],
      [
        19.553108,
        105.128064
      ],
      [
        19.552395,
        105.129657
      ],
      [
        19.552274,
        105.130199
      ],
      [
        19.552203,
        105.130612
      ],
      [
        19.551789,
        105.131894
      ],
      [
        19.551091,
        105.133997
      ],
      [
        19.550909,
        105.134667
      ],
      [
        19.550919,
        105.134984
      ],
      [
        19.551041,
        105.135949
      ],
      [
        19.551041,
        105.136319
      ],
      [
        19.550742,
        105.137215
      ],
      [
        19.550596,
        105.137601
      ],
      [
        19.550459,
        105.139543
      ],
      [
        19.550443,
        105.139699
      ],
      [
        19.550411,
        105.139838
      ],
      [
        19.550349,
        105.140026
      ],
      [
        19.550207,
        105.140316
      ],
      [
        19.550118,
        105.140512
      ],
      [
        19.55004,
        105.140718
      ],
      [
        19.550025,
        105.140783
      ],
      [
        19.550014,
        105.140863
      ],
      [
        19.550027,
        105.14095
      ],
      [
        19.55005,
        105.141027
      ],
      [
        19.550118,
        105.14113
      ],
      [
        19.550191,
        105.141212
      ],
      [
        19.550533,
        105.141485
      ],
      [
        19.550643,
        105.141609
      ],
      [
        19.550712,
        105.141732
      ],
      [
        19.55094,
        105.142199
      ],
      [
        19.551036,
        105.142526
      ],
      [
        19.551142,
        105.14303
      ],
      [
        19.5512,
        105.14328
      ],
      [
        19.551273,
        105.143502
      ],
      [
        19.551364,
        105.143663
      ],
      [
        19.55148,
        105.143819
      ],
      [
        19.551618,
        105.143944
      ],
      [
        19.551741,
        105.144031
      ],
      [
        19.551829,
        105.144089
      ],
      [
        19.551932,
        105.144137
      ],
      [
        19.552042,
        105.144165
      ],
      [
        19.552133,
        105.144178
      ],
      [
        19.552299,
        105.144162
      ],
      [
        19.552479,
        105.1441
      ],
      [
        19.553042,
        105.143712
      ],
      [
        19.553157,
        105.143598
      ],
      [
        19.553262,
        105.143462
      ],
      [
        19.553328,
        105.143378
      ],
      [
        19.553376,
        105.143296
      ],
      [
        19.553452,
        105.143164
      ],
      [
        19.553505,
        105.143119
      ],
      [
        19.553563,
        105.143089
      ],
      [
        19.554885,
        105.143234
      ],
      [
        19.554958,
        105.143229
      ],
      [
        19.555037,
        105.143219
      ],
      [
        19.555121,
        105.143181
      ],
      [
        19.555224,
        105.143089
      ],
      [
        19.555324,
        105.142942
      ],
      [
        19.555416,
        105.142783
      ],
      [
        19.555478,
        105.142711
      ],
      [
        19.555562,
        105.142639
      ],
      [
        19.555655,
        105.142601
      ],
      [
        19.556202,
        105.14247
      ],
      [
        19.556369,
        105.142458
      ],
      [
        19.55649,
        105.14247
      ],
      [
        19.556594,
        105.142503
      ],
      [
        19.556706,
        105.14256
      ],
      [
        19.556767,
        105.142624
      ],
      [
        19.556813,
        105.142682
      ],
      [
        19.556859,
        105.14277
      ],
      [
        19.556899,
        105.142907
      ],
      [
        19.556904,
        105.143028
      ],
      [
        19.556722,
        105.14421
      ],
      [
        19.556535,
        105.14472
      ],
      [
        19.556538,
        105.145879
      ],
      [
        19.556511,
        105.146016
      ],
      [
        19.556461,
        105.146122
      ],
      [
        19.556376,
        105.146262
      ],
      [
        19.556352,
        105.146329
      ],
      [
        19.556338,
        105.146402
      ],
      [
        19.556346,
        105.14654
      ],
      [
        19.556546,
        105.147923
      ],
      [
        19.556682,
        105.148137
      ],
      [
        19.556879,
        105.148679
      ],
      [
        19.556934,
        105.148861
      ],
      [
        19.556978,
        105.149033
      ],
      [
        19.556988,
        105.149269
      ],
      [
        19.557,
        105.149345
      ],
      [
        19.557032,
        105.149438
      ],
      [
        19.557119,
        105.149717
      ],
      [
        19.557209,
        105.150055
      ],
      [
        19.557329,
        105.15042
      ],
      [
        19.557433,
        105.150695
      ],
      [
        19.557551,
        105.150945
      ],
      [
        19.557594,
        105.151059
      ],
      [
        19.557617,
        105.151165
      ],
      [
        19.557622,
        105.151285
      ],
      [
        19.55762,
        105.151387
      ],
      [
        19.557602,
        105.151506
      ],
      [
        19.557569,
        105.151613
      ],
      [
        19.557524,
        105.151721
      ],
      [
        19.557482,
        105.151804
      ],
      [
        19.557426,
        105.151888
      ],
      [
        19.557324,
        105.151983
      ],
      [
        19.557261,
        105.152016
      ],
      [
        19.557169,
        105.152048
      ],
      [
        19.556836,
        105.152104
      ],
      [
        19.556757,
        105.152119
      ],
      [
        19.556694,
        105.15215
      ],
      [
        19.556652,
        105.152182
      ],
      [
        19.556604,
        105.152253
      ],
      [
        19.556573,
        105.15234
      ],
      [
        19.555954,
        105.154473
      ],
      [
        19.556089,
        105.154704
      ],
      [
        19.556766,
        105.155877
      ],
      [
        19.556999,
        105.156257
      ],
      [
        19.557037,
        105.156318
      ],
      [
        19.557112,
        105.156418
      ],
      [
        19.557203,
        105.156514
      ],
      [
        19.557304,
        105.156584
      ],
      [
        19.557471,
        105.15666
      ],
      [
        19.557677,
        105.156713
      ],
      [
        19.557971,
        105.156767
      ],
      [
        19.558128,
        105.156796
      ],
      [
        19.558186,
        105.156821
      ],
      [
        19.558244,
        105.156868
      ],
      [
        19.558335,
        105.156961
      ],
      [
        19.558366,
        105.156995
      ],
      [
        19.5592,
        105.157869
      ],
      [
        19.55956,
        105.158326
      ],
      [
        19.560312,
        105.15701
      ],
      [
        19.560558,
        105.156229
      ],
      [
        19.560542,
        105.155303
      ],
      [
        19.56045,
        105.154587
      ],
      [
        19.560282,
        105.153855
      ],
      [
        19.560389,
        105.153221
      ],
      [
        19.560556,
        105.152762
      ],
      [
        19.560649,
        105.152489
      ],
      [
        19.560695,
        105.151627
      ],
      [
        19.560696,
        105.149997
      ],
      [
        19.560694,
        105.149739
      ],
      [
        19.560679,
        105.148733
      ],
      [
        19.560698,
        105.146633
      ],
      [
        19.560695,
        105.146098
      ],
      [
        19.560787,
        105.145294
      ],
      [
        19.560851,
        105.144819
      ],
      [
        19.560907,
        105.144659
      ],
      [
        19.560953,
        105.144524
      ],
      [
        19.561056,
        105.143961
      ],
      [
        19.561063,
        105.143903
      ],
      [
        19.561124,
        105.142683
      ],
      [
        19.561569,
        105.142017
      ],
      [
        19.561753,
        105.141415
      ],
      [
        19.561456,
        105.140395
      ],
      [
        19.56132,
        105.139912
      ],
      [
        19.560481,
        105.13787
      ],
      [
        19.559929,
        105.136715
      ],
      [
        19.55947,
        105.135805
      ],
      [
        19.559454,
        105.135073
      ],
      [
        19.560067,
        105.132682
      ],
      [
        19.560312,
        105.131918
      ],
      [
        19.560695,
        105.131593
      ],
      [
        19.561339,
        105.131267
      ],
      [
        19.56209,
        105.130438
      ],
      [
        19.562687,
        105.129609
      ],
      [
        19.562657,
        105.127495
      ],
      [
        19.563254,
        105.127218
      ],
      [
        19.564112,
        105.126844
      ],
      [
        19.564842,
        105.126448
      ],
      [
        19.56494,
        105.126373
      ],
      [
        19.565072,
        105.126235
      ],
      [
        19.5653,
        105.125956
      ],
      [
        19.565593,
        105.125584
      ],
      [
        19.565741,
        105.12537
      ],
      [
        19.565823,
        105.125229
      ],
      [
        19.565932,
        105.12502
      ],
      [
        19.566015,
        105.12485
      ],
      [
        19.566226,
        105.124568
      ],
      [
        19.56633,
        105.124434
      ],
      [
        19.566464,
        105.124284
      ]
    ]
  },
  "NA-T3-002": {
    "internalRoute": [
      [
        19.580205,
        105.074797
      ],
      [
        19.580205,
        105.074797
      ],
      [
        19.580245,
        105.074776
      ],
      [
        19.580296,
        105.074725
      ],
      [
        19.580337,
        105.074692
      ],
      [
        19.580386,
        105.074661
      ],
      [
        19.580466,
        105.07462
      ],
      [
        19.580624,
        105.074558
      ],
      [
        19.580725,
        105.074527
      ],
      [
        19.580775,
        105.074503
      ],
      [
        19.580816,
        105.074483
      ],
      [
        19.580816,
        105.074483
      ],
      [
        19.580864,
        105.074441
      ],
      [
        19.580895,
        105.07439
      ],
      [
        19.580935,
        105.074299
      ],
      [
        19.580996,
        105.074133
      ],
      [
        19.580935,
        105.074299
      ],
      [
        19.580895,
        105.07439
      ],
      [
        19.580864,
        105.074441
      ],
      [
        19.580816,
        105.074483
      ],
      [
        19.580775,
        105.074503
      ],
      [
        19.580725,
        105.074527
      ],
      [
        19.580624,
        105.074558
      ],
      [
        19.580466,
        105.07462
      ],
      [
        19.580386,
        105.074661
      ],
      [
        19.580337,
        105.074692
      ],
      [
        19.580296,
        105.074725
      ],
      [
        19.580245,
        105.074776
      ],
      [
        19.580205,
        105.074797
      ],
      [
        19.580173,
        105.074801
      ],
      [
        19.58014,
        105.074795
      ],
      [
        19.580099,
        105.074776
      ],
      [
        19.580073,
        105.074762
      ],
      [
        19.58002,
        105.07472
      ],
      [
        19.579984,
        105.0747
      ],
      [
        19.579952,
        105.07469
      ],
      [
        19.579924,
        105.074688
      ],
      [
        19.579884,
        105.074687
      ],
      [
        19.579836,
        105.07468
      ],
      [
        19.579797,
        105.074673
      ],
      [
        19.57974,
        105.074671
      ],
      [
        19.579665,
        105.074669
      ],
      [
        19.579615,
        105.074675
      ],
      [
        19.579303,
        105.074688
      ],
      [
        19.579083,
        105.074664
      ],
      [
        19.578927,
        105.074626
      ],
      [
        19.578703,
        105.074551
      ],
      [
        19.578605,
        105.074535
      ],
      [
        19.578462,
        105.07451
      ],
      [
        19.578385,
        105.074476
      ],
      [
        19.578328,
        105.074447
      ],
      [
        19.578256,
        105.074397
      ],
      [
        19.578191,
        105.074326
      ],
      [
        19.578169,
        105.074286
      ],
      [
        19.578066,
        105.074113
      ],
      [
        19.57801,
        105.073948
      ],
      [
        19.578085,
        105.073707
      ],
      [
        19.578085,
        105.073614
      ],
      [
        19.578075,
        105.073552
      ],
      [
        19.577941,
        105.073263
      ],
      [
        19.577929,
        105.073236
      ],
      [
        19.577857,
        105.073146
      ],
      [
        19.577844,
        105.073118
      ],
      [
        19.577843,
        105.073085
      ],
      [
        19.577877,
        105.072911
      ],
      [
        19.577879,
        105.072774
      ],
      [
        19.577864,
        105.072631
      ],
      [
        19.577825,
        105.07257
      ],
      [
        19.577773,
        105.072527
      ],
      [
        19.5777,
        105.072521
      ],
      [
        19.577418,
        105.072554
      ],
      [
        19.577308,
        105.072539
      ],
      [
        19.577213,
        105.072487
      ],
      [
        19.577063,
        105.072348
      ],
      [
        19.576876,
        105.072103
      ],
      [
        19.576844,
        105.072071
      ],
      [
        19.576595,
        105.071863
      ],
      [
        19.576566,
        105.071832
      ],
      [
        19.576379,
        105.07163
      ],
      [
        19.576283,
        105.071535
      ],
      [
        19.576263,
        105.071505
      ],
      [
        19.576245,
        105.071458
      ],
      [
        19.576222,
        105.071336
      ],
      [
        19.576205,
        105.071285
      ],
      [
        19.576174,
        105.071223
      ],
      [
        19.576135,
        105.071169
      ],
      [
        19.575786,
        105.070811
      ],
      [
        19.575689,
        105.070751
      ],
      [
        19.575294,
        105.070576
      ],
      [
        19.575172,
        105.070477
      ],
      [
        19.575056,
        105.07038
      ],
      [
        19.574996,
        105.070289
      ],
      [
        19.574986,
        105.070195
      ],
      [
        19.575021,
        105.070028
      ],
      [
        19.575066,
        105.069825
      ],
      [
        19.575079,
        105.069672
      ],
      [
        19.575066,
        105.069535
      ],
      [
        19.575024,
        105.069411
      ],
      [
        19.574957,
        105.069321
      ],
      [
        19.574733,
        105.06914
      ],
      [
        19.57452,
        105.068944
      ],
      [
        19.574432,
        105.06883
      ],
      [
        19.574351,
        105.06874
      ],
      [
        19.574339,
        105.068721
      ],
      [
        19.574326,
        105.068681
      ],
      [
        19.574313,
        105.068659
      ],
      [
        19.574248,
        105.068615
      ],
      [
        19.574214,
        105.068609
      ],
      [
        19.574184,
        105.068613
      ],
      [
        19.573941,
        105.068782
      ],
      [
        19.573884,
        105.068803
      ],
      [
        19.573457,
        105.068789
      ],
      [
        19.573404,
        105.068775
      ],
      [
        19.572771,
        105.068445
      ],
      [
        19.572604,
        105.068405
      ],
      [
        19.572469,
        105.068408
      ],
      [
        19.572089,
        105.068334
      ],
      [
        19.57177,
        105.068279
      ],
      [
        19.571663,
        105.068274
      ],
      [
        19.571354,
        105.068337
      ],
      [
        19.57136,
        105.068744
      ],
      [
        19.57136,
        105.068934
      ],
      [
        19.571338,
        105.069074
      ],
      [
        19.571243,
        105.069255
      ],
      [
        19.571101,
        105.069452
      ],
      [
        19.570953,
        105.069605
      ],
      [
        19.570833,
        105.069703
      ],
      [
        19.570725,
        105.069767
      ],
      [
        19.570526,
        105.069866
      ],
      [
        19.570058,
        105.070005
      ],
      [
        19.56987,
        105.070045
      ],
      [
        19.568637,
        105.070104
      ],
      [
        19.568381,
        105.070162
      ],
      [
        19.568045,
        105.070295
      ],
      [
        19.567123,
        105.070703
      ],
      [
        19.56673,
        105.070909
      ],
      [
        19.56644,
        105.071072
      ],
      [
        19.565988,
        105.071241
      ],
      [
        19.565624,
        105.071394
      ],
      [
        19.565331,
        105.071478
      ],
      [
        19.564603,
        105.071595
      ],
      [
        19.564127,
        105.071681
      ],
      [
        19.563939,
        105.071721
      ],
      [
        19.563725,
        105.071783
      ],
      [
        19.563626,
        105.071838
      ],
      [
        19.56351,
        105.071919
      ],
      [
        19.563458,
        105.071965
      ],
      [
        19.563392,
        105.072029
      ],
      [
        19.563323,
        105.072125
      ],
      [
        19.562889,
        105.07288
      ],
      [
        19.562613,
        105.073191
      ],
      [
        19.562482,
        105.073341
      ],
      [
        19.562376,
        105.073491
      ],
      [
        19.562149,
        105.073961
      ],
      [
        19.561908,
        105.074395
      ],
      [
        19.56181,
        105.074543
      ],
      [
        19.56171,
        105.074678
      ],
      [
        19.561624,
        105.074769
      ],
      [
        19.561541,
        105.074845
      ],
      [
        19.561039,
        105.075318
      ],
      [
        19.559771,
        105.076613
      ],
      [
        19.559669,
        105.076772
      ],
      [
        19.559589,
        105.076929
      ],
      [
        19.559346,
        105.077574
      ],
      [
        19.558305,
        105.080302
      ],
      [
        19.557786,
        105.08169
      ],
      [
        19.557455,
        105.082563
      ],
      [
        19.557405,
        105.082772
      ],
      [
        19.557386,
        105.082913
      ],
      [
        19.557377,
        105.083065
      ],
      [
        19.557405,
        105.084098
      ],
      [
        19.557392,
        105.084617
      ],
      [
        19.557353,
        105.084946
      ],
      [
        19.557284,
        105.08527
      ],
      [
        19.558322,
        105.085557
      ],
      [
        19.559332,
        105.085897
      ],
      [
        19.559653,
        105.086303
      ],
      [
        19.561048,
        105.087035
      ],
      [
        19.562366,
        105.088922
      ],
      [
        19.563316,
        105.090808
      ],
      [
        19.5635,
        105.092223
      ],
      [
        19.563251,
        105.09324
      ],
      [
        19.562951,
        105.094165
      ],
      [
        19.563228,
        105.094417
      ],
      [
        19.563283,
        105.094459
      ],
      [
        19.563458,
        105.094512
      ],
      [
        19.563583,
        105.09454
      ],
      [
        19.563722,
        105.094564
      ],
      [
        19.564827,
        105.094768
      ],
      [
        19.565683,
        105.094941
      ],
      [
        19.565781,
        105.094974
      ],
      [
        19.56588,
        105.095049
      ],
      [
        19.566288,
        105.095442
      ],
      [
        19.566355,
        105.095488
      ],
      [
        19.566946,
        105.095671
      ],
      [
        19.567041,
        105.095669
      ],
      [
        19.567529,
        105.09555
      ],
      [
        19.567595,
        105.095541
      ],
      [
        19.567658,
        105.095543
      ],
      [
        19.568417,
        105.095714
      ],
      [
        19.568506,
        105.095746
      ],
      [
        19.568584,
        105.095794
      ],
      [
        19.569071,
        105.096275
      ],
      [
        19.569142,
        105.096313
      ],
      [
        19.569209,
        105.096324
      ],
      [
        19.569778,
        105.096191
      ],
      [
        19.56987,
        105.09619
      ],
      [
        19.569991,
        105.096207
      ],
      [
        19.570672,
        105.096368
      ],
      [
        19.57088,
        105.096394
      ],
      [
        19.571079,
        105.09641
      ],
      [
        19.571628,
        105.096388
      ],
      [
        19.572153,
        105.09737
      ],
      [
        19.572673,
        105.098267
      ],
      [
        19.572715,
        105.098326
      ],
      [
        19.573213,
        105.099045
      ],
      [
        19.573255,
        105.099091
      ],
      [
        19.573644,
        105.099437
      ],
      [
        19.573858,
        105.099429
      ],
      [
        19.574026,
        105.099424
      ],
      [
        19.574137,
        105.099417
      ],
      [
        19.574206,
        105.099398
      ],
      [
        19.574259,
        105.099371
      ],
      [
        19.574306,
        105.099333
      ],
      [
        19.574535,
        105.098989
      ],
      [
        19.574596,
        105.098939
      ],
      [
        19.574666,
        105.0989
      ],
      [
        19.57474,
        105.098884
      ],
      [
        19.574851,
        105.098873
      ],
      [
        19.575809,
        105.098934
      ],
      [
        19.575844,
        105.098927
      ],
      [
        19.575874,
        105.098904
      ],
      [
        19.576293,
        105.098351
      ],
      [
        19.576337,
        105.098315
      ],
      [
        19.576396,
        105.098289
      ],
      [
        19.576458,
        105.098272
      ],
      [
        19.576924,
        105.09823
      ],
      [
        19.577041,
        105.098215
      ],
      [
        19.577394,
        105.098155
      ],
      [
        19.577482,
        105.098147
      ],
      [
        19.577822,
        105.098175
      ],
      [
        19.577884,
        105.098197
      ],
      [
        19.578076,
        105.098299
      ],
      [
        19.578132,
        105.098343
      ],
      [
        19.578341,
        105.098538
      ],
      [
        19.578371,
        105.098561
      ],
      [
        19.578413,
        105.098565
      ],
      [
        19.578804,
        105.098493
      ],
      [
        19.578865,
        105.098482
      ],
      [
        19.578918,
        105.098484
      ],
      [
        19.57934,
        105.098666
      ],
      [
        19.579381,
        105.098701
      ],
      [
        19.579403,
        105.098734
      ],
      [
        19.579553,
        105.098962
      ],
      [
        19.579588,
        105.098997
      ],
      [
        19.580002,
        105.099142
      ],
      [
        19.58008,
        105.099172
      ],
      [
        19.581751,
        105.100059
      ],
      [
        19.581785,
        105.100093
      ],
      [
        19.581802,
        105.100146
      ],
      [
        19.581898,
        105.100386
      ],
      [
        19.581929,
        105.100424
      ],
      [
        19.582195,
        105.100603
      ],
      [
        19.582218,
        105.100642
      ],
      [
        19.582249,
        105.100725
      ],
      [
        19.582279,
        105.100762
      ],
      [
        19.582325,
        105.100786
      ],
      [
        19.582371,
        105.100782
      ],
      [
        19.582735,
        105.100505
      ],
      [
        19.58281,
        105.100442
      ],
      [
        19.582875,
        105.100365
      ],
      [
        19.5829,
        105.10032
      ],
      [
        19.582986,
        105.100113
      ],
      [
        19.58303,
        105.100056
      ],
      [
        19.583086,
        105.10003
      ],
      [
        19.583168,
        105.100034
      ],
      [
        19.583421,
        105.100054
      ],
      [
        19.583545,
        105.100026
      ],
      [
        19.583666,
        105.099975
      ],
      [
        19.583769,
        105.099881
      ],
      [
        19.583859,
        105.099741
      ],
      [
        19.583903,
        105.099625
      ],
      [
        19.583961,
        105.099276
      ],
      [
        19.583991,
        105.099182
      ],
      [
        19.584045,
        105.099099
      ],
      [
        19.584265,
        105.098816
      ],
      [
        19.584451,
        105.098633
      ],
      [
        19.58453,
        105.098593
      ],
      [
        19.584633,
        105.098568
      ],
      [
        19.584999,
        105.098532
      ],
      [
        19.585123,
        105.098538
      ],
      [
        19.585228,
        105.098553
      ],
      [
        19.585323,
        105.098573
      ],
      [
        19.58539,
        105.098573
      ],
      [
        19.585492,
        105.098546
      ],
      [
        19.585645,
        105.098519
      ],
      [
        19.58574,
        105.09851
      ],
      [
        19.58579,
        105.098518
      ],
      [
        19.585903,
        105.098546
      ],
      [
        19.586088,
        105.098556
      ]
    ]
  },
  "NA-T3-004": {
    "internalRoute": [
      [
        19.353329,
        105.449616
      ],
      [
        19.353932,
        105.450835
      ],
      [
        19.354154,
        105.451283
      ],
      [
        19.354147,
        105.451319
      ],
      [
        19.354188,
        105.451801
      ],
      [
        19.354195,
        105.451879
      ],
      [
        19.354239,
        105.452761
      ],
      [
        19.354284,
        105.453869
      ],
      [
        19.354294,
        105.454109
      ],
      [
        19.354418,
        105.455103
      ],
      [
        19.354446,
        105.455188
      ],
      [
        19.354553,
        105.45541
      ],
      [
        19.354579,
        105.455496
      ],
      [
        19.355196,
        105.455429
      ],
      [
        19.355266,
        105.455433
      ],
      [
        19.355349,
        105.455441
      ],
      [
        19.356321,
        105.45554
      ],
      [
        19.357162,
        105.455645
      ]
    ]
  },
  "NA-T3-005": {
    "internalRoute": [
      [
        19.627789,
        104.916472
      ],
      [
        19.627789,
        104.916472
      ],
      [
        19.627837,
        104.916432
      ],
      [
        19.627837,
        104.916432
      ],
      [
        19.628175,
        104.91611
      ],
      [
        19.628386,
        104.915895
      ],
      [
        19.628474,
        104.915787
      ],
      [
        19.628541,
        104.915683
      ],
      [
        19.628618,
        104.915544
      ],
      [
        19.6287,
        104.915362
      ],
      [
        19.628857,
        104.915072
      ],
      [
        19.628914,
        104.914995
      ],
      [
        19.628986,
        104.914925
      ],
      [
        19.629094,
        104.914832
      ],
      [
        19.629199,
        104.914734
      ],
      [
        19.629276,
        104.914653
      ],
      [
        19.629341,
        104.914602
      ],
      [
        19.629418,
        104.914571
      ],
      [
        19.629526,
        104.914549
      ],
      [
        19.629771,
        104.914519
      ],
      [
        19.629864,
        104.914496
      ],
      [
        19.629941,
        104.914467
      ],
      [
        19.63,
        104.914437
      ],
      [
        19.630061,
        104.91438
      ],
      [
        19.630117,
        104.914301
      ],
      [
        19.630211,
        104.91414
      ],
      [
        19.630306,
        104.913961
      ],
      [
        19.630371,
        104.913822
      ],
      [
        19.63045,
        104.913587
      ],
      [
        19.630476,
        104.913474
      ],
      [
        19.630483,
        104.913367
      ],
      [
        19.630483,
        104.913258
      ],
      [
        19.630496,
        104.913173
      ],
      [
        19.630526,
        104.913088
      ],
      [
        19.630583,
        104.913006
      ],
      [
        19.630656,
        104.912915
      ],
      [
        19.630738,
        104.912807
      ],
      [
        19.630793,
        104.912714
      ],
      [
        19.630853,
        104.912599
      ],
      [
        19.630908,
        104.912464
      ],
      [
        19.630951,
        104.912345
      ],
      [
        19.630982,
        104.912227
      ],
      [
        19.631076,
        104.911747
      ],
      [
        19.631096,
        104.911661
      ],
      [
        19.631124,
        104.911592
      ],
      [
        19.631163,
        104.911537
      ],
      [
        19.631233,
        104.911469
      ],
      [
        19.631343,
        104.911389
      ],
      [
        19.631429,
        104.911331
      ],
      [
        19.631518,
        104.911289
      ],
      [
        19.6316,
        104.911255
      ],
      [
        19.631667,
        104.911219
      ],
      [
        19.63171,
        104.911182
      ],
      [
        19.631756,
        104.911131
      ],
      [
        19.63193,
        104.910914
      ],
      [
        19.632259,
        104.910514
      ],
      [
        19.632309,
        104.910447
      ],
      [
        19.632349,
        104.910375
      ],
      [
        19.632405,
        104.91018
      ],
      [
        19.632434,
        104.910061
      ],
      [
        19.632463,
        104.909974
      ],
      [
        19.63249,
        104.909912
      ],
      [
        19.632526,
        104.909851
      ],
      [
        19.632571,
        104.909796
      ],
      [
        19.632635,
        104.909734
      ],
      [
        19.632697,
        104.909682
      ],
      [
        19.633017,
        104.909445
      ],
      [
        19.633435,
        104.909062
      ],
      [
        19.633628,
        104.908868
      ],
      [
        19.633819,
        104.908683
      ],
      [
        19.633975,
        104.908545
      ],
      [
        19.634103,
        104.908446
      ],
      [
        19.634208,
        104.908382
      ],
      [
        19.634321,
        104.908332
      ],
      [
        19.634413,
        104.908311
      ],
      [
        19.634508,
        104.9083
      ],
      [
        19.634807,
        104.908311
      ],
      [
        19.634999,
        104.908311
      ],
      [
        19.635128,
        104.908304
      ],
      [
        19.635267,
        104.908288
      ],
      [
        19.635365,
        104.908266
      ],
      [
        19.635462,
        104.908233
      ],
      [
        19.635569,
        104.908179
      ],
      [
        19.635709,
        104.908093
      ],
      [
        19.635569,
        104.908179
      ],
      [
        19.635462,
        104.908233
      ],
      [
        19.635365,
        104.908266
      ],
      [
        19.635267,
        104.908288
      ],
      [
        19.635128,
        104.908304
      ],
      [
        19.634999,
        104.908311
      ],
      [
        19.634807,
        104.908311
      ],
      [
        19.634508,
        104.9083
      ],
      [
        19.634413,
        104.908311
      ],
      [
        19.634321,
        104.908332
      ],
      [
        19.634208,
        104.908382
      ],
      [
        19.634103,
        104.908446
      ],
      [
        19.633975,
        104.908545
      ],
      [
        19.633819,
        104.908683
      ],
      [
        19.633628,
        104.908868
      ],
      [
        19.633435,
        104.909062
      ],
      [
        19.633017,
        104.909445
      ],
      [
        19.632697,
        104.909682
      ],
      [
        19.632635,
        104.909734
      ],
      [
        19.632571,
        104.909796
      ],
      [
        19.632526,
        104.909851
      ],
      [
        19.63249,
        104.909912
      ],
      [
        19.632463,
        104.909974
      ],
      [
        19.632434,
        104.910061
      ],
      [
        19.632405,
        104.91018
      ],
      [
        19.632349,
        104.910375
      ],
      [
        19.632309,
        104.910447
      ],
      [
        19.632259,
        104.910514
      ],
      [
        19.63193,
        104.910914
      ],
      [
        19.631756,
        104.911131
      ],
      [
        19.63171,
        104.911182
      ],
      [
        19.631667,
        104.911219
      ],
      [
        19.6316,
        104.911255
      ],
      [
        19.631518,
        104.911289
      ],
      [
        19.631429,
        104.911331
      ],
      [
        19.631343,
        104.911389
      ],
      [
        19.631233,
        104.911469
      ],
      [
        19.631163,
        104.911537
      ],
      [
        19.631124,
        104.911592
      ],
      [
        19.631096,
        104.911661
      ],
      [
        19.631076,
        104.911747
      ],
      [
        19.630982,
        104.912227
      ],
      [
        19.630951,
        104.912345
      ],
      [
        19.630908,
        104.912464
      ],
      [
        19.630853,
        104.912599
      ],
      [
        19.630793,
        104.912714
      ],
      [
        19.630738,
        104.912807
      ],
      [
        19.630656,
        104.912915
      ],
      [
        19.630583,
        104.913006
      ],
      [
        19.630526,
        104.913088
      ],
      [
        19.630496,
        104.913173
      ],
      [
        19.630483,
        104.913258
      ],
      [
        19.630483,
        104.913367
      ],
      [
        19.630476,
        104.913474
      ],
      [
        19.63045,
        104.913587
      ],
      [
        19.630371,
        104.913822
      ],
      [
        19.630306,
        104.913961
      ],
      [
        19.630211,
        104.91414
      ],
      [
        19.630117,
        104.914301
      ],
      [
        19.630061,
        104.91438
      ],
      [
        19.63,
        104.914437
      ],
      [
        19.629941,
        104.914467
      ],
      [
        19.629864,
        104.914496
      ],
      [
        19.629771,
        104.914519
      ],
      [
        19.629526,
        104.914549
      ],
      [
        19.629418,
        104.914571
      ],
      [
        19.629341,
        104.914602
      ],
      [
        19.629276,
        104.914653
      ],
      [
        19.629199,
        104.914734
      ],
      [
        19.629094,
        104.914832
      ],
      [
        19.628986,
        104.914925
      ],
      [
        19.628914,
        104.914995
      ],
      [
        19.628857,
        104.915072
      ],
      [
        19.6287,
        104.915362
      ],
      [
        19.628618,
        104.915544
      ],
      [
        19.628541,
        104.915683
      ],
      [
        19.628474,
        104.915787
      ],
      [
        19.628386,
        104.915895
      ],
      [
        19.628175,
        104.91611
      ],
      [
        19.627837,
        104.916432
      ],
      [
        19.627789,
        104.916472
      ],
      [
        19.627678,
        104.916552
      ],
      [
        19.62746,
        104.916677
      ],
      [
        19.627413,
        104.916718
      ],
      [
        19.627332,
        104.916806
      ],
      [
        19.627281,
        104.916846
      ],
      [
        19.627225,
        104.916874
      ],
      [
        19.627159,
        104.916899
      ],
      [
        19.627099,
        104.916916
      ],
      [
        19.626993,
        104.916941
      ],
      [
        19.626939,
        104.916963
      ],
      [
        19.626833,
        104.917026
      ],
      [
        19.626605,
        104.917199
      ],
      [
        19.626407,
        104.917295
      ],
      [
        19.626132,
        104.91735
      ],
      [
        19.625856,
        104.917529
      ],
      [
        19.625745,
        104.917583
      ],
      [
        19.625684,
        104.917623
      ],
      [
        19.625639,
        104.917712
      ],
      [
        19.625591,
        104.917765
      ],
      [
        19.62554,
        104.917792
      ],
      [
        19.625485,
        104.9178
      ],
      [
        19.625343,
        104.91783
      ],
      [
        19.625242,
        104.917894
      ],
      [
        19.625197,
        104.917969
      ],
      [
        19.625159,
        104.917988
      ],
      [
        19.625035,
        104.918001
      ],
      [
        19.624995,
        104.918017
      ],
      [
        19.624949,
        104.91805
      ],
      [
        19.624894,
        104.918114
      ],
      [
        19.624856,
        104.91817
      ],
      [
        19.624813,
        104.918248
      ],
      [
        19.624747,
        104.918326
      ],
      [
        19.624585,
        104.918479
      ],
      [
        19.624525,
        104.918543
      ],
      [
        19.624401,
        104.918632
      ],
      [
        19.62432,
        104.918677
      ],
      [
        19.624275,
        104.918693
      ],
      [
        19.624133,
        104.918699
      ],
      [
        19.624045,
        104.918742
      ],
      [
        19.623971,
        104.918793
      ],
      [
        19.623883,
        104.918844
      ],
      [
        19.623759,
        104.918908
      ],
      [
        19.623555,
        104.919004
      ],
      [
        19.623441,
        104.91909
      ],
      [
        19.623302,
        104.919254
      ],
      [
        19.623272,
        104.919278
      ],
      [
        19.623236,
        104.919291
      ],
      [
        19.623138,
        104.919308
      ],
      [
        19.623047,
        104.919326
      ],
      [
        19.622956,
        104.919364
      ],
      [
        19.622827,
        104.91945
      ],
      [
        19.622749,
        104.919498
      ],
      [
        19.622726,
        104.91956
      ],
      [
        19.622721,
        104.919608
      ],
      [
        19.622686,
        104.919654
      ],
      [
        19.622577,
        104.919756
      ],
      [
        19.62232,
        104.920017
      ],
      [
        19.622276,
        104.920051
      ],
      [
        19.622206,
        104.920075
      ],
      [
        19.622148,
        104.920104
      ],
      [
        19.622015,
        104.920146
      ],
      [
        19.621837,
        104.920155
      ],
      [
        19.621782,
        104.920146
      ],
      [
        19.621749,
        104.920152
      ],
      [
        19.621695,
        104.920177
      ],
      [
        19.62165,
        104.920206
      ],
      [
        19.621622,
        104.920218
      ],
      [
        19.621583,
        104.920221
      ],
      [
        19.621549,
        104.92021
      ],
      [
        19.621492,
        104.920177
      ],
      [
        19.62141,
        104.92012
      ],
      [
        19.621349,
        104.920069
      ],
      [
        19.621311,
        104.920049
      ],
      [
        19.621056,
        104.919965
      ],
      [
        19.620825,
        104.919865
      ],
      [
        19.620796,
        104.919857
      ],
      [
        19.620442,
        104.91989
      ],
      [
        19.620287,
        104.919951
      ],
      [
        19.620244,
        104.919982
      ],
      [
        19.620231,
        104.919996
      ],
      [
        19.62022,
        104.920028
      ],
      [
        19.620217,
        104.92012
      ],
      [
        19.620194,
        104.920171
      ],
      [
        19.62016,
        104.920207
      ],
      [
        19.620139,
        104.92024
      ],
      [
        19.620064,
        104.920384
      ],
      [
        19.620018,
        104.920425
      ],
      [
        19.619904,
        104.92047
      ],
      [
        19.619744,
        104.920514
      ],
      [
        19.619631,
        104.920598
      ],
      [
        19.619554,
        104.920645
      ],
      [
        19.619395,
        104.920728
      ],
      [
        19.619209,
        104.92075
      ],
      [
        19.619148,
        104.920761
      ],
      [
        19.619084,
        104.920785
      ],
      [
        19.619038,
        104.92081
      ],
      [
        19.618984,
        104.92085
      ],
      [
        19.618857,
        104.920924
      ],
      [
        19.618274,
        104.921365
      ],
      [
        19.617595,
        104.921917
      ],
      [
        19.617558,
        104.921955
      ],
      [
        19.61753,
        104.921994
      ],
      [
        19.617515,
        104.922025
      ],
      [
        19.617439,
        104.922216
      ],
      [
        19.617412,
        104.92225
      ],
      [
        19.617331,
        104.922329
      ],
      [
        19.61692,
        104.922698
      ],
      [
        19.616522,
        104.923123
      ],
      [
        19.616423,
        104.923222
      ],
      [
        19.616243,
        104.92335
      ],
      [
        19.616148,
        104.923411
      ],
      [
        19.616007,
        104.923489
      ],
      [
        19.615532,
        104.923656
      ],
      [
        19.614353,
        104.923999
      ],
      [
        19.613973,
        104.924139
      ],
      [
        19.613973,
        104.924328
      ],
      [
        19.61391,
        104.924421
      ],
      [
        19.614148,
        104.924601
      ],
      [
        19.614363,
        104.92479
      ],
      [
        19.614592,
        104.925013
      ],
      [
        19.614978,
        104.925489
      ],
      [
        19.615272,
        104.925898
      ],
      [
        19.615566,
        104.926303
      ],
      [
        19.615865,
        104.926654
      ],
      [
        19.616103,
        104.926896
      ],
      [
        19.617063,
        104.927762
      ],
      [
        19.617945,
        104.928609
      ],
      [
        19.618011,
        104.928671
      ],
      [
        19.618749,
        104.929352
      ],
      [
        19.619397,
        104.929988
      ],
      [
        19.619496,
        104.930085
      ],
      [
        19.619972,
        104.930468
      ],
      [
        19.620493,
        104.930876
      ],
      [
        19.621377,
        104.931552
      ],
      [
        19.622125,
        104.932138
      ],
      [
        19.622332,
        104.932265
      ],
      [
        19.622693,
        104.932534
      ],
      [
        19.622832,
        104.932649
      ],
      [
        19.622946,
        104.932767
      ],
      [
        19.62305,
        104.932895
      ],
      [
        19.623136,
        104.933015
      ],
      [
        19.623332,
        104.933282
      ],
      [
        19.623825,
        104.933931
      ],
      [
        19.624071,
        104.93432
      ],
      [
        19.624219,
        104.934209
      ],
      [
        19.624798,
        104.933692
      ],
      [
        19.625091,
        104.933459
      ],
      [
        19.625236,
        104.933349
      ],
      [
        19.625314,
        104.933309
      ],
      [
        19.625401,
        104.933277
      ],
      [
        19.625477,
        104.933259
      ],
      [
        19.625528,
        104.933258
      ],
      [
        19.625574,
        104.93326
      ],
      [
        19.625629,
        104.933272
      ],
      [
        19.625792,
        104.933318
      ],
      [
        19.625873,
        104.933334
      ],
      [
        19.626062,
        104.93336
      ],
      [
        19.626629,
        104.933424
      ],
      [
        19.626898,
        104.933464
      ],
      [
        19.626979,
        104.93347
      ],
      [
        19.627144,
        104.93347
      ],
      [
        19.627175,
        104.933476
      ],
      [
        19.6272,
        104.933486
      ],
      [
        19.627217,
        104.933504
      ],
      [
        19.627266,
        104.933521
      ],
      [
        19.627304,
        104.933541
      ],
      [
        19.627358,
        104.933581
      ],
      [
        19.627429,
        104.933621
      ],
      [
        19.627471,
        104.93364
      ],
      [
        19.627512,
        104.933651
      ],
      [
        19.627575,
        104.933657
      ],
      [
        19.627632,
        104.933657
      ],
      [
        19.627718,
        104.933628
      ],
      [
        19.627743,
        104.9336
      ],
      [
        19.627756,
        104.933568
      ],
      [
        19.627753,
        104.933556
      ],
      [
        19.627818,
        104.933585
      ],
      [
        19.627863,
        104.933617
      ],
      [
        19.627903,
        104.933659
      ],
      [
        19.627928,
        104.9337
      ],
      [
        19.627977,
        104.933805
      ],
      [
        19.627999,
        104.933836
      ],
      [
        19.628036,
        104.93386
      ],
      [
        19.628076,
        104.933875
      ],
      [
        19.628199,
        104.933903
      ],
      [
        19.628313,
        104.933919
      ],
      [
        19.628329,
        104.93393
      ],
      [
        19.62834,
        104.934005
      ],
      [
        19.628354,
        104.934041
      ],
      [
        19.62837,
        104.934054
      ],
      [
        19.628405,
        104.934065
      ],
      [
        19.628442,
        104.934064
      ],
      [
        19.628455,
        104.934057
      ],
      [
        19.628489,
        104.934012
      ],
      [
        19.628536,
        104.933968
      ],
      [
        19.628601,
        104.933939
      ],
      [
        19.628621,
        104.93392
      ],
      [
        19.628629,
        104.933907
      ],
      [
        19.62864,
        104.933872
      ],
      [
        19.628652,
        104.933779
      ],
      [
        19.628661,
        104.933752
      ],
      [
        19.628676,
        104.933728
      ],
      [
        19.62869,
        104.933716
      ],
      [
        19.628708,
        104.933708
      ],
      [
        19.628855,
        104.933706
      ],
      [
        19.628872,
        104.933709
      ],
      [
        19.628884,
        104.933716
      ]
    ]
  },
  "NA-T3-006": {
    "internalRoute": [
      [
        19.142031,
        105.668697
      ],
      [
        19.141755,
        105.668485
      ],
      [
        19.141213,
        105.668116
      ],
      [
        19.141186,
        105.668107
      ],
      [
        19.141163,
        105.668103
      ],
      [
        19.141141,
        105.668111
      ],
      [
        19.141126,
        105.668124
      ],
      [
        19.140409,
        105.669149
      ],
      [
        19.138975,
        105.671321
      ],
      [
        19.137518,
        105.673538
      ],
      [
        19.139938,
        105.67234
      ],
      [
        19.141595,
        105.671455
      ],
      [
        19.142622,
        105.6709
      ],
      [
        19.142867,
        105.670799
      ],
      [
        19.143123,
        105.670726
      ],
      [
        19.143296,
        105.670694
      ],
      [
        19.143548,
        105.670692
      ],
      [
        19.144878,
        105.671008
      ],
      [
        19.144712,
        105.671764
      ],
      [
        19.144725,
        105.671935
      ],
      [
        19.144772,
        105.672111
      ],
      [
        19.144836,
        105.672279
      ],
      [
        19.145517,
        105.67312
      ],
      [
        19.147669,
        105.675776
      ],
      [
        19.14833,
        105.676578
      ],
      [
        19.14845,
        105.676672
      ],
      [
        19.148755,
        105.676858
      ],
      [
        19.149046,
        105.676216
      ],
      [
        19.149132,
        105.675973
      ]
    ]
  }
};
  const REAL_OSRM_SURVEY_ROUTES = {"ROUTE_01":{"distanceKm":140.74,"coordinates":[[18.803442,105.724683],[18.803257,105.724786],[18.80378,105.725797],[18.799695,105.72838],[18.797692,105.730059],[18.792524,105.722745],[18.789082,105.71413],[18.78858,105.712354],[18.787509,105.697723],[18.779844,105.696289],[18.7501,105.691835],[18.743477,105.687072],[18.730496,105.680745],[18.728373,105.679468],[18.71423,105.667487],[18.709901,105.66922],[18.6993,105.674641],[18.698276,105.674961],[18.679942,105.674416],[18.6802,105.669674],[18.680495,105.668254],[18.680064,105.668133],[18.679868,105.66774],[18.679422,105.667897],[18.679171,105.667593],[18.678805,105.667867],[18.678558,105.667544],[18.677351,105.668437],[18.676688,105.668626],[18.676484,105.674322],[18.66573,105.674018],[18.665566,105.685545],[18.665299,105.68915],[18.664508,105.690179],[18.659244,105.694592],[18.660037,105.6957],[18.659463,105.695851],[18.659413,105.697352],[18.658684,105.697255],[18.658736,105.696431],[18.658379,105.695982],[18.658793,105.695546],[18.658656,105.695278],[18.66561,105.689638],[18.66607,105.664539],[18.667001,105.664289],[18.6678,105.652436],[18.667672,105.651616],[18.666093,105.648097],[18.670345,105.634957],[18.670677,105.633168],[18.663391,105.632285],[18.660915,105.630755],[18.658596,105.630765],[18.64752,105.628548],[18.645065,105.627629],[18.642311,105.626209],[18.640408,105.627775],[18.638176,105.627904],[18.63383,105.630348],[18.634282,105.632168],[18.634179,105.633448],[18.636259,105.634488],[18.637344,105.632131],[18.634266,105.630076],[18.638176,105.627904],[18.640408,105.627775],[18.642311,105.626209],[18.645065,105.627629],[18.64752,105.628548],[18.658596,105.630765],[18.66011,105.6308],[18.667602,105.620032],[18.668765,105.619143],[18.66998,105.618665],[18.672589,105.618527],[18.673299,105.614293],[18.674191,105.611706],[18.678729,105.606632],[18.678897,105.605492],[18.677495,105.592399],[18.678904,105.589204],[18.680211,105.584499],[18.684537,105.574688],[18.685363,105.571249],[18.68491,105.565196],[18.684343,105.56518],[18.683113,105.564251],[18.676334,105.558009],[18.673365,105.556333],[18.672925,105.555347],[18.673534,105.554026],[18.674605,105.554799],[18.674088,105.555627],[18.67461,105.554815],[18.67423,105.554374],[18.673534,105.554026],[18.672958,105.555218],[18.672977,105.555726],[18.673365,105.556333],[18.673253,105.556712],[18.67396,105.556684],[18.676334,105.558009],[18.683113,105.564251],[18.684343,105.56518],[18.68491,105.565196],[18.686185,105.56164],[18.686185,105.560092],[18.685638,105.557629],[18.686016,105.554518],[18.686576,105.553612],[18.68898,105.551577],[18.690018,105.549566],[18.690201,105.548495],[18.69006,105.544362],[18.691161,105.538258],[18.693692,105.529947],[18.697142,105.523069],[18.698839,105.514747],[18.698631,105.50735],[18.697685,105.499647],[18.697765,105.498579],[18.69993,105.497897],[18.701451,105.495687],[18.704172,105.497463],[18.707312,105.499956],[18.712673,105.505719],[18.7137,105.506242],[18.714133,105.507658],[18.715255,105.507717],[18.715251,105.508115],[18.716174,105.509486],[18.717055,105.508449],[18.717504,105.506968],[18.718584,105.507022],[18.720727,105.508727],[18.721383,105.509709],[18.721164,105.511311],[18.720331,105.511799],[18.71947,105.512765],[18.721284,105.511051],[18.721377,105.509657],[18.720727,105.508727],[18.718584,105.507022],[18.717468,105.506969],[18.717055,105.508449],[18.716174,105.509486],[18.715251,105.508115],[18.715255,105.507717],[18.714133,105.507658],[18.7137,105.506242],[18.712673,105.505719],[18.707312,105.499956],[18.704172,105.497463],[18.701451,105.495687],[18.69993,105.497897],[18.697765,105.498579],[18.697685,105.499647],[18.698631,105.50735],[18.698901,105.514314],[18.697176,105.522949],[18.693692,105.529947],[18.691161,105.538258],[18.69006,105.544362],[18.690201,105.548495],[18.690018,105.549566],[18.689321,105.551139],[18.686373,105.553828],[18.68594,105.554911],[18.685638,105.557629],[18.686185,105.560092],[18.686218,105.561314],[18.684887,105.565384],[18.685363,105.571249],[18.684422,105.575064],[18.682215,105.579981],[18.684198,105.581034],[18.684848,105.58171],[18.692197,105.593095],[18.698211,105.603458],[18.702354,105.609962],[18.702794,105.611862],[18.702668,105.621069],[18.703186,105.625408],[18.709933,105.62868],[18.711899,105.629391],[18.735943,105.632424],[18.779254,105.631894],[18.781746,105.632231],[18.787583,105.634556],[18.789872,105.636102],[18.791488,105.637801],[18.79408,105.642068],[18.794197,105.642958],[18.793779,105.645301],[18.794771,105.649247],[18.811261,105.653053],[18.840453,105.651735],[18.847775,105.652013],[18.854327,105.651217],[18.855649,105.650416],[18.860439,105.645468],[18.866997,105.627172],[18.868139,105.624747],[18.872127,105.617964],[18.873164,105.617315],[18.876028,105.616462],[18.876957,105.615663],[18.879873,105.608432],[18.880639,105.605192],[18.882508,105.602314],[18.88505,105.600804],[18.886763,105.600644],[18.897478,105.602191],[18.903484,105.604148],[18.910507,105.605927],[18.914125,105.607096],[18.914952,105.604359],[18.916609,105.603474],[18.921339,105.60214],[18.920601,105.599588],[18.921408,105.599274],[18.919792,105.593917],[18.919311,105.593172],[18.916603,105.593917],[18.916529,105.592613],[18.916331,105.599677],[18.913905,105.607016],[18.916787,105.607979],[18.920686,105.608978],[18.921905,105.609087],[18.942,105.604455],[18.951442,105.602929],[18.965168,105.601234],[18.970531,105.600832],[18.973669,105.601031],[18.982001,105.600522],[19.003474,105.593574],[19.004393,105.592711],[19.005215,105.590476],[19.006686,105.588288],[19.007646,105.587942],[19.009602,105.58836],[19.01072,105.587763],[19.009828,105.58556],[19.010565,105.58088],[19.01048,105.572638],[19.008744,105.564523],[19.008718,105.561052],[19.009573,105.53489],[19.008858,105.528345],[19.010197,105.523469],[19.010283,105.521639],[19.009167,105.519853],[19.00793,105.515278],[19.007114,105.510249],[19.005234,105.502269],[19.004234,105.500184],[19.001681,105.497806],[19.000998,105.495382],[19.000191,105.486082],[18.999596,105.483149],[18.999835,105.481492],[18.998805,105.479224],[18.99914,105.47519],[18.998489,105.471953],[19.004099,105.470722],[19.005954,105.470977],[19.00845,105.471954],[19.010009,105.466882],[19.011273,105.461102],[19.012197,105.458099]]},"ROUTE_02":{"distanceKm":246.73,"coordinates":[[18.757904,105.313788],[18.758503,105.312935],[18.758534,105.31194],[18.758907,105.311355],[18.758498,105.309515],[18.760454,105.30822],[18.762272,105.306066],[18.763712,105.306281],[18.765122,105.30557],[18.766085,105.305414],[18.767531,105.304337],[18.770701,105.304167],[18.772426,105.303097],[18.774152,105.302453],[18.775646,105.301123],[18.777657,105.301635],[18.779975,105.301769],[18.782883,105.303928],[18.784308,105.304328],[18.787102,105.304642],[18.790065,105.303818],[18.790214,105.306514],[18.79002,105.310843],[18.790474,105.313579],[18.791165,105.314687],[18.790953,105.317024],[18.791285,105.318804],[18.791273,105.321503],[18.791036,105.322096],[18.787612,105.326607],[18.785146,105.331348],[18.784104,105.332737],[18.784312,105.333148],[18.784797,105.333507],[18.785881,105.333754],[18.787602,105.333426],[18.79283,105.335044],[18.795377,105.334717],[18.79712,105.335499],[18.798928,105.335039],[18.799326,105.333946],[18.799789,105.333641],[18.802157,105.334884],[18.804061,105.335307],[18.806631,105.336928],[18.809009,105.339016],[18.809308,105.339596],[18.809246,105.341038],[18.811226,105.342983],[18.813216,105.343494],[18.815879,105.34326],[18.822706,105.344379],[18.834012,105.348432],[18.837634,105.35003],[18.838739,105.350953],[18.839803,105.352698],[18.841154,105.354157],[18.8452,105.356042],[18.849565,105.35866],[18.853259,105.360069],[18.857562,105.363493],[18.859014,105.363741],[18.859794,105.364671],[18.861321,105.363314],[18.861492,105.361156],[18.862466,105.359882],[18.864148,105.360305],[18.868467,105.362756],[18.870751,105.36261],[18.871277,105.362818],[18.871138,105.36381],[18.873534,105.363974],[18.877407,105.365007],[18.880629,105.366483],[18.877472,105.380707],[18.879004,105.381036],[18.882295,105.383039],[18.882636,105.383307],[18.882194,105.38437],[18.880983,105.383473],[18.876833,105.383187],[18.882317,105.358262],[18.883245,105.354853],[18.885643,105.35088],[18.895351,105.351138],[18.896179,105.341972],[18.897559,105.333608],[18.898985,105.326568],[18.899492,105.322572],[18.90069,105.319182],[18.901254,105.316338],[18.899786,105.314918],[18.89936,105.313934],[18.896608,105.301675],[18.897219,105.294364],[18.897645,105.293645],[18.898222,105.293351],[18.903687,105.29384],[18.904481,105.293693],[18.904949,105.293157],[18.905038,105.292282],[18.904317,105.289332],[18.905956,105.283979],[18.908261,105.274491],[18.90848,105.268878],[18.910469,105.264555],[18.910277,105.263196],[18.908785,105.261213],[18.908491,105.260623],[18.908553,105.260069],[18.908875,105.259525],[18.91056,105.258146],[18.911117,105.257259],[18.913057,105.25284],[18.913167,105.251934],[18.912788,105.247312],[18.913007,105.244741],[18.912525,105.241709],[18.912584,105.240713],[18.912873,105.23977],[18.913804,105.238495],[18.917453,105.236131],[18.922919,105.230897],[18.925615,105.224601],[18.926245,105.210216],[18.928124,105.204194],[18.931119,105.199736],[18.931335,105.198877],[18.931144,105.197411],[18.930107,105.194836],[18.93176,105.187582],[18.931507,105.182981],[18.931807,105.182242],[18.933104,105.180656],[18.933284,105.17971],[18.933166,105.176704],[18.932278,105.173423],[18.933883,105.163624],[18.933549,105.159676],[18.934146,105.158102],[18.935629,105.15636],[18.936445,105.155842],[18.938586,105.155176],[18.939243,105.154537],[18.93953,105.153607],[18.939307,105.152534],[18.937657,105.150061],[18.935566,105.144823],[18.935324,105.1418],[18.93504,105.140947],[18.934491,105.140115],[18.928233,105.133801],[18.927123,105.131291],[18.923591,105.125545],[18.922972,105.122852],[18.923104,105.121213],[18.92555,105.11649],[18.926139,105.115889],[18.928382,105.114604],[18.929029,105.113523],[18.930411,105.107652],[18.93033,105.106021],[18.929437,105.103875],[18.929518,105.102674],[18.931548,105.094348],[18.930493,105.087061],[18.93771,105.072127],[18.937385,105.069552],[18.937467,105.067921],[18.93836,105.06629],[18.948013,105.055706],[18.948546,105.053356],[18.950008,105.051323],[18.95055,105.047295],[18.951891,105.045716],[18.954275,105.040826],[18.959353,105.033508],[18.963908,105.028435],[18.970019,105.025778],[18.972091,105.02243],[18.972939,105.0199],[18.973431,105.017042],[18.973226,105.014567],[18.97342,105.013477],[18.974903,105.010805],[18.976788,105.008828],[18.977166,105.007859],[18.976991,105.006812],[18.973875,105.001297],[18.973694,105.000304],[18.974139,104.999287],[18.977944,104.996344],[18.979116,104.99406],[18.979674,104.993553],[18.981979,104.993452],[18.983857,104.992148],[18.984827,104.991856],[18.989439,104.991732],[18.991943,104.991953],[18.99433,104.991665],[18.994624,104.991095],[18.994303,104.990175],[18.994175,104.98852],[18.994354,104.988029],[18.994672,104.987838],[18.995696,104.98794],[18.996512,104.987238],[18.996493,104.985696],[18.997183,104.984802],[19.002236,104.982323],[19.003112,104.98215],[19.008471,104.983286],[19.017076,104.983944],[19.018462,104.983403],[19.020067,104.981826],[19.020528,104.980817],[19.020486,104.977289],[19.021179,104.975289],[19.02769,104.966791],[19.028294,104.964158],[19.02858,104.95684],[19.027117,104.953511],[19.027659,104.951184],[19.027789,104.948638],[19.026722,104.945713],[19.026518,104.944199],[19.026906,104.942204],[19.028241,104.938923],[19.0286,104.93417],[19.030068,104.931447],[19.033182,104.92976],[19.035629,104.929339],[19.036115,104.928937],[19.03711,104.925115],[19.037334,104.922436],[19.03734,104.919206],[19.036747,104.91535],[19.038225,104.912129],[19.039157,104.907962],[19.040786,104.905864],[19.042743,104.901964],[19.042804,104.900774],[19.041879,104.89973],[19.043282,104.896229],[19.043356,104.893192],[19.04365,104.892444],[19.045857,104.889457],[19.048642,104.887105],[19.050088,104.886441],[19.050731,104.885781],[19.052428,104.876493],[19.052425,104.876221],[19.050616,104.875981],[19.043235,104.868144],[19.040479,104.865681],[19.036704,104.863346],[19.031238,104.862623],[19.028991,104.863274],[19.026156,104.861852],[19.022774,104.861186],[19.02156,104.859007],[19.018659,104.856549],[19.015232,104.851475],[19.012422,104.849803],[19.010956,104.849663],[19.009123,104.848324],[19.008122,104.846408],[19.007374,104.842227],[19.006612,104.841326],[19.00626,104.840294],[19.005422,104.839014],[19.005387,104.837936],[19.005803,104.836784],[19.005099,104.835824],[19.002326,104.835892],[19.000992,104.835358],[18.99969,104.835184],[18.996662,104.835703],[18.99561,104.83709],[18.993855,104.837528],[18.992648,104.837481],[18.99182,104.838377],[18.990176,104.838534],[18.990364,104.838793],[18.991382,104.83887],[18.991471,104.839537],[18.989352,104.842332],[18.988649,104.842548],[18.987192,104.841875],[18.987021,104.841212],[18.987334,104.840663],[18.986456,104.840158],[18.986583,104.839182],[18.986045,104.839461],[18.985477,104.840728],[18.98547,104.841703],[18.985181,104.84203],[18.984123,104.841717],[18.983201,104.841752],[18.982198,104.84121],[18.97968,104.839402],[18.979964,104.836822],[18.979226,104.836253],[18.976991,104.836138],[18.975816,104.835776],[18.975611,104.836092],[18.975689,104.836889],[18.974861,104.838006],[18.973326,104.836596],[18.972527,104.835011],[18.971862,104.834442],[18.971068,104.834723],[18.970682,104.835744],[18.969585,104.834926],[18.96891,104.835554],[18.966715,104.83631],[18.96603,104.836265],[18.965755,104.835865],[18.965755,104.834202],[18.96506,104.83241],[18.965181,104.83145],[18.964075,104.82976],[18.964292,104.829318],[18.96498,104.829516],[18.965663,104.829197],[18.965831,104.827872],[18.964126,104.827341],[18.963426,104.825571],[18.9637,104.824085],[18.96509,104.823704],[18.965055,104.823092],[18.964836,104.822626],[18.964035,104.822138],[18.962183,104.820029],[18.961107,104.819193],[18.961224,104.818425],[18.962007,104.817326],[18.962016,104.816693],[18.96257,104.815797],[18.961782,104.814173],[18.961011,104.814012],[18.961809,104.813263],[18.962315,104.813273],[18.96246,104.812977],[18.962256,104.811746],[18.961601,104.81162],[18.961294,104.811307],[18.961345,104.810077],[18.963959,104.805937],[18.96456,104.80465],[18.964913,104.802901],[18.966359,104.802868],[18.96737,104.802535],[18.96816,104.801843],[18.967897,104.80071],[18.969575,104.800585],[18.967897,104.80071],[18.96816,104.801843],[18.96737,104.802535],[18.966359,104.802868],[18.964913,104.802901],[18.96456,104.80465],[18.963959,104.805937],[18.962232,104.808444],[18.961311,104.810299],[18.961344,104.811425],[18.962256,104.811746],[18.96246,104.812977],[18.962315,104.813273],[18.961809,104.813263],[18.961011,104.814012],[18.961782,104.814173],[18.96257,104.815797],[18.962016,104.816693],[18.962007,104.817326],[18.961224,104.818425],[18.961107,104.819193],[18.962183,104.820029],[18.964035,104.822138],[18.964836,104.822626],[18.965055,104.823092],[18.96509,104.823704],[18.9637,104.824085],[18.963426,104.825571],[18.964126,104.827341],[18.965831,104.827872],[18.965663,104.829197],[18.96498,104.829516],[18.964292,104.829318],[18.964075,104.82976],[18.965181,104.83145],[18.96506,104.83241],[18.965755,104.834202],[18.965755,104.835865],[18.96603,104.836265],[18.966715,104.83631],[18.96891,104.835554],[18.969585,104.834926],[18.970682,104.835744],[18.971068,104.834723],[18.971862,104.834442],[18.972527,104.835011],[18.973326,104.836596],[18.974861,104.838006],[18.975689,104.836889],[18.975611,104.836092],[18.975816,104.835776],[18.976991,104.836138],[18.979226,104.836253],[18.979964,104.836822],[18.97968,104.839402],[18.982198,104.84121],[18.983201,104.841752],[18.984123,104.841717],[18.985181,104.84203],[18.98547,104.841703],[18.985477,104.840728],[18.986045,104.839461],[18.986583,104.839182],[18.986456,104.840158],[18.987334,104.840663],[18.987021,104.841212],[18.987192,104.841875],[18.988649,104.842548],[18.989352,104.842332],[18.991471,104.839537],[18.991382,104.83887],[18.990364,104.838793],[18.990176,104.838534],[18.99182,104.838377],[18.992648,104.837481],[18.993855,104.837528],[18.99561,104.83709],[18.996662,104.835703],[18.99969,104.835184],[19.000992,104.835358],[19.002326,104.835892],[19.005099,104.835824],[19.005803,104.836784],[19.005387,104.837936],[19.005422,104.839014],[19.00626,104.840294],[19.006612,104.841326],[19.007374,104.842227],[19.008122,104.846408],[19.009123,104.848324],[19.010956,104.849663],[19.012422,104.849803],[19.015232,104.851475],[19.018659,104.856549],[19.02156,104.859007],[19.022774,104.861186],[19.026156,104.861852],[19.028991,104.863274],[19.031238,104.862623],[19.036704,104.863346],[19.040479,104.865681],[19.043235,104.868144],[19.050616,104.875981],[19.052425,104.876221],[19.052748,104.873608],[19.053606,104.870576],[19.055706,104.867756],[19.062265,104.861777],[19.069772,104.851111],[19.069701,104.849643],[19.068301,104.847276],[19.06741,104.845045],[19.066642,104.844363],[19.065092,104.844005],[19.06459,104.843563],[19.063122,104.838616],[19.061863,104.836069],[19.060715,104.832683],[19.060758,104.83209],[19.061981,104.831118],[19.065507,104.830481],[19.067071,104.830954],[19.069445,104.83101],[19.072512,104.831923],[19.073082,104.831935],[19.073481,104.831674],[19.074143,104.830177],[19.076024,104.82777],[19.076051,104.827186],[19.075545,104.826397],[19.075529,104.8259],[19.076636,104.82546],[19.077003,104.824916],[19.076721,104.822674],[19.077863,104.821687],[19.078537,104.819906],[19.080168,104.817172],[19.080077,104.815155],[19.083563,104.810499],[19.084241,104.808766],[19.084904,104.80494],[19.085841,104.803428],[19.085628,104.802136],[19.086808,104.801473],[19.087391,104.800739],[19.087534,104.799521],[19.087265,104.798462],[19.088007,104.797728],[19.087995,104.796594],[19.088981,104.795019],[19.08947,104.794739],[19.090572,104.795516],[19.09248,104.795718],[19.092962,104.796712],[19.094643,104.796095],[19.098006,104.796375],[19.100258,104.794268],[19.100981,104.793134],[19.101901,104.792579],[19.103028,104.791417],[19.104529,104.789383],[19.1055,104.788807],[19.108684,104.788148],[19.108851,104.787679],[19.108868,104.78113],[19.109633,104.780348],[19.111324,104.779586],[19.112504,104.778158],[19.115495,104.777023],[19.115991,104.776361],[19.116101,104.775477],[19.116635,104.77466],[19.116646,104.773907],[19.116194,104.77287],[19.116129,104.772047],[19.115764,104.771596],[19.114599,104.771036],[19.11442,104.770099],[19.113988,104.769492],[19.114543,104.768142],[19.113366,104.766595],[19.11255,104.766204],[19.112547,104.765592],[19.115523,104.763844],[19.116382,104.762254],[19.116874,104.760432],[19.11983,104.759158],[19.120738,104.758488],[19.121736,104.758525],[19.125953,104.759987],[19.12704,104.759915],[19.129691,104.754593],[19.13189,104.75227],[19.132771,104.750673],[19.133222,104.749062],[19.134369,104.747652],[19.134113,104.744317],[19.133383,104.743024],[19.132928,104.740714],[19.133454,104.73916],[19.133523,104.73682],[19.133206,104.736048],[19.133243,104.735075],[19.132607,104.733679],[19.132288,104.731995],[19.132611,104.729356],[19.131714,104.726186],[19.129922,104.725002],[19.129663,104.724368],[19.129755,104.723784],[19.130362,104.72247],[19.131457,104.722092],[19.13419,104.717555],[19.135147,104.716391],[19.135299,104.714585],[19.135994,104.71271],[19.136465,104.712396],[19.137451,104.712305],[19.139568,104.710235],[19.141045,104.706981],[19.141324,104.705568],[19.141925,104.70476],[19.141988,104.703539],[19.143035,104.70232],[19.144638,104.69601],[19.146451,104.690703],[19.150304,104.686071],[19.155245,104.681184],[19.155803,104.679941],[19.157338,104.678711],[19.159,104.674694],[19.159177,104.671083],[19.158431,104.67025],[19.15814,104.66923],[19.15853,104.666981],[19.159945,104.662431],[19.159531,104.660832],[19.160092,104.659415],[19.162114,104.656663],[19.164057,104.651168],[19.164411,104.65079],[19.164855,104.650717],[19.166814,104.651968],[19.168297,104.651932],[19.170943,104.64883],[19.171243,104.647455],[19.170876,104.646349],[19.17128,104.644532],[19.170618,104.643106],[19.170688,104.641859],[19.171663,104.639137],[19.172691,104.637618],[19.173159,104.636419],[19.173048,104.634377],[19.17371,104.632598],[19.173791,104.631681],[19.174272,104.631111],[19.174014,104.629862],[19.1729,104.629027],[19.17277,104.628341],[19.17355,104.627325],[19.173767,104.625985],[19.174185,104.625073],[19.175243,104.624293],[19.17534,104.622766],[19.175759,104.621483],[19.175762,104.619216],[19.176701,104.617283],[19.178026,104.615583],[19.179769,104.614145],[19.180429,104.613748],[19.180569,104.613894],[19.180429,104.613748],[19.181584,104.61298],[19.182256,104.612002],[19.182212,104.607879],[19.181178,104.606323],[19.181208,104.605279],[19.180531,104.603523],[19.180453,104.597136],[19.180866,104.595567],[19.181856,104.594249],[19.182883,104.59208],[19.182956,104.590772],[19.183823,104.588838],[19.186302,104.585836],[19.186695,104.584855],[19.187618,104.584473],[19.189172,104.582818],[19.189084,104.582349],[19.188275,104.582024],[19.18827,104.58161],[19.191281,104.579559],[19.190827,104.578128],[19.191764,104.577227],[19.192049,104.575518],[19.193041,104.574848],[19.194092,104.573254],[19.196572,104.572562],[19.197474,104.57154],[19.1989,104.568839],[19.199758,104.56772],[19.200091,104.566474],[19.200906,104.565296],[19.201643,104.563389],[19.202231,104.562968],[19.203156,104.561297],[19.205177,104.558947],[19.205379,104.558049],[19.207001,104.555466],[19.208738,104.55446],[19.209987,104.55262],[19.211886,104.550536],[19.213523,104.550257],[19.214764,104.549364],[19.214799,104.546987],[19.215088,104.545923],[19.218211,104.542881],[19.219072,104.542669],[19.219452,104.542303],[19.219095,104.538919],[19.220389,104.536648],[19.22156,104.5357],[19.224586,104.534475],[19.225999,104.533061],[19.227539,104.532208],[19.229659,104.532953],[19.230608,104.532884],[19.232039,104.533265],[19.232815,104.533885],[19.233322,104.533649],[19.235914,104.528899],[19.234701,104.525868],[19.234351,104.522872],[19.234512,104.519907],[19.235979,104.517653],[19.237646,104.517334],[19.239294,104.515607],[19.240786,104.514687],[19.243007,104.512689],[19.243841,104.510779],[19.243674,104.50883],[19.245266,104.504268],[19.247444,104.500049],[19.2493,104.498052],[19.251673,104.496447],[19.255843,104.496321],[19.259536,104.495244],[19.260957,104.494179],[19.261895,104.492584],[19.26188,104.491038],[19.258927,104.487176],[19.257842,104.484419],[19.257765,104.483365],[19.258235,104.480329],[19.259807,104.476834],[19.261336,104.475156],[19.262567,104.474367],[19.263589,104.473002],[19.264328,104.467944],[19.26406,104.465456],[19.263364,104.462416],[19.263648,104.460595],[19.264385,104.459189],[19.266057,104.456934],[19.269194,104.45547],[19.271689,104.453804],[19.271804,104.453257],[19.271357,104.452009],[19.271743,104.450402],[19.272503,104.448783],[19.274425,104.446157],[19.277457,104.443666],[19.281504,104.439464],[19.284464,104.435354],[19.285751,104.432285],[19.285841,104.431415],[19.285206,104.42923],[19.281408,104.423736],[19.280482,104.421528],[19.278553,104.419143],[19.274686,104.412428],[19.273729,104.409862],[19.273296,104.409875],[19.272655,104.410759],[19.272004,104.411065],[19.270236,104.411201],[19.26573,104.408483],[19.264126,104.407103],[19.263054,104.405653],[19.261559,104.404586],[19.259888,104.403882],[19.258708,104.403689],[19.256542,104.404029],[19.25415,104.40288],[19.254182,104.401779],[19.253328,104.400587],[19.25359,104.400186],[19.254554,104.400307],[19.255148,104.399061],[19.256405,104.39851],[19.25689,104.397457],[19.257008,104.396113],[19.256822,104.395076],[19.257695,104.391332],[19.258672,104.38974],[19.259652,104.388849],[19.260879,104.386296],[19.262723,104.384623],[19.267093,104.381887],[19.267873,104.380878],[19.269086,104.380404],[19.270049,104.379169],[19.270953,104.378572],[19.273207,104.375974],[19.275539,104.371555],[19.275332,104.369015],[19.275549,104.368096],[19.275273,104.367102],[19.275332,104.365212],[19.274916,104.362921],[19.275628,104.361854],[19.275757,104.359721],[19.275433,104.358842],[19.274282,104.358254],[19.274092,104.357628],[19.274723,104.35645],[19.274895,104.355196],[19.276075,104.35288],[19.277527,104.348123],[19.27876,104.34687],[19.28074,104.345862],[19.283934,104.343745],[19.286193,104.341351],[19.288173,104.340366],[19.289502,104.340291],[19.290715,104.339744],[19.293008,104.337722],[19.294137,104.335645],[19.297011,104.33508],[19.29862,104.334243],[19.298831,104.333638],[19.300788,104.334101],[19.302879,104.333771],[19.304576,104.334053],[19.305097,104.333685],[19.306145,104.331853],[19.307331,104.331222],[19.308365,104.331118],[19.310207,104.331821],[19.311831,104.331659],[19.313473,104.331351],[19.314071,104.330802],[19.315376,104.330297],[19.317343,104.328622],[19.318166,104.328377],[19.319824,104.325873],[19.32093,104.32519],[19.321476,104.32456],[19.321727,104.322302],[19.322266,104.320853],[19.323032,104.319798],[19.325364,104.318339],[19.327225,104.317968],[19.328408,104.317368],[19.328977,104.316132],[19.330023,104.311901],[19.332127,104.310288],[19.333397,104.308561],[19.334069,104.306613],[19.334074,104.305421],[19.335204,104.300091],[19.335967,104.299069],[19.337265,104.298338],[19.337681,104.297702],[19.337708,104.297078],[19.337139,104.295021],[19.337668,104.293225],[19.338259,104.292506],[19.341291,104.290257],[19.340929,104.289253],[19.339812,104.288109],[19.339324,104.286749],[19.339742,104.284924],[19.340553,104.283117],[19.341853,104.281989],[19.345683,104.281356],[19.347442,104.278848],[19.347791,104.277737],[19.349807,104.274196],[19.349556,104.272636],[19.348304,104.270757],[19.347353,104.267934],[19.34927,104.266409],[19.35028,104.2659],[19.35059,104.265458],[19.349302,104.263722],[19.348921,104.262705],[19.348819,104.261691],[19.349141,104.26071],[19.350872,104.259264],[19.352621,104.25881],[19.353884,104.258168],[19.354855,104.258077],[19.355283,104.257406],[19.355173,104.255561],[19.353647,104.253713],[19.350902,104.247407],[19.350992,104.246059],[19.351829,104.244985],[19.353065,104.244334],[19.354312,104.242255],[19.356612,104.241299],[19.357846,104.241327],[19.358286,104.241076],[19.358763,104.23981],[19.360706,104.236361],[19.361767,104.235717],[19.36422,104.234856],[19.367129,104.232822],[19.367827,104.232777],[19.368247,104.232485],[19.368629,104.230626],[19.368482,104.228936],[19.36867,104.227349],[19.36974,104.226168],[19.371483,104.224945],[19.371911,104.223667],[19.371817,104.222116],[19.372277,104.22075],[19.372316,104.219737],[19.372898,104.218833],[19.374011,104.215557],[19.374819,104.214546],[19.37597,104.214536],[19.376888,104.214176],[19.377156,104.213835],[19.37687,104.21233],[19.376803,104.208416],[19.37767,104.204712],[19.379588,104.20254],[19.38017,104.196881],[19.380878,104.19575],[19.382265,104.194781],[19.384998,104.194325],[19.38634,104.193083],[19.386198,104.192565],[19.382215,104.189622],[19.381948,104.187952],[19.382607,104.186005],[19.383754,104.185312],[19.38438,104.184149],[19.385462,104.182988],[19.385617,104.181131],[19.386691,104.180095],[19.387911,104.179506],[19.389286,104.179346],[19.39076,104.178771],[19.391686,104.17815],[19.392246,104.177091],[19.392261,104.17654],[19.391777,104.175372],[19.392013,104.174049],[19.391731,104.171894],[19.392124,104.169883],[19.392078,104.167929],[19.392615,104.165176],[19.391983,104.160018],[19.392681,104.15743],[19.394316,104.154576],[19.397515,104.152612],[19.39914,104.150917],[19.400987,104.147846],[19.400466,104.144781],[19.400536,104.143763],[19.402046,104.142264],[19.403802,104.141214],[19.405214,104.141961],[19.406732,104.141836],[19.407786,104.143929],[19.409459,104.144827],[19.411855,104.144888],[19.411947,104.145463],[19.414037,104.148036],[19.413725,104.149464],[19.414212,104.150273],[19.414627,104.150426],[19.414435,104.151435],[19.414941,104.152614],[19.414598,104.154408],[19.4147,104.155232],[19.414928,104.155235],[19.416,104.153414],[19.41867,104.152938],[19.420271,104.154578],[19.42113,104.154637],[19.421447,104.155575],[19.423442,104.155805],[19.423733,104.1577],[19.424269,104.158196],[19.424111,104.159044],[19.424282,104.160009],[19.425176,104.160662],[19.425998,104.161773],[19.427453,104.161868],[19.427678,104.162128],[19.42761,104.163335],[19.42725,104.164274],[19.427394,104.165724],[19.427659,104.165825],[19.42839,104.165514],[19.429963,104.164464],[19.43089,104.164633],[19.431191,104.165605],[19.430664,104.166642],[19.430915,104.167816],[19.430437,104.169138],[19.431116,104.170167],[19.43012,104.171881],[19.430588,104.172257],[19.430804,104.17308],[19.430668,104.173302],[19.430182,104.173176],[19.430029,104.173383],[19.430381,104.17425],[19.43018,104.176143],[19.430513,104.176515],[19.430673,104.177751],[19.428882,104.178709],[19.428632,104.179465],[19.427638,104.180654],[19.427886,104.181495],[19.42673,104.183067],[19.424371,104.184394],[19.424621,104.18612],[19.423798,104.186593],[19.423203,104.187303],[19.421494,104.187176],[19.419855,104.183357],[19.419205,104.182787],[19.41872,104.182775],[19.418391,104.182483],[19.417701,104.182994],[19.416986,104.181676],[19.416133,104.181363],[19.415271,104.181412],[19.414636,104.182247],[19.414553,104.182933],[19.413222,104.183861],[19.412519,104.183867],[19.412023,104.184371],[19.412152,104.184994]]},"ROUTE_03":{"distanceKm":158.4,"coordinates":[[19.251757,105.714348],[19.256708,105.715962],[19.257653,105.712667],[19.249497,105.709836],[19.248804,105.709208],[19.247839,105.707333],[19.246252,105.705695],[19.242949,105.702779],[19.240789,105.701269],[19.238197,105.699943],[19.23162,105.697549],[19.224655,105.694115],[19.214107,105.686338],[19.210667,105.685117],[19.209247,105.68432],[19.199967,105.677874],[19.191154,105.671193],[19.163407,105.645631],[19.160108,105.650919],[19.158548,105.653966],[19.157087,105.658924],[19.154513,105.662958],[19.152869,105.668986],[19.150295,105.672925],[19.148755,105.676858],[19.144836,105.672279],[19.144878,105.671008],[19.143548,105.670692],[19.142867,105.670799],[19.13735,105.673619],[19.13526,105.67178],[19.129469,105.668356],[19.130804,105.665605],[19.13176,105.662182],[19.133148,105.654961],[19.135407,105.655319],[19.136182,105.649901],[19.137017,105.646743],[19.138557,105.644053],[19.141794,105.640348],[19.143378,105.637316],[19.145227,105.632386],[19.146509,105.630301],[19.14881,105.62807],[19.151824,105.625862],[19.152878,105.62436],[19.155227,105.623359],[19.155957,105.621741],[19.157197,105.620891],[19.157119,105.619602],[19.157667,105.617845],[19.158189,105.613454],[19.159689,105.610625],[19.160755,105.609993],[19.161526,105.610196],[19.165666,105.609036],[19.173814,105.604729],[19.177618,105.603043],[19.178507,105.601963],[19.178717,105.600736],[19.178131,105.597615],[19.177427,105.595925],[19.17779,105.59478],[19.179244,105.593819],[19.182459,105.593213],[19.183667,105.5924],[19.185796,105.59236],[19.187509,105.591373],[19.190658,105.588961],[19.190989,105.588382],[19.191537,105.58478],[19.192864,105.580634],[19.196222,105.577535],[19.199,105.576188],[19.202188,105.572959],[19.204321,105.571149],[19.205385,105.56947],[19.20543,105.567635],[19.204858,105.563942],[19.207053,105.56001],[19.206849,105.556567],[19.207099,105.555431],[19.208585,105.552728],[19.21064,105.550599],[19.212925,105.54732],[19.213341,105.544531],[19.213284,105.541907],[19.213043,105.541115],[19.217338,105.536251],[19.219694,105.532585],[19.224089,105.528811],[19.226695,105.527079],[19.227176,105.52687],[19.228723,105.526967],[19.229403,105.526755],[19.231261,105.524272],[19.232107,105.522705],[19.232819,105.522095],[19.236824,105.519962],[19.237628,105.519922],[19.239117,105.520484],[19.240452,105.5203],[19.244887,105.516155],[19.245622,105.515218],[19.246567,105.512659],[19.247256,105.511614],[19.253487,105.506631],[19.257244,105.502134],[19.26003,105.499733],[19.260822,105.497775],[19.26096,105.494913],[19.261547,105.4926],[19.26266,105.491262],[19.266338,105.490672],[19.269367,105.488146],[19.270708,105.485772],[19.272555,105.484079],[19.273593,105.482768],[19.27732,105.481801],[19.27799,105.480568],[19.278774,105.479856],[19.279509,105.478731],[19.284528,105.477837],[19.288079,105.474493],[19.291015,105.472273],[19.293281,105.471024],[19.295239,105.469377],[19.296541,105.469491],[19.297252,105.470373],[19.298614,105.470242],[19.300234,105.467204],[19.303233,105.462481],[19.304018,105.460753],[19.304732,105.458005],[19.305721,105.4575],[19.308006,105.457601],[19.309407,105.456825],[19.311645,105.45374],[19.314938,105.450986],[19.315944,105.447982],[19.322686,105.437406],[19.322336,105.429545],[19.323815,105.429343],[19.324868,105.429477],[19.329651,105.430743],[19.334207,105.433158],[19.334808,105.433065],[19.337294,105.431377],[19.337586,105.434064],[19.339207,105.438688],[19.34108,105.440882],[19.347193,105.449386],[19.351037,105.451782],[19.353025,105.453383],[19.35306,105.452846],[19.354239,105.452761],[19.354147,105.451319],[19.353247,105.451343],[19.354147,105.451319],[19.354239,105.452761],[19.35306,105.452846],[19.353025,105.453383],[19.351037,105.451782],[19.347367,105.449588],[19.34108,105.440882],[19.339207,105.438688],[19.338063,105.435764],[19.337363,105.432843],[19.337473,105.431819],[19.336848,105.42956],[19.336124,105.424593],[19.337706,105.421895],[19.338327,105.421685],[19.340021,105.422181],[19.341652,105.422026],[19.342115,105.421403],[19.342508,105.419625],[19.344674,105.419289],[19.344497,105.417321],[19.342948,105.414988],[19.344497,105.417321],[19.344674,105.419289],[19.342508,105.419625],[19.342115,105.421403],[19.341652,105.422026],[19.340021,105.422181],[19.338327,105.421685],[19.337706,105.421895],[19.336124,105.424593],[19.336445,105.42739],[19.337292,105.431217],[19.337172,105.431538],[19.334808,105.433065],[19.334207,105.433158],[19.329651,105.430743],[19.324868,105.429477],[19.323815,105.429343],[19.322336,105.429545],[19.322357,105.428392],[19.323114,105.424355],[19.324118,105.420314],[19.32433,105.417818],[19.324118,105.415787],[19.321481,105.402499],[19.320178,105.397862],[19.31746,105.393425],[19.316942,105.391104],[19.318584,105.387243],[19.321319,105.383821],[19.321592,105.383161],[19.321432,105.382317],[19.32097,105.381568],[19.318833,105.379774],[19.318687,105.378757],[19.318977,105.37432],[19.318661,105.369809],[19.319699,105.363607],[19.320549,105.360796],[19.321688,105.358471],[19.325242,105.355555],[19.327666,105.351369],[19.329494,105.349311],[19.331301,105.345835],[19.33204,105.343046],[19.332045,105.33755],[19.328621,105.332234],[19.32753,105.328988],[19.328325,105.323476],[19.329532,105.318959],[19.331504,105.316835],[19.332056,105.316519],[19.332992,105.316152],[19.335193,105.316047],[19.335794,105.31562],[19.336454,105.312426],[19.339793,105.30447],[19.340511,105.303516],[19.344239,105.300876],[19.345616,105.29751],[19.348071,105.295013],[19.349842,105.291134],[19.351766,105.288758],[19.352216,105.287293],[19.354313,105.284243],[19.357181,105.283667],[19.360195,105.281347],[19.370284,105.280537],[19.389609,105.286905],[19.392532,105.286025],[19.403696,105.28639],[19.406882,105.285166],[19.414706,105.286046],[19.422465,105.282433],[19.432423,105.284659],[19.442712,105.281755],[19.447002,105.272545],[19.449547,105.271001],[19.453207,105.270211],[19.454343,105.269821],[19.455431,105.26909],[19.462779,105.260873],[19.463791,105.258105],[19.466836,105.253664],[19.470042,105.252001],[19.473653,105.251212],[19.474239,105.250772],[19.475016,105.249332],[19.478168,105.245012],[19.478862,105.24308],[19.483773,105.238295],[19.486003,105.23676],[19.486656,105.235934],[19.487004,105.23484],[19.489624,105.231047],[19.490822,105.227146],[19.493731,105.224846],[19.49538,105.223191],[19.49638,105.221112],[19.49811,105.219111],[19.50128,105.216512],[19.504244,105.215651],[19.506084,105.214417],[19.508412,105.211843],[19.511053,105.210161],[19.510961,105.208718],[19.510445,105.207076],[19.510637,105.206164],[19.511986,105.204436],[19.514022,105.202967],[19.515152,105.201825],[19.517531,105.198461],[19.519951,105.195849],[19.520674,105.19237],[19.52214,105.190498],[19.522398,105.18821],[19.524189,105.184685],[19.525007,105.183961],[19.526094,105.183588],[19.528656,105.183277],[19.530845,105.182384],[19.534107,105.181948],[19.536069,105.180854],[19.537936,105.180595],[19.540231,105.179794],[19.542949,105.177942],[19.54503,105.174817],[19.547007,105.174363],[19.547647,105.173793],[19.54802,105.172606],[19.547997,105.171241],[19.548724,105.167847],[19.550051,105.165148],[19.553735,105.159802],[19.554002,105.158662],[19.553839,105.156567],[19.554754,105.155241],[19.555787,105.154719],[19.556604,105.152253],[19.557324,105.151983],[19.557602,105.151506],[19.556346,105.14654],[19.556813,105.142682],[19.556369,105.142458],[19.555655,105.142601],[19.554958,105.143229],[19.553563,105.143089],[19.552479,105.1441],[19.551932,105.144137],[19.551364,105.143663],[19.55094,105.142199],[19.550014,105.140863],[19.550443,105.139699],[19.550596,105.137601],[19.551041,105.136319],[19.550909,105.134667],[19.551091,105.133997],[19.552395,105.129657],[19.553108,105.128064],[19.554362,105.126293],[19.554549,105.122576],[19.554923,105.120795],[19.55488,105.119131],[19.556365,105.119587],[19.558983,105.119051],[19.556365,105.119587],[19.55488,105.119131],[19.554675,105.118247],[19.552987,105.114942],[19.549059,105.11153],[19.54917,105.109782],[19.546461,105.10328],[19.546491,105.102443],[19.547649,105.099718],[19.55247,105.094462],[19.55331,105.091736],[19.553523,105.090126],[19.557038,105.086382],[19.557392,105.084617],[19.557455,105.082563],[19.559589,105.076929],[19.56171,105.074678],[19.56351,105.071919],[19.565624,105.071394],[19.568381,105.070162],[19.570526,105.069866],[19.571243,105.069255],[19.571354,105.068337],[19.57177,105.068279],[19.573457,105.068789],[19.574313,105.068659],[19.575024,105.069411],[19.575056,105.07038],[19.575786,105.070811],[19.577213,105.072487],[19.577825,105.07257],[19.57801,105.073948],[19.578328,105.074447],[19.580173,105.074801],[19.580816,105.074483],[19.580996,105.074133],[19.580816,105.074483],[19.580173,105.074801],[19.578256,105.074397],[19.577825,105.07257],[19.577213,105.072487],[19.575786,105.070811],[19.575056,105.07038],[19.575024,105.069411],[19.574313,105.068659],[19.573457,105.068789],[19.572604,105.068405],[19.571354,105.068337],[19.571482,105.067222],[19.571098,105.066362],[19.569395,105.065576],[19.568179,105.064717],[19.568421,105.063009],[19.569564,105.059934],[19.568726,105.056859],[19.568522,105.055104],[19.568929,105.05378],[19.568728,105.052386],[19.569186,105.052028],[19.569388,105.051507],[19.569062,105.049465],[19.569589,105.047399],[19.571017,105.045794],[19.573679,105.045141],[19.574933,105.043931],[19.576331,105.043244],[19.578568,105.040653],[19.579461,105.038869],[19.581187,105.036344],[19.582261,105.032797],[19.582118,105.028668],[19.583596,105.02248],[19.585136,105.019389],[19.58621,105.017908],[19.589452,105.016092],[19.597445,105.015793],[19.599947,105.013836],[19.603607,105.009998],[19.6048,105.006616],[19.605384,105.006074],[19.607248,105.005429],[19.610476,105.003035],[19.610503,105.001203],[19.611281,104.999342],[19.611587,104.998828],[19.612822,104.998553],[19.613704,104.997674],[19.615806,104.994007],[19.616304,104.992757],[19.616345,104.991592],[19.616582,104.991156],[19.618521,104.991049],[19.619894,104.990101],[19.621897,104.989443],[19.625223,104.989669],[19.62558,104.988855],[19.626679,104.988501],[19.627327,104.987728],[19.628283,104.987509],[19.632171,104.983575],[19.632247,104.981158],[19.634244,104.977406],[19.636188,104.976653],[19.636892,104.97585],[19.637605,104.974344],[19.638094,104.970613],[19.637078,104.967831],[19.637162,104.966021],[19.636503,104.964729],[19.638711,104.958986],[19.638987,104.956295],[19.63605,104.953128],[19.634284,104.947127],[19.63245,104.945143],[19.629783,104.944769],[19.627798,104.943319],[19.625341,104.939655],[19.624598,104.935905],[19.623825,104.933931],[19.622832,104.932649],[19.619496,104.930085],[19.616103,104.926896],[19.61391,104.924421],[19.613973,104.924139],[19.616243,104.92335],[19.617595,104.921917],[19.619038,104.92081],[19.620018,104.920425],[19.620287,104.919951],[19.620796,104.919857],[19.621583,104.920221],[19.622276,104.920051],[19.622749,104.919498],[19.624401,104.918632],[19.624995,104.918017],[19.627837,104.916432]]}};
  if (Array.isArray(window.NGHE_AN_GIS_DATA.surveyRoutes)) {
    window.NGHE_AN_GIS_DATA.surveyRoutes.forEach((sr) => {
      if (REAL_OSRM_SURVEY_ROUTES[sr.id]) {
        sr.coordinates = REAL_OSRM_SURVEY_ROUTES[sr.id].coordinates;
        sr.distanceKm = REAL_OSRM_SURVEY_ROUTES[sr.id].distanceKm;
      }
    });
  }
  window.NGHE_AN_GIS_DATA.destinations.forEach((poi) => {
    const r = REAL_POSTGIS_BOUNDARIES[poi.id];
    if (r) {
      if (r.lat) poi.lat = r.lat;
      if (r.lng) poi.lng = r.lng;
      if (r.areaHa) poi.areaHa = r.areaHa;
      if (r.boundarySource) poi.boundarySource = r.boundarySource;
      if (r.boundaryRoads) poi.boundaryRoads = r.boundaryRoads;
      if (r.boundaryPolygon) poi.boundaryPolygon = r.boundaryPolygon;
      if (r.subZones) {
        poi.subZones = r.subZones;
      } else if (r.boundaryPolygon) {
        poi.subZones = [
          {
            zoneId: poi.id + "-REAL",
            name: "Ranh giới thực tế: " + poi.name,
            area: r.areaHa || "",
            color: "#0284c7",
            description: r.boundaryRoads && r.boundaryRoads.length
              ? "Ghép từ các tuyến đường thật trên bản đồ: " + r.boundaryRoads.join(", ")
              : "Ranh giới thực tế từ OpenStreetMap / PostGIS",
            polygon: r.boundaryPolygon
          }
        ];
      }
      if (r.siteFootprints) poi.siteFootprints = r.siteFootprints;
      if (r.subLandmarks) poi.subLandmarks = r.subLandmarks;
      if (r.tourRoutes) poi.tourRoutes = r.tourRoutes;
      if (r.digitalResources) poi.digitalResources = r.digitalResources;
      if (r.starGlobal3D) poi.starGlobal3D = r.starGlobal3D;
      if (r.internalRoute) poi.internalRoute = r.internalRoute;
    } else {
      poi.boundarySource = poi.boundarySource || "ESTIMATED";
    }
  });
})();
