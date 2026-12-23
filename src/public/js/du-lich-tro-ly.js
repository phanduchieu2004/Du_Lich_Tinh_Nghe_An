(() => {
  const initTourismAssistant = () => {
    if (window.__tourismAssistantInitialized) return;
    const launcher = document.getElementById('tourismAssistantLauncher');
    const panel = document.getElementById('tourismAssistantPanel');
    const closeButton = document.getElementById('tourismAssistantClose');
    const form = document.getElementById('tourismAssistantForm');
    if (!launcher || !panel || !closeButton || !form) return;
    window.__tourismAssistantInitialized = true;
    const apiUrl = (path) =>
      typeof window.siteApiUrl === 'function' ? window.siteApiUrl(path) : path;
    const questionInput = document.getElementById('tourismAssistantQuestion');
  const lengthSelect = document.getElementById('tourismAssistantLength');
  const speedSelect = document.getElementById('tourismAssistantSpeed');
  const messages = document.getElementById('tourismAssistantMessages');
  const status = document.getElementById('tourismAssistantStatus');
  const micButton = document.getElementById('tourismAssistantMic');
  const voiceButton = document.getElementById('tourismAssistantVoice');
  const moreContainer = document.getElementById('tourismAssistantMore');
  const moreButton = document.getElementById('tourismAssistantMoreButton');
  const moreMenu = document.getElementById('tourismAssistantMoreMenu');
  const clearHistoryButton = document.getElementById(
    'tourismAssistantClearHistory',
  );
  const clearHistoryLabel = document.getElementById(
    'tourismAssistantClearLabel',
  );
  const narrationButton = document.getElementById('aiNarrationButton');
  const narrationLabel = document.getElementById('aiNarrationLabel');
  const sendButton = form.querySelector('[type="submit"]');
  const FEMALE_VIETNAMESE_VOICE =
    /hoai.?my|aoede|leda|linh|mai|ngoc|hang|huyen|woman|female|zira|aria|jenny|samantha/iu;
  const ALLOWED_SPEECH_RATES = [0.8, 0.9, 1, 1.15, 1.25, 1.5, 2];
  const language = window.siteLanguage || 'vi';
  const english = language === 'en';
  const lao = language === 'lo';
  let speechVoices = [];
  let autoSpeak = false;
  let activeUtterance = null;
  let activeAudio = null;
  let activeSpeakButton = null;
  let activeRecognition = null;
  let speechRate = 1;
  try {
    autoSpeak =
      window.localStorage.getItem('tourismAssistantAutoSpeak') === 'true';
    const storedSpeechRate = Number(
      window.localStorage.getItem('tourismAssistantSpeechRate'),
    );
    speechRate = ALLOWED_SPEECH_RATES.includes(storedSpeechRate)
      ? storedSpeechRate
      : 1;
  } catch {
    autoSpeak = false;
  }

  const setText = (selector, value) => {
    const element = document.querySelector(selector);
    if (element) element.textContent = value;
  };

  if (english) {
    launcher.setAttribute('aria-label', 'Open the Nghe An tourism assistant');
    setText('.tourism-assistant-launcher-label', 'AI Travel Assistant');
    setText('.tourism-assistant-brand-label', 'NGHE AN TOURISM');
    setText('#tourismAssistantTitle', 'AI Tourism Assistant');
    setText(
      '.tourism-assistant-subtitle',
      'Smart answers from the Nghe An tourism database',
    );
    closeButton.setAttribute('aria-label', 'Close the chat window');
    setText('.tourism-assistant-length .tourism-assistant-control-label', 'Length');
    setText('.tourism-assistant-speed .tourism-assistant-control-label', 'Voice');
    lengthSelect.options[0].textContent = 'Summary';
    lengthSelect.options[1].textContent = 'Standard';
    lengthSelect.options[2].textContent = 'Detailed';
    if (speedSelect) {
      speedSelect.options[0].textContent = '0.8x Warm slow';
      speedSelect.options[1].textContent = '0.9x Gentle';
      speedSelect.options[2].textContent = '1.0x Natural';
      speedSelect.options[3].textContent = '1.15x Brisk';
    }
    messages.querySelector('.tourism-assistant-message p').textContent =
      'Hello! I am the Nghe An AI Tourism Assistant. Ask me anything about destinations, heritage sites, festivals, ticket prices, best seasons, or ask me to plan a trip from the database!';
    messages
      .querySelector('.tourism-assistant-suggestions')
      ?.setAttribute('aria-label', 'Suggested questions');
    [
      'Where is the Kim Lien historical site?',
      'Recommend beautiful destinations in Nghe An',
      'How much is admission to the Kim Lien historical site?',
      'How many places are in the Nghe An database?',
    ].forEach((question, index) => {
      const button = messages.querySelectorAll(
        '.tourism-assistant-suggestions button',
      )[index];
      if (!button) return;
      button.textContent = question;
      button.dataset.assistantQuestion = question;
    });
    micButton.setAttribute('aria-label', 'Ask a question by voice');
    micButton.title = 'Ask a question by voice';
    if (moreButton) {
      moreButton.setAttribute('aria-label', 'More assistant options');
      moreButton.title = 'More options';
    }
    if (clearHistoryLabel) {
      clearHistoryLabel.textContent = 'Clear old messages';
    }
    voiceButton.textContent = autoSpeak
      ? '🔊 Auto-read: On'
      : '🔊 Auto-read: Off';
    voiceButton.setAttribute('aria-label', 'Toggle answer auto-read');
    voiceButton.setAttribute('aria-pressed', String(autoSpeak));
    questionInput.placeholder = 'Ask anything about Nghe An tourism...';
    setText('label[for="tourismAssistantQuestion"]', 'Your question');
    sendButton.setAttribute('aria-label', 'Send question');
  }

  if (lao) {
    launcher.setAttribute('aria-label', 'ເປີດຜູ້ຊ່ວຍການທ່ອງທ່ຽວເງະອານ');
    setText('.tourism-assistant-launcher-label', 'ຜູ້ຊ່ວຍ AI ທ່ອງທ່ຽວ');
    setText('.tourism-assistant-brand-label', 'ທ່ອງທ່ຽວເງະອານ');
    setText('#tourismAssistantTitle', 'ຜູ້ຊ່ວຍ AI ການທ່ອງທ່ຽວ');
    setText(
      '.tourism-assistant-subtitle',
      'ຄົ້ນຫາອັດສະລິຍະຈາກຖານຂໍ້ມູນການທ່ອງທ່ຽວ',
    );
    closeButton.setAttribute('aria-label', 'ປິດໜ້າຕ່າງສົນທະນາ');
    setText('.tourism-assistant-length .tourism-assistant-control-label', 'ຄວາມຍາວ');
    setText('.tourism-assistant-speed .tourism-assistant-control-label', 'ສຽງອ່ານ');
    lengthSelect.options[0].textContent = 'ສະຫຼຸບ';
    lengthSelect.options[1].textContent = 'ປົກກະຕິ';
    lengthSelect.options[2].textContent = 'ລະອຽດ';
    messages.querySelector('.tourism-assistant-message p').textContent =
      'ສະບາຍດີ! ຂ້ອຍແມ່ນຜູ້ຊ່ວຍ AI ການທ່ອງທ່ຽວເງະອານ. ທ່ານສາມາດຖາມໄດ້ທຸກຢ່າງກ່ຽວກັບຈຸດໝາຍ, ແຫຼ່ງມໍລະດົກ, ງານບຸນ ແລະ ການວາງແຜນການເດີນທາງຈາກຖານຂໍ້ມູນ!';
    messages
      .querySelector('.tourism-assistant-suggestions')
      ?.setAttribute('aria-label', 'ຄຳຖາມແນະນຳ');
    [
      'ແຫຼ່ງປະຫວັດສາດກິມລຽນຢູ່ໃສ?',
      'ແນະນຳຈຸດໝາຍໃນແຂວງເງະອານ',
      'ຄ່າເຂົ້າຊົມແຫຼ່ງປະຫວັດສາດກິມລຽນເທົ່າໃດ?',
      'ແຂວງເງະອານມີສະຖານທີ່ທ່ອງທ່ຽວເທົ່າໃດ?',
    ].forEach((question, index) => {
      const button = messages.querySelectorAll(
        '.tourism-assistant-suggestions button',
      )[index];
      if (!button) return;
      button.textContent = question;
      button.dataset.assistantQuestion = question;
    });
    micButton.setAttribute('aria-label', 'ປ້ອນຄຳຖາມດ້ວຍສຽງ');
    micButton.title = 'ປ້ອນຄຳຖາມດ້ວຍສຽງ';
    if (moreButton) {
      moreButton.setAttribute('aria-label', 'ຕົວເລືອກເພີ່ມເຕີມ');
      moreButton.title = 'ຕົວເລືອກເພີ່ມເຕີມ';
    }
    if (clearHistoryLabel) {
      clearHistoryLabel.textContent = 'ລຶບຂໍ້ຄວາມເກົ່າ';
    }
    voiceButton.textContent = autoSpeak
      ? '🔊 ອ່ານອັດຕະໂນມັດ: ເປີດ'
      : '🔊 ອ່ານອັດຕະໂນມັດ: ປິດ';
    voiceButton.setAttribute('aria-label', 'ສະຫຼັບການອ່ານຄຳຕອບ');
    voiceButton.setAttribute('aria-pressed', String(autoSpeak));
    questionInput.placeholder = 'ຖາມໄດ້ທຸກຢ່າງກ່ຽວກັບການທ່ອງທ່ຽວເງະອານ...';
    setText('label[for="tourismAssistantQuestion"]', 'ຄຳຖາມຂອງທ່ານ');
    sendButton.setAttribute('aria-label', 'ສົ່ງຄຳຖາມ');
  }

  if (!english && !lao) {
    voiceButton.textContent = autoSpeak
      ? '🔊 Tự đọc: Bật'
      : '🔊 Tự đọc: Tắt';
    voiceButton.setAttribute(
      'aria-label',
      autoSpeak
        ? 'Tắt đọc câu trả lời bằng giọng tiếng Việt'
        : 'Bật đọc câu trả lời bằng giọng tiếng Việt',
    );
    voiceButton.setAttribute('aria-pressed', String(autoSpeak));
  }

  if (speedSelect) {
    speedSelect.value = String(speechRate);
  }

  if ('speechSynthesis' in window) {
    const updateSpeechVoices = () => {
      speechVoices = window.speechSynthesis.getVoices();
    };
    updateSpeechVoices();
    window.speechSynthesis.addEventListener('voiceschanged', updateSpeechVoices);
  }

  function getVietnameseVoice() {
    const voices = speechVoices.length
      ? speechVoices
      : window.speechSynthesis.getVoices();
    const vietnameseVoices = voices.filter((voice) => {
      const locale = String(voice.lang || '')
        .toLocaleLowerCase()
        .replace(/_/gu, '-');
      const name = String(voice.name || '').toLocaleLowerCase();
      return (
        locale === 'vi' ||
        locale.startsWith('vi-') ||
        /vietnamese|viet nam|hoai.?my|linh|ngoc|huyen|mai|hang/iu.test(
          `${locale} ${name}`,
        )
      );
    });
    return {
      female: vietnameseVoices.find((voice) =>
        FEMALE_VIETNAMESE_VOICE.test(voice.name),
      ) || vietnameseVoices.find((voice) =>
        /^(Microsoft|Google)/iu.test(voice.name),
      ),
      fallback: vietnameseVoices[0] || null,
    };
  }

  async function waitForSpeechVoices(maxWaitMs = 1800) {
    const startedAt = Date.now();
    while (Date.now() - startedAt < maxWaitMs) {
      speechVoices = window.speechSynthesis.getVoices();
      if (
        speechVoices.length &&
        (english ||
          lao ||
          getVietnameseVoice().female ||
          getVietnameseVoice().fallback)
      ) {
        return speechVoices;
      }
      await new Promise((resolve) => window.setTimeout(resolve, 150));
    }
    speechVoices = window.speechSynthesis.getVoices();
    return speechVoices;
  }

  function resetActiveSpeechButton() {
    if (activeSpeakButton) {
      if (activeSpeakButton === narrationButton) {
        narrationButton.setAttribute('aria-pressed', 'false');
        if (narrationLabel) {
          narrationLabel.textContent =
            english
              ? 'AI narration'
              : lao
                ? 'ການບັນຍາຍ AI'
                : 'Thuyết minh AI';
        }
        narrationButton.classList.remove('is-speaking');
      } else {
        activeSpeakButton.textContent =
          english
            ? '🔊 Listen to the answer'
            : lao
              ? '🔊 ຟັງຄຳຕອບ'
              : '🔊 Nghe giọng đọc AI';
        activeSpeakButton.classList.remove('is-speaking');
      }
    }
    activeUtterance = null;
    if (activeAudio) {
      activeAudio.pause();
      activeAudio.currentTime = 0;
      activeAudio = null;
    }
    activeSpeakButton = null;
  }

  function stopAssistantSpeech() {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    resetActiveSpeechButton();
  }

  function prepareClientSpeechText(rawText) {
    let cleaned = String(rawText || '')
      .replace(/https?:\/\/\S+/gu, '')
      .replace(/[*_`#~✦•▪▸►➤🎙🔊⏹✓📍🛣]/gu, ' ')
      .replace(/[—–·|]/gu, ', ')
      .replace(/\s*->\s*|→/gu, ' đến ')
      .replace(/\n+/gu, '. ');
    if (!english && !lao) {
      cleaned = cleaned
        .replace(/\bCSDL\b/gu, 'cơ sở dữ liệu')
        .replace(/\bTP\.\s*/giu, 'thành phố ')
        .replace(/\bVND\b/giu, 'đồng')
        .replace(/(\d)\s*(?:đ|₫)(?=[\s.,;!?)]|$)/giu, '$1 đồng')
        .replace(/(\d)\s*km(?=[\s.,;!?)]|$)/giu, '$1 ki lô mét');
    }
    return cleaned.replace(/\s+/gu, ' ').trim();
  }

  async function speakAssistantAnswer(content, button = null) {
    stopAssistantSpeech();
    try {
      status.textContent =
        english
          ? 'Creating the answer audio...'
          : lao
            ? 'ກຳລັງສ້າງສຽງອ່ານຄຳຕອບ...'
            : 'Đang chuẩn bị giọng đọc ấm áp...';
      const response = await fetch(
        apiUrl('/api/tro-ly-du-lich/speech'),
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: content,
            language: window.siteLanguage || 'vi',
            speechRate,
          }),
        },
      );
      const result = await response.json();
      if (!response.ok || typeof result?.audioBase64 !== 'string') {
        throw new Error(
          Array.isArray(result?.message)
            ? result.message.join(' ')
            : result?.message || 'Không thể tạo giọng đọc.',
        );
      }
      const audioBytes = Uint8Array.from(
        atob(result.audioBase64),
        (character) => character.charCodeAt(0),
      );
      const objectUrl = URL.createObjectURL(
        new Blob([audioBytes], {
          type: result.mimeType || 'audio/mpeg',
        }),
      );
      const audio = new Audio(objectUrl);
      audio.playbackRate = speechRate;
      if ('preservesPitch' in audio) {
        audio.preservesPitch = true;
      }
      if ('mozPreservesPitch' in audio) {
        audio.mozPreservesPitch = true;
      }
      if ('webkitPreservesPitch' in audio) {
        audio.webkitPreservesPitch = true;
      }
      activeAudio = audio;
      activeSpeakButton = button;
      if (button) {
        button.classList.add('is-speaking');
        if (button !== narrationButton) {
          button.textContent =
            english
              ? '⏹ Stop reading'
              : lao
                ? '⏹ ຢຸດອ່ານ'
                : '⏹ Dừng đọc';
        }
      }
      status.classList.remove('is-error');
      status.textContent =
        english
          ? 'Reading the answer.'
          : lao
            ? 'ກຳລັງອ່ານຄຳຕອບ.'
            : 'Đang đọc bằng giọng Việt ấm áp.';
      audio.addEventListener('ended', () => {
        URL.revokeObjectURL(objectUrl);
        status.textContent = '';
        resetActiveSpeechButton();
      });
      audio.addEventListener('error', () => {
        URL.revokeObjectURL(objectUrl);
        status.classList.add('is-error');
        status.textContent =
          english
            ? 'Unable to play the answer audio.'
            : lao
              ? 'ບໍ່ສາມາດຫຼິ້ນສຽງອ່ານຄຳຕອບໄດ້.'
              : 'Thiết bị không thể phát giọng đọc.';
        resetActiveSpeechButton();
      });
      await audio.play();
      return;
    } catch (error) {
      console.warn(
        'Server TTS failed:',
        error instanceof Error ? error.message : error,
      );
    }

    if (!('speechSynthesis' in window)) {
      status.classList.add('is-error');
      status.textContent =
        'Trình duyệt không hỗ trợ phát giọng nói. Hãy dùng trình duyệt Edge hoặc Chrome.';
      return;
    }

    await waitForSpeechVoices();
    const { female, fallback } = getVietnameseVoice();
    const englishVoice = speechVoices.find((voice) =>
      /^en(?:-|$)/iu.test(voice.lang),
    );
    const laoVoice = speechVoices.find((voice) =>
      /^lo(?:-|$)/iu.test(voice.lang),
    );

    if (!english && !lao && !female && !fallback) {
      status.classList.add('is-error');
      status.textContent =
        'Thiết bị chưa có giọng đọc tiếng Việt. Hãy cài giọng Vietnamese (Vietnam) trong Cài đặt giọng nói của Windows hoặc sử dụng Edge/Chrome sau đó tải lại trang.';
      return;
    }

    const utterance = new SpeechSynthesisUtterance(
      prepareClientSpeechText(content),
    );
    utterance.lang = english ? 'en-US' : lao ? 'lo-LA' : 'vi-VN';
    utterance.voice = english
      ? englishVoice || null
      : lao
        ? laoVoice || null
        : female || fallback || null;
    utterance.rate = Math.min(2, Math.max(0.5, speechRate * 0.94));
    utterance.pitch = english || lao ? 0.96 : 0.94;
    utterance.volume = 0.96;
    activeUtterance = utterance;
    activeSpeakButton = button;
    if (button) {
      button.classList.add('is-speaking');
      if (button !== narrationButton) {
        button.textContent =
          english
            ? '⏹ Stop reading'
            : lao
              ? '⏹ ຢຸດອ່ານ'
              : '⏹ Dừng đọc';
      }
    }

    status.classList.remove('is-error');
    status.textContent = english
      ? englishVoice
        ? `Reading in English (${englishVoice.name}).`
        : 'Reading in English with the default available voice.'
      : lao
        ? laoVoice
          ? `ກຳລັງອ່ານດ້ວຍສຽງພາສາລາວ (${laoVoice.name}).`
          : 'ອຸປະກອນບໍ່ມີສຽງພາສາລາວ.'
        : female
          ? `Đang đọc bằng giọng nữ tiếng Việt (${female.name}).`
          : fallback
            ? 'Thiết bị đang dùng giọng tiếng Việt khả dụng.'
              : 'Thiết bị chưa có giọng tiếng Việt.';
    utterance.addEventListener('end', () => {
      status.textContent = '';
      resetActiveSpeechButton();
    });
    utterance.addEventListener('error', () => {
      status.classList.add('is-error');
      status.textContent = english
        ? 'Unable to read the answer with this device.'
        : lao
          ? 'ອຸປະກອນນີ້ບໍ່ສາມາດອ່ານຄຳຕອບໄດ້.'
          : 'Thiết bị không thể phát giọng đọc tiếng Việt.';
      resetActiveSpeechButton();
    });
    window.speechSynthesis.speak(utterance);
  }

  function openAssistantMediaGallery(mediaItems) {
    let dialog = document.getElementById('tourismAssistantMediaGallery');
    if (!dialog) {
      dialog = document.createElement('dialog');
      dialog.id = 'tourismAssistantMediaGallery';
      dialog.className = 'tourism-assistant-media-gallery';
      dialog.setAttribute('aria-labelledby', 'tourismAssistantMediaGalleryTitle');
      dialog.innerHTML =
        '<header><h3 id="tourismAssistantMediaGalleryTitle">Hình ảnh & media CSDL</h3><button type="button" data-close-media-gallery aria-label="Đóng">×</button></header><div class="tourism-assistant-media-gallery-list"></div>';
      document.body.append(dialog);
      dialog.querySelector('[data-close-media-gallery]').addEventListener(
        'click',
        () => dialog.close(),
      );
      dialog.addEventListener('click', (event) => {
        if (event.target === dialog) dialog.close();
      });
    }
    const title = dialog.querySelector('h3');
    title.textContent =
      english
        ? 'Database images & media'
        : lao
          ? 'ຮູບ & ສື່ຈາກຖານຂໍ້ມູນ'
          : 'Hình ảnh & media CSDL';
    const list = dialog.querySelector('.tourism-assistant-media-gallery-list');
    list.replaceChildren();
    mediaItems.forEach((item) => {
      const card = document.createElement('figure');
      card.className =
        `tourism-assistant-gallery-item is-${item.type}`;
      if (item.type === 'image') {
        const image = document.createElement('img');
        image.src = item.url;
        image.alt = item.title || 'Ảnh CSDL';
        card.append(image);
      } else if (item.type === 'video') {
        const video = document.createElement('video');
        video.src = item.url;
        video.controls = true;
        video.preload = 'metadata';
        if (item.thumbnail) video.poster = item.thumbnail;
        card.append(video);
      } else {
        const audio = document.createElement('audio');
        audio.src = item.url;
        audio.controls = true;
        audio.preload = 'metadata';
        card.append(audio);
      }
      if (item.title) {
        const caption = document.createElement('figcaption');
        caption.textContent = item.title;
        card.append(caption);
      }
      list.append(card);
    });
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
  }

  function setOpen(open) {
    panel.hidden = !open;
    launcher.setAttribute('aria-expanded', String(open));
    if (open) questionInput.focus();
  }

  function collectNarrationText() {
    const selectorGroups = [
      '#detailType',
      '#detailTitle',
      '#detailAddress',
      '#detailBestTime',
      '#detailDescription',
      '#detailRichText',
      '#detailFacts',
      '#bestTimeDetailType',
      '#bestTimeDetailTitle',
      '#bestTimeDetailAddress',
      '#bestTimeDetailSummary',
      '#bestTimeStory',
      '#bestTimeIntroduction',
      '#bestTimeDescription',
      '#bestTimeDestinationSections',
      '#bestTimePhotoSpots',
      '#bestTimeActivities',
      '#bestTimeWeather',
    ];
    const parts = [];
    const seen = new Set();
    selectorGroups.forEach((selector) => {
      document.querySelectorAll(selector).forEach((element) => {
        if (
          element.closest('[hidden]') ||
          element.offsetParent === null
        ) {
          return;
        }
        const value = (element.innerText || element.textContent || '')
          .replace(/\s+/gu, ' ')
          .trim();
        if (value && !seen.has(value)) {
          seen.add(value);
          parts.push(value);
        }
      });
    });

    if (!parts.length) {
      const heading = document.querySelector('main h1');
      const mainText = heading?.parentElement?.innerText ||
        document.querySelector('main')?.innerText ||
        '';
      parts.push(mainText.replace(/\s+/gu, ' ').trim());
    }
    return parts.join('. ').slice(0, 5000);
  }

  function setupDetailNarration() {
    if (!narrationButton || !narrationLabel) return;
    const isDetailPage =
      Boolean(document.body.dataset.placeId) ||
      Boolean(document.getElementById('detailDescription')) ||
      Boolean(document.getElementById('bestTimeDetailContent'));
    if (!isDetailPage) {
      narrationButton.hidden = true;
      return;
    }

    const copy =
      english
        ? {
            start: 'AI narration',
            stop: 'Stop narration',
            ariaStart: 'Start AI narration',
            ariaStop: 'Stop AI narration',
          }
        : lao
          ? {
              start: 'ການບັນຍາຍ AI',
              stop: 'ຢຸດການບັນຍາຍ',
              ariaStart: 'ເລີ່ມການບັນຍາຍ AI',
              ariaStop: 'ຢຸດການບັນຍາຍ AI',
            }
          : {
              start: 'Thuyết minh AI',
              stop: 'Dừng thuyết minh',
              ariaStart: 'Bật thuyết minh AI cho trang',
              ariaStop: 'Dừng thuyết minh AI',
            };
    narrationLabel.textContent = copy.start;
    narrationButton.setAttribute('aria-label', copy.ariaStart);
    narrationButton.hidden = false;
    narrationButton.addEventListener('click', () => {
      if (
        (activeUtterance || activeAudio) &&
        activeSpeakButton === narrationButton
      ) {
        stopAssistantSpeech();
        narrationButton.setAttribute('aria-pressed', 'false');
        narrationLabel.textContent = copy.start;
        narrationButton.setAttribute('aria-label', copy.ariaStart);
        return;
      }

      const narration = collectNarrationText();
      if (!narration) {
        status.classList.add('is-error');
        status.textContent =
          english
            ? 'There is no content to narrate on this page.'
            : lao
              ? 'ບໍ່ມີເນື້ອຫາສຳລັບບັນຍາຍໃນໜ້ານີ້.'
              : 'Trang hiện chưa có nội dung để thuyết minh.';
        return;
      }
      narrationButton.setAttribute('aria-pressed', 'true');
      narrationLabel.textContent = copy.stop;
      narrationButton.setAttribute('aria-label', copy.ariaStop);
      void speakAssistantAnswer(narration, narrationButton);
    });

    function setMoreMenuOpen(open) {
    if (!moreMenu || !moreButton) return;
    moreMenu.hidden = !open;
    moreButton.setAttribute('aria-expanded', String(open));
  }

  function renderWelcomeState() {
    messages.replaceChildren();
    const welcomeArticle = document.createElement('article');
    welcomeArticle.className = 'tourism-assistant-message is-assistant';
    const welcomeText = document.createElement('p');
    welcomeText.textContent = english
      ? 'Hello! I am the Nghe An AI Tourism Assistant. Ask me anything about destinations, heritage sites, festivals, ticket prices, best seasons, or ask me to plan a trip from the database!'
      : lao
        ? 'ສະບາຍດີ! ຂ້ອຍແມ່ນຜູ້ຊ່ວຍ AI ການທ່ອງທ່ຽວເງະອານ. ທ່ານສາມາດຖາມໄດ້ທຸກຢ່າງກ່ຽວກັບຈຸດໝາຍ, ແຫຼ່ງມໍລະດົກ, ງານບຸນ ແລະ ການວາງແຜນການເດີນທາງຈາກຖານຂໍ້ມູນ!'
        : 'Xin chào bạn! Mình là Trợ lý ảo Du lịch Nghệ An. Bạn có thể hỏi mình bất kỳ điều gì về điểm đến, di tích, lễ hội, giá vé, mùa tham quan đẹp hoặc nhờ mình gợi ý lộ trình du lịch từ cơ sở dữ liệu nhé!';
    welcomeArticle.append(welcomeText);

    const suggestionList = document.createElement('div');
    suggestionList.className = 'tourism-assistant-suggestions';
    suggestionList.setAttribute(
      'aria-label',
      english
        ? 'Suggested questions'
        : lao
          ? 'ຄຳຖາມແນະນຳ'
          : 'Câu hỏi gợi ý',
    );
    const prompts = english
      ? [
          ['Where is the Kim Lien historical site?', 'Where is the Kim Lien historical site?'],
          ['Recommend beautiful destinations in Nghe An', 'Recommend destinations'],
          ['How much is admission to the Kim Lien historical site?', 'Kim Lien ticket price'],
          ['How many places are in the Nghe An database?', 'Database overview'],
        ]
      : lao
        ? [
            ['ແຫຼ່ງປະຫວັດສາດກິມລຽນຢູ່ໃສ?', 'ແຫຼ່ງປະຫວັດສາດກິມລຽນຢູ່ໃສ?'],
            ['ແນະນຳຈຸດໝາຍໃນແຂວງເງະອານ', 'ແນະນຳຈຸດໝາຍ'],
            ['ຄ່າເຂົ້າຊົມແຫຼ່ງປະຫວັດສາດກິມລຽນເທົ່າໃດ?', 'ຄ່າເຂົ້າຊົມກິມລຽນ'],
            ['ແຂວງເງະອານມີສະຖານທີ່ທ່ອງທ່ຽວເທົ່າໃດ?', 'ພາບລວມຖານຂໍ້ມູນ'],
          ]
        : [
            ['Khu di tích Kim Liên ở đâu?', 'Khu di tích Kim Liên ở đâu?'],
            ['Gợi ý các điểm du lịch đẹp ở Nghệ An', 'Gợi ý điểm đến đẹp'],
            ['Giá vé tham quan Khu di tích Kim Liên là bao nhiêu?', 'Giá vé Kim Liên'],
            ['Ở Nghệ An có bao nhiêu điểm du lịch và lễ hội?', 'Tổng quan CSDL Nghệ An'],
          ];
    prompts.forEach(([question, label]) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = label;
      btn.dataset.assistantQuestion = question;
      btn.addEventListener('click', () => void ask(question));
      suggestionList.append(btn);
    });
    messages.append(welcomeArticle, suggestionList);
  }

  async function clearConversationHistory() {
    if (!clearHistoryButton || clearHistoryButton.disabled) return;
    clearHistoryButton.disabled = true;
    stopAssistantSpeech();
    try {
      const response = await fetch(apiUrl('/api/tro-ly-du-lich/history'), {
        method: 'DELETE',
        credentials: 'same-origin',
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      renderWelcomeState();
      setMoreMenuOpen(false);
      status.classList.remove('is-error');
      status.textContent = english
        ? 'Old messages have been cleared.'
        : lao
          ? 'ລຶບຂໍ້ຄວາມເກົ່າແລ້ວ.'
          : 'Đã xóa tin nhắn cũ thành công.';
    } catch (error) {
      status.classList.add('is-error');
      status.textContent = english
        ? 'Could not clear old messages.'
        : lao
          ? 'ບໍ່ສາມາດລຶບຂໍ້ຄວາມເກົ່າໄດ້.'
          : 'Không thể xóa tin nhắn cũ lúc này.';
      console.error('Không thể xóa lịch sử trò chuyện.', error);
    } finally {
      clearHistoryButton.disabled = false;
    }
  }

  moreButton?.addEventListener('click', (event) => {
    event.stopPropagation();
    setMoreMenuOpen(Boolean(moreMenu?.hidden));
  });

  clearHistoryButton?.addEventListener('click', () => {
    void clearConversationHistory();
  });

  document.addEventListener('click', (event) => {
    if (
      moreContainer &&
      moreMenu &&
      !moreMenu.hidden &&
      !moreContainer.contains(event.target)
    ) {
      setMoreMenuOpen(false);
    }
  });

  closeButton.addEventListener('click', () => {
    setMoreMenuOpen(false);
      stopAssistantSpeech();
      narrationButton.setAttribute('aria-pressed', 'false');
      narrationLabel.textContent = copy.start;
    });
  }

  function addMessage(
    role,
    content,
    sources = [],
    itineraryPlans = [],
  ) {
    const message = document.createElement('article');
    message.className = `tourism-assistant-message is-${role}`;
    const paragraph = document.createElement('p');
    paragraph.textContent = content;
    message.append(paragraph);

    if (role === 'assistant' && sources.length) {
      const sourceList = document.createElement('div');
      sourceList.className = 'tourism-assistant-sources';
      sources.forEach((source) => {
        const link = document.createElement('a');
        link.href = source.url;
        link.textContent =
          english
            ? `View details: ${source.name}`
            : lao
              ? `ເບິ່ງລາຍລະອຽດ: ${source.name}`
              : `Xem chi tiết: ${source.name}`;
        sourceList.append(link);
      });
      message.append(sourceList);
    }

    if (role === 'assistant' && sources.length) {
      const mediaItems = sources
        .flatMap((source) =>
          Array.isArray(source.media) ? source.media : [],
        )
        .filter(
          (item, index, items) =>
            item &&
            typeof item.url === 'string' &&
            items.findIndex(
              (candidate) => {
                if (
                  !candidate ||
                  candidate.type !== item.type ||
                  typeof candidate.url !== 'string'
                ) {
                  return false;
                }
                const normalizeUrl = (value) => {
                  try {
                    const url = new URL(value, window.location.origin);
                    url.search = '';
                    url.hash = '';
                    return url.href;
                  } catch {
                    return value.split(/[?#]/u)[0];
                  }
                };
                return normalizeUrl(candidate.url) === normalizeUrl(item.url);
              },
            ) === index,
        )
        .slice(0, 12);
      if (mediaItems.length) {
        const mediaGrid = document.createElement('div');
        mediaGrid.className = 'tourism-assistant-media';
        const imageItems = mediaItems.filter((item) => item.type === 'image');
        const previewItems =
          imageItems.length
            ? [imageItems[0]]
            : [mediaItems[0]];
        previewItems.forEach((item) => {
          const card = document.createElement('figure');
          card.className =
            `tourism-assistant-media-item is-${item.type}`;
          if (item.type === 'image') {
            const image = document.createElement('img');
            image.src = item.url;
            image.alt =
              item.title ||
              (english ? 'Tourism database image' : 'Ảnh trong CSDL du lịch');
            image.loading = 'lazy';
            image.addEventListener('error', () => {
              card.remove();
            }, { once: true });
            card.append(image);
          } else if (item.type === 'video') {
            const video = document.createElement('video');
            video.src = item.url;
            video.controls = true;
            video.preload = 'metadata';
            video.playsInline = true;
            if (item.thumbnail) {
              video.poster = item.thumbnail;
            }
            card.append(video);
          } else if (item.type === 'audio') {
            const audio = document.createElement('audio');
            audio.src = item.url;
            audio.controls = true;
            audio.preload = 'metadata';
            card.append(audio);
          }
          if (item.title) {
            const caption = document.createElement('figcaption');
            caption.textContent = item.title;
            card.append(caption);
          }
          mediaGrid.append(card);
        });
        if (mediaItems.length > 1) {
          const moreButton = document.createElement('button');
          moreButton.type = 'button';
          moreButton.className = 'tourism-assistant-media-more';
          moreButton.textContent =
            english
              ? `View ${mediaItems.length - 1} more items`
              : lao
                ? `ເບິ່ງອີກ ${mediaItems.length - 1} ລາຍການ`
                : `Xem thêm ${mediaItems.length - 1} mục`;
          moreButton.addEventListener('click', () => {
            openAssistantMediaGallery(mediaItems);
          });
          mediaGrid.append(moreButton);
        }
        message.append(mediaGrid);
      }
    }

    if (role === 'assistant' && itineraryPlans.length) {
      const planPanel = document.createElement('div');
      planPanel.className = 'tourism-itinerary-plans';
      let activePlanIndex = 0;

      const renderPlan = () => {
        planPanel.replaceChildren();
        const plan = itineraryPlans[activePlanIndex];
        if (!plan) return;
        const card = document.createElement('article');
        card.className = 'tourism-itinerary-plan';
        const title = document.createElement('strong');
        title.textContent =
          `${english ? 'Option' : lao ? 'ຕົວເລືອກ' : 'Giải pháp'} ${activePlanIndex + 1}/${itineraryPlans.length}: ${plan.title}`;
        const summary = document.createElement('p');
        summary.textContent = plan.summary;
        card.append(title, summary);

        const actions = document.createElement('div');
        actions.className = 'tourism-itinerary-actions';
        const next = document.createElement('button');
        next.type = 'button';
        next.textContent =
          english
            ? 'View another option'
            : lao
              ? 'ເບິ່ງຕົວເລືອກອື່ນ'
              : 'Xem lộ trình khác';
        next.addEventListener('click', () => {
          activePlanIndex =
            (activePlanIndex + 1) % itineraryPlans.length;
          renderPlan();
        });
        const openMap = document.createElement('button');
        openMap.type = 'button';
        openMap.className = 'is-primary';
        openMap.textContent =
          english
            ? 'Open this route on the map'
            : lao
              ? 'ເປີດເສັ້ນທາງນີ້ໃນແຜນທີ່'
              : 'Tạo lộ trình di chuyển trên bản đồ';
        openMap.addEventListener('click', () => {
          const selectedPlan =
            itineraryPlans[activePlanIndex];
          const placeIds = Array.isArray(selectedPlan.placeIds)
            ? selectedPlan.placeIds
                .filter((id) => typeof id === 'string')
                .slice(0, 10)
            : [];
          if (!placeIds.length) {
            status.classList.add('is-error');
            status.textContent =
              'Lộ trình này chưa có đủ tọa độ địa điểm trong CSDL.';
            return;
          }
          const url = new URL('/ban-do', window.location.origin);
          url.searchParams.set('itinerary', '1');
          url.searchParams.set('placeIds', placeIds.join(','));
          url.searchParams.set('profile', 'driving');
          url.searchParams.set(
            'replace',
            '1',
          );
          url.searchParams.set(
            'planTitle',
            selectedPlan.title || '',
          );
          window.location.href = url.toString();
        });
        actions.append(next, openMap);
        card.append(actions);
        planPanel.append(card);
      };
      renderPlan();
      message.append(planPanel);
    }

    if (role === 'assistant' && 'speechSynthesis' in window) {
      const speak = document.createElement('button');
      speak.className = 'tourism-assistant-speak';
      speak.type = 'button';
      speak.textContent =
        english
          ? '🔊 Listen to the answer'
          : lao
            ? '🔊 ຟັງຄຳຕອບ'
            : '🔊 Nghe giọng đọc AI';
      speak.addEventListener('click', () => {
        if (
          (activeUtterance || activeAudio) &&
          activeSpeakButton === speak
        ) {
          stopAssistantSpeech();
          status.textContent = '';
          return;
        }
        void speakAssistantAnswer(content, speak);
      });
      message.append(speak);
    }

    messages.append(message);
    messages.scrollTop = messages.scrollHeight;
  }

  async function restoreConversationHistory() {
      try {
        const response = await fetch(
          apiUrl('/api/tro-ly-du-lich/history'),
          {
            cache: 'no-store',
            credentials: 'same-origin',
          },
        );
        if (!response.ok) return;
        const history = await response.json();
        if (!Array.isArray(history) || !history.length) return;

        messages
          .querySelectorAll(
            ':scope > .tourism-assistant-message:not(.is-restored), :scope > .tourism-assistant-suggestions',
          )
          .forEach((element) => element.remove());
        history.forEach((item) => {
          if (
            (item.role === 'user' || item.role === 'assistant') &&
            typeof item.content === 'string'
          ) {
            addMessage(
              item.role,
              item.content,
              Array.isArray(item.sources) ? item.sources : [],
              Array.isArray(item.itineraryPlans)
                ? item.itineraryPlans
                : [],
            );
          }
        });
      } catch (error) {
        console.warn('Không thể khôi phục lịch sử trò chuyện.', error);
      }
  }

  async function ask(question) {
    const cleanQuestion = question.trim();
    if (!cleanQuestion || sendButton.disabled) return;

    addMessage('user', cleanQuestion);
    questionInput.value = '';
    questionInput.style.height = 'auto';
    sendButton.disabled = true;
    status.classList.remove('is-error');
    status.textContent = english
      ? 'Searching the tourism database...'
      : lao
        ? 'ກຳລັງຄົ້ນຫາໃນຖານຂໍ້ມູນການທ່ອງທ່ຽວ...'
        : 'Đang tra cứu CSDL du lịch...';
    try {
      const response = await fetch(
        apiUrl('/api/tro-ly-du-lich/chat'),
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            question: cleanQuestion,
            length: lengthSelect.value,
            language: window.siteLanguage || 'vi',
          }),
        },
      );
      const result = await response.json();
      if (!response.ok) {
        const message = Array.isArray(result?.message)
          ? result.message.join(' ')
          : result?.message;
        throw new Error(
          message ||
            (english
              ? `The server returned HTTP ${response.status}`
              : lao
                ? `ເຊີບເວີຕອບກັບດ້ວຍ HTTP ${response.status}`
                : `Máy chủ trả về HTTP ${response.status}`),
        );
      }
      if (typeof result?.answer !== 'string') {
        throw new Error(
          english
            ? 'The response from the server is invalid.'
            : lao
              ? 'ຂໍ້ມູນຄຳຕອບຈາກເຊີບເວີບໍ່ຖືກຕ້ອງ.'
              : 'Dữ liệu trả lời từ máy chủ không hợp lệ.',
        );
      }
      addMessage(
        'assistant',
        result.answer,
        Array.isArray(result.sources) ? result.sources : [],
        Array.isArray(result.itineraryPlans)
          ? result.itineraryPlans
          : [],
      );
      if (autoSpeak) {
        void speakAssistantAnswer(result.answer);
      }
      if (
        !status.classList.contains('is-error') &&
        !autoSpeak &&
        typeof result.warning === 'string'
      ) {
        status.textContent = result.warning;
      } else if (
        !status.classList.contains('is-error') &&
        !autoSpeak
      ) {
        status.textContent = '';
      }
    } catch (error) {
      status.classList.add('is-error');
      status.textContent =
        error instanceof Error
          ? english
            ? `Unable to search: ${error.message}`
            : lao
              ? `ບໍ່ສາມາດຄົ້ນຫາໄດ້: ${error.message}`
              : `Không thể tra cứu: ${error.message}`
          : english
            ? 'Unable to connect to the tourism assistant.'
            : lao
              ? 'ບໍ່ສາມາດເຊື່ອມຕໍ່ຫາຜູ້ຊ່ວຍການທ່ອງທ່ຽວໄດ້.'
              : 'Không thể kết nối với trợ lý du lịch.';
      console.error('Không thể gửi câu hỏi tới trợ lý du lịch.', error);
    } finally {
      sendButton.disabled = false;
      questionInput.focus();
    }
  }

  voiceButton.addEventListener('click', () => {
    autoSpeak = !autoSpeak;
    try {
      window.localStorage.setItem(
        'tourismAssistantAutoSpeak',
        String(autoSpeak),
      );
    } catch {
      // The voice preference still works for this page session.
    }
    voiceButton.setAttribute('aria-pressed', String(autoSpeak));
    if (english) {
      voiceButton.textContent = autoSpeak
        ? '🔊 Auto-read: On'
        : '🔊 Auto-read: Off';
      voiceButton.setAttribute(
        'aria-label',
        autoSpeak ? 'Turn off answer auto-read' : 'Turn on answer auto-read',
      );
    } else if (lao) {
      voiceButton.textContent = autoSpeak
        ? '🔊 ອ່ານອັດຕະໂນມັດ: ເປີດ'
        : '🔊 ອ່ານອັດຕະໂນມັດ: ປິດ';
    } else {
      voiceButton.textContent = autoSpeak
        ? '🔊 Tự đọc: Bật'
        : '🔊 Tự đọc: Tắt';
      voiceButton.setAttribute(
        'aria-label',
        autoSpeak
          ? 'Tắt đọc câu trả lời bằng giọng tiếng Việt'
          : 'Bật đọc câu trả lời bằng giọng tiếng Việt',
      );
    }
    if (!autoSpeak && 'speechSynthesis' in window) {
      stopAssistantSpeech();
      status.textContent = '';
    }
  });

  speedSelect?.addEventListener('change', () => {
    const selectedRate = Number(speedSelect.value);
    if (
      !Number.isFinite(selectedRate) ||
      selectedRate < 0.5 ||
      selectedRate > 5
    ) {
      return;
    }
    speechRate = selectedRate;
    try {
      window.localStorage.setItem(
        'tourismAssistantSpeechRate',
        String(speechRate),
      );
    } catch {
      // The speed preference still works for this page session.
    }
    if (activeAudio) {
      activeAudio.playbackRate = speechRate;
    }
    if (activeUtterance) {
      stopAssistantSpeech();
    }
  });

  function setMoreMenuOpen(open) {
    if (!moreMenu || !moreButton) return;
    moreMenu.hidden = !open;
    moreButton.setAttribute('aria-expanded', String(open));
  }

  function renderWelcomeState() {
    messages.replaceChildren();
    const welcomeArticle = document.createElement('article');
    welcomeArticle.className = 'tourism-assistant-message is-assistant';
    const welcomeText = document.createElement('p');
    welcomeText.textContent = english
      ? 'Hello! I am the Nghe An AI Tourism Assistant. Ask me anything about destinations, heritage sites, festivals, ticket prices, best seasons, or ask me to plan a trip from the database!'
      : lao
        ? 'ສະບາຍດີ! ຂ້ອຍແມ່ນຜູ້ຊ່ວຍ AI ການທ່ອງທ່ຽວເງະອານ. ທ່ານສາມາດຖາມໄດ້ທຸກຢ່າງກ່ຽວກັບຈຸດໝາຍ, ແຫຼ່ງມໍລະດົກ, ງານບຸນ ແລະ ການວາງແຜນການເດີນທາງຈາກຖານຂໍ້ມູນ!'
        : 'Xin chào bạn! Mình là Trợ lý ảo Du lịch Nghệ An. Bạn có thể hỏi mình bất kỳ điều gì về điểm đến, di tích, lễ hội, giá vé, mùa tham quan đẹp hoặc nhờ mình gợi ý lộ trình du lịch từ cơ sở dữ liệu nhé!';
    welcomeArticle.append(welcomeText);

    const suggestionList = document.createElement('div');
    suggestionList.className = 'tourism-assistant-suggestions';
    suggestionList.setAttribute(
      'aria-label',
      english
        ? 'Suggested questions'
        : lao
          ? 'ຄຳຖາມແນະນຳ'
          : 'Câu hỏi gợi ý',
    );
    const prompts = english
      ? [
          ['Where is the Kim Lien historical site?', 'Where is the Kim Lien historical site?'],
          ['Recommend beautiful destinations in Nghe An', 'Recommend destinations'],
          ['How much is admission to the Kim Lien historical site?', 'Kim Lien ticket price'],
          ['How many places are in the Nghe An database?', 'Database overview'],
        ]
      : lao
        ? [
            ['ແຫຼ່ງປະຫວັດສາດກິມລຽນຢູ່ໃສ?', 'ແຫຼ່ງປະຫວັດສາດກິມລຽນຢູ່ໃສ?'],
            ['ແນະນຳຈຸດໝາຍໃນແຂວງເງະອານ', 'ແນະນຳຈຸດໝາຍ'],
            ['ຄ່າເຂົ້າຊົມແຫຼ່ງປະຫວັດສາດກິມລຽນເທົ່າໃດ?', 'ຄ່າເຂົ້າຊົມກິມລຽນ'],
            ['ແຂວງເງະອານມີສະຖານທີ່ທ່ອງທ່ຽວເທົ່າໃດ?', 'ພາບລວມຖານຂໍ້ມູນ'],
          ]
        : [
            ['Khu di tích Kim Liên ở đâu?', 'Khu di tích Kim Liên ở đâu?'],
            ['Gợi ý các điểm du lịch đẹp ở Nghệ An', 'Gợi ý điểm đến đẹp'],
            ['Giá vé tham quan Khu di tích Kim Liên là bao nhiêu?', 'Giá vé Kim Liên'],
            ['Ở Nghệ An có bao nhiêu điểm du lịch và lễ hội?', 'Tổng quan CSDL Nghệ An'],
          ];
    prompts.forEach(([question, label]) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = label;
      btn.dataset.assistantQuestion = question;
      btn.addEventListener('click', () => void ask(question));
      suggestionList.append(btn);
    });
    messages.append(welcomeArticle, suggestionList);
  }

  async function clearConversationHistory() {
    if (!clearHistoryButton || clearHistoryButton.disabled) return;
    clearHistoryButton.disabled = true;
    stopAssistantSpeech();
    try {
      const response = await fetch(apiUrl('/api/tro-ly-du-lich/history'), {
        method: 'DELETE',
        credentials: 'same-origin',
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      renderWelcomeState();
      setMoreMenuOpen(false);
      status.classList.remove('is-error');
      status.textContent = english
        ? 'Old messages have been cleared.'
        : lao
          ? 'ລຶບຂໍ້ຄວາມເກົ່າແລ້ວ.'
          : 'Đã xóa tin nhắn cũ thành công.';
    } catch (error) {
      status.classList.add('is-error');
      status.textContent = english
        ? 'Could not clear old messages.'
        : lao
          ? 'ບໍ່ສາມາດລຶບຂໍ້ຄວາມເກົ່າໄດ້.'
          : 'Không thể xóa tin nhắn cũ lúc này.';
      console.error('Không thể xóa lịch sử trò chuyện.', error);
    } finally {
      clearHistoryButton.disabled = false;
    }
  }

  moreButton?.addEventListener('click', (event) => {
    event.stopPropagation();
    setMoreMenuOpen(Boolean(moreMenu?.hidden));
  });

  clearHistoryButton?.addEventListener('click', () => {
    void clearConversationHistory();
  });

  document.addEventListener('click', (event) => {
    if (
      moreContainer &&
      moreMenu &&
      !moreMenu.hidden &&
      !moreContainer.contains(event.target)
    ) {
      setMoreMenuOpen(false);
    }
  });

  closeButton.addEventListener('click', () => {
    setMoreMenuOpen(false);
    if ('speechSynthesis' in window) stopAssistantSpeech();
    if (activeRecognition) {
      activeRecognition.stop();
      activeRecognition = null;
      micButton.classList.remove('is-recording');
    }
    setOpen(false);
  });
  launcher.addEventListener('click', () => setOpen(panel.hidden));
  document
    .querySelectorAll('[data-open-tourism-assistant]')
    .forEach((trigger) => {
      trigger.addEventListener('click', (event) => {
        event.preventDefault();
        setOpen(true);
      });
    });
  document.addEventListener('tourism-assistant-open', (event) => {
    const detail = event?.detail || {};
    setOpen(true);
    if (typeof detail.prefill === 'string' && detail.prefill.trim()) {
      questionInput.value = detail.prefill.trim();
      questionInput.focus();
      if (detail.autoAsk === true) {
        void ask(questionInput.value);
      }
    }
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    void ask(questionInput.value);
  });
  const syncInputHeight = () => {
    questionInput.style.height = 'auto';
    questionInput.style.height = `${Math.min(questionInput.scrollHeight, 98)}px`;
  };
  questionInput.addEventListener('input', syncInputHeight);
  questionInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      form.requestSubmit();
    }
  });
  document.querySelectorAll('[data-assistant-question]').forEach((button) => {
    button.addEventListener('click', () =>
      void ask(button.dataset.assistantQuestion),
    );
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && moreMenu && !moreMenu.hidden) {
      setMoreMenuOpen(false);
      return;
    }
    if (event.key === 'Escape' && !panel.hidden) {
      stopAssistantSpeech();
      if (activeRecognition) {
        activeRecognition.stop();
        activeRecognition = null;
        micButton.classList.remove('is-recording');
      }
      setOpen(false);
    }
  });

  const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;
  micButton.addEventListener('click', () => {
    if (activeRecognition) {
      const recognition = activeRecognition;
      activeRecognition = null;
      recognition.stop();
      micButton.classList.remove('is-recording');
      status.classList.remove('is-error');
      status.textContent = english
        ? 'Voice input stopped.'
        : lao
          ? 'ຢຸດປ້ອນສຽງແລ້ວ.'
          : 'Đã tắt nhập giọng nói.';
      return;
    }
    if (!SpeechRecognition) {
      status.classList.add('is-error');
      status.textContent = english
        ? 'This browser does not support voice input.'
        : lao
          ? 'ເບຣາວເຊີນີ້ບໍ່ຮອງຮັບການປ້ອນຄຳຖາມດ້ວຍສຽງ.'
          : 'Trình duyệt này chưa hỗ trợ nhập câu hỏi bằng giọng nói.';
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = english ? 'en-US' : lao ? 'lo-LA' : 'vi-VN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    activeRecognition = recognition;
    micButton.classList.add('is-recording');
    status.classList.remove('is-error');
    status.textContent = english
      ? 'Listening. Speech recognition is handled by your browser...'
      : lao
        ? 'ກຳລັງຟັງ. ເບຣາວເຊີເປັນຜູ້ປະມວນຜົນການຮັບຮູ້ສຽງ...'
        : 'Đang nghe. Nhận diện giọng nói được xử lý bởi trình duyệt của bạn...';
    recognition.addEventListener('result', (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript;
      if (transcript) questionInput.value = `${questionInput.value} ${transcript}`.trim();
    });
    recognition.addEventListener('error', (event) => {
      activeRecognition = null;
      status.classList.add('is-error');
      status.textContent = lao
        ? `ບໍ່ສາມາດຮັບຮູ້ສຽງໄດ້: ${event.error}.`
        : `Không nhận diện được giọng nói: ${event.error}.`;
    });
    recognition.addEventListener('end', () => {
      activeRecognition = null;
      micButton.classList.remove('is-recording');
      if (!status.classList.contains('is-error')) status.textContent = '';
    });
    void recognition.start();
  });
    setupDetailNarration();
    void restoreConversationHistory();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initTourismAssistant, {
      once: true,
    });
  } else {
    initTourismAssistant();
  }
})();
