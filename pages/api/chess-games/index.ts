import type { NextApiRequest } from 'next';
import { RANGES } from '@/lib/chess-games/ranges';
import { HttpError } from '@/services/api';
import { chessGamesPool } from '@/services/chessGamesDb';
import { publicRoute } from '@/services/chessGamesApi';
import type { ChessGame, ChessGamesResponse } from '@/types/chessGames';

// ?range= is a RANGES key; ?opponent= narrows to one chess.com username.
// Newest first.
const getGames = async (req: NextApiRequest): Promise<ChessGamesResponse> => {
  const range = RANGES.find(({ key }) => key === req.query.range);
  if (!range) {
    throw new HttpError(
      400,
      `range must be one of ${RANGES.map(({ key }) => key).join(', ')}`,
    );
  }
  const { opponent } = req.query;
  if (Array.isArray(opponent)) {
    throw new HttpError(400, 'opponent must be one username');
  }

  const { rows: games } = await chessGamesPool.query<ChessGame>(
    `SELECT g.uuid AS id, g.url, o.username AS opponent,
       to_json(g.ended_at) AS "endedAt", g.color, g.result, g.termination,
       g.my_rating AS "myRating", g.opponent_rating AS "opponentRating",
       g.rated, g.rules, g.time_class AS "timeClass",
       g.time_control AS "timeControl"
     FROM games g
     JOIN opponents o ON o.uuid = g.opponent_uuid
     WHERE ($1::interval IS NULL OR g.ended_at >= now() - $1::interval)
       AND ($2::text IS NULL OR lower(o.username) = lower($2))
     ORDER BY g.ended_at DESC`,
    [range.interval, opponent ?? null],
  );
  return { games };
};

export default publicRoute({ GET: getGames });
