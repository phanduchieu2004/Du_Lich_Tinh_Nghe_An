(() => {
  const root = document.querySelector('[data-statistics-root]');
  if (!root) return;

  const statisticsApiBase = root.dataset.statisticsApiBase || '/api/admin';
  const statisticsLoginPath =
    root.dataset.statisticsLoginPath || '/admin/login';
  const isAreaManagerStatistics =
    root.dataset.statisticsScope === 'area-manager';
  const status = root.querySelector('#statisticsStatus');
  const refreshButton = root.querySelector('#statisticsRefresh');
  const exportButton = root.querySelector('#statisticsExport');
  const detailExportButton = root.querySelector('#statisticsDetailExport');
  const detailExportStatus = root.querySelector(
    '#statisticsDetailExportStatus',
  );
  const periodSelect = root.querySelector('#statisticsPeriod');
  const svgNamespace = 'http://www.w3.org/2000/svg';
  const palette = [
    '#dc3e45',
    '#f28b50',
    '#3b72b9',
    '#8e6ac8',
    '#19a58a',
    '#d2a13a',
  ];
  const timelinePalette = ['#dc3e45', '#3b72b9', '#f28b50', '#19a58a'];
  const localeByLanguage = { vi: 'vi-VN', en: 'en', lo: 'lo-LA' };
  const locale = localeByLanguage[window.siteLanguage] || 'vi-VN';
  const interactionCopyByLanguage = {
    vi: {
      like: 'Lượt thích',
      rating: 'Lượt đánh giá',
      comment: 'Bình luận',
      visit: 'Lượt tham quan',
      uniqueVisitors: 'Du khách đã tham quan',
      account: 'Tài khoản',
      target: 'Đối tượng',
      accountId: 'Mã tài khoản',
      good: 'Tốt',
      average: 'Trung bình',
      poor: 'Chưa tốt',
      noRating: 'Chưa có điểm sao',
      noContent: 'Không có nội dung',
      noTarget: 'Không rõ điểm đến',
      deletedAccount: 'Tài khoản đã xóa',
      loading: 'Đang tải danh sách tương tác...',
      empty: 'Không có tương tác trong kỳ đã chọn.',
      failed: 'Không thể tải danh sách tương tác.',
      page: 'Trang',
      of: '/',
      previous: '← Trước',
      next: 'Tiếp →',
      close: 'Đóng',
      exportButton: 'Xuất báo cáo Excel',
      interactionHeading: 'CHI TIẾT TƯƠNG TÁC',
      ratingSuffix: 'sao',
      clickToView: 'Bấm để xem các tài khoản tương tác',
      exportLoading: 'Đang tạo báo cáo Excel...',
      exportSuccess: 'Đã tải báo cáo Excel chi tiết.',
      exportFailed: 'Không thể xuất báo cáo Excel chi tiết.',
      imageCatalogFailed:
        'Đã tải số liệu nhưng không thể tải thư viện ảnh điểm đến.',
      periods: {
        'last-day': '24 giờ gần nhất',
        'last-week': '7 ngày gần nhất',
        day: '30 ngày gần nhất',
        week: '12 tuần gần nhất',
        month: '12 tháng gần nhất',
        year: '5 năm gần nhất',
      },
    },
    en: {
      like: 'Likes',
      rating: 'Ratings',
      comment: 'Comments',
      visit: 'Visits',
      uniqueVisitors: 'Unique visitors',
      account: 'Account',
      target: 'Destination',
      accountId: 'Account ID',
      good: 'Good',
      average: 'Average',
      poor: 'Needs improvement',
      noRating: 'No star rating',
      noContent: 'No content',
      noTarget: 'Unknown destination',
      deletedAccount: 'Deleted account',
      loading: 'Loading interactions...',
      empty: 'No interactions in the selected period.',
      failed: 'Could not load interactions.',
      page: 'Page',
      of: '/',
      previous: '← Previous',
      next: 'Next →',
      close: 'Close',
      exportButton: 'Export Excel report',
      interactionHeading: 'INTERACTION DETAILS',
      ratingSuffix: 'stars',
      clickToView: 'Click to view interacting accounts',
      exportLoading: 'Preparing Excel report...',
      exportSuccess: 'Detailed Excel report downloaded.',
      exportFailed: 'Could not export the detailed Excel report.',
      imageCatalogFailed:
        'Statistics loaded, but the destination image catalog could not be loaded.',
      periods: {
        'last-day': 'Last 24 hours',
        'last-week': 'Last 7 days',
        day: 'Last 30 days',
        week: 'Last 12 weeks',
        month: 'Last 12 months',
        year: 'Last 5 years',
      },
    },
    lo: {
      like: 'ຈຳນວນມັກ',
      rating: 'ຄະແນນປະເມີນ',
      comment: 'ຄຳເຫັນ',
      visit: 'ຈຳນວນການຢ້ຽມຊົມ',
      uniqueVisitors: 'ນັກທ່ອງທ່ຽວທີ່ແຕກຕ່າງ',
      account: 'ບັນຊີ',
      target: 'ສະຖານທີ່',
      accountId: 'ລະຫັດບັນຊີ',
      good: 'ດີ',
      average: 'ປານກາງ',
      poor: 'ຄວນປັບປຸງ',
      noRating: 'ບໍ່ມີຄະແນນດາວ',
      noContent: 'ບໍ່ມີເນື້ອຫາ',
      noTarget: 'ບໍ່ຮູ້ຈັກສະຖານທີ່',
      deletedAccount: 'ບັນຊີຖືກລຶບ',
      loading: 'ກຳລັງໂຫຼດລາຍການ...',
      empty: 'ບໍ່ມີການໂຕ້ຕອບໃນໄລຍະທີ່ເລືອກ.',
      failed: 'ບໍ່ສາມາດໂຫຼດລາຍການໄດ້.',
      page: 'ໜ້າ',
      of: '/',
      previous: '← ກ່ອນໜ້າ',
      next: 'ຕໍ່ໄປ →',
      close: 'ປິດ',
      exportButton: 'ສົ່ງອອກລາຍງານ Excel',
      interactionHeading: 'ລາຍລະອຽດການໂຕ້ຕອບ',
      ratingSuffix: 'ດາວ',
      clickToView: 'ຄລິກເພື່ອເບິ່ງບັນຊີທີ່ໂຕ້ຕອບ',
      exportLoading: 'ກຳລັງສ້າງລາຍງານ Excel...',
      exportSuccess: 'ດາວໂຫຼດລາຍງານ Excel ລາຍລະອຽດແລ້ວ.',
      exportFailed: 'ບໍ່ສາມາດສົ່ງອອກລາຍງານ Excel ລາຍລະອຽດໄດ້.',
      imageCatalogFailed:
        'ໂຫຼດສະຖິຕິແລ້ວ ແຕ່ບໍ່ສາມາດໂຫຼດລາຍການຮູບພາບຈຸດໝາຍປາຍທາງໄດ້.',
      periods: {
        'last-day': '24 ຊົ່ວໂມງຜ່ານມາ',
        'last-week': '7 ມື້ຜ່ານມາ',
        day: '30 ມື້ຜ່ານມາ',
        week: '12 ອາທິດຜ່ານມາ',
        month: '12 ເດືອນຜ່ານມາ',
        year: '5 ປີຜ່ານມາ',
      },
    },
  };
  const interactionCopy =
    interactionCopyByLanguage[window.siteLanguage] ||
    interactionCopyByLanguage.vi;
  if (detailExportButton) {
    detailExportButton.textContent = interactionCopy.exportButton;
  }
  const recordCardPageSize = 15;
  const chartPageSize = 7;
  const locationLabels = {
    zone: 'Khu vực',
    'sub-zone': 'Khu nhỏ',
    point: 'Điểm đến',
  };
  const statisticsTabs = new Set([
    'overview',
    'areas',
    'destinations',
    'festivals',
    'seasons',
    'accounts',
  ]);
  const numberFormat = new Intl.NumberFormat(locale);
  let loadedStatistics = null;
  let destinationImageIndexPromise = null;
  let activeInteractionType = null;
  let activeInteractionScope = null;
  let activeStatisticsRecord = null;
  let interactionRequestId = 0;
  let interactionPage = 1;
  const recordPages = {
    areas: 0,
    destinations: 0,
    festivals: 0,
    seasons: 0,
    accounts: 0,
  };
  const chartPages = {
    areas: 0,
    destinations: 0,
    festivals: 0,
    seasons: 0,
    accounts: 0,
  };
  const recordCardDefinitions = {
    areas: {
      container: '#areaStatisticsCards',
      dataKey: 'areas',
      label: 'Khu vực',
      image: 'destination',
      subtitle: (record) =>
        locationLabels[record.level] || record.level || 'Khu vực',
      previewMetrics: [
        ['destinationCount', 'Điểm du lịch'],
        ['averageRating', 'Điểm đánh giá'],
        ['likeCount', 'Lượt thích'],
        ['visitCount', 'Lượt tham quan'],
      ],
      metrics: [
        ['destinationCount', 'Điểm du lịch'],
        ['likeCount', 'Lượt thích'],
        ['ratingCount', 'Lượt đánh giá'],
        ['averageRating', 'Điểm đánh giá trung bình'],
        ['commentCount', 'Bình luận'],
        ['visitCount', 'Lượt tham quan'],
        ['uniqueVisitors', 'Du khách khác nhau'],
      ],
      chartMetrics: [
        ['destinationCount', 'Điểm du lịch'],
        ['likeCount', 'Lượt thích'],
        ['ratingCount', 'Lượt đánh giá'],
        ['commentCount', 'Bình luận'],
        ['visitCount', 'Lượt tham quan'],
        ['uniqueVisitors', 'Du khách'],
      ],
      pieMetrics: [
        ['likeCount', 'Lượt thích'],
        ['ratingCount', 'Lượt đánh giá'],
        ['commentCount', 'Bình luận'],
        ['visitCount', 'Lượt tham quan'],
      ],
    },
    destinations: {
      container: '#destinationStatisticsCards',
      dataKey: 'destinations',
      label: 'Điểm du lịch',
      image: 'destination',
      subtitle: 'Điểm du lịch',
      previewMetrics: [
        ['likeCount', 'Lượt thích'],
        ['averageRating', 'Điểm đánh giá'],
        ['visitCount', 'Lượt tham quan'],
      ],
      metrics: [
        ['likeCount', 'Lượt thích'],
        ['ratingCount', 'Lượt đánh giá'],
        ['averageRating', 'Điểm đánh giá trung bình'],
        ['commentCount', 'Bình luận'],
        ['visitCount', 'Lượt tham quan'],
        ['uniqueVisitors', 'Du khách khác nhau'],
      ],
      chartMetrics: [
        ['likeCount', 'Lượt thích'],
        ['ratingCount', 'Lượt đánh giá'],
        ['commentCount', 'Bình luận'],
        ['visitCount', 'Lượt tham quan'],
        ['uniqueVisitors', 'Du khách'],
      ],
      pieMetrics: [
        ['likeCount', 'Lượt thích'],
        ['ratingCount', 'Lượt đánh giá'],
        ['commentCount', 'Bình luận'],
        ['visitCount', 'Lượt tham quan'],
      ],
    },
    festivals: {
      container: '#festivalStatisticsCards',
      dataKey: 'festivals',
      label: 'Lễ hội',
      image: 'event',
      subtitle: 'Hồ sơ lễ hội',
      previewMetrics: [
        ['likeCount', 'Lượt thích'],
        ['averageRating', 'Điểm đánh giá'],
        ['visitCount', 'Lượt tham quan'],
      ],
      metrics: [
        ['likeCount', 'Lượt thích'],
        ['ratingCount', 'Lượt đánh giá'],
        ['averageRating', 'Điểm đánh giá trung bình'],
        ['commentCount', 'Bình luận'],
        ['visitCount', 'Lượt tham quan'],
        ['uniqueVisitors', 'Du khách khác nhau'],
      ],
      chartMetrics: [
        ['likeCount', 'Lượt thích'],
        ['ratingCount', 'Lượt đánh giá'],
        ['commentCount', 'Bình luận'],
        ['visitCount', 'Lượt tham quan'],
        ['uniqueVisitors', 'Du khách'],
      ],
      pieMetrics: [
        ['likeCount', 'Lượt thích'],
        ['ratingCount', 'Lượt đánh giá'],
        ['commentCount', 'Bình luận'],
        ['visitCount', 'Lượt tham quan'],
      ],
    },
    seasons: {
      container: '#seasonStatisticsCards',
      dataKey: 'seasons',
      label: 'Mùa tham quan',
      image: 'destination',
      subtitle: 'Gợi ý mùa tham quan',
      previewMetrics: [
        ['bestTime', 'Thời điểm đẹp nhất'],
        ['likeCount', 'Lượt thích'],
        ['averageRating', 'Điểm đánh giá'],
        ['visitCount', 'Lượt tham quan'],
      ],
      metrics: [
        ['bestTime', 'Thời điểm đẹp nhất'],
        ['seasonDescription', 'Mô tả mùa'],
        ['seasonalActivities', 'Hoạt động theo mùa'],
        ['weatherNotes', 'Lưu ý thời tiết'],
        ['photoSpots', 'Điểm chụp ảnh'],
        ['likeCount', 'Lượt thích'],
        ['ratingCount', 'Lượt đánh giá'],
        ['averageRating', 'Điểm đánh giá trung bình'],
        ['commentCount', 'Bình luận'],
        ['visitCount', 'Lượt tham quan'],
        ['uniqueVisitors', 'Du khách khác nhau'],
      ],
      chartMetrics: [
        ['likeCount', 'Lượt thích'],
        ['ratingCount', 'Lượt đánh giá'],
        ['commentCount', 'Bình luận'],
        ['visitCount', 'Lượt tham quan'],
        ['uniqueVisitors', 'Du khách'],
      ],
      pieMetrics: [
        ['likeCount', 'Lượt thích'],
        ['ratingCount', 'Lượt đánh giá'],
        ['commentCount', 'Bình luận'],
        ['visitCount', 'Lượt tham quan'],
      ],
    },
    accounts: {
      container: '#accountStatisticsCards',
      dataKey: 'accounts',
      label: 'Tài khoản',
      image: 'avatar',
      subtitle: 'Hoạt động tài khoản',
      previewMetrics: [
        ['totalInteractions', 'Tổng tương tác'],
        ['visitCount', 'Lượt tham quan'],
        ['destinationsVisited', 'Điểm đã đi'],
      ],
      metrics: [
        ['createdAt', 'Ngày tạo'],
        ['likeCount', 'Lượt thích'],
        ['ratingCount', 'Lượt đánh giá'],
        ['commentCount', 'Bình luận'],
        ['pinCount', 'Ghim'],
        ['visitCount', 'Lượt tham quan'],
        ['destinationsVisited', 'Điểm đã đi'],
        ['totalInteractions', 'Tổng tương tác'],
      ],
      chartMetrics: [
        ['likeCount', 'Lượt thích'],
        ['ratingCount', 'Lượt đánh giá'],
        ['commentCount', 'Bình luận'],
        ['pinCount', 'Ghim'],
        ['visitCount', 'Lượt tham quan'],
      ],
      pieMetrics: [
        ['likeCount', 'Lượt thích'],
        ['ratingCount', 'Lượt đánh giá'],
        ['commentCount', 'Bình luận'],
        ['pinCount', 'Ghim'],
        ['visitCount', 'Lượt tham quan'],
      ],
    },
  };
  const chartDefinitions = {
    areas: { svgId: 'areaActivityChart', dataKey: 'areas' },
    destinations: {
      svgId: 'destinationActivityChart',
      dataKey: 'destinations',
    },
    festivals: { svgId: 'festivalActivityChart', dataKey: 'festivals' },
    seasons: { svgId: 'seasonActivityChart', dataKey: 'seasons' },
    accounts: { svgId: 'accountActivityChart', dataKey: 'accounts' },
  };
  const mediaLabels = {
    image: 'Hình ảnh',
    video: 'Video',
    audio: 'Âm thanh',
    other: 'Khác',
  };
  const metricIconPaths = {
    destinationCount:
      'M12 22s8-4.35 8-12a8 8 0 1 0-16 0c0 7.65 8 12 8 12Z M12 10a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z',
    destinationsVisited:
      'M12 22s8-4.35 8-12a8 8 0 1 0-16 0c0 7.65 8 12 8 12Z M12 10a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z',
    likeCount:
      'M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z',
    ratingCount:
      'm12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.2-.9L12 3Z',
    commentCount:
      'M21 11.5a8.4 8.4 0 0 1-9 8.5 9.5 9.5 0 0 1-4-.9L3 21l1.9-4.5A8.3 8.3 0 0 1 3 11.5 8.4 8.4 0 0 1 12 3a8.4 8.4 0 0 1 9 8.5Z',
    visitCount:
      'M12 22s8-4.35 8-12a8 8 0 1 0-16 0c0 7.65 8 12 8 12Z M12 10a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z',
    uniqueVisitors:
      'M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z M20 21v-2a4 4 0 0 0-3-3.9 M16 3.1a4 4 0 0 1 0 7.8',
    pinCount:
      'M6 4.5A2.5 2.5 0 0 1 8.5 2h7A2.5 2.5 0 0 1 18 4.5V22l-6-4-6 4V4.5Z',
    totalInteractions:
      'm12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3Z M19 14l1.1 2.9L23 18l-2.9 1.1L19 22l-1.1-2.9L15 18l2.9-1.1L19 14Z',
    createdAt:
      'M8 2v4 M16 2v4 M3 10h18 M5 4h14a2 2 0 0 1 2 2v14H3V6a2 2 0 0 1 2-2Z',
    bestTime:
      'M8 2v4 M16 2v4 M3 10h18 M5 4h14a2 2 0 0 1 2 2v14H3V6a2 2 0 0 1 2-2Z',
    seasonDescription: 'M4 5h16 M4 10h16 M4 15h10 M4 20h8',
    seasonalActivities:
      'm12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3Z',
    weatherNotes:
      'M20 16.5a4.5 4.5 0 0 0-2.5-8.2A6 6 0 0 0 6 9.5a3.5 3.5 0 0 0 .5 7H20Z',
    photoSpots:
      'M4 7h3l2-3h6l2 3h3v13H4V7Z M12 16a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z',
  };

  function makeSvgElement(tagName, attributes = {}) {
    const element = document.createElementNS(svgNamespace, tagName);
    for (const [name, value] of Object.entries(attributes)) {
      element.setAttribute(name, String(value));
    }
    return element;
  }

  function setEmpty(svg, message) {
    svg.replaceChildren();
    const [, , width, height] = (svg.getAttribute('viewBox') || '0 0 100 100')
      .split(/\s+/)
      .map(Number);
    const text = makeSvgElement('text', {
      x: width / 2,
      y: height / 2,
      class: 'chart-empty',
      'dominant-baseline': 'middle',
    });
    text.textContent = message;
    svg.append(text);
  }

  function updateSummary(summary, registrations) {
    const values = {
      locations: summary.locations,
      activeLocations: summary.activeLocations,
      media: summary.media,
      activeMedia: summary.activeMedia,
      users: summary.users,
      activeUsers: summary.activeUsers,
      registrations: registrations.reduce((total, row) => total + row.total, 0),
    };
    for (const [key, value] of Object.entries(values)) {
      const target = root.querySelector(`[data-stat="${key}"]`);
      if (target) target.textContent = numberFormat.format(value);
    }
  }

  function createRatingStars(score, hasRating) {
    const stars = document.createElement('span');
    const boundedScore =
      hasRating && Number.isFinite(score) ? Math.max(0, Math.min(score, 5)) : 0;
    stars.className = 'statistics-rating-stars';
    stars.setAttribute('role', 'img');
    stars.setAttribute(
      'aria-label',
      hasRating ? `${score.toFixed(2)} / 5 sao` : 'Chưa có đánh giá',
    );
    for (let index = 0; index < 5; index += 1) {
      const star = document.createElement('span');
      star.className = 'statistics-rating-star';
      star.style.setProperty(
        '--star-fill',
        `${Math.max(0, Math.min(1, boundedScore - index)) * 100}%`,
      );
      star.textContent = '★';
      stars.append(star);
    }
    return stars;
  }

  function updateEngagementSummary(engagement) {
    const totals = engagement.totals;
    const ratingCount = Number(totals.ratingCount || 0);
    const averageRating = Number(totals.averageRating);
    const values = {
      likeCount: totals.likeCount,
      ratingCount: totals.ratingCount,
      averageRating:
        totals.averageRating === null
          ? '—'
          : `${Number(totals.averageRating).toFixed(2)} / 5`,
      commentCount: totals.commentCount,
      visitCount: totals.visitCount,
      uniqueVisitors: totals.uniqueVisitors,
    };
    for (const [key, value] of Object.entries(values)) {
      const target = root.querySelector(`[data-stat="${key}"]`);
      if (target) {
        target.textContent =
          typeof value === 'number' ? numberFormat.format(value) : value;
      }
    }
    const ratingStars = root.querySelector('#statisticsOverviewRatingStars');
    if (ratingStars) {
      const updatedStars = createRatingStars(
        averageRating,
        ratingCount > 0 && Number.isFinite(averageRating),
      );
      updatedStars.id = 'statisticsOverviewRatingStars';
      ratingStars.replaceWith(updatedStars);
    }
    const ratingCountTarget = root.querySelector(
      '#statisticsOverviewRatingCount',
    );
    if (ratingCountTarget) {
      ratingCountTarget.textContent = numberFormat.format(ratingCount);
    }
  }

  function interactionCount(row) {
    return (
      Number(row.likeCount || 0) +
      Number(row.ratingCount || 0) +
      Number(row.commentCount || 0) +
      Number(row.visitCount || 0)
    );
  }

  function updateChartPager(name, page, totalPages) {
    const previous = root.querySelector(
      `[data-chart-page="${name}"][data-direction="previous"]`,
    );
    const next = root.querySelector(
      `[data-chart-page="${name}"][data-direction="next"]`,
    );
    const indicator = root.querySelector(
      `#${name === 'areas' ? 'area' : name}ActivityPage`,
    );
    if (previous) previous.disabled = page <= 0;
    if (next) next.disabled = totalPages === 0 || page >= totalPages - 1;
    if (indicator) {
      indicator.textContent = totalPages
        ? `${page + 1} / ${totalPages}`
        : '0 / 0';
    }
  }

  function renderHorizontalBars(
    svgId,
    rows,
    labelKey,
    valueForRow,
    pagerKey = null,
  ) {
    const svg = root.querySelector(`#${svgId}`);
    if (!svg) return;
    const sortedEntries = rows
      .map((row) => ({
        label: String(row[labelKey] || 'Chưa có tên'),
        value: Number(valueForRow(row) || 0),
      }))
      .filter((row) => Number.isFinite(row.value) && row.value > 0)
      .sort((left, right) => right.value - left.value);
    const totalPages = pagerKey
      ? Math.ceil(sortedEntries.length / chartPageSize)
      : 1;
    const page = pagerKey
      ? Math.min(chartPages[pagerKey], Math.max(0, totalPages - 1))
      : 0;
    if (pagerKey) {
      chartPages[pagerKey] = page;
      updateChartPager(pagerKey, page, totalPages);
    }
    const entries = pagerKey
      ? sortedEntries.slice(page * chartPageSize, (page + 1) * chartPageSize)
      : sortedEntries.slice(0, 8);
    if (!entries.length) {
      setEmpty(svg, 'Chưa có dữ liệu tương tác');
      return;
    }

    const width = 760;
    const rowHeight = 38;
    const top = 14;
    const labelWidth = 205;
    const barWidth = width - labelWidth - 68;
    const height = top + rowHeight * entries.length;
    const max = Math.max(...entries.map((entry) => entry.value));
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    svg.replaceChildren();

    entries.forEach((entry, index) => {
      const y = top + index * rowHeight;
      const label = makeSvgElement('text', {
        x: 0,
        y: y + 15,
        class: 'horizontal-chart-label',
      });
      label.textContent =
        entry.label.length > 26 ? `${entry.label.slice(0, 25)}…` : entry.label;
      const bar = makeSvgElement('rect', {
        x: labelWidth,
        y: y + 3,
        width: Math.max(2, (entry.value / max) * barWidth),
        height: 17,
        rx: 6,
        fill: palette[index % palette.length],
      });
      const value = makeSvgElement('text', {
        x: labelWidth + barWidth + 10,
        y: y + 16,
        class: 'horizontal-chart-value',
      });
      value.textContent = numberFormat.format(entry.value);
      const title = makeSvgElement('title');
      title.textContent = `${entry.label}: ${numberFormat.format(entry.value)}`;
      bar.append(title);
      svg.append(label, bar, value);
    });
  }

  function formatTimelineBucket(bucket, period) {
    if (period === 'year') return bucket;
    if (period === 'last-day') return bucket;
    const dateValue = period === 'month' ? `${bucket}-01` : bucket;
    const date = new Date(`${dateValue}T00:00:00`);
    if (Number.isNaN(date.getTime())) return bucket;
    if (period === 'month') {
      return new Intl.DateTimeFormat(locale, {
        month: 'short',
        year: '2-digit',
      }).format(date);
    }
    const formatted = new Intl.DateTimeFormat(locale, {
      day: '2-digit',
      month: 'short',
    }).format(date);
    return period === 'week' ? `T${formatted}` : formatted;
  }

  function renderEngagementTimeline(rows, period) {
    const svg = root.querySelector('#engagementTimelineChart');
    const legend = root.querySelector('#engagementTimelineLegend');
    if (!svg || !legend) return;
    const series = [
      { key: 'likeCount', label: 'Lượt thích' },
      { key: 'ratingCount', label: 'Lượt đánh giá' },
      { key: 'commentCount', label: 'Bình luận' },
      { key: 'visitCount', label: 'Lượt tham quan' },
    ];
    const buckets = rows.map((row) => ({
      bucket: row.bucket,
      label: formatTimelineBucket(row.bucket, period),
      values: series.map((item) => Number(row[item.key] || 0)),
    }));
    legend.replaceChildren();
    svg.replaceChildren();
    if (!buckets.length) {
      setEmpty(svg, 'Chưa có dữ liệu theo thời gian');
      return;
    }

    const width = 760;
    const height = 320;
    const left = 48;
    const right = 18;
    const top = 24;
    const bottom = 48;
    const plotHeight = height - top - bottom;
    const plotWidth = width - left - right;
    const max = Math.max(1, ...buckets.flatMap((bucket) => bucket.values));
    const pointsForSeries = series.map((item, seriesIndex) =>
      buckets.map((bucket, bucketIndex) => ({
        bucket: bucket.bucket,
        label: bucket.label,
        value: bucket.values[seriesIndex],
        x:
          buckets.length === 1
            ? left + plotWidth / 2
            : left + (plotWidth * bucketIndex) / (buckets.length - 1),
        y: top + plotHeight - (bucket.values[seriesIndex] / max) * plotHeight,
      })),
    );

    for (let tick = 0; tick <= 4; tick += 1) {
      const y = top + (plotHeight * tick) / 4;
      svg.append(
        makeSvgElement('line', {
          x1: left,
          x2: width - right,
          y1: y,
          y2: y,
          class: 'chart-grid',
        }),
      );
      const label = makeSvgElement('text', {
        x: left - 10,
        y: y + 4,
        class: 'chart-axis-label',
        'text-anchor': 'end',
      });
      label.textContent = numberFormat.format(Math.round(max * (1 - tick / 4)));
      svg.append(label);
    }

    pointsForSeries.forEach((points, seriesIndex) => {
      const line = makeSvgElement('polyline', {
        points: points.map((point) => `${point.x},${point.y}`).join(' '),
        fill: 'none',
        stroke: timelinePalette[seriesIndex],
        'stroke-width': 3,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
      });
      svg.append(line);
      points.forEach((point) => {
        const circle = makeSvgElement('circle', {
          cx: point.x,
          cy: point.y,
          r: 3.5,
          fill: '#fff',
          stroke: timelinePalette[seriesIndex],
          'stroke-width': 2.5,
        });
        const title = makeSvgElement('title');
        title.textContent = `${series[seriesIndex].label} · ${point.label}: ${numberFormat.format(point.value)}`;
        circle.append(title);
        svg.append(circle);
      });
    });

    const labelStride = Math.max(1, Math.ceil(buckets.length / 7));
    buckets.forEach((bucket, index) => {
      if (index % labelStride !== 0 && index !== buckets.length - 1) return;
      const x =
        buckets.length === 1
          ? left + plotWidth / 2
          : left + (plotWidth * index) / (buckets.length - 1);
      const label = makeSvgElement('text', {
        x,
        y: height - 19,
        class: 'chart-axis-label',
        'text-anchor': 'middle',
      });
      label.textContent = bucket.label;
      svg.append(label);
    });

    series.forEach((item, index) => {
      const legendItem = document.createElement('li');
      const swatch = document.createElement('span');
      const label = document.createElement('span');
      swatch.className = 'legend-swatch';
      swatch.style.backgroundColor = timelinePalette[index];
      label.textContent = item.label;
      legendItem.append(swatch, label);
      legend.append(legendItem);
    });
  }

  function displayCellValue(key, value) {
    if (key === 'active') return value ? 'Hoạt động' : 'Không hoạt động';
    if (key === 'level') return locationLabels[value] || value || '—';
    if (key === 'averageRating') {
      return value === null || value === undefined
        ? '—'
        : `${Number(value).toFixed(2)} / 5`;
    }
    if (key === 'createdAt') {
      if (!value) return '—';
      const date = new Date(value);
      return Number.isNaN(date.getTime())
        ? '—'
        : new Intl.DateTimeFormat(locale).format(date);
    }
    if (typeof value === 'number') return numberFormat.format(value);
    return value || '—';
  }

  function createMetricElement(label, value, className, key, record) {
    const metric = document.createElement('div');
    const metricLabel = document.createElement('div');
    const labelText = document.createElement('span');
    const icon = document.createElement('span');
    metric.className = className;
    metricLabel.className = 'statistics-metric-label';
    labelText.textContent = label;
    icon.className = 'statistics-metric-icon';
    icon.dataset.metricIcon = key;
    icon.setAttribute('aria-hidden', 'true');
    const iconSvg = makeSvgElement('svg', {
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': 1.8,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
    });
    const iconPath = metricIconPaths[key];
    if (iconPath) iconSvg.append(makeSvgElement('path', { d: iconPath }));
    icon.append(iconSvg);
    if (key === 'averageRating') metricLabel.append(labelText);
    else metricLabel.append(icon, labelText);

    if (key === 'averageRating') {
      const score = Number(record?.averageRating);
      const count = Number(record?.ratingCount || 0);
      const hasRating =
        record?.averageRating !== null &&
        record?.averageRating !== undefined &&
        Number.isFinite(score) &&
        (record?.ratingCount === undefined || count > 0);
      const boundedScore = hasRating ? Math.max(0, Math.min(score, 5)) : 0;
      const ratingDisplay = document.createElement('div');
      const ratingValue = document.createElement('strong');
      ratingDisplay.className = 'statistics-rating-display';
      const stars = createRatingStars(boundedScore, hasRating);
      ratingValue.textContent = hasRating
        ? `${score.toFixed(2)} / 5`
        : 'Chưa có đánh giá';
      ratingDisplay.append(stars, ratingValue);
      if (className === 'statistics-record-preview-metric') {
        const ratingCount = document.createElement('span');
        ratingCount.className = 'statistics-rating-count';
        ratingCount.textContent = `${numberFormat.format(count)} lượt đánh giá`;
        ratingDisplay.append(ratingCount);
      }
      metric.append(metricLabel, ratingDisplay);
      return metric;
    }

    const metricValue = document.createElement('strong');
    metricValue.textContent = value;
    metric.append(metricLabel, metricValue);
    return metric;
  }

  function renderMetricColumns(svgId, rows) {
    const svg = root.querySelector(`#${svgId}`);
    if (!svg) return;
    const entries = rows
      .map((row) => ({
        label: String(row.name || ''),
        value: Number(row.value || 0),
      }))
      .filter((row) => Number.isFinite(row.value) && row.value > 0);
    svg.setAttribute('viewBox', '0 0 640 300');
    svg.replaceChildren();
    if (!entries.length) {
      setEmpty(svg, 'Chưa có dữ liệu tương tác');
      return;
    }

    const width = 640;
    const height = 300;
    const left = 44;
    const right = 18;
    const top = 22;
    const bottom = 64;
    const plotHeight = height - top - bottom;
    const plotWidth = width - left - right;
    const max = Math.max(1, ...entries.map((entry) => entry.value));
    const step = plotWidth / entries.length;
    const barWidth = Math.min(54, step * 0.56);

    for (let tick = 0; tick <= 4; tick += 1) {
      const y = top + (plotHeight * tick) / 4;
      svg.append(
        makeSvgElement('line', {
          x1: left,
          x2: width - right,
          y1: y,
          y2: y,
          class: 'chart-grid',
        }),
      );
      const label = makeSvgElement('text', {
        x: left - 9,
        y: y + 4,
        class: 'chart-axis-label',
        'text-anchor': 'end',
      });
      label.textContent = numberFormat.format(Math.round(max * (1 - tick / 4)));
      svg.append(label);
    }

    entries.forEach((entry, index) => {
      const centerX = left + step * (index + 0.5);
      const barHeight = (entry.value / max) * plotHeight;
      const bar = makeSvgElement('rect', {
        x: centerX - barWidth / 2,
        y: top + plotHeight - barHeight,
        width: barWidth,
        height: Math.max(1, barHeight),
        rx: 6,
        fill: palette[index % palette.length],
      });
      const value = makeSvgElement('text', {
        x: centerX,
        y: top + plotHeight - barHeight - 8,
        class: 'chart-value-label',
      });
      value.textContent = numberFormat.format(entry.value);
      const label = makeSvgElement('text', {
        x: centerX,
        y: height - 23,
        class: 'chart-bar-label',
      });
      label.textContent =
        entry.label.length > 12 ? `${entry.label.slice(0, 11)}…` : entry.label;
      const title = makeSvgElement('title');
      title.textContent = `${entry.label}: ${numberFormat.format(entry.value)}`;
      bar.append(title);
      svg.append(bar, value, label);
    });
  }

  function renderMetricPie(svgId, legendId, rows) {
    const svg = root.querySelector(`#${svgId}`);
    const legend = root.querySelector(`#${legendId}`);
    if (!svg || !legend) return;
    const entries = rows
      .map((row) => ({
        label: String(row.name || ''),
        value: Number(row.value || 0),
      }))
      .filter((row) => Number.isFinite(row.value) && row.value > 0);
    const total = entries.reduce((sum, entry) => sum + entry.value, 0);
    svg.replaceChildren();
    legend.replaceChildren();
    if (!total) {
      setEmpty(svg, 'Chưa có dữ liệu tương tác');
      return;
    }

    const center = 120;
    const radius = 94;
    if (entries.length === 1) {
      svg.append(
        makeSvgElement('circle', {
          cx: center,
          cy: center,
          r: radius,
          fill: palette[0],
        }),
      );
    } else {
      let angle = -Math.PI / 2;
      entries.forEach((entry, index) => {
        const nextAngle = angle + (entry.value / total) * Math.PI * 2;
        const startX = center + radius * Math.cos(angle);
        const startY = center + radius * Math.sin(angle);
        const endX = center + radius * Math.cos(nextAngle);
        const endY = center + radius * Math.sin(nextAngle);
        svg.append(
          makeSvgElement('path', {
            d: `M ${center} ${center} L ${startX} ${startY} A ${radius} ${radius} 0 ${nextAngle - angle > Math.PI ? 1 : 0} 1 ${endX} ${endY} Z`,
            fill: palette[index % palette.length],
            stroke: '#fff',
            'stroke-width': 3,
          }),
        );
        angle = nextAngle;
      });
    }

    svg.append(
      makeSvgElement('circle', {
        cx: center,
        cy: center,
        r: 55,
        fill: '#fff',
      }),
    );
    const totalText = makeSvgElement('text', {
      x: center,
      y: center - 3,
      'text-anchor': 'middle',
      fill: '#1d2939',
      'font-size': 21,
      'font-weight': 750,
    });
    totalText.textContent = numberFormat.format(total);
    const caption = makeSvgElement('text', {
      x: center,
      y: center + 16,
      'text-anchor': 'middle',
      fill: '#98a2b3',
      'font-size': 9,
    });
    caption.textContent = 'tương tác';
    svg.append(totalText, caption);

    entries.forEach((entry, index) => {
      const item = document.createElement('li');
      const swatch = document.createElement('span');
      const label = document.createElement('span');
      const value = document.createElement('strong');
      swatch.className = 'legend-swatch';
      swatch.style.backgroundColor = palette[index % palette.length];
      label.textContent = entry.label;
      value.textContent = `${numberFormat.format(entry.value)} · ${Math.round((entry.value / total) * 100)}%`;
      item.append(swatch, label, value);
      legend.append(item);
    });
  }

  function getStatisticsImageUrl(value, destinationId) {
    if (typeof value !== 'string' || !value.trim()) return null;

    const rawUrl = value.trim();
    const destinationImageUrl =
      typeof destinationId === 'string' && /^\d+$/u.test(destinationId)
        ? `/api/public/destinations/${encodeURIComponent(destinationId)}/image`
        : null;
    const publicDriveImageUrl = (fileId) =>
      destinationImageUrl ||
      `/api/public/media/drive/${encodeURIComponent(fileId)}`;
    const driveProxyMatch =
      /^\/api\/media\/drive\/([A-Za-z0-9_-]{10,200})$/u.exec(rawUrl);
    if (driveProxyMatch) {
      return publicDriveImageUrl(driveProxyMatch[1]);
    }

    const publicDriveMatch =
      /^\/api\/public\/media\/drive\/([A-Za-z0-9_-]{10,200})$/u.exec(rawUrl);
    if (publicDriveMatch) {
      return publicDriveImageUrl(publicDriveMatch[1]);
    }

    if (/^https:\/\/drive\.google\.com\//iu.test(rawUrl)) {
      const driveId =
        rawUrl.match(
          /(?:^|\/)file\/d\/([A-Za-z0-9_-]{10,200})(?:\/|[?#]|$)/u,
        )?.[1] ?? rawUrl.match(/[?&]id=([A-Za-z0-9_-]{10,200})(?:&|$)/u)?.[1];
      if (driveId) {
        return publicDriveImageUrl(driveId);
      }
    }

    if (/^(?:\/)?(?:media-files|uploads)\//.test(rawUrl)) {
      const localPath = rawUrl.startsWith('/') ? rawUrl : `/${rawUrl}`;
      return new URL(localPath, window.location.origin).toString();
    }
    if (
      /^\/api\/public\/panoramas\/360\/\d+\/image$/u.test(rawUrl) ||
      /^\/api\/public\/media\/drive\/[A-Za-z0-9_-]{10,200}$/u.test(rawUrl) ||
      /^\/api\/public\/destinations\/\d+\/image$/u.test(rawUrl) ||
      /^\/api\/public\/events\/image\?source=festivals&id=\d+$/u.test(rawUrl)
    ) {
      return new URL(rawUrl, window.location.origin).toString();
    }

    try {
      const url = new URL(rawUrl);
      return url.protocol === 'http:' || url.protocol === 'https:'
        ? url.toString()
        : null;
    } catch {
      return null;
    }
  }

  function normalizeImageName(value) {
    return String(value || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/gu, '')
      .replace(/đ/giu, 'd')
      .trim()
      .replace(/\s+/gu, ' ')
      .toLocaleLowerCase(locale);
  }

  function loadDestinationImageIndex() {
    if (!destinationImageIndexPromise) {
      destinationImageIndexPromise = fetch('/api/map/destination-images', {
        credentials: 'same-origin',
        headers: { Accept: 'application/json' },
      }).then(async (response) => {
        if (!response.ok) {
          throw new Error(
            `Không thể tải danh mục ảnh điểm đến (HTTP ${response.status}).`,
          );
        }
        const rows = await response.json();
        if (!Array.isArray(rows)) {
          throw new Error('Danh mục ảnh điểm đến không đúng định dạng.');
        }

        const byId = new Map();
        const byName = new Map();
        for (const row of rows) {
          if (!row || typeof row !== 'object') continue;
          const imageUrl = getStatisticsImageUrl(
            row.imageUrl,
            String(row.id || ''),
          );
          if (!imageUrl) continue;
          const entry = { id: String(row.id || ''), imageUrl };
          if (entry.id) byId.set(entry.id, entry);
          const name = normalizeImageName(row.name);
          if (name && !byName.has(name)) byName.set(name, entry);
        }
        return { byId, byName };
      });
    }

    return destinationImageIndexPromise.catch((error) => {
      destinationImageIndexPromise = null;
      throw error;
    });
  }

  function applyDestinationImages(engagement, imageIndex) {
    if (!engagement || !imageIndex) return;
    for (const definition of Object.values(recordCardDefinitions)) {
      if (definition.image !== 'destination') continue;
      for (const record of engagement[definition.dataKey] || []) {
        const id = String(record.imageDestinationId || record.id || '');
        const image =
          imageIndex.byId.get(id) ||
          imageIndex.byId.get(String(record.id || '')) ||
          imageIndex.byName.get(normalizeImageName(record.name));
        if (image) {
          record.imageUrl = image.imageUrl;
          record.imageDestinationId = image.id;
        }
      }
    }
  }

  function renderRecordCards(name, rows) {
    const definition = recordCardDefinitions[name];
    const container = root.querySelector(definition.container);
    const pagination = root.querySelector(`[data-record-pagination="${name}"]`);
    const pageIndicator = root.querySelector(
      `#${name === 'areas' ? 'area' : name}StatisticsPage`,
    );
    const search = root.querySelector(`[data-statistics-search="${name}"]`);
    const query = search?.value.trim().toLocaleLowerCase(locale) || '';
    const filteredRows = rows.filter((record) => {
      const searchableValues = [
        record.name,
        record.level ? locationLabels[record.level] || record.level : '',
        displayCellValue('active', record.active),
        ...definition.metrics.map(([key]) =>
          displayCellValue(key, record[key]),
        ),
      ];
      return searchableValues.some((value) =>
        String(value).toLocaleLowerCase(locale).includes(query),
      );
    });

    container.replaceChildren();
    const totalPages = Math.ceil(filteredRows.length / recordCardPageSize);
    const page = Math.min(recordPages[name], Math.max(0, totalPages - 1));
    recordPages[name] = page;
    if (pagination) pagination.hidden = totalPages <= 1;
    if (pageIndicator) {
      pageIndicator.textContent = totalPages
        ? `${page + 1} / ${totalPages}`
        : '0 / 0';
    }
    const previous = pagination?.querySelector('[data-direction="previous"]');
    const next = pagination?.querySelector('[data-direction="next"]');
    if (previous) previous.disabled = page <= 0;
    if (next) next.disabled = totalPages === 0 || page >= totalPages - 1;
    if (!filteredRows.length) {
      const empty = document.createElement('p');
      empty.className = 'statistics-list-empty';
      empty.textContent = query
        ? 'Không tìm thấy dữ liệu phù hợp.'
        : 'Chưa có dữ liệu.';
      container.append(empty);
      return;
    }

    filteredRows
      .slice(page * recordCardPageSize, (page + 1) * recordCardPageSize)
      .forEach((record) => {
        const card = document.createElement('button');
        const imageFrame = document.createElement('div');
        const image = document.createElement('img');
        const imagePlaceholder = document.createElement('span');
        const heading = document.createElement('div');
        const titleGroup = document.createElement('div');
        const title = document.createElement('h3');
        const subtitle = document.createElement('p');
        const state = document.createElement('span');
        const metrics = document.createElement('div');
        const action = document.createElement('span');
        const panel = root.querySelector(`[data-statistics-panel="${name}"]`);
        card.type = 'button';
        card.className = 'statistics-record-card';
        card.setAttribute('aria-haspopup', 'dialog');
        imageFrame.className = 'statistics-record-image is-placeholder';
        imagePlaceholder.className = 'statistics-record-image-placeholder';
        imagePlaceholder.textContent =
          definition.image === 'avatar'
            ? String(record.name || '?')
                .trim()
                .slice(0, 1)
                .toLocaleUpperCase(locale)
            : 'Chưa có ảnh minh họa';
        image.alt = `Ảnh minh họa ${record.name || definition.label}`;
        image.loading = panel?.hidden ? 'lazy' : 'eager';
        if (definition.image === 'avatar') {
          imageFrame.classList.add('is-avatar');
          image.remove();
        } else {
          const imageDestinationId = String(
            record.imageDestinationId || record.id || '',
          );
          const imageUrlCandidates = [
            getStatisticsImageUrl(record.imageUrl, imageDestinationId),
            getStatisticsImageUrl(record.imageUrl),
          ];
          if (definition.image === 'destination') {
            for (const destinationId of [
              imageDestinationId,
              String(record.id || ''),
            ]) {
              if (/^\d+$/u.test(destinationId)) {
                imageUrlCandidates.push(
                  getStatisticsImageUrl(
                    `/api/public/destinations/${encodeURIComponent(destinationId)}/image`,
                    destinationId,
                  ),
                );
              }
            }
          }
          const validImageUrls = [
            ...new Set(
              imageUrlCandidates.filter((url) => typeof url === 'string'),
            ),
          ];
          const imageUrl = validImageUrls[0];
          if (imageUrl) {
            let nextFallbackIndex = 1;
            image.addEventListener('load', () => {
              imageFrame.classList.remove('is-placeholder');
              imageFrame.classList.add('has-image');
            });
            image.addEventListener('error', () => {
              if (nextFallbackIndex < validImageUrls.length) {
                image.src = validImageUrls[nextFallbackIndex];
                nextFallbackIndex += 1;
                return;
              }
              imageFrame.classList.add('is-placeholder');
              image.remove();
            });
            image.src = imageUrl;
          } else {
            image.remove();
          }
        }
        imageFrame.append(image, imagePlaceholder);
        heading.className = 'statistics-record-card-heading';
        titleGroup.className = 'statistics-record-card-title';
        title.textContent = record.name || 'Chưa có tên';
        subtitle.textContent =
          typeof definition.subtitle === 'function'
            ? definition.subtitle(record)
            : definition.subtitle;
        state.className = record.active
          ? 'statistics-record-state statistics-state-active'
          : 'statistics-record-state statistics-state-inactive';
        state.textContent = record.active ? 'Hoạt động' : 'Không hoạt động';
        metrics.className = 'statistics-record-card-metrics';
        if (definition.previewMetrics.length > 3) {
          metrics.classList.add('has-four-metrics');
        }
        action.className = 'statistics-record-card-action';
        action.textContent = 'Xem thống kê đầy đủ →';
        titleGroup.append(title, subtitle);
        heading.append(titleGroup, state);
        definition.previewMetrics.forEach(([key, label]) => {
          metrics.append(
            createMetricElement(
              label,
              displayCellValue(key, record[key]),
              'statistics-record-preview-metric',
              key,
              record,
            ),
          );
        });
        card.append(imageFrame, heading, metrics, action);
        card.addEventListener('click', () => showRecordDetails(name, record));
        container.append(card);
      });
  }

  function getRecordInteractionScope(name, record) {
    if (name === 'accounts') {
      return {
        scope: 'account',
        targetId: String(record.id),
        label: record.name || interactionCopy.account,
      };
    }
    if (name === 'festivals') {
      return {
        scope: 'festivals',
        targetId: String(record.id),
        label: record.name || interactionCopy.target,
      };
    }
    if (name === 'areas' || name === 'destinations' || name === 'seasons') {
      return {
        scope: 'database',
        targetId: String(record.id),
        includeDescendants: name === 'areas',
        label: record.name || interactionCopy.target,
      };
    }
    return null;
  }

  function showRecordDetails(name, record) {
    const definition = recordCardDefinitions[name];
    const dialog = root.querySelector('#statisticsDetailDialog');
    const title = root.querySelector('#statisticsDetailTitle');
    const kicker = root.querySelector('#statisticsDetailKicker');
    const description = root.querySelector('#statisticsDetailDescription');
    const metrics = root.querySelector('#statisticsDetailMetrics');
    const stateLabel = record.active ? 'Hoạt động' : 'Không hoạt động';
    const recordLevel =
      name === 'areas'
        ? ` · ${locationLabels[record.level] || record.level || 'Khu vực'}`
        : '';

    activeStatisticsRecord = { type: name, id: String(record.id) };
    detailExportStatus.textContent = '';
    detailExportStatus.classList.remove('error');
    kicker.textContent = `THỐNG KÊ ${definition.label.toLocaleUpperCase(locale)}`;
    title.textContent = record.name || 'Chưa có tên';
    description.textContent = `Trạng thái: ${stateLabel}${recordLevel}`;
    metrics.replaceChildren();
    definition.metrics.forEach(([key, label]) => {
      const metricValue = displayCellValue(key, record[key]);
      const metric = createMetricElement(
        label,
        metricValue,
        'statistics-detail-metric',
        key,
        record,
      );
      const interactionType = {
        likeCount: 'like',
        ratingCount: 'rating',
        averageRating: 'rating',
        commentCount: 'comment',
        visitCount: 'visit',
        uniqueVisitors: 'uniqueVisitors',
      }[key];
      const interactionScope = getRecordInteractionScope(name, record);
      if (interactionType && interactionScope) {
        const openInteractions = () =>
          showInteractionDetails(interactionType, interactionScope);
        metric.classList.add('is-interactive');
        metric.setAttribute('role', 'button');
        metric.tabIndex = 0;
        metric.setAttribute(
          'aria-label',
          `${label}: ${metricValue}. ${interactionCopy.clickToView}`,
        );
        metric.addEventListener('click', openInteractions);
        metric.addEventListener('keydown', (event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            openInteractions();
          }
        });
      }
      metrics.append(metric);
    });
    renderMetricColumns(
      'statisticsRecordColumnChart',
      definition.chartMetrics.map(([key, label]) => ({
        name: label,
        value: Number(record[key] || 0),
      })),
    );
    renderMetricPie(
      'statisticsRecordPieChart',
      'statisticsRecordPieLegend',
      definition.pieMetrics.map(([key, label]) => ({
        name: label,
        value: Number(record[key] || 0),
      })),
    );
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
  }

  function renderInteractionRow(record) {
    const item = document.createElement('article');
    const account = document.createElement('header');
    const accountName = document.createElement('strong');
    const accountId = document.createElement('span');
    const target = document.createElement('p');
    const occurredAt = document.createElement('time');
    item.className = 'statistics-interaction-row';
    account.className = 'statistics-interaction-account';
    accountName.textContent =
      record.accountName || interactionCopy.deletedAccount;
    accountId.textContent = `${interactionCopy.accountId}: ${record.accountId}`;
    target.className = 'statistics-interaction-target';
    target.textContent = `${interactionCopy.target}: ${record.targetName || interactionCopy.noTarget}`;
    occurredAt.className = 'statistics-interaction-time';
    const date = new Date(record.occurredAt);
    if (Number.isFinite(date.getTime())) {
      occurredAt.dateTime = date.toISOString();
      occurredAt.textContent = new Intl.DateTimeFormat(locale, {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(date);
    }
    account.append(accountName, accountId);
    item.append(account, target);

    if (activeInteractionType === 'rating') {
      const rating = document.createElement('div');
      const score = Number(record.rating);
      const scoreLabel = document.createElement('strong');
      const category = document.createElement('span');
      const classification =
        score >= 4 ? 'good' : score === 3 ? 'average' : 'poor';
      rating.className = 'statistics-interaction-rating';
      scoreLabel.textContent = Number.isFinite(score)
        ? `${'★'.repeat(Math.max(0, Math.min(5, score)))} ${score} / 5 ${interactionCopy.ratingSuffix}`
        : interactionCopy.noRating;
      category.className =
        classification === 'good'
          ? 'is-positive'
          : classification === 'poor'
            ? 'is-negative'
            : '';
      category.textContent = Number.isFinite(score)
        ? interactionCopy[classification]
        : interactionCopy.noRating;
      rating.append(scoreLabel, category);
      item.append(rating);
    } else if (activeInteractionType === 'comment') {
      const content = document.createElement('p');
      content.className = 'statistics-interaction-detail';
      content.textContent = record.content || interactionCopy.noContent;
      item.append(content);
    }

    item.append(occurredAt);
    return item;
  }

  async function loadInteractionDetails(type, page) {
    const requestId = ++interactionRequestId;
    activeInteractionType = type;
    interactionPage = page;
    const dialog = root.querySelector('#statisticsInteractionDialog');
    const kicker = root.querySelector('#statisticsInteractionKicker');
    const title = root.querySelector('#statisticsInteractionTitle');
    const description = root.querySelector('#statisticsInteractionDescription');
    const statusMessage = root.querySelector('#statisticsInteractionStatus');
    const list = root.querySelector('#statisticsInteractionList');
    const pagination = root.querySelector('#statisticsInteractionPagination');
    const previous = root.querySelector('#statisticsInteractionPrevious');
    const next = root.querySelector('#statisticsInteractionNext');
    const pageLabel = root.querySelector('#statisticsInteractionPage');
    const closeButton = root.querySelector('#statisticsInteractionClose');
    const typeLabel = interactionCopy[type] || interactionCopy.like;

    kicker.textContent = interactionCopy.interactionHeading;
    title.textContent = typeLabel;
    const periodLabel =
      interactionCopy.periods[periodSelect.value] ||
      interactionCopy.periods.month;
    description.textContent = activeInteractionScope?.label
      ? `${periodLabel} · ${activeInteractionScope.label}`
      : periodLabel;
    statusMessage.classList.remove('error');
    statusMessage.textContent = interactionCopy.loading;
    list.replaceChildren();
    pagination.hidden = true;
    previous.textContent = interactionCopy.previous;
    next.textContent = interactionCopy.next;
    closeButton.textContent = interactionCopy.close;
    closeButton.setAttribute('aria-label', interactionCopy.close);

    try {
      const period = periodSelect.value || 'month';
      const query = new URLSearchParams({
        period,
        type,
        page: String(page),
      });
      if (activeInteractionScope) {
        query.set('scope', activeInteractionScope.scope);
        query.set('targetId', activeInteractionScope.targetId);
        if (activeInteractionScope.includeDescendants) {
          query.set('includeDescendants', 'true');
        }
      }
      const response = await fetch(
        `${statisticsApiBase}/statistics/interactions?${query}`,
        {
          credentials: 'same-origin',
          headers: { Accept: 'application/json' },
        },
      );
      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        throw new Error(
          result.message ||
            `${interactionCopy.failed} (HTTP ${response.status}).`,
        );
      }
      const result = await response.json();
      if (requestId !== interactionRequestId) return;

      const total = Number(result.total || 0);
      const pageSize = Number(result.pageSize || 50);
      const totalPages = Math.max(1, Math.ceil(total / pageSize));
      const rows = Array.isArray(result.rows) ? result.rows : [];
      if (rows.length === 0) {
        statusMessage.textContent = interactionCopy.empty;
      } else {
        statusMessage.textContent = `${numberFormat.format(total)} ${typeLabel.toLocaleLowerCase(locale)} · ${interactionCopy.page} ${numberFormat.format(page)} ${interactionCopy.of} ${numberFormat.format(totalPages)}`;
        rows.forEach((row) => list.append(renderInteractionRow(row)));
      }
      pageLabel.textContent = `${numberFormat.format(page)} ${interactionCopy.of} ${numberFormat.format(totalPages)}`;
      previous.disabled = page <= 1;
      next.disabled = page >= totalPages;
      pagination.hidden = totalPages <= 1;
      if (typeof dialog.showModal === 'function') {
        if (!dialog.open) dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
    } catch (error) {
      if (requestId !== interactionRequestId) return;
      statusMessage.classList.add('error');
      statusMessage.textContent =
        error instanceof Error ? error.message : interactionCopy.failed;
    }
  }

  function showInteractionDetails(type, scope = null) {
    if (!loadedStatistics) return;
    const dialog = root.querySelector('#statisticsInteractionDialog');
    activeInteractionScope = scope;
    interactionPage = 1;
    if (typeof dialog.showModal === 'function' && !dialog.open) {
      dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
    void loadInteractionDetails(type, interactionPage);
  }

  function renderEngagement(engagement) {
    updateEngagementSummary(engagement);
    const totals = engagement.totals;
    const period = loadedStatistics?.period || periodSelect.value || 'month';
    const periodSummary = root.querySelector('#statisticsPeriodSummary');
    if (periodSummary) {
      periodSummary.textContent =
        interactionCopy.periods[period] || interactionCopy.periods.month;
    }
    renderEngagementTimeline(engagement.timeline || [], period);
    renderHorizontalBars(
      'engagementChart',
      [
        { name: 'Lượt thích', value: totals.likeCount },
        { name: 'Lượt đánh giá', value: totals.ratingCount },
        { name: 'Bình luận', value: totals.commentCount },
        { name: 'Lượt tham quan', value: totals.visitCount },
        { name: 'Du khách khác nhau', value: totals.uniqueVisitors },
      ],
      'name',
      (row) => row.value,
    );
    renderHorizontalBars(
      'ratingDistributionChart',
      [1, 2, 3, 4, 5].map((rating) => ({
        name: `${rating} sao`,
        value:
          engagement.ratingsByScore.find((row) => row.rating === rating)
            ?.total || 0,
      })),
      'name',
      (row) => row.value,
    );
    renderHorizontalBars(
      'areaActivityChart',
      engagement.areas,
      'name',
      interactionCount,
      'areas',
    );
    renderHorizontalBars(
      'destinationActivityChart',
      engagement.destinations,
      'name',
      interactionCount,
      'destinations',
    );
    renderHorizontalBars(
      'festivalActivityChart',
      engagement.festivals,
      'name',
      interactionCount,
      'festivals',
    );
    renderHorizontalBars(
      'seasonActivityChart',
      engagement.seasons,
      'name',
      interactionCount,
      'seasons',
    );
    renderHorizontalBars(
      'accountActivityChart',
      engagement.accounts,
      'name',
      (row) => row.totalInteractions,
      'accounts',
    );
    for (const [name, definition] of Object.entries(recordCardDefinitions)) {
      renderRecordCards(name, engagement[definition.dataKey]);
    }
  }

  function selectTab(tab, updateUrl = true) {
    const selectedTab = statisticsTabs.has(tab) ? tab : 'overview';
    root.querySelectorAll('[data-statistics-tab]').forEach((button) => {
      const selected = button.dataset.statisticsTab === selectedTab;
      button.setAttribute('aria-selected', String(selected));
      button.tabIndex = selected ? 0 : -1;
    });
    root.querySelectorAll('[data-statistics-panel]').forEach((panel) => {
      panel.hidden = panel.dataset.statisticsPanel !== selectedTab;
    });
    const definition = recordCardDefinitions[selectedTab];
    if (loadedStatistics && definition) {
      renderRecordCards(
        selectedTab,
        loadedStatistics.engagement[definition.dataKey] || [],
      );
    }
    if (updateUrl) {
      const url = new URL(window.location.href);
      if (selectedTab === 'overview') url.searchParams.delete('tab');
      else url.searchParams.set('tab', selectedTab);
      window.history.replaceState(
        null,
        '',
        `${url.pathname}${url.search}${url.hash}`,
      );
    }
  }

  function renderPie(rows) {
    const svg = root.querySelector('#locationPieChart');
    const legend = root.querySelector('#locationPieLegend');
    if (!svg || !legend) return;
    const entries = rows
      .map((row) => ({
        label: locationLabels[row.level] || row.level,
        value: row.active,
      }))
      .filter((row) => row.value > 0);
    const total = entries.reduce((sum, row) => sum + row.value, 0);
    svg.replaceChildren();
    legend.replaceChildren();
    if (!total) {
      setEmpty(svg, 'Chưa có dữ liệu điểm đến');
      return;
    }

    const center = 120;
    const radius = 94;
    if (entries.length === 1) {
      svg.append(
        makeSvgElement('circle', {
          cx: center,
          cy: center,
          r: radius,
          fill: palette[0],
        }),
      );
    } else {
      let angle = -Math.PI / 2;
      entries.forEach((entry, index) => {
        const nextAngle = angle + (entry.value / total) * Math.PI * 2;
        const startX = center + radius * Math.cos(angle);
        const startY = center + radius * Math.sin(angle);
        const endX = center + radius * Math.cos(nextAngle);
        const endY = center + radius * Math.sin(nextAngle);
        const path = makeSvgElement('path', {
          d: `M ${center} ${center} L ${startX} ${startY} A ${radius} ${radius} 0 ${nextAngle - angle > Math.PI ? 1 : 0} 1 ${endX} ${endY} Z`,
          fill: palette[index % palette.length],
          stroke: '#fff',
          'stroke-width': 3,
        });
        svg.append(path);
        angle = nextAngle;
      });
    }

    const hole = makeSvgElement('circle', {
      cx: center,
      cy: center,
      r: 55,
      fill: '#fff',
    });
    const totalText = makeSvgElement('text', {
      x: center,
      y: center - 3,
      'text-anchor': 'middle',
      fill: '#1d2939',
      'font-size': 23,
      'font-weight': 750,
    });
    totalText.textContent = numberFormat.format(total);
    const caption = makeSvgElement('text', {
      x: center,
      y: center + 16,
      'text-anchor': 'middle',
      fill: '#98a2b3',
      'font-size': 9,
    });
    caption.textContent = 'điểm hoạt động';
    svg.append(hole, totalText, caption);

    entries.forEach((entry, index) => {
      const item = document.createElement('li');
      const swatch = document.createElement('span');
      const label = document.createElement('span');
      const value = document.createElement('strong');
      swatch.className = 'legend-swatch';
      swatch.style.backgroundColor = palette[index % palette.length];
      label.textContent = entry.label;
      value.textContent = `${numberFormat.format(entry.value)} · ${Math.round((entry.value / total) * 100)}%`;
      item.append(swatch, label, value);
      legend.append(item);
    });
  }

  function renderBars(rows) {
    const svg = root.querySelector('#mediaBarChart');
    if (!svg) return;
    const entries = rows
      .map((row) => ({
        label: mediaLabels[row.type] || row.type,
        value: row.active,
      }))
      .filter((row) => row.value > 0)
      .sort((left, right) => right.value - left.value);
    svg.replaceChildren();
    if (!entries.length) {
      setEmpty(svg, 'Chưa có dữ liệu media');
      return;
    }

    const width = 640;
    const height = 300;
    const left = 44;
    const right = 18;
    const top = 22;
    const bottom = 54;
    const plotHeight = height - top - bottom;
    const plotWidth = width - left - right;
    const max = Math.max(1, ...entries.map((entry) => entry.value));
    const step = plotWidth / entries.length;
    const barWidth = Math.min(54, step * 0.56);

    for (let tick = 0; tick <= 4; tick += 1) {
      const y = top + (plotHeight * tick) / 4;
      svg.append(
        makeSvgElement('line', {
          x1: left,
          x2: width - right,
          y1: y,
          y2: y,
          class: 'chart-grid',
        }),
      );
      const label = makeSvgElement('text', {
        x: left - 10,
        y: y + 4,
        class: 'chart-axis-label',
        'text-anchor': 'end',
      });
      label.textContent = String(Math.round(max * (1 - tick / 4)));
      svg.append(label);
    }

    entries.forEach((entry, index) => {
      const centerX = left + step * (index + 0.5);
      const barHeight = (entry.value / max) * plotHeight;
      const rect = makeSvgElement('rect', {
        x: centerX - barWidth / 2,
        y: top + plotHeight - barHeight,
        width: barWidth,
        height: Math.max(1, barHeight),
        rx: 7,
        fill: palette[index % palette.length],
      });
      const valueLabel = makeSvgElement('text', {
        x: centerX,
        y: top + plotHeight - barHeight - 8,
        class: 'chart-value-label',
      });
      valueLabel.textContent = numberFormat.format(entry.value);
      const categoryLabel = makeSvgElement('text', {
        x: centerX,
        y: height - 23,
        class: 'chart-bar-label',
      });
      categoryLabel.textContent = entry.label;
      svg.append(rect, valueLabel, categoryLabel);
    });
  }

  function renderLine(rows) {
    const svg = root.querySelector('#userLineChart');
    if (!svg) return;
    const counts = new Map(rows.map((row) => [row.month, row.total]));
    const today = new Date();
    const months = [];
    for (let offset = 11; offset >= 0; offset -= 1) {
      const date = new Date(today.getFullYear(), today.getMonth() - offset, 1);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      months.push({
        key,
        label: new Intl.DateTimeFormat(locale, { month: 'short' }).format(date),
        value: counts.get(key) || 0,
      });
    }
    const width = 760;
    const height = 320;
    const left = 48;
    const right = 18;
    const top = 22;
    const bottom = 48;
    const plotHeight = height - top - bottom;
    const plotWidth = width - left - right;
    const max = Math.max(1, ...months.map((month) => month.value));
    const points = months.map((month, index) => ({
      ...month,
      x: left + (plotWidth * index) / (months.length - 1),
      y: top + plotHeight - (month.value / max) * plotHeight,
    }));

    svg.replaceChildren();
    const defs = makeSvgElement('defs');
    const gradient = makeSvgElement('linearGradient', {
      id: 'userLineGradient',
      x1: '0',
      x2: '0',
      y1: '0',
      y2: '1',
    });
    const stopTop = makeSvgElement('stop', {
      offset: '0%',
      'stop-color': '#dc3e45',
      'stop-opacity': '.18',
    });
    const stopBottom = makeSvgElement('stop', {
      offset: '100%',
      'stop-color': '#dc3e45',
      'stop-opacity': '0',
    });
    gradient.append(stopTop, stopBottom);
    defs.append(gradient);
    svg.append(defs);

    for (let tick = 0; tick <= 4; tick += 1) {
      const y = top + (plotHeight * tick) / 4;
      svg.append(
        makeSvgElement('line', {
          x1: left,
          x2: width - right,
          y1: y,
          y2: y,
          class: 'chart-grid',
        }),
      );
      const label = makeSvgElement('text', {
        x: left - 10,
        y: y + 4,
        class: 'chart-axis-label',
        'text-anchor': 'end',
      });
      label.textContent = String(Math.round(max * (1 - tick / 4)));
      svg.append(label);
    }

    const linePoints = points.map((point) => `${point.x},${point.y}`).join(' ');
    const area = makeSvgElement('polygon', {
      points: `${points[0].x},${top + plotHeight} ${linePoints} ${points[points.length - 1].x},${top + plotHeight}`,
      class: 'chart-area',
    });
    const line = makeSvgElement('polyline', {
      points: linePoints,
      class: 'chart-line-path',
    });
    svg.append(area, line);

    points.forEach((point, index) => {
      const circle = makeSvgElement('circle', {
        cx: point.x,
        cy: point.y,
        r: 4,
        class: 'chart-point',
      });
      const monthLabel = makeSvgElement('text', {
        x: point.x,
        y: height - 20,
        class: 'chart-axis-label',
        'text-anchor': 'middle',
      });
      monthLabel.textContent =
        index % 2 === 0 || index === points.length - 1 ? point.label : '';
      const title = makeSvgElement('title');
      title.textContent = `${point.label}: ${point.value} người dùng`;
      circle.append(title);
      svg.append(circle, monthLabel);
    });
  }

  async function loadStatistics() {
    refreshButton.disabled = true;
    periodSelect.disabled = true;
    status.classList.remove('error');
    status.textContent = 'Đang tải số liệu...';
    try {
      const selectedPeriod = periodSelect.value || 'month';
      const response = await fetch(
        `${statisticsApiBase}/statistics?period=${encodeURIComponent(selectedPeriod)}`,
        {
          credentials: 'same-origin',
          headers: { Accept: 'application/json' },
        },
      );
      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        throw new Error(
          result.message || `Không thể tải thống kê (HTTP ${response.status}).`,
        );
      }
      const data = await response.json();
      let imageCatalogError = '';
      if (!isAreaManagerStatistics) {
        try {
          applyDestinationImages(
            data.engagement,
            await loadDestinationImageIndex(),
          );
        } catch (error) {
          imageCatalogError =
            error instanceof Error ? error.message : String(error);
        }
      }
      loadedStatistics = data;
      periodSelect.value = data.period || selectedPeriod;
      for (const name of Object.keys(recordPages)) recordPages[name] = 0;
      for (const name of Object.keys(chartPages)) chartPages[name] = 0;
      updateSummary(data.summary, data.userRegistrations);
      renderEngagement(data.engagement);
      renderPie(data.locationLevels);
      renderBars(data.mediaTypes);
      renderLine(data.userRegistrations);
      status.textContent = imageCatalogError
        ? `${interactionCopy.imageCatalogFailed} (${imageCatalogError})`
        : isAreaManagerStatistics
          ? `Đã cập nhật số liệu trong phạm vi khu vực được giao theo ${periodSelect.options[periodSelect.selectedIndex].text.toLocaleLowerCase(locale)}.`
          : `Đã cập nhật số liệu tương tác theo ${periodSelect.options[periodSelect.selectedIndex].text.toLocaleLowerCase(locale)}.`;
      status.classList.toggle('error', Boolean(imageCatalogError));
    } catch (error) {
      status.classList.add('error');
      loadedStatistics = null;
      status.textContent =
        error instanceof Error
          ? error.message
          : 'Không thể tải số liệu thống kê.';
      root
        .querySelectorAll('svg')
        .forEach((svg) => setEmpty(svg, 'Không thể tải dữ liệu'));
      root.querySelector('#locationPieLegend')?.replaceChildren();
      root.querySelector('#engagementTimelineLegend')?.replaceChildren();
      root.querySelector('#statisticsRecordPieLegend')?.replaceChildren();
      root.querySelectorAll('[data-stat]').forEach((target) => {
        target.textContent = '—';
      });
      const ratingCountTarget = root.querySelector(
        '#statisticsOverviewRatingCount',
      );
      if (ratingCountTarget) ratingCountTarget.textContent = '—';
      const ratingStars = root.querySelector('#statisticsOverviewRatingStars');
      if (ratingStars) {
        const emptyStars = createRatingStars(Number.NaN, false);
        emptyStars.id = 'statisticsOverviewRatingStars';
        ratingStars.replaceWith(emptyStars);
      }
      for (const name of Object.keys(recordCardDefinitions)) {
        renderRecordCards(name, []);
      }
    } finally {
      refreshButton.disabled = false;
      periodSelect.disabled = false;
    }
  }

  async function exportStatistics() {
    exportButton.disabled = true;
    status.classList.remove('error');
    status.textContent = 'Đang tạo báo cáo Excel...';
    try {
      const period = periodSelect.value || 'month';
      const response = await fetch(
        `${statisticsApiBase}/statistics/excel/export?period=${encodeURIComponent(period)}`,
        {
          credentials: 'same-origin',
          headers: {
            Accept:
              'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          },
        },
      );
      if (response.status === 401) {
        window.location.href = statisticsLoginPath;
        throw new Error('Phiên đăng nhập đã hết hạn.');
      }
      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        throw new Error(result.message || 'Không thể xuất báo cáo Excel.');
      }
      const blob = await response.blob();
      const filename =
        /filename="([^"]+)"/u.exec(
          response.headers.get('Content-Disposition') || '',
        )?.[1] || `thong-ke-du-lich-${period}.xlsx`;
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = filename;
      link.click();
      URL.revokeObjectURL(objectUrl);
      status.textContent = 'Đã tải báo cáo Excel với đầy đủ các bảng thống kê.';
    } catch (error) {
      status.classList.add('error');
      status.textContent =
        error instanceof Error
          ? error.message
          : 'Không thể xuất báo cáo Excel.';
    } finally {
      exportButton.disabled = false;
    }
  }

  async function exportStatisticsRecord() {
    if (!detailExportButton || !detailExportStatus || !activeStatisticsRecord)
      return;
    detailExportButton.disabled = true;
    detailExportStatus.classList.remove('error');
    detailExportStatus.textContent = interactionCopy.exportLoading;
    try {
      const query = new URLSearchParams({
        period: periodSelect.value || 'month',
        type: activeStatisticsRecord.type,
        id: activeStatisticsRecord.id,
      });
      const response = await fetch(
        `${statisticsApiBase}/statistics/excel/export-record?${query}`,
        {
          credentials: 'same-origin',
          headers: {
            Accept:
              'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          },
        },
      );
      if (response.status === 401) {
        window.location.href = statisticsLoginPath;
        throw new Error('Phiên đăng nhập đã hết hạn.');
      }
      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        throw new Error(result.message || interactionCopy.exportFailed);
      }
      const blob = await response.blob();
      const filename =
        /filename="([^"]+)"/u.exec(
          response.headers.get('Content-Disposition') || '',
        )?.[1] ||
        `thong-ke-chi-tiet-${activeStatisticsRecord.type}-${periodSelect.value}.xlsx`;
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = filename;
      link.click();
      URL.revokeObjectURL(objectUrl);
      detailExportStatus.textContent = interactionCopy.exportSuccess;
    } catch (error) {
      detailExportStatus.classList.add('error');
      detailExportStatus.textContent =
        error instanceof Error ? error.message : interactionCopy.exportFailed;
    } finally {
      detailExportButton.disabled = false;
    }
  }

  root.querySelectorAll('[data-statistics-tab]').forEach((button) => {
    button.addEventListener('click', () =>
      selectTab(button.dataset.statisticsTab),
    );
  });
  root.querySelectorAll('[data-statistics-search]').forEach((input) => {
    input.addEventListener('input', () => {
      if (loadedStatistics) {
        const name = input.dataset.statisticsSearch;
        const cardDefinition = recordCardDefinitions[name];
        if (cardDefinition) {
          recordPages[name] = 0;
          renderRecordCards(
            name,
            loadedStatistics.engagement[cardDefinition.dataKey],
          );
          return;
        }
      }
    });
  });
  root.querySelectorAll('[data-chart-page]').forEach((button) => {
    button.addEventListener('click', () => {
      const name = button.dataset.chartPage;
      if (
        !loadedStatistics ||
        !Object.prototype.hasOwnProperty.call(chartPages, name)
      )
        return;
      chartPages[name] = Math.max(
        0,
        chartPages[name] + (button.dataset.direction === 'next' ? 1 : -1),
      );
      const definition = chartDefinitions[name];
      if (!definition) return;
      renderHorizontalBars(
        definition.svgId,
        loadedStatistics.engagement[definition.dataKey],
        'name',
        name === 'accounts' ? (row) => row.totalInteractions : interactionCount,
        name,
      );
    });
  });
  root.querySelectorAll('[data-record-page]').forEach((button) => {
    button.addEventListener('click', () => {
      const name = button.dataset.recordPage;
      const definition = recordCardDefinitions[name];
      if (!loadedStatistics || !definition) return;
      recordPages[name] = Math.max(
        0,
        recordPages[name] + (button.dataset.direction === 'next' ? 1 : -1),
      );
      renderRecordCards(name, loadedStatistics.engagement[definition.dataKey]);
    });
  });
  root.querySelector('#statisticsDetailClose').addEventListener('click', () => {
    const dialog = root.querySelector('#statisticsDetailDialog');
    if (typeof dialog.close === 'function') dialog.close();
    else dialog.removeAttribute('open');
  });
  detailExportButton?.addEventListener('click', () => {
    void exportStatisticsRecord();
  });
  root.querySelectorAll('[data-overview-interaction]').forEach((button) => {
    button.addEventListener('click', () =>
      showInteractionDetails(button.dataset.overviewInteraction),
    );
  });
  root
    .querySelector('#statisticsInteractionPrevious')
    .addEventListener('click', () => {
      if (activeInteractionType && interactionPage > 1) {
        void loadInteractionDetails(activeInteractionType, interactionPage - 1);
      }
    });
  root
    .querySelector('#statisticsInteractionNext')
    .addEventListener('click', () => {
      if (activeInteractionType) {
        void loadInteractionDetails(activeInteractionType, interactionPage + 1);
      }
    });
  root
    .querySelector('#statisticsInteractionClose')
    .addEventListener('click', () => {
      const dialog = root.querySelector('#statisticsInteractionDialog');
      if (typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
    });
  root
    .querySelector('#statisticsInteractionDialog')
    .addEventListener('close', () => {
      interactionRequestId += 1;
    });
  periodSelect.addEventListener('change', () => {
    const dialog = root.querySelector('#statisticsInteractionDialog');
    if (typeof dialog.close === 'function' && dialog.open) dialog.close();
    else dialog.removeAttribute('open');
    void loadStatistics();
  });
  refreshButton.addEventListener('click', loadStatistics);
  exportButton?.addEventListener('click', exportStatistics);
  const requestedTab = new URLSearchParams(window.location.search).get('tab');
  selectTab(requestedTab, false);
  void loadStatistics();
})();
