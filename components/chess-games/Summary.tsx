import type { ChessGame, GameResult } from '@/types/chessGames';

const Stat = ({ label, value }: { label: string; value: string | number }) => (
  <div className='rounded-lg border border-gray-700 bg-gray-800 px-4 py-3'>
    <dt className='text-sm text-gray-400'>{label}</dt>
    <dd className='m-0 mt-1 text-2xl font-semibold tabular-nums'>{value}</dd>
  </div>
);

export const Summary = ({ games }: { games: ChessGame[] }) => {
  const count = (result: GameResult) =>
    games.filter((game) => game.result === result).length;
  const wins = count('win');

  return (
    <dl className='m-0 grid grid-cols-2 gap-3 sm:grid-cols-4'>
      <Stat
        label='Win rate'
        value={`${((wins / games.length) * 100).toFixed(1)}%`}
      />
      <Stat label='Wins' value={wins} />
      <Stat label='Losses' value={count('loss')} />
      <Stat label='Draws' value={count('draw')} />
    </dl>
  );
};
