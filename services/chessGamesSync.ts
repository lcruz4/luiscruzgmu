import {
  type ArchiveGame,
  isMonthSettled,
  toGameRow,
} from '@/lib/chess-games/archive';
import { chessGamesPool } from './chessGamesDb';
import { logger } from './logger';

const USERNAME = 'kayzingzingy';
const API = `https://api.chess.com/pub/player/${USERNAME}/games`;
const MIN_SYNC_GAP_MS = 60_000;
const FETCH_TIMEOUT_MS = 15_000;

const fetchArchive = async <T>(path: string): Promise<T> => {
  const response = await fetch(`${API}/${path}`, {
    // chess.com answers 403 to requests without a client name
    headers: { 'User-Agent': 'chess-games-sync/1.0' },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`chess.com ${path} failed: ${response.status}`);
  }
  return response.json();
};

// Newest first, as YYYY-MM
const listMonths = async () => {
  const { archives } = await fetchArchive<{ archives: string[] }>('archives');
  return archives
    .map((url) => url.split('/').slice(-2).join('-'))
    .sort()
    .reverse();
};

const settledMonths = async () => {
  const { rows } = await chessGamesPool.query<{
    month: string;
    syncedAt: Date;
  }>(
    `SELECT to_char(month, 'YYYY-MM') AS month, synced_at AS "syncedAt"
     FROM synced_months`,
  );
  return new Set(
    rows
      .filter(({ month, syncedAt }) => isMonthSettled(month, syncedAt))
      .map(({ month }) => month),
  );
};

// The month is marked synced last, so a failure part way is retried next sync
const syncMonth = async (month: string) => {
  const syncedAt = new Date();
  const { games } = await fetchArchive<{ games: ArchiveGame[] }>(
    month.replace('-', '/'),
  );
  const rows = JSON.stringify(games.map((game) => toGameRow(game, USERNAME)));

  await chessGamesPool.query(
    `INSERT INTO opponents (uuid, username)
     SELECT DISTINCT ON (opponent_uuid) opponent_uuid, opponent_username
     FROM jsonb_to_recordset($1::jsonb) AS g (
       opponent_uuid uuid, opponent_username text, ended_at timestamptz
     )
     ORDER BY opponent_uuid, ended_at DESC
     ON CONFLICT (uuid) DO UPDATE SET username = EXCLUDED.username
       WHERE opponents.username <> EXCLUDED.username`,
    [rows],
  );
  // Only the accuracies of a finished game can change, once it's reviewed
  await chessGamesPool.query(
    `INSERT INTO games (
       uuid, url, opponent_uuid, ended_at, color, result, termination,
       my_rating, opponent_rating, my_accuracy, opponent_accuracy,
       rated, rules, time_class, time_control, opening_url, pgn
     )
     SELECT uuid, url, opponent_uuid, ended_at, color, result, termination,
       my_rating, opponent_rating, my_accuracy, opponent_accuracy,
       rated, rules, time_class, time_control, opening_url, pgn
     FROM jsonb_to_recordset($1::jsonb) AS g (
       uuid uuid, url text, opponent_uuid uuid, ended_at timestamptz,
       color text, result text, termination text,
       my_rating int, opponent_rating int,
       my_accuracy numeric, opponent_accuracy numeric,
       rated boolean, rules text, time_class text, time_control text,
       opening_url text, pgn text
     )
     ON CONFLICT (uuid) DO UPDATE
       SET my_accuracy = EXCLUDED.my_accuracy,
         opponent_accuracy = EXCLUDED.opponent_accuracy
       WHERE games.my_accuracy IS DISTINCT FROM EXCLUDED.my_accuracy
         OR games.opponent_accuracy IS DISTINCT FROM EXCLUDED.opponent_accuracy`,
    [rows],
  );
  await chessGamesPool.query(
    `INSERT INTO synced_months (month, synced_at)
     VALUES (to_date($1, 'YYYY-MM'), $2)
     ON CONFLICT (month) DO UPDATE SET synced_at = EXCLUDED.synced_at`,
    [month, syncedAt],
  );
};

// One request at a time: chess.com rate limits parallel ones
const runSync = async () => {
  const [months, settled] = await Promise.all([listMonths(), settledMonths()]);
  const pending = months.filter((month) => !settled.has(month));
  for (const month of pending) await syncMonth(month);
  logger.info(`Chess games: synced ${pending.length} month(s)`);
};

interface Sync {
  startedAt: number;
  running: boolean;
  done: Promise<void>;
}

let current: Sync | undefined;

// Callers share a sync that's running or began in the last minute, so page
// views can't flood chess.com.
export const syncChessGames = (): Promise<void> => {
  if (
    current &&
    (current.running || Date.now() - current.startedAt < MIN_SYNC_GAP_MS)
  ) {
    return current.done;
  }
  const sync: Sync = {
    startedAt: Date.now(),
    running: true,
    done: runSync().finally(() => {
      sync.running = false;
    }),
  };
  current = sync;
  return sync.done;
};
