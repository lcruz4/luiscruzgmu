import type { NextApiRequest } from 'next';
import { PAGE_SIZE, RANGES, TIME_CLASSES } from '@/lib/chess-games/filters';
import { HttpError, idField, intField } from '@/services/api';
import { publicRoute } from '@/services/chessGamesApi';
import { chessGamesPool } from '@/services/chessGamesDb';
import type {
  ChessGame,
  ChessGamesResponse,
  GameResult,
} from '@/types/chessGames';

const optionField = <T extends { key: string }>(
  options: readonly T[],
  value: unknown,
  name: string,
): T => {
  const option = options.find(({ key }) => key === value);
  if (!option) {
    throw new HttpError(
      400,
      `${name} must be one of ${options.map(({ key }) => key).join(', ')}`,
    );
  }
  return option;
};

const ratingField = (value: unknown, name: string) =>
  value === undefined ? null : intField(value, name, 0, 100_000);

// ?range= is a RANGES key, ?timeClass= a TIME_CLASSES key, ?page= starts at 1;
// ?opponent= narrows to one chess.com username, ?minRating= and ?maxRating= to
// opponents rated in that range (inclusive) at the time of the game
const getGames = async (req: NextApiRequest): Promise<ChessGamesResponse> => {
  const { interval } = optionField(RANGES, req.query.range, 'range');
  const { key: timeClass } = optionField(
    TIME_CLASSES,
    req.query.timeClass ?? 'all',
    'timeClass',
  );
  const page = idField(req.query.page ?? 1, 'page');
  const { opponent } = req.query;
  if (Array.isArray(opponent)) {
    throw new HttpError(400, 'opponent must be one username');
  }
  const filters = [
    interval,
    opponent ?? null,
    timeClass === 'all' ? null : timeClass,
    ratingField(req.query.minRating, 'minRating'),
    ratingField(req.query.maxRating, 'maxRating'),
  ];

  const [{ rows: games }, { rows: counts }] = await Promise.all([
    chessGamesPool.query<ChessGame>(
      `SELECT g.uuid AS id, g.url, o.username AS opponent,
         to_json(g.ended_at) AS "endedAt", g.color, g.result, g.termination,
         g.my_rating AS "myRating", g.opponent_rating AS "opponentRating",
         g.rated, g.rules, g.time_class AS "timeClass",
         g.time_control AS "timeControl"
       FROM games g
       JOIN opponents o ON o.uuid = g.opponent_uuid
       WHERE ($1::interval IS NULL OR g.ended_at >= now() - $1::interval)
         AND ($2::text IS NULL OR lower(o.username) = lower($2))
         AND ($3::text IS NULL OR g.time_class = $3)
         AND ($4::int IS NULL OR g.opponent_rating >= $4)
         AND ($5::int IS NULL OR g.opponent_rating <= $5)
       ORDER BY g.ended_at DESC, g.uuid
       LIMIT $6 OFFSET ($7::bigint - 1) * $6`,
      [...filters, PAGE_SIZE, page],
    ),
    chessGamesPool.query<{ result: GameResult; count: number }>(
      `SELECT g.result, count(*)::int AS count
       FROM games g
       JOIN opponents o ON o.uuid = g.opponent_uuid
       WHERE ($1::interval IS NULL OR g.ended_at >= now() - $1::interval)
         AND ($2::text IS NULL OR lower(o.username) = lower($2))
         AND ($3::text IS NULL OR g.time_class = $3)
         AND ($4::int IS NULL OR g.opponent_rating >= $4)
         AND ($5::int IS NULL OR g.opponent_rating <= $5)
       GROUP BY g.result`,
      filters,
    ),
  ]);

  const results = { win: 0, loss: 0, draw: 0 };
  for (const { result, count } of counts) results[result] = count;
  return { games, results };
};

export default publicRoute({ GET: getGames });
