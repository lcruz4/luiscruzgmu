import type { GameResult } from '@/types/chessGames';

const Stat = ({ label, value }: { label: string; value: string | number }) => (
  <div className='rounded-lg border border-gray-700 bg-gray-800 px-4 py-3'>
    <dt className='text-sm text-gray-400'>{label}</dt>
    <dd className='m-0 mt-1 text-2xl font-semibold tabular-nums'>{value}</dd>
  </div>
);

export const Summary = ({
  results: { win, loss, draw },
}: {
  results: Record<GameResult, number>;
}) => (
  <dl className='m-0 grid grid-cols-2 gap-3 sm:grid-cols-4'>
    <Stat
      label='Win rate'
      value={`${((win / (win + loss + draw)) * 100).toFixed(1)}%`}
    />
    <Stat label='Wins' value={win} />
    <Stat label='Losses' value={loss} />
    <Stat label='Draws' value={draw} />
  </dl>
);
