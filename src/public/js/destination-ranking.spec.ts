import { sortByDestinationPopularity } from './destination-ranking.js';

describe('sortByDestinationPopularity', () => {
  it('ranks by likes, comments and ratings, using average rating to break ties', () => {
    const places = ['most-engaged', 'higher-average', 'few-interactions'];
    const stats = new Map([
      ['most-engaged', { likeCount: 6, commentCount: 2, ratingCount: 2, averageRating: 3 }],
      ['higher-average', { likeCount: 4, commentCount: 2, ratingCount: 4, averageRating: 5 }],
      ['few-interactions', { likeCount: 2, commentCount: 1, ratingCount: 1, averageRating: 5 }],
    ]);

    expect(sortByDestinationPopularity(places, (place) => stats.get(place))).toEqual([
      'higher-average',
      'most-engaged',
      'few-interactions',
    ]);
  });

  it('preserves the original order when interaction counts and ratings tie', () => {
    const places = ['first', 'second'];

    expect(
      sortByDestinationPopularity(places, () => ({
        likeCount: 0,
        ratingCount: 0,
        averageRating: null,
      })),
    ).toEqual(places);
  });
});
