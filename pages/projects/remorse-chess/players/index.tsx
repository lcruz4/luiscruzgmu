import Link from 'next/link';
import { useEffect, useState } from 'react';
import { PlayerAvatar } from '@/components/remorse-chess/PlayerAvatar';
import { PlayerLink } from '@/components/remorse-chess/PlayerLink';
import {
  DefaultActions,
  RemorseLayout,
} from '@/components/remorse-chess/RemorseLayout';
import {
  useFollow,
  useFollowing,
  usePlayerSearch,
} from '@/components/remorse-chess/useGame';
import {
  buttonSm,
  ghostButton,
  goldButton,
} from '@/components/remorse-chess/buttons';
import { cn } from '@/lib/utils';
import { requireLogin } from '@/services/auth';
import type { PlayerMatch } from '@/types/remorse';

const h2 = 'mb-3 text-xl font-bold text-white';
const muted = 'text-[13.5px] text-[#a29e96]';

// Waits for typing to pause before searching
const useDebounced = (value: string, ms: number) => {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return debounced;
};

const relationOf = (following: boolean, followsYou: boolean) => {
  if (following && followsYou) return 'Friends · you can challenge each other';
  if (followsYou) return 'Follows you';
  if (following) return 'Waiting for them to follow back';
  return null;
};

// Following stays as tapped here; the list only reorders on the next search
const PlayerRow = ({ player }: { player: PlayerMatch }) => {
  const follow = useFollow(player.id);
  const [following, setFollowing] = useState(player.following);
  const relation = relationOf(following, player.followsYou);
  const toggle = () => {
    const next = !following;
    setFollowing(next);
    follow.mutate(next, { onError: () => setFollowing(!next) });
  };
  return (
    <li className='flex items-center gap-3 rounded-xl bg-[#262421] p-2.5 pr-3'>
      <PlayerAvatar icon={player.icon} className='size-10' />
      <div className='min-w-0 flex-1'>
        <PlayerLink
          id={player.id}
          className='block truncate font-semibold text-white'
        >
          {player.name}
        </PlayerLink>
        {relation && <p className={cn(muted, 'truncate')}>{relation}</p>}
        {follow.isError && (
          <p className='text-xs text-red-300'>{follow.error.message}</p>
        )}
      </div>
      <button
        type='button'
        className={cn(
          following ? ghostButton : goldButton,
          buttonSm,
          'flex-none',
        )}
        disabled={follow.isPending}
        onClick={toggle}
      >
        {following
          ? '✓ Following'
          : player.followsYou
          ? '+ Follow back'
          : '+ Follow'}
      </button>
    </li>
  );
};

const FindPlayersPage = () => {
  const [query, setQuery] = useState('');
  const term = useDebounced(query.trim(), 250);
  const search = usePlayerSearch(term);
  const following = useFollowing();
  const players = search.data ?? [];

  return (
    <RemorseLayout
      title='Find players · Remorse Chess'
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
            Find players
          </h1>
          <p className={cn(muted, 'mt-1')}>
            Follow someone. Once they follow you back, you can challenge each
            other.
          </p>
        </section>
        <div className='relative'>
          <svg
            viewBox='0 0 24 24'
            className='pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-[#6b665e]'
            fill='none'
            stroke='currentColor'
            strokeWidth='2.5'
            strokeLinecap='round'
            aria-hidden='true'
          >
            <circle cx='10.5' cy='10.5' r='6.5' />
            <path d='M15.5 15.5 20 20' />
          </svg>
          <input
            type='search'
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder='Search by name'
            aria-label='Search players by name'
            maxLength={40}
            className='w-full rounded-xl border border-[#514d47] bg-[#1d1b18] py-3 pr-3 pl-10 text-[16px] text-white outline-none placeholder:text-[#6b665e] focus:border-[#c98a1c]'
          />
        </div>
        <section>
          <h2 className={h2}>{term ? 'Players' : 'People you might know'}</h2>
          {!term && (
            <p className={cn(muted, '-mt-2 mb-3')}>
              People you’ve played or who follow you, that you don’t follow yet.
            </p>
          )}
          {search.isError && (
            <p className='text-sm text-red-300'>{search.error.message}</p>
          )}
          {search.isPending && (
            <div className='flex flex-col gap-2'>
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className='h-[60px] animate-pulse rounded-xl bg-[#262421]'
                />
              ))}
            </div>
          )}
          {search.isSuccess && players.length > 0 && (
            <ul
              className={cn(
                'flex flex-col gap-2 transition-opacity',
                search.isPlaceholderData && 'opacity-60',
              )}
            >
              {players.map((player) => (
                <PlayerRow key={player.id} player={player} />
              ))}
            </ul>
          )}
          {search.isSuccess && !players.length && (
            <p className='rounded-xl border border-dashed border-[#3a3733] px-4 py-6 text-center text-[#a29e96]'>
              {term
                ? `No one named “${term}”.`
                : 'No suggestions yet. Search for someone by name, or play a random game and follow your opponent.'}
            </p>
          )}
        </section>
        {!term && (
          <section>
            <h2 className={h2}>
              Following
              {following.data && (
                <span className='ml-2 text-base font-normal text-[#a29e96] tabular-nums'>
                  {following.data.length}
                </span>
              )}
            </h2>
            {following.isError && (
              <p className='text-sm text-red-300'>{following.error.message}</p>
            )}
            {following.isPending && (
              <div className='h-[60px] animate-pulse rounded-xl bg-[#262421]' />
            )}
            {following.data && following.data.length > 0 && (
              <ul className='flex flex-col gap-2'>
                {following.data.map((player) => (
                  <PlayerRow key={player.id} player={player} />
                ))}
              </ul>
            )}
            {following.data?.length === 0 && (
              <p className={muted}>You’re not following anyone yet.</p>
            )}
          </section>
        )}
      </div>
    </RemorseLayout>
  );
};

export const getServerSideProps = requireLogin('remorse-chess');

export default FindPlayersPage;
