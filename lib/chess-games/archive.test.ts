import { type ArchiveGame, isMonthSettled, toGameRow } from './archive';

const player = (username: string, result: string, rating: number) => ({
  uuid: `${username}-id`,
  username,
  result,
  rating,
});

const game = (whiteResult: string, blackResult: string): ArchiveGame => ({
  uuid: 'game-id',
  url: 'https://www.chess.com/game/live/1',
  pgn: '1. e4 e5',
  end_time: 1798732937,
  rated: true,
  rules: 'chess',
  time_class: 'blitz',
  time_control: '180+2',
  accuracies: { white: 65.28, black: 76.58 },
  white: player('Me', whiteResult, 900),
  black: player('Them', blackResult, 1100),
});

describe('toGameRow', () => {
  it('reads the game from my side as white, ignoring username case', () => {
    expect(toGameRow(game('win', 'resigned'), 'me')).toMatchObject({
      color: 'white',
      result: 'win',
      termination: 'resigned',
      opponent_uuid: 'Them-id',
      my_rating: 900,
      opponent_rating: 1100,
      my_accuracy: 65.28,
      opponent_accuracy: 76.58,
      ended_at: '2026-12-31T16:02:17.000Z',
    });
  });

  it('reads the game from my side as black', () => {
    expect(toGameRow(game('win', 'timeout'), 'them')).toMatchObject({
      color: 'black',
      result: 'loss',
      termination: 'timeout',
      opponent_uuid: 'Me-id',
      my_rating: 1100,
      my_accuracy: 76.58,
    });
  });

  it('counts a game nobody won as a draw', () => {
    expect(toGameRow(game('stalemate', 'stalemate'), 'me')).toMatchObject({
      result: 'draw',
      termination: 'stalemate',
    });
  });

  it('stores null for a missing opening and accuracies', () => {
    const bare = { ...game('win', 'resigned'), accuracies: undefined };
    expect(toGameRow(bare, 'me')).toMatchObject({
      opening_url: null,
      my_accuracy: null,
      opponent_accuracy: null,
    });
  });
});

describe('isMonthSettled', () => {
  it('is false until a day after the month ends', () => {
    expect(isMonthSettled('2026-12', new Date('2026-12-31T16:00:00Z'))).toBe(
      false,
    );
    expect(isMonthSettled('2026-12', new Date('2027-01-01T23:59:00Z'))).toBe(
      false,
    );
    expect(isMonthSettled('2026-12', new Date('2027-01-02T00:00:00Z'))).toBe(
      true,
    );
  });
});
