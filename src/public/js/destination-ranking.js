function count(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

export function sortByDestinationPopularity(items, getStats) {
  return items
    .map((item, index) => ({ item, index, stats: getStats(item) }))
    .sort((left, right) => {
      const leftLikes = count(left.stats?.likeCount);
      const rightLikes = count(right.stats?.likeCount);
      const leftRatings = count(left.stats?.ratingCount);
      const rightRatings = count(right.stats?.ratingCount);
      const leftComments = count(left.stats?.commentCount);
      const rightComments = count(right.stats?.commentCount);
      const leftEngagement = leftLikes + leftComments + leftRatings;
      const rightEngagement = rightLikes + rightComments + rightRatings;

      return (
        rightEngagement - leftEngagement ||
        count(right.stats?.averageRating) -
          count(left.stats?.averageRating) ||
        rightLikes - leftLikes ||
        rightComments - leftComments ||
        rightRatings - leftRatings ||
        left.index - right.index
      );
    })
    .map(({ item }) => item);
}
