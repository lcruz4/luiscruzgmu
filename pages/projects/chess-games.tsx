import Head from 'next/head';
import { useState } from 'react';
import { FilterButtons } from '@/components/chess-games/FilterButtons';
import { GamesTable } from '@/components/chess-games/GamesTable';
import { OpponentPicker } from '@/components/chess-games/OpponentPicker';
import { Pager } from '@/components/chess-games/Pager';
import { Summary } from '@/components/chess-games/Summary';
import {
  type GameFilters,
  useChessGames,
  useSyncGames,
} from '@/components/chess-games/useChessGames';
import { PAGE_SIZE, RANGES, TIME_CLASSES } from '@/lib/chess-games/filters';
import { cn } from '@/lib/utils';

const Games = ({
  filters,
  page,
  onPageChange,
  syncing,
}: {
  filters: GameFilters;
  page: number;
  onPageChange: (page: number) => void;
  syncing: boolean;
}) => {
  const { data, isError, isPlaceholderData } = useChessGames(filters, page);

  if (isError) return <p className='text-red-400'>Couldn’t load games.</p>;
  if (!data) return <p className='text-gray-400'>Loading games…</p>;

  const { games, results } = data;
  const total = results.win + results.loss + results.draw;
  if (!total) {
    return (
      <p className='text-gray-400'>
        {syncing ? 'Loading games…' : 'No games match these filters.'}
      </p>
    );
  }
  return (
    <div
      aria-busy={isPlaceholderData}
      className={cn('flex flex-col gap-6', isPlaceholderData && 'opacity-60')}
    >
      <Summary results={results} />
      <GamesTable games={games} />
      {total > PAGE_SIZE && (
        <Pager page={page} total={total} onChange={onPageChange} />
      )}
    </div>
  );
};

const ChessGamesPage = () => {
  const [filters, setFilters] = useState<GameFilters>({
    opponent: null,
    range: '7d',
    timeClass: 'all',
  });
  const [page, setPage] = useState(1);
  const sync = useSyncGames();

  const updateFilters = (changes: Partial<GameFilters>) => {
    setFilters({ ...filters, ...changes });
    setPage(1);
  };

  return (
    <main className='mx-auto flex min-h-dvh w-full max-w-5xl flex-col gap-6 px-4 py-8 font-sans'>
      <Head>
        <title>Chess games</title>
      </Head>
      <header className='flex flex-wrap items-center justify-between gap-4'>
        <h1 className='m-0 text-3xl font-semibold'>Chess games</h1>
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
      <div className='flex flex-col gap-3'>
        <OpponentPicker
          value={filters.opponent}
          onChange={(opponent) => updateFilters({ opponent })}
        />
        <FilterButtons
          label='Time range'
          options={RANGES}
          value={filters.range}
          onChange={(range) => updateFilters({ range })}
        />
        <FilterButtons
          label='Time control'
          options={TIME_CLASSES}
          value={filters.timeClass}
          onChange={(timeClass) => updateFilters({ timeClass })}
        />
      </div>
      <Games
        filters={filters}
        page={page}
        onPageChange={setPage}
        syncing={sync.isPending}
      />
    </main>
  );
};

export default ChessGamesPage;
