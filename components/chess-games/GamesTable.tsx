import { cn } from '@/lib/utils';
import type { ChessGame, GameResult } from '@/types/chessGames';

const RESULTS: Record<GameResult, { label: string; className: string }> = {
  win: { label: 'Win', className: 'text-green-400' },
  loss: { label: 'Loss', className: 'text-red-400' },
  draw: { label: 'Draw', className: 'text-gray-300' },
};

const formatDate = (iso: string) =>
  new Date(iso).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

export const GamesTable = ({ games }: { games: ChessGame[] }) => (
  <div className='overflow-x-auto rounded-lg border border-gray-700'>
    <table className='w-full border-collapse text-left text-sm whitespace-nowrap tabular-nums'>
      <thead className='bg-gray-800 text-gray-400'>
        <tr>
          <th className='px-4 py-2 font-medium'>Result</th>
          <th className='px-4 py-2 font-medium'>Opponent</th>
          <th className='px-4 py-2 font-medium'>Date</th>
          <th className='px-4 py-2 font-medium'>Color</th>
          <th className='px-4 py-2 font-medium'>Time</th>
          <th className='px-4 py-2 font-medium'>My rating</th>
          <th className='px-4 py-2 font-medium'>Their rating</th>
          <th className='px-4 py-2 font-medium'>Game</th>
        </tr>
      </thead>
      <tbody>
        {games.map((game) => (
          <tr key={game.id} className='border-t border-gray-700'>
            <td className='px-4 py-2'>
              <span
                className={cn('font-semibold', RESULTS[game.result].className)}
              >
                {RESULTS[game.result].label}
              </span>{' '}
              <span className='text-gray-400'>{game.termination}</span>
            </td>
            <td className='px-4 py-2'>{game.opponent}</td>
            <td className='px-4 py-2'>{formatDate(game.endedAt)}</td>
            <td className='px-4 py-2 capitalize'>{game.color}</td>
            <td className='px-4 py-2 capitalize'>{game.timeClass}</td>
            <td className='px-4 py-2'>{game.myRating}</td>
            <td className='px-4 py-2'>{game.opponentRating}</td>
            <td className='px-4 py-2'>
              <a
                href={game.url}
                target='_blank'
                rel='noopener noreferrer'
                className='text-blue-400 hover:underline'
              >
                View
              </a>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);
