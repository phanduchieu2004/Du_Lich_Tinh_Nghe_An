import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const translationsPath = path.join(
  projectRoot,
  'database',
  'seeds',
  'trang-giao-dien-ban-dich.json',
);
const pageLinksPath = path.join(
  projectRoot,
  'database',
  'seeds',
  'trang-giao-dien-ban-dich-trang.json',
);
const pageKeys = new Set(
  JSON.parse(
    readFileSync(
      path.join(projectRoot, 'database', 'seeds', 'trang-giao-dien-trang.json'),
      'utf8',
    ),
  ).map(({ page_key }) => page_key),
);
const translations = JSON.parse(readFileSync(translationsPath, 'utf8')).filter(
  (entry) =>
    !['vi', 'en', 'lo'].some(
      (language) =>
        typeof entry[language] === 'string' &&
        entry[language].includes('\u0000'),
    ),
);
const validTranslationKeys = new Set(
  translations.map((entry) => entry.translation_key),
);
const pageLinks = JSON.parse(readFileSync(pageLinksPath, 'utf8')).filter(
  ({ translation_key }) => validTranslationKeys.has(translation_key),
);
const translationByKey = new Map(
  translations.map((entry) => [entry.translation_key, entry]),
);
const textEntryBySource = new Map(
  translations
    .filter((entry) => entry.translation_key.startsWith('text:'))
    .map((entry) => [normalize(entry.translation_key.slice(5)), entry]),
);
const translationsByValue = new Map();
for (const entry of translations) {
  for (const language of ['vi', 'en', 'lo']) {
    const value = entry[language];
    if (typeof value !== 'string' || !value.trim()) continue;
    const normalized = normalize(value);
    if (!translationsByValue.has(normalized)) {
      translationsByValue.set(normalized, []);
    }
    translationsByValue.get(normalized).push(entry);
  }
}

const pageLinksSeen = new Set(
  pageLinks.map(({ translation_key, page_key }) =>
    JSON.stringify([translation_key, page_key]),
  ),
);
const candidateTexts = new Map();
const candidatePatterns = new Map();
const voidTags = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'param',
  'source',
  'track',
  'wbr',
]);
const englishMarkers = new Set([
  'add',
  'all',
  'back',
  'button',
  'cancel',
  'choose',
  'close',
  'could',
  'delete',
  'download',
  'edit',
  'email',
  'english',
  'error',
  'export',
  'failed',
  'file',
  'filter',
  'from',
  'home',
  'loading',
  'login',
  'map',
  'phuong-tien',
  'name',
  'next',
  'no',
  'not',
  'open',
  'page',
  'password',
  'please',
  'previous',
  'record',
  'save',
  'search',
  'select',
  'sign',
  'submit',
  'table',
  'update',
  'upload',
  'user',
  'view',
  'yes',
  'and',
  'are',
  'cannot',
  'contact',
  'for',
  'into',
  'is',
  'must',
  'of',
  'or',
  'the',
  'this',
  'to',
  'unable',
  'will',
  'with',
  'your',
]);

function normalize(value) {
  return value.replace(/\s+/gu, ' ').trim();
}

function sourceLanguageFor(value) {
  if (/[\u0e80-\u0eff]/u.test(value)) return 'lo';
  if (/[à-ỹđ]/iu.test(value)) return 'vi';
  return value
    .toLocaleLowerCase('en')
    .split(/\W+/u)
    .some((word) => englishMarkers.has(word))
    ? 'en'
    : 'vi';
}

