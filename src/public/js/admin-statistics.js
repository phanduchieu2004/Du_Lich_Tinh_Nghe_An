(() => {
  const root = document.querySelector('[data-statistics-root]');
  if (!root) return;

  const status = root.querySelector('#statisticsStatus');
  const refreshButton = root.querySelector('#statisticsRefresh');
  const svgNamespace = 'http://www.w3.org/2000/svg';
  const palette = ['#dc3e45', '#f28b50', '#3b72b9', '#8e6ac8', '#19a58a', '#d2a13a'];
  const locationLabels = {
    zone: 'Khu vực',
    'sub-zone': 'Khu nhỏ',
    point: 'Điểm đến',
  };
  const mediaLabels = {
    image: 'Hình ảnh',
    video: 'Video',
    audio: 'Âm thanh',
    other: 'Khác',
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
      if (target) target.textContent = new Intl.NumberFormat('vi-VN').format(value);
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
    totalText.textContent = new Intl.NumberFormat('vi-VN').format(total);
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
      value.textContent = `${new Intl.NumberFormat('vi-VN').format(entry.value)} · ${Math.round((entry.value / total) * 100)}%`;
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
      valueLabel.textContent = new Intl.NumberFormat('vi-VN').format(entry.value);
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
        label: new Intl.DateTimeFormat('vi-VN', { month: 'short' }).format(date),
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
      monthLabel.textContent = index % 2 === 0 || index === points.length - 1 ? point.label : '';
      const title = makeSvgElement('title');
      title.textContent = `${point.label}: ${point.value} người dùng`;
      circle.append(title);
      svg.append(circle, monthLabel);
    });
  }

  async function loadStatistics() {
    refreshButton.disabled = true;
    status.classList.remove('error');
    status.textContent = 'Đang tải số liệu...';
    try {
      const response = await fetch('/api/admin/statistics', {
        credentials: 'same-origin',
        headers: { Accept: 'application/json' },
      });
      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        throw new Error(
          result.message || `Không thể tải thống kê (HTTP ${response.status}).`,
        );
      }
      const data = await response.json();
      updateSummary(data.summary, data.userRegistrations);
      renderPie(data.locationLevels);
      renderBars(data.mediaTypes);
      renderLine(data.userRegistrations);
      status.textContent = 'Số liệu đã được cập nhật từ cơ sở dữ liệu.';
    } catch (error) {
      status.classList.add('error');
      status.textContent =
        error instanceof Error ? error.message : 'Không thể tải số liệu thống kê.';
      root.querySelectorAll('svg').forEach((svg) => setEmpty(svg, 'Không thể tải dữ liệu'));
      root.querySelector('#locationPieLegend')?.replaceChildren();
      root.querySelectorAll('[data-stat]').forEach((target) => {
        target.textContent = '—';
      });
    } finally {
      refreshButton.disabled = false;
    }
  }

  refreshButton.addEventListener('click', loadStatistics);
  loadStatistics();
})();
