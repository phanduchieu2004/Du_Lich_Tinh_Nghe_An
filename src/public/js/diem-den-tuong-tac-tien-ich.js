(() => {
  const states = new Map();
  const widgetsByIdentity = new Map();
  const pendingIdentities = new Map();
  const commentsDialog = document.getElementById(
    'journeyDestinationCommentsDialog',
  );
  const commentsTitle = document.getElementById(
    'journeyDestinationCommentsTitle',
  );
  const commentsStatus = document.getElementById(
    'journeyDestinationCommentsStatus',
  );
  const commentsList = document.getElementById(
    'journeyDestinationCommentsList',
  );
  const commentsLogin = document.getElementById(
    'journeyDestinationCommentsLogin',
  );
  const commentsLoginLink = document.getElementById(
    'journeyDestinationCommentsLoginLink',
  );
  const commentsForm = document.getElementById('journeyDestinationCommentForm');
  const commentsInput = document.getElementById(
    'journeyDestinationCommentInput',
  );
  const commentsLabel = document.getElementById(
    'journeyDestinationCommentLabel',
  );
  const commentsCancelReply = document.getElementById(
    'journeyDestinationCommentCancelReply',
  );
  let pendingTimer = null;
  let authenticated = null;
  let activeDestination = null;
  let activeParentCommentId = null;

  function identityKey(identity) {
    return JSON.stringify([identity.source, identity.id]);
  }

  function emptyState(identity) {
    return {
      ...identity,
      likeCount: 0,
      commentCount: 0,
      visitCount: 0,
      ratingCount: 0,
      averageRating: null,
      userRating: null,
      liked: false,
    };
  }

  function isPlaceActive(status) {
    if (typeof status === 'boolean') return status;
    if (typeof status !== 'string' || !status.trim()) return true;
    return !/(?:ẩn|hidden|inactive|không hoạt động|ngừng|tạm ngừng|đóng cửa|false|^0$)/iu.test(
      status.trim(),
    );
  }

  function createStatusBadge(status) {
    const active = isPlaceActive(status);
    const badge = document.createElement('span');
    badge.className = `destination-card-status${active ? '' : ' is-inactive'}`;
    badge.textContent = active ? 'Hoạt động' : 'Không hoạt động';
    return badge;
  }

  function createActionButton(action, identity, label, className) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = className;
    button.dataset.destinationAction = action;
    button.dataset.destinationSource = identity.source;
    button.dataset.destinationId = identity.id;
    button.setAttribute('aria-label', label);
    return button;
  }

  function createActions(identity, name) {
    const actions = document.createElement('div');
    const like = createActionButton(
      'like',
      identity,
      `Thích ${name}`,
      'destination-like-button',
    );
    const likeIcon = document.createElement('span');
    const likeCount = document.createElement('span');
    likeIcon.className = 'destination-action-icon';
    likeIcon.setAttribute('aria-hidden', 'true');
    likeCount.className = 'destination-like-count';
    like.append(likeIcon, likeCount);

    const comments = createActionButton(
      'comments',
      identity,
      `Bình luận về ${name}`,
      'destination-comments-button',
    );
    const commentIcon = document.createElement('span');
    const commentCount = document.createElement('span');
    commentIcon.setAttribute('aria-hidden', 'true');
    commentIcon.textContent = '💬';
    commentCount.className = 'destination-comment-count';
    comments.append(commentIcon, commentCount);

    const rating = document.createElement('div');
    const stars = document.createElement('div');
    const summary = document.createElement('span');
    rating.className = 'destination-rating';
    stars.className = 'destination-rating-stars';
    stars.setAttribute('role', 'group');
    stars.setAttribute('aria-label', 'Đánh giá từ 1 đến 5 sao');
    for (let value = 1; value <= 5; value += 1) {
      const star = createActionButton(
        'rating',
        identity,
        `Đánh giá ${name} ${value} sao`,
        '',
      );
      star.dataset.rating = String(value);
      star.textContent = '★';
      stars.append(star);
    }
    summary.className = 'destination-rating-summary';
    rating.append(stars, summary);

    const visits = document.createElement('span');
    const visitIcon = document.createElementNS(
      'http://www.w3.org/2000/svg',
      'svg',
    );
    const visitOutline = document.createElementNS(
      'http://www.w3.org/2000/svg',
      'path',
    );
    const visitPupil = document.createElementNS(
      'http://www.w3.org/2000/svg',
      'circle',
    );
    const visitLabel = document.createElement('span');
    const visitCount = document.createElement('span');
    visits.className = 'destination-visit-stat';
    visitIcon.setAttribute('viewBox', '0 0 24 24');
    visitIcon.setAttribute('fill', 'none');
    visitIcon.setAttribute('stroke', 'currentColor');
    visitIcon.setAttribute('stroke-width', '1.8');
    visitIcon.setAttribute('stroke-linecap', 'round');
    visitIcon.setAttribute('stroke-linejoin', 'round');
    visitIcon.setAttribute('aria-hidden', 'true');
    visitIcon.classList.add('destination-action-icon');
    visitOutline.setAttribute(
      'd',
      'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z',
    );
    visitPupil.setAttribute('cx', '12');
    visitPupil.setAttribute('cy', '12');
    visitPupil.setAttribute('r', '3');
    visitIcon.append(visitOutline, visitPupil);
    visitLabel.textContent = 'Lượt tham quan';
    visitCount.className = 'destination-visit-total';
    visitCount.textContent = '0';
    visits.append(visitIcon, visitLabel, visitCount);

    const status = document.createElement('p');
    status.className = 'journey-destination-interaction-status';
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    actions.className = 'journey-destination-interactions';
    actions.append(like, comments, rating, visits, status);

    const key = identityKey(identity);
    const widget = {
      actions,
      like,
      likeIcon,
      likeCount,
      comments,
      commentCount,
      stars,
      summary,
      visitCount,
      status,
    };
    const widgets = widgetsByIdentity.get(key) || new Set();
    widgets.forEach((widget) => {
      if (!widget.actions.isConnected) widgets.delete(widget);
    });
    widgets.add(widget);
    widgetsByIdentity.set(key, widgets);
    [like, comments, ...stars.querySelectorAll('button')].forEach((button) => {
      button.addEventListener('click', (event) => {
        event.stopPropagation();
        void handleAction(button, name, widget);
      });
    });
    renderWidget(widget, states.get(key) || emptyState(identity));
    if (!states.has(key)) queueIdentity(identity);
    return actions;
  }

  function renderWidget(widget, state) {
    widget.likeIcon.textContent = state.liked ? '♥' : '♡';
    widget.like.setAttribute('aria-pressed', String(state.liked));
    widget.like.classList.toggle('is-liked', state.liked);
    widget.likeCount.textContent = String(state.likeCount);
    widget.commentCount.textContent = String(state.commentCount);
    widget.visitCount.textContent = String(state.visitCount ?? 0);
    const displayedRating =
      state.userRating ?? Math.round(state.averageRating ?? 0);
    widget.stars.querySelectorAll('button').forEach((star) => {
      const value = Number(star.dataset.rating);
      const selected = state.userRating === value;
      star.classList.toggle('is-selected', value <= displayedRating);
      star.setAttribute('aria-pressed', String(selected));
    });
    widget.summary.textContent = `${state.averageRating?.toFixed(1) ?? '0.0'} (${state.ratingCount})`;
  }

  function setWidgetStatus(widget, message, isError = false) {
    widget.status.textContent = message;
    widget.status.classList.toggle('is-error', isError);
  }

  function queueIdentity(identity) {
    pendingIdentities.set(identityKey(identity), identity);
    if (pendingTimer !== null) return;
    pendingTimer = window.setTimeout(() => {
      pendingTimer = null;
      const pending = [...pendingIdentities.entries()];
      pendingIdentities.clear();
      const keys = pending.map(([key]) => key);
      const identities = pending.map(([, identity]) => identity);
      void loadStats(identities).catch((error) => {
        keys.forEach((key) => {
          const widgets = widgetsByIdentity.get(key);
          widgets?.forEach((widget) => {
            if (!widget.actions.isConnected) {
              widgets.delete(widget);
              return;
            }
            setWidgetStatus(
              widget,
              error instanceof Error
                ? error.message
                : 'Không tải được lượt thích và đánh giá.',
              true,
            );
          });
        });
      });
    }, 0);
  }

  async function loadStats(identities) {
    if (identities.length === 0) return;
    for (let offset = 0; offset < identities.length; offset += 100) {
      const batch = identities.slice(offset, offset + 100);
      const query = new URLSearchParams({
        destinations: JSON.stringify(batch),
      });
      const response = await fetch(`/api/destination-interactions?${query}`, {
        cache: 'no-store',
        credentials: 'same-origin',
      });
      if (!response.ok) {
        throw new Error(`Không tải được tương tác (HTTP ${response.status}).`);
      }
      const result = await response.json();
      if (!Array.isArray(result?.interactions)) {
        throw new Error('Dữ liệu tương tác không đúng định dạng.');
      }
      if (typeof result.authenticated === 'boolean') {
        authenticated = result.authenticated;
      }
      result.interactions.forEach((state) => {
        const key = identityKey(state);
        states.set(key, state);
        const widgets = widgetsByIdentity.get(key);
        widgets?.forEach((widget) => {
          if (!widget.actions.isConnected) {
            widgets.delete(widget);
            return;
          }
          renderWidget(widget, state);
          setWidgetStatus(widget, '');
        });
      });
    }
  }

  function login() {
    const returnTo = `${window.location.pathname}${window.location.search}`;
    window.location.assign(
      `/dang-nhap?returnTo=${encodeURIComponent(returnTo)}`,
    );
  }

  async function ensureAuthenticated() {
    if (authenticated !== null) return authenticated;
    const response = await fetch('/api/user/session', {
      credentials: 'same-origin',
    });
    if (response.status === 401) {
      authenticated = false;
      return false;
    }
    if (!response.ok) {
      throw new Error(
        `Không kiểm tra được đăng nhập (HTTP ${response.status}).`,
      );
    }
    authenticated = true;
    return true;
  }

  async function sendInteraction(path, payload) {
    const response = await fetch(`/api/destination-interactions/${path}`, {
      method: path === 'comments' ? 'POST' : 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify(payload),
    });
    if (response.status === 401) {
      authenticated = false;
      login();
      return false;
    }
    if (!response.ok) {
      const result = await response.json().catch(() => ({}));
      throw new Error(
        Array.isArray(result.message)
          ? result.message.join(', ')
          : result.message ||
              `Không thể lưu tương tác (HTTP ${response.status}).`,
      );
    }
    return true;
  }

  async function handleAction(button, name, widget) {
    const identity = {
      source: button.dataset.destinationSource,
      id: button.dataset.destinationId,
    };
    if (button.dataset.destinationAction === 'comments') {
      await openComments(identity, name);
      return;
    }
    try {
      if (!(await ensureAuthenticated())) {
        login();
        return;
      }
      const state = states.get(identityKey(identity)) || emptyState(identity);
      const action = button.dataset.destinationAction;
      const path = action === 'like' ? 'like' : 'rating';
      const payload =
        action === 'like'
          ? { ...identity, liked: !state.liked }
          : { ...identity, rating: Number(button.dataset.rating) };
      if (!(await sendInteraction(path, payload))) return;
      await loadStats([identity]);
      setWidgetStatus(widget, '');
    } catch (error) {
      console.error('Không thể lưu tương tác điểm đến:', error);
      setWidgetStatus(
        widget,
        error instanceof Error ? error.message : 'Không thể lưu tương tác.',
        true,
      );
    }
  }

  function formatDate(value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime())
      ? ''
      : new Intl.DateTimeFormat('vi-VN', {
          dateStyle: 'medium',
          timeStyle: 'short',
        }).format(date);
  }

  async function updateCommentAccess() {
    if (!(await ensureAuthenticated())) {
      commentsForm.hidden = true;
      commentsLogin.hidden = false;
      return;
    }
    commentsForm.hidden = false;
    commentsLogin.hidden = true;
  }

  function setCommentReply(commentId = null, author = '') {
    activeParentCommentId = commentId;
    commentsLabel.textContent = commentId
      ? `Phản hồi ${author}`
      : 'Viết bình luận';
    commentsCancelReply.hidden = commentId === null;
  }

  function createComment(comment, canReply) {
    const article = document.createElement('article');
    const header = document.createElement('div');
    const author = document.createElement('strong');
    const time = document.createElement('time');
    const content = document.createElement('p');
    article.className = 'destination-comment';
    header.className = 'destination-comment-header';
    author.textContent = comment.author || 'Người dùng';
    time.dateTime = comment.createdAt;
    time.textContent = formatDate(comment.createdAt);
    header.append(author, time);
    content.textContent = comment.content;
    article.append(header, content);
    if (canReply && authenticated === true) {
      const reply = document.createElement('button');
      reply.type = 'button';
      reply.className = 'journey-destination-comment-reply';
      reply.textContent = 'Phản hồi';
      reply.addEventListener('click', () => {
        setCommentReply(comment.id, comment.author || 'Người dùng');
        commentsInput.focus();
      });
      article.append(reply);
    }
    return article;
  }

  async function loadComments(identity) {
    commentsStatus.classList.remove('is-error');
    commentsStatus.textContent = 'Đang tải bình luận…';
    commentsList.replaceChildren();
    const query = new URLSearchParams(identity);
    const response = await fetch(
      `/api/destination-interactions/comments?${query}`,
      { cache: 'no-store' },
    );
    if (!response.ok) {
      throw new Error(`Tải bình luận thất bại (HTTP ${response.status}).`);
    }
    const result = await response.json();
    if (!Array.isArray(result?.comments)) {
      throw new Error('Dữ liệu bình luận không hợp lệ.');
    }
    if (result.comments.length === 0) {
      commentsStatus.textContent =
        'Chưa có bình luận nào. Hãy chia sẻ cảm nhận của bạn.';
      return;
    }
    commentsStatus.textContent = `${result.comments.length} bình luận gần đây`;
    const articles = new Map(
      result.comments.map((comment) => [
        comment.id,
        createComment(comment, !comment.parentCommentId),
      ]),
    );
    const replies = new Map();
    result.comments.forEach((comment) => {
      if (!comment.parentCommentId || !articles.has(comment.parentCommentId)) {
        return;
      }
      const group = replies.get(comment.parentCommentId) || [];
      group.push(articles.get(comment.id));
      replies.set(comment.parentCommentId, group);
    });
    result.comments.forEach((comment) => {
      if (comment.parentCommentId && articles.has(comment.parentCommentId)) {
        return;
      }
      const article = articles.get(comment.id);
      const childComments = replies.get(comment.id) || [];
      if (childComments.length > 0) {
        const replyList = document.createElement('div');
        replyList.className = 'destination-comment-replies';
        childComments.forEach((reply) => replyList.append(reply));
        article.append(replyList);
      }
      commentsList.append(article);
    });
  }

  async function openComments(identity, name) {
    activeDestination = identity;
    setCommentReply();
    commentsTitle.textContent = `Bình luận về ${name}`;
    commentsDialog.showModal();
    try {
      await updateCommentAccess();
      await loadComments(identity);
    } catch (error) {
      console.error('Không thể tải bình luận điểm đến:', error);
      commentsStatus.textContent =
        error instanceof Error ? error.message : 'Không thể tải bình luận.';
      commentsStatus.classList.add('is-error');
    }
  }

  commentsForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!activeDestination || !commentsInput.value.trim()) return;
    const submit = commentsForm.querySelector('button[type="submit"]');
    submit.disabled = true;
    try {
      if (!(await ensureAuthenticated())) {
        login();
        return;
      }
      const saved = await sendInteraction('comments', {
        ...activeDestination,
        content: commentsInput.value.trim(),
        parentCommentId: activeParentCommentId,
      });
      if (!saved) return;
      commentsForm.reset();
      setCommentReply();
      await loadComments(activeDestination);
      await loadStats([activeDestination]);
    } catch (error) {
      console.error('Không thể gửi bình luận điểm đến:', error);
      commentsStatus.textContent =
        error instanceof Error ? error.message : 'Không thể gửi bình luận.';
      commentsStatus.classList.add('is-error');
    } finally {
      submit.disabled = false;
    }
  });

  commentsCancelReply.addEventListener('click', () => setCommentReply());
  commentsLoginLink.addEventListener('click', (event) => {
    event.preventDefault();
    login();
  });

  window.DestinationInteractionWidgets = {
    mount: createActions,
    createStatusBadge,
  };
})();