function decodeHtml(value) {
  return normalize(
    value
      .replace(/&nbsp;/giu, ' ')
      .replace(/&amp;/giu, '&')
      .replace(/&quot;/giu, '"')
      .replace(/&#39;|&apos;/giu, "'")
      .replace(/&lt;/giu, '<')
      .replace(/&gt;/giu, '>'),
  );
}

function isUiText(value, includeSingleWord = false) {
  const text = normalize(value);
  if (
    !text ||
    text.length > 10_000 ||
    !/\p{L}/u.test(text) ||
    /^(?:https?:|\/api\/|(?:SELECT|INSERT|UPDATE|DELETE|CREATE|ALTER|DROP)\s)/u.test(
      text,
    )
  ) {
    return false;
  }
  return (
    includeSingleWord ||
    /\s/u.test(text) ||
    /[\u00c0-\u024f\u0e80-\u0eff]/u.test(text)
  );
}

function pageForSource(filePath) {
  const relativePath = path
    .relative(projectRoot, filePath)
    .split(path.sep)
    .join('/')
    .toLowerCase();
  const fileName = path.basename(relativePath, path.extname(relativePath));

  if (relativePath.startsWith('pwa/')) return 'home';
  if (relativePath.includes('/admin/') && fileName.startsWith('area-manager')) {
    return 'area-manager';
  }
  if (relativePath.includes('/admin/') && fileName.includes('site-ui-translations')) {
    return 'language-management';
  }
  if (relativePath.includes('/ban-do/')) return 'map';
  if (relativePath.includes('/destination-interactions/')) return 'detail';
  if (relativePath.includes('/media/')) return 'phuong-tien';
  if (relativePath.includes('/tro-ly/')) return 'home';
  if (relativePath.includes('/user-auth/')) return ['login', 'account'];
  if (relativePath.includes('/vr360/')) return 'vr360';
  if (relativePath.includes('/test/')) return 'handbook';
  if (relativePath.includes('/ngon-ngu/')) return 'language-management';
  if (relativePath.includes('/nut-chuc-nang/')) {
    if (fileName.includes('phuong-tien')) return 'phuong-tien';
    if (fileName.includes('cam-nang')) return 'handbook';
    if (fileName.includes('co-so-du-lieu')) return 'admin';
    if (fileName.includes('vi-tri-cua-toi')) return 'account';
    return 'functions';
  }
  if (relativePath.includes('/partials/')) return 'shared';
  if (fileName === 'quan-tri-thong-ke' || fileName === 'quan-tri-thong-ke.js') {
    return ['admin', 'area-manager'];
  }
  if (fileName.includes('quan-tri-ngon-ngu-quan-ly')) {
    return 'language-management';
  }
  if (fileName.startsWith('admin-') || fileName === 'admin') return 'admin';
  if (fileName.startsWith('area-manager')) return 'area-manager';
  if (
    fileName.includes('nguoi-dung-dang-nhap') ||
    fileName.includes('nguoi-dung-dang-ky')
  ) {
    return fileName.includes('register') ? 'register' : 'login';
  }
  if (
    fileName.includes('tai-khoan-ho-so') ||
    fileName.includes('user-session-nav') ||
    fileName.includes('user-travel-history')
  ) {
    return 'account';
  }
  if (fileName.includes('user-auth')) return ['login', 'register'];
  if (fileName.includes('bat-dau-hanh-trinh')) return 'journey';
  if (fileName.includes('ban-do')) return 'map';
  if (
    fileName.includes('chi-tiet') ||
    fileName.includes('destination-interactions-widget')
  ) {
    return 'detail';
  }
  if (fileName.includes('destination-ranking')) return 'destinations';
  if (fileName.includes('mua-tham-quan')) return 'seasons';
  if (fileName.includes('kham-pha') || relativePath.includes('/kham-pha/')) {
    if (relativePath.includes('/su-kien')) return 'festivals';
    if (relativePath.includes('/diem-den')) return 'destinations';
    return 'culture';
  }
  if (fileName.includes('cam-nang')) return 'handbook';
  if (fileName.includes('api-tai-lieu')) return 'docs';
  if (fileName.includes('vr360')) return 'vr360';
  if (fileName === 'phuong-tien') return 'phuong-tien';
  if (fileName === 'trang-chuc-nang') return 'functions';
  if (
    fileName === 'trang-chu' ||
    fileName === 'chi-muc' ||
    fileName === 'tourism-assistant'
  ) {
    return 'home';
  }
  if (
    fileName === 'site-language' ||
    fileName === 'site-navigation' ||
    fileName === 'back-to-top' ||
    fileName === 'nationality-picker'
  ) {
    return 'shared';
  }
  return 'other';
}

function addCandidate(value, pageKey, elementType, includeSingleWord = false) {
  const text = normalize(value);
  if (!isUiText(text, includeSingleWord) || /^admin\.[\w.-]+$/u.test(text)) {
    return;
  }
  const existing = candidateTexts.get(text) || {
    elementType: 'text',
    pages: new Set(),
  };
  if (elementType === 'button') existing.elementType = 'button';
  for (const page of Array.isArray(pageKey) ? pageKey : [pageKey]) {
    existing.pages.add(pageKeys.has(page) ? page : 'other');
  }
  candidateTexts.set(text, existing);
}

function addPatternCandidate(value, pageKey, elementType) {
  const pattern = normalize(value);
  const staticText = pattern.replace(/\{\{value\d+\}\}/gu, ' ');
  if (!isUiText(staticText) || pattern.length > 10_000) return;
  const existing = candidatePatterns.get(pattern) || {
    elementType: 'text',
    pages: new Set(),
  };
  if (elementType === 'button') existing.elementType = 'button';
  for (const page of Array.isArray(pageKey) ? pageKey : [pageKey]) {
    existing.pages.add(pageKeys.has(page) ? page : 'other');
  }
  candidatePatterns.set(pattern, existing);
}

function scanMarkup(markup, filePath, pageKey) {
  let dynamicValue = 0;
  const source = markup
    .replace(/<%[=-][\s\S]*?%>/gu, () => `{{value${++dynamicValue}}}`)
    .replace(/<%[\s\S]*?%>/gu, '\u0000')
    .replace(/<!--[\s\S]*?-->/gu, '');
  const stack = [];
  const tokenPattern = /<[^>]*>|[^<]+/gu;
  let tokenMatch;

  while ((tokenMatch = tokenPattern.exec(source))) {
    const token = tokenMatch[0];
    if (token.startsWith('</')) {
      const closingTag = /^<\/\s*([\w:-]+)/u.exec(token)?.[1]?.toLowerCase();
      if (!closingTag) continue;
      for (let index = stack.length - 1; index >= 0; index--) {
        const element = stack.pop();
        if (element.name === closingTag) break;
      }
      continue;
    }

    if (token.startsWith('<')) {
      const tagName = /^<\s*([\w:-]+)/u.exec(token)?.[1]?.toLowerCase();
      if (!tagName) continue;
      const attributes = new Map();
      for (const match of token.matchAll(
        /([\w:-]+)\s*=\s*(["'])(.*?)\2/gu,
      )) {
        attributes.set(match[1].toLowerCase(), decodeHtml(match[3]));
      }
      const keyedLabel = attributes.has('data-site-i18n');
      const skipText =
        stack.some((element) => element.skipText) ||
        keyedLabel ||
        ['script', 'style', 'noscript', 'textarea', 'code', 'pre'].includes(
          tagName,
        );
      const button =
        tagName === 'button' ||
        attributes.get('role') === 'button' ||
        (tagName === 'input' &&
          ['button', 'submit', 'reset'].includes(attributes.get('type')));
      const hasLocalizedAttribute = (attribute) =>
        attributes.has(`data-site-i18n-${attribute}`);

      for (const attribute of ['placeholder', 'title', 'aria-label', 'alt']) {
        if (hasLocalizedAttribute(attribute)) continue;
        const values = attributes.get(attribute)?.split('\u0000') || [];
        for (const value of values) {
          if (value.includes('{{value')) {
            addPatternCandidate(value, pageKey, 'text');
          } else if (value) {
            addCandidate(value, pageKey, 'text', true);
          }
        }
      }
      if (
        tagName === 'input' &&
        ['button', 'submit', 'reset'].includes(attributes.get('type')) &&
        attributes.has('value')
      ) {
        const values = attributes.get('value').split('\u0000');
        for (const value of values) {
          if (value.includes('{{value')) {
            addPatternCandidate(value, pageKey, 'button');
          } else {
            addCandidate(value, pageKey, 'button', true);
          }
        }
      }

      if (!voidTags.has(tagName) && !token.endsWith('/>')) {
        stack.push({ name: tagName, skipText, button });
      }
      continue;
    }

    if (stack.some((element) => element.skipText)) continue;
    const isButton = stack.some((element) => element.button);
    for (const part of token.split('\u0000')) {
      const text = decodeHtml(part);
      if (!text) continue;
      if (text.includes('{{value')) {
        addPatternCandidate(text, pageKey, isButton ? 'button' : 'text');
      } else {
        addCandidate(text, pageKey, isButton ? 'button' : 'text', true);
      }
    }
  }
}

function listFiles(directory, extension) {
  const files = [];
  for (const name of readdirSync(directory)) {
    const fullPath = path.join(directory, name);
    if (statSync(fullPath).isDirectory()) {
      files.push(...listFiles(fullPath, extension));
    } else if (fullPath.endsWith(extension)) {
      files.push(fullPath);
    }
  }
  return files;
}

function isDisplayProperty(node) {
  return (
    ts.isPropertyAccessExpression(node) &&
    [
      'textContent',
      'innerHTML',
      'placeholder',
      'title',
      'ariaLabel',
      'alt',
    ].includes(node.name.text)
  );
}

function displayValues(node, output = []) {
  if (
    ts.isStringLiteral(node) ||
    ts.isNoSubstitutionTemplateLiteral(node)
  ) {
    output.push({ type: 'text', value: node.text });
    return output;
  }
  if (ts.isTemplateExpression(node)) {
    let pattern = node.head.text;
    node.templateSpans.forEach((span, index) => {
      pattern += `{{value${index + 1}}}${span.literal.text}`;
    });
    output.push({ type: 'pattern', value: pattern });
    return output;
  }
  if (ts.isConditionalExpression(node)) {
    displayValues(node.whenTrue, output);
    displayValues(node.whenFalse, output);
    return output;
  }
  if (
    ts.isBinaryExpression(node) &&
    node.operatorToken.kind === ts.SyntaxKind.PlusToken
  ) {
    const parts = [];
    const flatten = (part) => {
      if (
        ts.isBinaryExpression(part) &&
        part.operatorToken.kind === ts.SyntaxKind.PlusToken
      ) {
        flatten(part.left);
        flatten(part.right);
      } else if (
        ts.isStringLiteral(part) ||
        ts.isNoSubstitutionTemplateLiteral(part)
      ) {
        parts.push({ type: 'text', value: part.text });
      } else {
        parts.push({ type: 'dynamic', value: '' });
      }
    };
    flatten(node);
    if (parts.some(({ type }) => type === 'dynamic')) {
      let pattern = '';
      let index = 0;
      for (const part of parts) {
        pattern += part.type === 'dynamic'
          ? `{{value${++index}}}`
          : part.value;
      }
      output.push({ type: 'pattern', value: pattern });
    } else {
      output.push({
        type: 'text',
        value: parts.map(({ value }) => value).join(''),
      });
    }
    return output;
  }
  if (
    ts.isParenthesizedExpression(node) ||
    ts.isAsExpression(node) ||
    ts.isTypeAssertionExpression(node)
  ) {
    displayValues(node.expression, output);
    return output;
  }
  if (ts.isArrowFunction(node) || ts.isFunctionExpression(node)) return output;
  if (ts.isCallExpression(node)) {
    const callName = ts.isPropertyAccessExpression(node.expression)
      ? node.expression.name.text
      : ts.isIdentifier(node.expression)
        ? node.expression.text
        : '';
    if (
      /^(?:localizedText|localizedTourismText|databaseUiText|translateText|siteText)$/u.test(
        callName,
      )
    ) {
      node.arguments.forEach((argument) => displayValues(argument, output));
    }
    return output;
  }
  return output;
}

function sourceRootName(node) {
  let current = node;
  while (
    ts.isPropertyAccessExpression(current) ||
    ts.isElementAccessExpression(current) ||
    ts.isCallExpression(current)
  ) {
    current = current.expression;
  }
  return ts.isIdentifier(current) ? current.text : '';
}

function isButtonTarget(node, buttonVariables) {
  const name = sourceRootName(node).toLowerCase();
  return (
    buttonVariables.has(name) ||
    /(?:button|btn|tab|toggle|submit|delete|edit|remove|close|back|next|prev|save|filter|export|open|cancel)/u.test(
      name,
    )
  );
}

function isUserMessageCall(name) {
  return /^(?:alert|confirm|prompt|notify|toast|showToast|setNotice|setStatus|setError|setFeedback|setMessage)$/iu.test(
    name,
  );
}

function scanJavaScriptSource(sourceText, filePath) {
  const source = ts.createSourceFile(
    filePath,
    sourceText,
    ts.ScriptTarget.Latest,
    true,
    filePath.endsWith('.ts') ? ts.ScriptKind.TS : ts.ScriptKind.JS,
  );
  const pageKey = pageForSource(filePath);
  const buttonVariables = new Set();
  const visitButtons = (node) => {
    if (
      ts.isVariableDeclaration(node) &&
      ts.isIdentifier(node.name) &&
      node.initializer &&
      ts.isCallExpression(node.initializer) &&
      node.initializer.arguments[0] &&
      ts.isStringLiteral(node.initializer.arguments[0]) &&
      node.initializer.arguments[0].text === 'button'
    ) {
      buttonVariables.add(node.name.text.toLowerCase());
    }
    ts.forEachChild(node, visitButtons);
  };
  visitButtons(source);

  const addStaticStrings = (node, type) => {
    for (const item of displayValues(node)) {
      if (item.type === 'pattern') {
        addPatternCandidate(item.value, pageKey, type);
      } else {
        addCandidate(item.value, pageKey, type, true);
      }
    }
  };
  const visit = (node) => {
    if (
      ts.isBinaryExpression(node) &&
      node.operatorToken.kind === ts.SyntaxKind.EqualsToken &&
      isDisplayProperty(node.left)
    ) {
      const type = isButtonTarget(node.left.expression, buttonVariables)
        ? 'button'
        : 'text';
      if (
        ts.isPropertyAccessExpression(node.left) &&
        node.left.name.text === 'innerHTML' &&
        (ts.isStringLiteral(node.right) ||
          ts.isNoSubstitutionTemplateLiteral(node.right))
      ) {
        scanMarkup(node.right.text, filePath, pageKey);
      } else {
        addStaticStrings(node.right, type);
      }
    }

    if (ts.isCallExpression(node)) {
      const methodName = ts.isPropertyAccessExpression(node.expression)
        ? node.expression.name.text
        : ts.isIdentifier(node.expression)
          ? node.expression.text
          : '';
      if (
        methodName === 'setAttribute' &&
        node.arguments.length > 1 &&
        ts.isStringLiteral(node.arguments[0]) &&
        ['aria-label', 'title', 'placeholder', 'alt'].includes(
          node.arguments[0].text,
        )
      ) {
        addStaticStrings(node.arguments[1], 'text');
      } else if (methodName === 'insertAdjacentHTML' && node.arguments[1]) {
        if (
          ts.isStringLiteral(node.arguments[1]) ||
          ts.isNoSubstitutionTemplateLiteral(node.arguments[1])
        ) {
          scanMarkup(node.arguments[1].text, filePath, pageKey);
        }
      } else if (isUserMessageCall(methodName)) {
        for (const argument of node.arguments) {
          addStaticStrings(argument, 'text');
        }
      }
    }

    if (
      ts.isNewExpression(node) &&
      ts.isIdentifier(node.expression) &&
      node.expression.text === 'Error'
    ) {
      for (const argument of node.arguments || []) {
        addStaticStrings(argument, 'text');
      }
    }

    if (ts.isPropertyAssignment(node)) {
      const propertyName = ts.isIdentifier(node.name)
        ? node.name.text
        : ts.isStringLiteral(node.name)
          ? node.name.text
          : '';
      if (
        /(?:label|title|placeholder|message|error|empty|loading|success|hint|tooltip|instruction|description|button|copy)/iu.test(
          propertyName,
        )
      ) {
        addStaticStrings(node.initializer, 'text');
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
}

function scanJavaScript(filePath) {
  scanJavaScriptSource(readFileSync(filePath, 'utf8'), filePath);
}

function scanInlineScripts(markup, filePath) {
  for (const match of markup.matchAll(
    /<script\b([^>]*)>([\s\S]*?)<\/script\s*>/giu,
  )) {
    if (/\bsrc\s*=/iu.test(match[1])) continue;
    scanJavaScriptSource(match[2], filePath);
  }
}

for (const filePath of listFiles(
  path.join(projectRoot, 'src'),
  '.ejs',
)) {
  scanMarkup(
    readFileSync(filePath, 'utf8'),
    filePath,
    pageForSource(filePath),
  );
}
for (const filePath of listFiles(
  path.join(projectRoot, 'src', 'public', 'js'),
  '.js',
)) {
  scanJavaScript(filePath);
}
for (const filePath of listFiles(
  path.join(projectRoot, 'src', 'public', 'vr360-assets', 'js'),
  '.js',
)) {
  scanJavaScript(filePath);
}
for (const filePath of listFiles(path.join(projectRoot, 'src'), '.ts')) {
  if (filePath.endsWith('.spec.ts') || filePath.endsWith('.d.ts')) continue;
  scanJavaScript(filePath);
}
for (const filePath of listFiles(
  path.join(projectRoot, 'src', 'public'),
  '.html',
)) {
  const markup = readFileSync(filePath, 'utf8');
  scanMarkup(markup, filePath, pageForSource(filePath));
  scanInlineScripts(markup, filePath);
}
scanMarkup(
  readFileSync(path.join(projectRoot, 'pwa', 'chi-muc.html'), 'utf8'),
  path.join(projectRoot, 'pwa', 'chi-muc.html'),
  pageForSource(path.join(projectRoot, 'pwa', 'chi-muc.html')),
);
for (const filePath of listFiles(
  path.join(projectRoot, 'pwa', 'src'),
  '.js',
)) {
  scanJavaScript(filePath);
}

const newlyAddedEntries = [];
let addedTranslations = 0;
let addedPageLinks = 0;
for (const [text, candidate] of candidateTexts) {
  const translationKey = `text:${text}`;
  let entry = translationByKey.get(translationKey);
  if (!entry) {
    const existing = translationsByValue.get(text)?.[0];
    const sourceLanguage = sourceLanguageFor(text);
    entry = {
      translation_key: translationKey,
      vi: existing?.vi ?? (sourceLanguage === 'vi' ? text : null),
      en: existing?.en ?? (sourceLanguage === 'en' ? text : null),
      lo: existing?.lo ?? (sourceLanguage === 'lo' ? text : null),
      element_type:
        candidate.elementType === 'button' || existing?.element_type === 'button'
          ? 'button'
          : 'text',
    };
    translations.push(entry);
    newlyAddedEntries.push(entry);
    translationByKey.set(translationKey, entry);
    addedTranslations++;
  }

  for (const pageKey of candidate.pages) {
    const linkKey = JSON.stringify([translationKey, pageKey]);
    if (pageLinksSeen.has(linkKey)) continue;
    pageLinks.push({ translation_key: translationKey, page_key: pageKey });
    pageLinksSeen.add(linkKey);
    addedPageLinks++;
  }
}

let addedPatterns = 0;
for (const [pattern, candidate] of candidatePatterns) {
  const translationKey = `pattern-source:${pattern}`;
  if (!translationByKey.has(translationKey)) {
    const sourceLanguage = sourceLanguageFor(
      pattern.replace(/\{\{value\d+\}\}/gu, ' '),
    );
    const entry = {
      translation_key: translationKey,
      vi: sourceLanguage === 'vi' ? pattern : null,
      en: sourceLanguage === 'en' ? pattern : null,
      lo: sourceLanguage === 'lo' ? pattern : null,
      element_type: candidate.elementType,
    };
    translations.push(entry);
    newlyAddedEntries.push(entry);
    translationByKey.set(translationKey, entry);
    addedPatterns++;
  }

  for (const pageKey of candidate.pages) {
    const linkKey = JSON.stringify([translationKey, pageKey]);
    if (pageLinksSeen.has(linkKey)) continue;
    pageLinks.push({ translation_key: translationKey, page_key: pageKey });
    pageLinksSeen.add(linkKey);
    addedPageLinks++;
  }
}

if (process.argv.includes('--write')) {
  writeFileSync(
    translationsPath,
    `${JSON.stringify(translations, null, 2)}\n`,
  );
  writeFileSync(pageLinksPath, `${JSON.stringify(pageLinks, null, 2)}\n`);
}

console.log(
  `${candidateTexts.size} exact text candidates and ${candidatePatterns.size} dynamic text patterns; added ${addedTranslations + addedPatterns} translation entries and ${addedPageLinks} page links${process.argv.includes('--write') ? ' to the seed files' : ' (dry run)'}.`,
);
const entriesNeedingEnglish = newlyAddedEntries.filter((entry) => !entry.en);
const entriesNeedingLao = newlyAddedEntries.filter((entry) => !entry.lo);
console.log(
  `${entriesNeedingEnglish.length} new entries need English and ${entriesNeedingLao.length} need Lao translations.`,
);
if (process.argv.includes('--report')) {
  const missingEntries = [...candidateTexts.entries()]
    .filter(([text]) => !textEntryBySource.has(text))
  const missingText = [
    ...missingEntries.slice(0, 20),
    ...missingEntries.slice(-40),
  ]
    .map(([text, candidate]) => ({
      text,
      elementType: candidate.elementType,
      pages: [...candidate.pages],
    }));
  const missingPatterns = [...candidatePatterns.entries()]
    .slice(0, 40)
    .map(([pattern, candidate]) => ({
      pattern,
      elementType: candidate.elementType,
      pages: [...candidate.pages],
    }));
  console.log(JSON.stringify({ missingText, missingPatterns }, null, 2));
}
