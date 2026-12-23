(() => {
  const supportedLanguages = new Set(['vi', 'en', 'lo']);
  const requestedLanguage = new URLSearchParams(window.location.search).get(
    'lang',
  );
  const language = supportedLanguages.has(requestedLanguage)
    ? requestedLanguage
    : 'vi';
  let languageCatalog = null;
  const normalize = (value) => value.replace(/\s+/gu, ' ').trim();
  const escapeRegExp = (value) =>
    value.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');

  window.siteLanguage = language;
  window.siteDataText = (value, fallback = '') => {
    const text = typeof value === 'string' ? value.trim() : '';
    return text || (language === 'lo' ? '' : fallback);
  };
  window.siteApiUrl = (path) => {
    const url = new URL(path, window.location.origin);
    if (
      url.origin !== window.location.origin ||
      !url.pathname.startsWith('/api/')
    ) {
      return path;
    }
    url.searchParams.set('lang', language);
    return `${url.pathname}${url.search}${url.hash}`;
  };
  document.documentElement.lang = language;

  function translatedPattern(value) {
    const patterns = [
      [
        /^Hiển thị\s+([\d,.]+)–([\d,.]+)\s+\/\s+([\d,.]+)\s+mục$/u,
        'pattern:admin-language-management.pagination',
        ['start', 'end', 'total'],
      ],
      [
        /^Đã lưu thay đổi cho (.+)\.$/u,
        'pattern:admin-language-management.saved',
        ['key'],
      ],
      [/^([\d,.]+)\s+bản ghi$/u, 'pattern:record-count', ['count']],
      [
        /^([\d,.]+)\s+yêu cầu$/u,
        'pattern:admin.notifications.count',
        ['count'],
      ],
      [
        /^([\d,.]+)\s+yêu cầu chờ duyệt$/u,
        'pattern:admin.notifications.aria-count',
        ['count'],
      ],
      [
        /^([\d,.]+)\s+yêu cầu\s+·\s+(.+)$/u,
        'pattern:admin.notifications.item-detail',
        ['count', 'place'],
      ],
      [
        /^Trang\s+(\d+)\s+·\s+([\d,.]+)\s+bản ghi$/u,
        'pattern:page-records',
        ['page', 'count'],
      ],
      [/^([1-5])\s+sao$/u, 'pattern:star-count', ['count']],
      [
        /^Không thể tải thống kê \(HTTP (\d+)\)\.$/u,
        'pattern:statistics-error',
        ['status'],
      ],
      [
        /^(—|[\d,.]+)\s+(không hoạt động|hoạt động)$/u,
        null,
        ['count', 'status'],
      ],
      [
        /^Đã bỏ (.+) khỏi danh sách hành trình\.$/u,
        'pattern:removed-place',
        ['place'],
      ],
      [
        /^Trang\s+(\d+)\s*\/\s*(\d+)$/u,
        'pattern:page-count',
        ['current', 'total'],
      ],
      [/^([\d,.]+)\s+điểm đến$/u, 'pattern:destination-count', ['count']],
      [/^Tháng\s+(\d+)$/u, 'pattern:month', ['month']],
    ];

    for (const [expression, key, placeholders] of patterns) {
      const match = expression.exec(value);
      if (!match) continue;

      const translationKey =
        key ||
        (match[2] === 'không hoạt động'
          ? 'pattern:status-inactive'
          : 'pattern:status-active');
      const template = languageCatalog.patterns[translationKey];
      if (!template) return null;

      return template.replace(/\{\{(\w+)\}\}/gu, (_, placeholder) => {
        const index = placeholders.indexOf(placeholder);
        return index >= 0 ? match[index + 1] : '';
      });
    }

    for (const pattern of languageCatalog.dynamicPatterns) {
      const match = pattern.expression.exec(value);
      if (!match) continue;
      return pattern.template.replace(
        /\{\{(value\d+)\}\}/gu,
        (_, placeholder) => {
          const index = pattern.placeholders.indexOf(placeholder);
          return index >= 0 ? match[index + 1] : '';
        },
      );
    }

    return null;
  }

  function translatedValue(value) {
    if (!languageCatalog) return null;
    const normalized = normalize(value);
    return languageCatalog.text[normalized] ?? translatedPattern(normalized);
  }

  function translateAttribute(element, attribute) {
    const original = element.getAttribute(attribute);
    if (!original) return;
    const translated = translatedValue(original);
    if (translated && translated !== original) {
      element.setAttribute(attribute, translated);
    }
  }

  function translateElement(element) {
    if (!(element instanceof Element) || !languageCatalog) return;
    const key = element.getAttribute('data-site-i18n');
    const keyedTranslation = key && languageCatalog.keys[key];
    if (keyedTranslation) {
      setElementLabel(element, keyedTranslation.value);
    }

    for (const [attribute, dataAttribute] of [
      ['placeholder', 'data-site-i18n-placeholder'],
      ['title', 'data-site-i18n-title'],
      ['aria-label', 'data-site-i18n-aria-label'],
    ]) {
      const attributeKey = element.getAttribute(dataAttribute);
      const attributeTranslation =
        attributeKey && languageCatalog.keys[attributeKey];
      if (attributeTranslation) {
        if (element.getAttribute(attribute) !== attributeTranslation.value) {
          element.setAttribute(attribute, attributeTranslation.value);
        }
      } else {
        translateAttribute(element, attribute);
      }
    }
    if (element instanceof HTMLOptionElement) {
      translateAttribute(element, 'label');
    }
  }

  function setElementLabel(element, value) {
    const textNodes = Array.from(element.childNodes).filter(
      (node) =>
        node.nodeType === Node.TEXT_NODE && normalize(node.nodeValue || ''),
    );
    const [firstTextNode, ...remainingTextNodes] = textNodes;
    if (!firstTextNode) return;
    const original = firstTextNode.nodeValue || '';
    const leadingSpace = /^\s*/u.exec(original)[0];
    const trailingSpace = /\s*$/u.exec(original)[0];
    const replacement = `${leadingSpace}${value}${trailingSpace}`;
    if (replacement !== original) firstTextNode.nodeValue = replacement;
    remainingTextNodes.forEach((node) => {
      if (node.nodeValue) node.nodeValue = '';
    });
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
    const replacement = `${leadingSpace}${translated}${trailingSpace}`;
    if (replacement !== node.nodeValue) {
      node.nodeValue = replacement;
    }
  }

  function translateTree(root) {
    if (root instanceof Element) {
      translateElement(root);
      root.querySelectorAll('*').forEach(translateElement);
    } else if (root.nodeType === Node.TEXT_NODE) {
      translateTextNode(root);
    }
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) translateTextNode(node);
  }

  async function loadLanguageCatalog() {
    const url = new URL('/api/site-ui-translations', window.location.origin);
    url.searchParams.set('lang', language);
    const response = await fetch(url, {
      cache: 'no-store',
      credentials: 'same-origin',
    });
    if (!response.ok) {
      throw new Error(
        `Could not load site translations (HTTP ${response.status}).`,
      );
    }
    const payload = await response.json();
    if (!payload || !Array.isArray(payload.translations)) {
      throw new Error('Site translation data has an invalid format.');
    }

    const catalog = {
      keys: Object.create(null),
      text: Object.create(null),
      patterns: Object.create(null),
      dynamicPatterns: [],
    };
    payload.translations.forEach(({ key, value, elementType }) => {
      if (
        typeof key !== 'string' ||
        typeof value !== 'string' ||
        (elementType !== 'button' && elementType !== 'text')
      ) {
        return;
      }
      if (key.startsWith('key:')) {
        catalog.keys[key.slice(4)] = { value, elementType };
      } else if (key.startsWith('text:')) {
        catalog.text[key.slice(5)] = value;
      } else if (key.startsWith('pattern-source:')) {
        const source = key.slice('pattern-source:'.length);
        const placeholders = [];
        let expression = '^';
        let offset = 0;
        const placeholderPattern = /\{\{(value\d+)\}\}/gu;
        let match;
        while ((match = placeholderPattern.exec(source))) {
          expression +=
            `${escapeRegExp(source.slice(offset, match.index))}([\\s\\S]*?)`;
          placeholders.push(match[1]);
          offset = match.index + match[0].length;
        }
        if (placeholders.length) {
          expression += `${escapeRegExp(source.slice(offset))}$`;
          catalog.dynamicPatterns.push({
            expression: new RegExp(expression, 'u'),
            placeholders,
            template: value,
          });
        }
      } else if (key.startsWith('pattern:')) {
        catalog.patterns[key] = value;
      }
    });
    languageCatalog = catalog;
    translateTree(document.documentElement);
  }

  function initializeLanguage() {
    const selectors = document.querySelectorAll(
      'select#siteLanguageSwitcher, select[data-site-language-switcher]',
    );
    selectors.forEach((selector) => {
      selector.value = language;
      selector.addEventListener('change', () => {
        const nextUrl = new URL(window.location.href);
        nextUrl.searchParams.set('lang', selector.value);
        window.location.assign(nextUrl);
      });
    });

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

    void loadLanguageCatalog().catch((error) => {
      console.error('Unable to load site UI translations:', error);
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
