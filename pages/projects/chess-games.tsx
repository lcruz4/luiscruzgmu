import Head from 'next/head';
import { useState } from 'react';
import { FilterButtons } from '@/components/chess-games/FilterButtons';
import { GamesTable } from '@/components/chess-games/GamesTable';
import { OpponentPicker } from '@/components/chess-games/OpponentPicker';
import { Pager } from '@/components/chess-games/Pager';
import { RatingFilter } from '@/components/chess-games/RatingFilter';
import { Summary } from '@/components/chess-games/Summary';
import {
  type GameFilters,
  type RatingRange,
  useChessGames,
  useCurrentRatings,
  useSyncGames,
} from '@/components/chess-games/useChessGames';
import { useDebounced } from '@/hooks/useDebounced';
import { PAGE_SIZE, RANGES, TIME_CLASSES } from '@/lib/chess-games/filters';
import { cn } from '@/lib/utils';

const RATING_DEBOUNCE_MS = 300;

// null (no filter) when `within` is empty or there's no rating to compare with
const ratingRange = (
  rating: number | undefined,
  within: string,
): RatingRange | null =>
  rating === undefined || !within
    ? null
    : {
        min: Math.max(0, rating - Number(within)),
        max: rating + Number(within),
      };

const Games = ({
  filters,
  opponentRating,
  page,
  onPageChange,
  syncing,
}: {
  filters: GameFilters;
  opponentRating: RatingRange | null;
  page: number;
  onPageChange: (page: number) => void;
  syncing: boolean;
}) => {
  const { data, isError, isPlaceholderData } = useChessGames(
    filters,
    opponentRating,
    page,
  );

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
  const [ratingWithin, setRatingWithin] = useState('');
  const [page, setPage] = useState(1);
  const sync = useSyncGames();
  const { data: ratings } = useCurrentRatings();
  const debouncedWithin = useDebounced(ratingWithin, RATING_DEBOUNCE_MS);
  // undefined for 'all', which turns the rating filter off
  const myRating = ratings?.[filters.timeClass];

  const updateFilters = (changes: Partial<GameFilters>) => {
    setFilters((current) => ({ ...current, ...changes }));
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
          options={TIME_CLASSES.map((option) => ({
            ...option,
            detail: ratings?.[option.key],
          }))}
          value={filters.timeClass}
          onChange={(timeClass) => updateFilters({ timeClass })}
        />
        {myRating !== undefined && (
          <RatingFilter
            value={ratingWithin}
            onChange={(within) => {
              setRatingWithin(within);
              setPage(1);
            }}
            range={ratingRange(myRating, ratingWithin)}
          />
        )}
      </div>
      <Games
        filters={filters}
        opponentRating={ratingRange(myRating, debouncedWithin)}
        page={page}
        onPageChange={setPage}
        syncing={sync.isPending}
      />
    </main>
  );
};

export default ChessGamesPage;
