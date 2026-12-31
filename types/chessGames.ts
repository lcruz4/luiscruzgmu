export type GameColor = 'white' | 'black';
export type GameResult = 'win' | 'loss' | 'draw';

export interface ChessGame {
  id: string;
  url: string;
  opponent: string;
  endedAt: string;
  color: GameColor;
  result: GameResult;
  termination: string;
  myRating: number;
  opponentRating: number;
  rated: boolean;
  rules: string;
  timeClass: string;
  timeControl: string;
}

export interface ChessGamesResponse {
  // one page, newest first
  games: ChessGame[];
  // over every page
  results: Record<GameResult, number>;
}

export interface Opponent {
  username: string;
  games: number;
}

// By time class; one I've never played is missing
export type CurrentRatings = Partial<Record<string, number>>;
