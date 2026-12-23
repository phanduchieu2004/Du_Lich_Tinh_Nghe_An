function count(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

function hasNonEmptyText(value, minLength = 1) {
  return typeof value === 'string' && value.trim().length >= minLength;
}

export function computeDestinationCompleteness(item) {
  if (!item || typeof item !== 'object') return 0;

  // Support DOM card elements carrying precomputed dataset.completenessScore
  if (typeof HTMLElement !== 'undefined' && item instanceof HTMLElement) {
    const fromDataset = Number(item.dataset?.completenessScore);
    if (Number.isFinite(fromDataset) && fromDataset >= 0) {
      return fromDataset;
    }
    let domScore = 0;
    if (item.querySelector('img[src]')) domScore += 30;
    const textLen = (item.textContent || '').trim().length;
    if (textLen > 120) domScore += 20;
    else if (textLen > 40) domScore += 10;
    return domScore;
  }

  let score = 0;

  // 1. Cover image (+30)
  const imageCandidate =
    item.imageUrl || item.image || item.logo || item.thumbnail || '';
  if (hasNonEmptyText(imageCandidate, 4)) {
    score += 30;
  } else if (Array.isArray(item.files) && item.files.length > 0) {
    score += 24;
  }

  // 2. GPS coordinates (+20)
  const lat = Number(item.lat ?? item.latitude ?? item.vi_do);
  const lng = Number(item.lng ?? item.longitude ?? item.kinh_do);
  if (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    (lat !== 0 || lng !== 0)
  ) {
    score += 20;
  }

  // 3. Description / summary (+15 to +20)
  const desc =
    item.description ||
    item.summary ||
    item.mo_ta_chung ||
    item.mo_ta_chi_tiet ||
    item.noi_dung_chinh ||
    '';
  if (hasNonEmptyText(desc, 120)) {
    score += 20;
  } else if (hasNonEmptyText(desc, 30)) {
    score += 15;
  } else if (hasNonEmptyText(desc, 6)) {
    score += 8;
  }

  // 4. Address / location (+10)
  if (
    hasNonEmptyText(item.address, 4) ||
    hasNonEmptyText(item.parentName, 3) ||
    hasNonEmptyText(item.dia_chi_hien_hanh, 4)
  ) {
    score += 10;
  }

  // 5. Category / rank / details (+10 max)
  if (hasNonEmptyText(item.type, 2) || hasNonEmptyText(item.category, 2)) {
    score += 4;
  }
  if (Array.isArray(item.details) && item.details.length > 0) {
    score += Math.min(6, item.details.length);
  } else if (hasNonEmptyText(item.cap_xep_hang, 3)) {
    score += 6;
  }

  // 6. Rich multimedia (audio/video/360) (+10 max)
  if (Array.isArray(item.media) && item.media.length > 0) {
    score += Math.min(6, item.media.length * 2);
  }
  if (item.hasAudioGuide || item.has_audio_guide) score += 2;
  if (item.hasPanorama360 || item.has_panorama_360) score += 2;

  // 7. Active status (+5)
  if (item.status === true || item.trang_thai === true) {
    score += 5;
  }

  return score;
}

export function sortByDestinationPopularity(items, getStats) {
  return items
    .map((item, index) => ({
      item,
      index,
      stats: typeof getStats === 'function' ? getStats(item) : null,
      completeness: computeDestinationCompleteness(item),
    }))
    .sort((left, right) => {
      const leftLikes = count(left.stats?.likeCount);
      const rightLikes = count(right.stats?.likeCount);
      const leftRatings = count(left.stats?.ratingCount);
      const rightRatings = count(right.stats?.ratingCount);
      const leftComments = count(left.stats?.commentCount);
      const rightComments = count(right.stats?.commentCount);
      const leftEngagement = leftLikes + leftComments + leftRatings;
      const rightEngagement = rightLikes + rightComments + rightRatings;
      const leftHasEngagement = leftEngagement > 0 ? 1 : 0;
      const rightHasEngagement = rightEngagement > 0 ? 1 : 0;

      return (
        // Tier 1: Đánh giá, thích, bình luận lên trước
        rightHasEngagement - leftHasEngagement ||
        rightEngagement - leftEngagement ||
        count(right.stats?.averageRating) -
          count(left.stats?.averageRating) ||
        rightRatings - leftRatings ||
        rightLikes - leftLikes ||
        rightComments - leftComments ||
        // Tier 2: Các điểm đầy đủ dữ liệu lên trước
        right.completeness - left.completeness ||
        left.index - right.index
      );
    })
    .map(({ item }) => item);
}
