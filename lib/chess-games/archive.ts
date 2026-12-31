import type { GameColor, GameResult } from '@/types/chessGames';

interface ArchivePlayer {
  uuid: string;
  username: string;
  rating: number;
  // 'win', or a code for how the player lost or drew
  result: string;
}

// A game in chess.com's monthly archive (only the fields we store)
export interface ArchiveGame {
  uuid: string;
  url: string;
  pgn: string;
  end_time: number;
  rated: boolean;
  rules: string;
  time_class: string;
  time_control: string;
  eco?: string;
  accuracies?: { white: number; black: number };
  white: ArchivePlayer;
  black: ArchivePlayer;
}

const DAY_MS = 24 * 60 * 60 * 1000;

const resultOf = (mine: ArchivePlayer, theirs: ArchivePlayer): GameResult => {
  if (mine.result === 'win') return 'win';
  return theirs.result === 'win' ? 'loss' : 'draw';
};

// Keys are the column names of the games table
export const toGameRow = (game: ArchiveGame, username: string) => {
  const color: GameColor =
    game.white.username.toLowerCase() === username.toLowerCase()
      ? 'white'
      : 'black';
  const opponentColor: GameColor = color === 'white' ? 'black' : 'white';
  const mine = game[color];
  const theirs = game[opponentColor];
  const result = resultOf(mine, theirs);

  return {
    uuid: game.uuid,
    url: game.url,
    opponent_uuid: theirs.uuid,
    opponent_username: theirs.username,
    ended_at: new Date(game.end_time * 1000).toISOString(),
    color,
    result,
    termination: result === 'win' ? theirs.result : mine.result,
    my_rating: mine.rating,
    opponent_rating: theirs.rating,
    my_accuracy: game.accuracies?.[color] ?? null,
    opponent_accuracy: game.accuracies?.[opponentColor] ?? null,
    rated: game.rated,
    rules: game.rules,
    time_class: game.time_class,
    time_control: game.time_control,
    opening_url: game.eco ?? null,
    pgn: game.pgn,
  };
};

// `month` is YYYY-MM. Archives roll over on US time, so a month can still gain
// games for a few hours after it ends in UTC; a day of slack covers that.
export const isMonthSettled = (month: string, syncedAt: Date) => {
  const [year, monthNumber] = month.split('-').map(Number);
  return syncedAt.getTime() >= Date.UTC(year, monthNumber, 1) + DAY_MS;
};
