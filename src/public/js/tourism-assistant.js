(() => {
  const launcher = document.getElementById('tourismAssistantLauncher');
  const panel = document.getElementById('tourismAssistantPanel');
  const closeButton = document.getElementById('tourismAssistantClose');
  const form = document.getElementById('tourismAssistantForm');
  const questionInput = document.getElementById('tourismAssistantQuestion');
  const lengthSelect = document.getElementById('tourismAssistantLength');
  const messages = document.getElementById('tourismAssistantMessages');
  const status = document.getElementById('tourismAssistantStatus');
  const micButton = document.getElementById('tourismAssistantMic');
  const sendButton = form.querySelector('[type="submit"]');
  const FEMALE_VIETNAMESE_VOICE =
    /hoai.?my|linh|mai|female|woman|zira|aria|jenny|samantha/iu;
  const language = window.siteLanguage || 'vi';
  const english = language === 'en';
  const lao = language === 'lo';
  let speechVoices = [];

  if (english) {
    launcher.setAttribute('aria-label', 'Open the Nghe An tourism assistant');
    launcher.querySelector('span:last-child').textContent =
      'Ask the tourism assistant';
    document.querySelector('.tourism-assistant-header p').textContent =
      'NGHE AN TOURISM';
    document.getElementById('tourismAssistantTitle').textContent =
      'Tourism assistant';
    document.querySelector('.tourism-assistant-header div > span').textContent =
      'Search your tourism database';
    closeButton.setAttribute('aria-label', 'Close the chat window');
    document.querySelector('.tourism-assistant-length span').textContent =
      'Answer length';
    lengthSelect.options[0].textContent = 'Summary';
    lengthSelect.options[1].textContent = 'Standard';
    lengthSelect.options[2].textContent = 'Detailed';
    messages.querySelector('.tourism-assistant-message p').textContent =
      'Hello! I can help you find destinations, heritage sites, festivals, and visitor information in Nghe An from the database.';
    messages
      .querySelector('.tourism-assistant-suggestions')
      .setAttribute('aria-label', 'Suggested questions');
    [
      'Where is the Kim Lien historical site?',
      'Recommend destinations in Nghe An',
      'How much is admission to the Kim Lien historical site?',
    ].forEach((question, index) => {
      const button = messages.querySelectorAll(
        '.tourism-assistant-suggestions button',
      )[index];
      button.textContent = question;
      button.dataset.assistantQuestion = question;
    });
    micButton.setAttribute('aria-label', 'Ask a question by voice');
    micButton.title = 'Ask a question by voice';
    questionInput.placeholder = 'Ask about a destination, heritage site, or festival...';
    document.querySelector(
      'label[for="tourismAssistantQuestion"]',
    ).textContent = 'Your question';
    sendButton.setAttribute('aria-label', 'Send question');
  }

  if (lao) {
    launcher.setAttribute('aria-label', 'ເປີດຜູ້ຊ່ວຍການທ່ອງທ່ຽວເງະອານ');
    launcher.querySelector('span:last-child').textContent =
      'ຖາມຜູ້ຊ່ວຍການທ່ອງທ່ຽວ';
    document.querySelector('.tourism-assistant-header p').textContent =
      'ທ່ອງທ່ຽວເງະອານ';
    document.getElementById('tourismAssistantTitle').textContent =
      'ຜູ້ຊ່ວຍການທ່ອງທ່ຽວ';
    document.querySelector('.tourism-assistant-header div > span').textContent =
      'ຄົ້ນຫາຈາກຖານຂໍ້ມູນການທ່ອງທ່ຽວ';
    closeButton.setAttribute('aria-label', 'ປິດໜ້າຕ່າງສົນທະນາ');
    document.querySelector('.tourism-assistant-length span').textContent =
      'ຄວາມຍາວຂອງຄຳຕອບ';
    lengthSelect.options[0].textContent = 'ສະຫຼຸບ';
    lengthSelect.options[1].textContent = 'ປົກກະຕິ';
    lengthSelect.options[2].textContent = 'ລະອຽດ';
    messages.querySelector('.tourism-assistant-message p').textContent =
      'ສະບາຍດີ! ຂ້ອຍຊ່ວຍຄົ້ນຫາຈຸດໝາຍ, ແຫຼ່ງມໍລະດົກ, ງານບຸນ ແລະ ຂໍ້ມູນການຢ້ຽມຊົມໃນແຂວງເງະອານຈາກຖານຂໍ້ມູນໄດ້.';
    messages
      .querySelector('.tourism-assistant-suggestions')
      .setAttribute('aria-label', 'ຄຳຖາມແນະນຳ');
    [
      'ແຫຼ່ງປະຫວັດສາດກິມລຽນຢູ່ໃສ?',
      'ແນະນຳຈຸດໝາຍໃນແຂວງເງະອານ',
      'ຄ່າເຂົ້າຊົມແຫຼ່ງປະຫວັດສາດກິມລຽນເທົ່າໃດ?',
    ].forEach((question, index) => {
      const button = messages.querySelectorAll(
        '.tourism-assistant-suggestions button',
      )[index];
      button.textContent = question;
      button.dataset.assistantQuestion = question;
    });
    micButton.setAttribute('aria-label', 'ປ້ອນຄຳຖາມດ້ວຍສຽງ');
    micButton.title = 'ປ້ອນຄຳຖາມດ້ວຍສຽງ';
    questionInput.placeholder = 'ຖາມກ່ຽວກັບຈຸດໝາຍ, ແຫຼ່ງມໍລະດົກ ຫຼື ງານບຸນ...';
    document.querySelector(
      'label[for="tourismAssistantQuestion"]',
    ).textContent = 'ຄຳຖາມຂອງທ່ານ';
    sendButton.setAttribute('aria-label', 'ສົ່ງຄຳຖາມ');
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
    const vietnameseVoices = voices.filter((voice) =>
      /^vi(?:-|$)/iu.test(voice.lang),
    );
    return {
      female: vietnameseVoices.find((voice) =>
        FEMALE_VIETNAMESE_VOICE.test(voice.name),
      ),
      fallback: vietnameseVoices[0],
    };
  }

  function setOpen(open) {
    panel.hidden = !open;
    launcher.setAttribute('aria-expanded', String(open));
    if (open) questionInput.focus();
  }

  function addMessage(role, content, sources = []) {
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

    if (role === 'assistant' && 'speechSynthesis' in window) {
      const speak = document.createElement('button');
      speak.className = 'tourism-assistant-speak';
      speak.type = 'button';
      speak.textContent =
        english
          ? '🔊 Listen to the answer'
          : lao
            ? '🔊 ຟັງຄຳຕອບ'
            : '🔊 Nghe tiếng Việt (ưu tiên giọng nữ)';
      speak.addEventListener('click', () => {
        const { female, fallback } = getVietnameseVoice();
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(content);
        const englishVoice = speechVoices.find((voice) =>
          /^en(?:-|$)/iu.test(voice.lang),
        );
        const laoVoice = speechVoices.find((voice) =>
          /^lo(?:-|$)/iu.test(voice.lang),
        );
        utterance.lang = english ? 'en-US' : lao ? 'lo-LA' : 'vi-VN';
        utterance.voice = english
          ? englishVoice || null
          : lao
            ? laoVoice || null
            : female || fallback || null;
        utterance.rate = 0.94;
        utterance.pitch = english || laoVoice || female ? 1 : 1.12;
        status.classList.remove('is-error');
        status.textContent = english
          ? englishVoice
            ? `Reading in English (${englishVoice.name}).`
            : 'Reading in English with the default available voice.'
          : lao
            ? laoVoice
              ? `ກຳລັງອ່ານດ້ວຍສຽງພາສາລາວ (${laoVoice.name}).`
              : 'ອຸປະກອນບໍ່ມີສຽງພາສາລາວ; ກຳລັງໃຊ້ສຽງເລີ່ມຕົ້ນ.'
            : female
              ? `Đang đọc bằng giọng nữ tiếng Việt (${female.name}).`
              : fallback
                ? 'Thiết bị chưa có giọng nữ tiếng Việt; đang dùng giọng tiếng Việt khả dụng.'
                : 'Thiết bị chưa có giọng tiếng Việt; đang thử giọng mặc định.';
        utterance.addEventListener('end', () => {
          status.textContent = '';
        });
        utterance.addEventListener('error', () => {
          status.classList.add('is-error');
          status.textContent = lao
            ? 'ອຸປະກອນນີ້ບໍ່ສາມາດຫຼິ້ນສຽງອ່ານໄດ້.'
            : 'Không thể phát giọng đọc trên thiết bị này.';
        });
        window.speechSynthesis.speak(utterance);
      });
      message.append(speak);
    }

    messages.append(message);
    messages.scrollTop = messages.scrollHeight;
  }

  async function ask(question) {
    const cleanQuestion = question.trim();
    if (!cleanQuestion || sendButton.disabled) return;

    addMessage('user', cleanQuestion);
    questionInput.value = '';
    sendButton.disabled = true;
    status.classList.remove('is-error');
    status.textContent = english
      ? 'Searching the tourism database...'
      : lao
        ? 'ກຳລັງຄົ້ນຫາໃນຖານຂໍ້ມູນການທ່ອງທ່ຽວ...'
        : 'Đang tra cứu CSDL du lịch...';
    try {
      const response = await fetch(
        window.siteApiUrl('/api/tro-ly-du-lich/chat'),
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
      );
      status.textContent = '';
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

  launcher.addEventListener('click', () => setOpen(panel.hidden));
  document
    .querySelectorAll('[data-open-tourism-assistant]')
    .forEach((trigger) => {
      trigger.addEventListener('click', (event) => {
        event.preventDefault();
        setOpen(true);
      });
    });
  closeButton.addEventListener('click', () => setOpen(false));
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    void ask(questionInput.value);
  });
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
    if (event.key === 'Escape' && !panel.hidden) setOpen(false);
  });

  const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;
  micButton.addEventListener('click', () => {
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
      status.classList.add('is-error');
      status.textContent = lao
        ? `ບໍ່ສາມາດຮັບຮູ້ສຽງໄດ້: ${event.error}.`
        : `Không nhận diện được giọng nói: ${event.error}.`;
    });
    recognition.addEventListener('end', () => {
      micButton.classList.remove('is-recording');
      if (!status.classList.contains('is-error')) status.textContent = '';
    });
    void recognition.start();
  });
})();
