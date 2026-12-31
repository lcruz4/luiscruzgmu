import { publicRoute } from '@/services/chessGamesApi';
import { chessGamesPool } from '@/services/chessGamesDb';
import type { CurrentRatings } from '@/types/chessGames';

// My rating after the latest rated game of each time class. Variants are left
// out: chess.com rates them separately.
const getRatings = async (): Promise<CurrentRatings> => {
  const { rows } = await chessGamesPool.query<{
    timeClass: string;
    rating: number;
  }>(
    `SELECT DISTINCT ON (time_class) time_class AS "timeClass", my_rating AS rating
     FROM games
     WHERE rated AND rules = 'chess'
     ORDER BY time_class, ended_at DESC`,
  );
  return Object.fromEntries(
    rows.map(({ timeClass, rating }) => [timeClass, rating]),
  );
};

export default publicRoute({ GET: getRatings });
