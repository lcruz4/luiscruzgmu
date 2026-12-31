import type { NextApiRequest } from 'next';
import { HttpError } from '@/services/api';
import { publicRoute } from '@/services/chessGamesApi';
import { chessGamesPool } from '@/services/chessGamesDb';
import type { Opponent } from '@/types/chessGames';

// The 10 opponents I've played most; ?q= narrows to usernames containing it
const getOpponents = async (req: NextApiRequest): Promise<Opponent[]> => {
  const { q = '' } = req.query;
  if (Array.isArray(q)) throw new HttpError(400, 'q must be one search');

  const { rows } = await chessGamesPool.query<Opponent>(
    `SELECT o.username, count(*)::int AS games
     FROM opponents o
     JOIN games g ON g.opponent_uuid = o.uuid
     WHERE strpos(lower(o.username), lower($1)) > 0
     GROUP BY o.uuid
     ORDER BY games DESC, lower(o.username)
     LIMIT 10`,
    [q],
  );
  return rows;
};

export default publicRoute({ GET: getOpponents });
