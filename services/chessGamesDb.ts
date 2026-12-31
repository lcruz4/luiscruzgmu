import { Pool } from 'pg';

export const chessGamesPool = new Pool({
  connectionString: process.env.CHESS_GAMES_DB_URL,
});
