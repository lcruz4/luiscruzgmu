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
  games: ChessGame[];
}
