import Link from 'next/link';
import { useState } from 'react';
import { PlayerAvatar } from '@/components/remorse-chess/PlayerAvatar';
import { PlayerLink } from '@/components/remorse-chess/PlayerLink';
import {
  DefaultActions,
  RemorseLayout,
} from '@/components/remorse-chess/RemorseLayout';
import { CategoryIcon } from '@/components/remorse-chess/TimeControls';
import { useLeaderboard } from '@/components/remorse-chess/useGame';
import {
  CATEGORY_NAMES,
  TIME_CATEGORIES,
  type TimeCategory,
} from '@/lib/remorse/timeControls';
import { cn } from '@/lib/utils';
import { requireLogin } from '@/services/auth';
import type { Leaderboard, LeaderboardEntry } from '@/types/remorse';

const muted = 'text-[13.5px] text-[#a29e96]';

const MEDALS = ['text-[#ffd27a]', 'text-[#d6d3cc]', 'text-[#d59a63]'];

// The category with the most rated players
const busiest = (board: Leaderboard) =>
  TIME_CATEGORIES.reduce((best, category) =>
    board[category].length > board[best].length ? category : best,
  );

const EntryRow = ({ entry }: { entry: LeaderboardEntry }) => (
  <li
    className={cn(
      'flex items-center gap-3 rounded-xl bg-[#262421] p-2.5 pr-4',
      entry.you && 'ring-1 ring-[#c98a1c]',
    )}
  >
    <span
      className={cn(
        'w-7 flex-none text-center font-bold tabular-nums',
        MEDALS[entry.rank - 1] ?? 'text-[#a29e96]',
      )}
    >
      {entry.rank}
    </span>
    <PlayerAvatar icon={entry.icon} className='size-10' />
    <div className='min-w-0 flex-1'>
      <PlayerLink
        id={entry.id}
        className='block truncate font-semibold text-white'
      >
        {entry.name}
        {entry.you && (
          <span className='ml-1.5 font-normal text-[#a29e96]'>(you)</span>
        )}
      </PlayerLink>
      <p className={cn(muted, 'truncate tabular-nums')}>
        {entry.wins}W · {entry.losses}L · {entry.draws}D
      </p>
    </div>
    <span className='text-lg font-bold text-[#ffd27a] tabular-nums'>
      {entry.rating}
    </span>
  </li>
);

const LeaderboardPage = () => {
  const board = useLeaderboard();
  const [picked, setPicked] = useState<TimeCategory | null>(null);
  const category = picked ?? (board.data ? busiest(board.data) : 'daily');
  const entries = board.data?.[category] ?? [];

  return (
    <RemorseLayout
      title='Leaderboard · Remorse Chess'
      actions={<DefaultActions />}
    >
      <div className='mx-auto flex max-w-[760px] flex-col gap-6 pt-3 text-[15px] leading-relaxed'>
        <Link
          href='/projects/remorse-chess'
          className='-mb-3 self-start text-sm text-[#a29e96] hover:text-white'
        >
          ← Your games
        </Link>
        <section>
          <h1 className='text-[clamp(26px,4.5vw,34px)] leading-tight font-bold tracking-tight text-white'>
            Leaderboard
          </h1>
          <p className={cn(muted, 'mt-1')}>
            Top rated players in each time control. Play a rated game to get on
            the board.
          </p>
        </section>
        <div
          role='tablist'
          className='grid grid-cols-4 gap-1 rounded-xl bg-[#262421] p-1'
        >
          {TIME_CATEGORIES.map((tab) => (
            <button
              key={tab}
              type='button'
              role='tab'
              aria-selected={tab === category}
              onClick={() => setPicked(tab)}
              className={cn(
                'flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-2 text-sm text-[#a29e96] hover:text-white',
                tab === category && 'bg-[#3a3733] font-semibold text-white',
              )}
            >
              <CategoryIcon category={tab} className='block size-4' />
              {CATEGORY_NAMES[tab]}
            </button>
          ))}
        </div>
        {board.isError && (
          <p className='text-sm text-red-300'>{board.error.message}</p>
        )}
        {board.isPending && (
          <div className='flex flex-col gap-2'>
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className='h-[60px] animate-pulse rounded-xl bg-[#262421]'
              />
            ))}
          </div>
        )}
        {board.isSuccess &&
          (entries.length ? (
            <ol className='flex flex-col gap-2'>
              {entries.map((entry) => (
                <EntryRow key={entry.id} entry={entry} />
              ))}
            </ol>
          ) : (
            <p className='rounded-xl border border-dashed border-[#3a3733] px-4 py-6 text-center text-[#a29e96]'>
              No rated {CATEGORY_NAMES[category].toLowerCase()} games yet.
            </p>
          ))}
      </div>
    </RemorseLayout>
  );
};

export const getServerSideProps = requireLogin('remorse-chess');

export default LeaderboardPage;
