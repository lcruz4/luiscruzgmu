import Head from 'next/head';
import { useState } from 'react';
import { GamesTable } from '@/components/chess-games/GamesTable';
import { Summary } from '@/components/chess-games/Summary';
import {
  useChessGames,
  useSyncGames,
} from '@/components/chess-games/useChessGames';
import { RANGES, type RangeKey } from '@/lib/chess-games/ranges';
import { cn } from '@/lib/utils';

const OPPONENT = 'darktwister011';

const Games = ({ range, syncing }: { range: RangeKey; syncing: boolean }) => {
  const { data: games, isError } = useChessGames(OPPONENT, range);

  if (games?.length) {
    return (
      <>
        <Summary games={games} />
        <GamesTable games={games} />
      </>
    );
  }
  if (isError) return <p className='text-red-400'>Couldn’t load games.</p>;
  if (!games || syncing) return <p className='text-gray-400'>Loading games…</p>;
  return <p className='text-gray-400'>No games in this range.</p>;
};

const ChessGamesPage = () => {
  const [range, setRange] = useState<RangeKey>('7d');
  const sync = useSyncGames();

  return (
    <main className='mx-auto flex min-h-dvh w-full max-w-5xl flex-col gap-6 px-4 py-8 font-sans'>
      <Head>
        <title>Chess games</title>
      </Head>
      <header className='flex flex-wrap items-end justify-between gap-4'>
        <div>
          <h1 className='m-0 text-3xl font-semibold'>Chess games</h1>
          <p className='m-0 mt-1 text-gray-400'>vs {OPPONENT}</p>
        </div>
        <div className='flex items-center gap-3 text-sm'>
          {sync.isError && (
            <span role='alert' className='text-red-400'>
              Couldn’t reach chess.com; showing saved games.
            </span>
          )}
          <button
            type='button'
            disabled={sync.isPending}
            onClick={() => sync.mutate()}
            className='cursor-pointer rounded bg-gray-700 px-3 py-2 text-white hover:bg-gray-600 disabled:cursor-default disabled:opacity-60'
          >
            {sync.isPending ? 'Syncing…' : 'Sync'}
          </button>
        </div>
      </header>
      <div
        role='group'
        aria-label='Time range'
        className='flex flex-wrap gap-2'
      >
        {RANGES.map(({ key, label }) => (
          <button
            key={key}
            type='button'
            aria-pressed={range === key}
            onClick={() => setRange(key)}
            className={cn(
              'cursor-pointer rounded px-3 py-2 text-sm text-white',
              range === key ? 'bg-blue-600' : 'bg-gray-700 hover:bg-gray-600',
            )}
          >
            {label}
          </button>
        ))}
      </div>
      <Games range={range} syncing={sync.isPending} />
    </main>
  );
};

export default ChessGamesPage;
