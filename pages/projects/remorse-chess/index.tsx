import Link from 'next/link';
import { useRouter } from 'next/router';
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { BalancedTag, Toggle } from '@/components/remorse-chess/Balance';
import { Marker } from '@/components/remorse-chess/Marker';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  BoardIcon,
  DieIcon,
  LetterIcon,
  ScalesIcon,
  SwordsIcon,
} from '@/components/remorse-chess/ModeIcons';
import {
  PlayerLink,
  stretchedLink,
} from '@/components/remorse-chess/PlayerLink';
import { MiniBoard } from '@/components/remorse-chess/MiniBoard';
import { Hint } from '@/components/remorse-chess/Hint';
import { PlayerAvatar } from '@/components/remorse-chess/PlayerAvatar';
import { RecordCard } from '@/components/remorse-chess/RecordCard';
import { Rating } from '@/components/remorse-chess/Rating';
import {
  DefaultActions,
  RemorseLayout,
} from '@/components/remorse-chess/RemorseLayout';
import { UsernamePrompt } from '@/components/remorse-chess/UsernamePrompt';
import {
  TimeControlChips,
  TimeControlTag,
  useTimeControlSetting,
} from '@/components/remorse-chess/TimeControls';
import {
  useAcceptChallenge,
  useArchive,
  useCancelGame,
  inlineError,
  useCreateGame,
  useFinishedGames,
  useMutuals,
  useNewFollowers,
  useOnlineCount,
  useAnswerFollower,
  useGames,
  useProfile,
  useStats,
} from '@/components/remorse-chess/useGame';
import { useYourMoveAlerts } from '@/components/remorse-chess/useYourMoveAlerts';
import { colorName, resultText } from '@/lib/remorse/describe';
import {
  FIND_PLAYERS_PATH,
  gamePath,
  inviteUrl,
  shareOrCopyLink,
  TUTORIAL_PATH,
} from '@/lib/remorse/paths';
import { cn } from '@/lib/utils';
import {
  buttonMd,
  ghostButton,
  goldButton,
} from '@/components/remorse-chess/buttons';
import { requireLogin } from '@/services/auth';
import type { PlayerIcon } from '@/lib/remorse/icons';
import type { Color, GameSummary, PlayerRef } from '@/types/remorse';

const primary = cn(goldButton, buttonMd);
const ghost = cn(ghostButton, buttonMd);
const small =
  'cursor-pointer rounded-lg border border-[#514d47] bg-[#302d29] px-2.5 py-1 text-xs font-semibold text-[#e8e4dc] hover:bg-[#3a3733] disabled:cursor-default disabled:opacity-50';
const h2 = 'mb-3 text-xl font-bold text-white';
const muted = 'text-[13.5px] text-[#a29e96]';

type Status = { label: string; tone: 'gold' | 'plain' | 'dim' };

// A challenged player's seat is the open one
const seatOf = (game: GameSummary, email: string): Color => {
  if (game.whiteEmail === email) return 'w';
  if (game.blackEmail === email) return 'b';
  return game.whiteEmail ? 'b' : 'w';
};

// The other side: who you play, or who challenged you
const opponent = (
  game: GameSummary,
  email: string,
): {
  id: number | null;
  name: string;
  icon: PlayerIcon | null;
  rating: number | null;
} | null => {
  if (game.challenge && !game.challenge.you) {
    const { playerId, name, icon, rating } = game.challenge;
    return { id: playerId, name, icon, rating };
  }
  const white = seatOf(game, email) === 'b';
  const name = white ? game.whiteName : game.blackName;
  if (!name) return null;
  return {
    id: white ? game.whiteId : game.blackId,
    name,
    icon: white ? game.whiteIcon : game.blackIcon,
    rating: white ? game.whiteRating : game.blackRating,
  };
};

const opponentOf = (game: GameSummary, email: string) => {
  if (game.mode === 'local') return 'Pass and play';
  const other = opponent(game, email);
  if (game.challenge?.you) return `${other?.name} challenged you`;
  if (game.challenge) return `Challenged ${other?.name}`;
  if (other) return `vs ${other.name}`;
  return game.matchmaking
    ? 'Finding a random opponent'
    : 'Waiting for a friend';
};

const OpponentLabel = ({
  game,
  email,
}: {
  game: GameSummary;
  email: string;
}) => {
  const other = opponent(game, email);
  if (game.mode === 'local' || !other) return <>{opponentOf(game, email)}</>;
  const name = (
    <>
      <PlayerAvatar icon={other.icon} className='size-6' />
      <PlayerLink id={other.id} className='truncate'>
        {other.name}
      </PlayerLink>
      <Rating rating={other.rating} />
    </>
  );
  return (
    <>
      {game.challenge?.you ? (
        <>
          {name}
          <span className='flex-none font-normal'>challenged you</span>
        </>
      ) : (
        <>
          <span className='flex-none font-normal text-[#a29e96]'>
            {game.challenge ? 'Challenged' : 'vs'}
          </span>
          {name}
        </>
      )}
    </>
  );
};

const inviteOpen = (game: GameSummary) =>
  game.mode === 'online' && (!game.whiteEmail || !game.blackEmail);

// Gold is kept for online games waiting on you
const statusOf = (game: GameSummary, email: string): Status => {
  if (game.mode === 'local') {
    return game.winner
      ? { label: resultText(game.winner), tone: 'dim' }
      : { label: `${colorName(game.turn)} to move`, tone: 'plain' };
  }
  const seat = seatOf(game, email);
  if (game.winner) {
    if (game.winner === 'draw') return { label: 'Draw', tone: 'dim' };
    return {
      label: game.winner === seat ? 'You won' : 'You lost',
      tone: 'dim',
    };
  }
  if (game.challenge?.you) return { label: 'Your call', tone: 'gold' };
  if (inviteOpen(game)) {
    return {
      label: game.matchmaking
        ? 'Looking'
        : game.challenge
        ? 'Challenge sent'
        : 'Invite pending',
      tone: 'plain',
    };
  }
  return game.yourMove
    ? { label: 'Your move', tone: 'gold' }
    : { label: 'Their move', tone: 'plain' };
};

const ago = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['day', 86_400],
  ['hour', 3_600],
  ['minute', 60],
];
const timeAgo = (iso: string) => {
  const seconds = (Date.parse(iso) - Date.now()) / 1000;
  for (const [unit, size] of UNITS) {
    if (Math.abs(seconds) >= size) {
      return ago.format(Math.round(seconds / size), unit);
    }
  }
  return 'just now';
};

const Chip = ({ label, tone }: Status) => (
  <span
    className={cn(
      'flex-none rounded-full border px-2.5 py-0.5 text-xs font-semibold',
      tone === 'gold' && 'border-[#c98a1c]/45 bg-[#c98a1c]/15 text-[#ffd27a]',
      tone === 'plain' && 'border-[#514d47] bg-[#302d29] text-[#e8e4dc]',
      tone === 'dim' && 'border-[#3a3733] text-[#a29e96]',
    )}
  >
    {label}
  </span>
);

const ShareInvite = ({ id, token }: { id: number; token: string }) => {
  const [copied, setCopied] = useState(false);
  const profile = useProfile();
  const share = async () => {
    const url = inviteUrl(id, token, profile.data?.id ?? null);
    if (!(await shareOrCopyLink(url))) return;
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button type='button' className={small} onClick={share}>
      {copied ? 'Link copied' : 'Share invite link'}
    </button>
  );
};

const AnswerChallenge = ({ id }: { id: number }) => {
  const router = useRouter();
  const accept = useAcceptChallenge();
  const decline = useCancelGame();
  const error = inlineError(accept.error ?? decline.error);
  return (
    <>
      {error && (
        <span className='self-center text-xs text-red-300'>{error}</span>
      )}
      <button
        type='button'
        className={cn(
          small,
          'border-[#c98a1c]/60 bg-[#c98a1c]/20 text-[#ffd27a] hover:bg-[#c98a1c]/30',
        )}
        disabled={accept.isPending || decline.isPending}
        onClick={() =>
          accept.mutate(id, { onSuccess: () => router.push(gamePath(id)) })
        }
      >
        Accept
      </button>
      <button
        type='button'
        className={small}
        disabled={accept.isPending || decline.isPending}
        onClick={() => decline.mutate(id)}
      >
        Decline
      </button>
    </>
  );
};

const CancelInvite = ({ id, label }: { id: number; label: string }) => {
  const cancel = useCancelGame();
  const [confirming, setConfirming] = useState(false);
  if (!confirming) {
    return (
      <button
        type='button'
        className={small}
        onClick={() => setConfirming(true)}
      >
        {label}
      </button>
    );
  }
  return (
    <>
      {cancel.isError && (
        <span className='self-center text-xs text-red-300'>
          {cancel.error.message}
        </span>
      )}
      <button
        type='button'
        className={cn(
          small,
          'border-red-400/50 text-red-200 hover:bg-red-950/60',
        )}
        disabled={cancel.isPending}
        onClick={() => cancel.mutate(id)}
      >
        Yes, cancel
      </button>
      <button
        type='button'
        className={small}
        onClick={() => setConfirming(false)}
      >
        Keep
      </button>
    </>
  );
};

const GameRow = ({
  game,
  email,
  onRematch,
  rematchBusy,
}: {
  game: GameSummary;
  email: string;
  onRematch: (id: number, balanced?: boolean) => void;
  rematchBusy: boolean;
}) => {
  const archive = useArchive();
  const status = statusOf(game, email);
  const seat = seatOf(game, email);
  const waiting = inviteOpen(game);
  const flipped = game.mode === 'online' && seat === 'b';
  const detail = [
    game.mode === 'online' &&
      `${game.challenge?.you ? 'You’d play' : 'You play'} ${colorName(
        seat,
      ).toLowerCase()}`,
    timeAgo(game.updatedAt),
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <div
      className={cn(
        'relative flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl bg-[#262421] p-2.5 pr-3 transition-colors hover:bg-[#2c2a26]',
        status.tone === 'gold' && 'ring-1 ring-[#c98a1c]/45',
        game.archived && 'opacity-70',
      )}
    >
      <div className='flex min-w-0 flex-[1_1_320px] items-center gap-3'>
        <MiniBoard pieces={game.pieces} flipped={flipped} />
        <div className='min-w-0 flex-1'>
          <strong className='flex min-w-0 items-center gap-1.5 font-semibold text-white'>
            <OpponentLabel game={game} email={email} />
          </strong>
          <div className='flex min-w-0 items-center gap-2'>
            <TimeControlTag id={game.timeControl} />
            {game.balanced && <BalancedTag />}
            <Link
              href={gamePath(game.id)}
              className={cn(muted, 'block truncate', stretchedLink)}
            >
              {detail}
            </Link>
          </div>
        </div>
        {!waiting && <Chip {...status} />}
      </div>
      {(waiting || game.winner) && (
        <div className='relative z-10 ml-auto flex gap-2'>
          {game.challenge?.you && <AnswerChallenge id={game.id} />}
          {waiting && !game.challenge?.you && (
            <>
              {game.inviteToken && (
                <ShareInvite id={game.id} token={game.inviteToken} />
              )}
              <CancelInvite
                id={game.id}
                label={
                  game.matchmaking
                    ? 'Stop looking'
                    : game.challenge
                    ? 'Withdraw'
                    : 'Cancel game'
                }
              />
            </>
          )}
          {game.winner &&
            (game.rematchId ? (
              <Link href={gamePath(game.rematchId)} className={small}>
                Go to rematch
              </Link>
            ) : (
              <>
                <button
                  type='button'
                  className={small}
                  disabled={rematchBusy}
                  onClick={() => onRematch(game.id)}
                >
                  Rematch
                </button>
                <button
                  type='button'
                  className={cn(small, 'inline-flex items-center gap-1')}
                  disabled={rematchBusy}
                  title={
                    game.balanced
                      ? 'Rematch with a normal die'
                      : 'Rematch as a balanced, unrated game'
                  }
                  onClick={() => onRematch(game.id, !game.balanced)}
                >
                  {game.balanced ? (
                    'Standard'
                  ) : (
                    <>
                      <ScalesIcon className='-my-1 block size-5' />
                      Balanced
                    </>
                  )}
                </button>
              </>
            ))}
          {game.winner && (
            <button
              type='button'
              className={small}
              disabled={archive.isPending}
              onClick={() =>
                archive.mutate({ id: game.id, archived: !game.archived })
              }
            >
              {game.archived ? 'Restore' : 'Archive'}
            </button>
          )}
        </div>
      )}
    </div>
  );
};

// One cell of the new-game card: icon, title and actions; what the mode does
// shows on hover. A balance switch sits in the corner for the modes that can
// be balanced.
const ModeCard = ({
  icon,
  title,
  text,
  balance,
  children,
}: {
  icon: ReactNode;
  title: string;
  text: string;
  balance?: { checked: boolean; onChange: (checked: boolean) => void };
  children: ReactNode;
}) => (
  <div className='flex items-start gap-3 py-3.5'>
    <Hint text={text} className='flex-none cursor-help'>
      {icon}
    </Hint>
    <div className='flex min-w-0 flex-1 flex-col gap-2.5'>
      <div className='flex items-center gap-2'>
        <Hint text={text} className='min-w-0 flex-1 cursor-help'>
          <h3 className='font-semibold text-white'>{title}</h3>
        </Hint>
        {balance && (
          <div className='flex flex-none items-center gap-1.5 text-xs font-semibold text-[#a29e96]'>
            <Hint
              text='Balanced games are unrated: you set each side’s trauma odds before the first move.'
              align='right'
              className='flex cursor-help items-center gap-1.5'
            >
              <ScalesIcon className='block size-5' />
              <span className='max-[400px]:sr-only'>Balanced</span>
            </Hint>
            <Toggle
              checked={balance.checked}
              onChange={balance.onChange}
              label={`Balance the dice: ${title}`}
            />
          </div>
        )}
      </div>
      <div className='flex'>{children}</div>
    </div>
  </div>
);

// A short rule with a diamond between modes. On wider screens the card is a
// 2×2 grid: a row of two of these, and a vertical one between each pair.
const Diamond = () => <span className='size-1.5 rotate-45 bg-[#8a6d3e]' />;

const ModeDivider = ({ className }: { className?: string }) => (
  <div
    aria-hidden='true'
    className={cn(
      'flex items-center gap-2 before:h-px before:flex-1 before:bg-[#3a3733] after:h-px after:flex-1 after:bg-[#3a3733]',
      className,
    )}
  >
    <Diamond />
  </div>
);

const ColumnDivider = () => (
  <div
    aria-hidden='true'
    className='my-3.5 hidden flex-col items-center gap-2 before:w-px before:flex-1 before:bg-[#3a3733] after:w-px after:flex-1 after:bg-[#3a3733] sm:flex'
  >
    <Diamond />
  </div>
);

// How many players show in the card before the search takes over
const SHOWN_PLAYERS = 4;

const PlayerChip = ({
  player,
  busy,
  onPick,
}: {
  player: PlayerRef;
  busy: boolean;
  onPick: (playerId: number) => void;
}) => (
  <button
    type='button'
    disabled={busy}
    onClick={() => onPick(player.id)}
    title={`Challenge ${player.name}`}
    className='flex w-14 cursor-pointer flex-col items-center gap-1 rounded-lg py-1 text-xs text-[#e8e4dc] hover:bg-[#302d29] disabled:cursor-default disabled:opacity-50'
  >
    <PlayerAvatar icon={player.icon} className='size-10' />
    <span className='w-full truncate text-center'>{player.name}</span>
  </button>
);

// Search across everyone you can challenge
const ChallengeSearch = ({
  players,
  busy,
  onPick,
}: {
  players: PlayerRef[];
  busy: boolean;
  onPick: (playerId: number) => void;
}) => {
  const [query, setQuery] = useState('');
  const matches = players.filter((player) =>
    player.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <Dialog onOpenChange={(open) => !open && setQuery('')}>
      <DialogTrigger asChild>
        <button
          type='button'
          title='Search players'
          aria-label='Search players'
          className='flex w-14 cursor-pointer flex-col items-center gap-1 rounded-lg py-1 text-xs text-[#a29e96] hover:bg-[#302d29] hover:text-white'
        >
          <span className='grid size-10 place-items-center rounded-full border-2 border-dashed border-[#514d47]'>
            <svg
              viewBox='0 0 24 24'
              className='size-5'
              fill='none'
              stroke='currentColor'
              strokeWidth='2.5'
              strokeLinecap='round'
              aria-hidden='true'
            >
              <circle cx='10.5' cy='10.5' r='6.5' />
              <path d='M15.5 15.5 20 20' />
            </svg>
          </span>
          Search
        </button>
      </DialogTrigger>
      <DialogContent className='max-w-[calc(100%-32px)] gap-3 rounded-2xl border-[#3a3733] bg-[#262421] p-5 font-sans text-[#e8e6e1] sm:max-w-sm sm:rounded-2xl [&>button]:text-[#a29e96]'>
        <DialogTitle className='text-lg font-bold text-white'>
          Challenge a friend
        </DialogTitle>
        <DialogDescription className='text-[13px] text-[#a29e96]'>
          Players who follow you and you follow back.
        </DialogDescription>
        <input
          type='search'
          autoFocus
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder='Search by name'
          className='rounded-lg border border-[#514d47] bg-[#1d1b18] px-3 py-2 text-[15px] text-white outline-none placeholder:text-[#6b665e] focus:border-[#c98a1c]'
        />
        <ul className='flex max-h-[50dvh] flex-col overflow-y-auto'>
          {matches.map((player) => (
            <li key={player.id}>
              <button
                type='button'
                disabled={busy}
                onClick={() => onPick(player.id)}
                className='flex w-full cursor-pointer items-center gap-3 rounded-lg px-2 py-2 text-left font-semibold text-[#e8e4dc] hover:bg-[#302d29] disabled:cursor-default disabled:opacity-50'
              >
                <PlayerAvatar icon={player.icon} className='size-8' />
                <span className='truncate'>{player.name}</span>
              </button>
            </li>
          ))}
          {!matches.length && (
            <li className='px-2 py-2 text-sm text-[#a29e96]'>
              No one by that name.
            </li>
          )}
        </ul>
        <Link
          href={FIND_PLAYERS_PATH}
          className='text-sm font-semibold text-[#ffd27a] hover:underline'
        >
          Find someone new to follow →
        </Link>
      </DialogContent>
    </Dialog>
  );
};

// The card's players: a few to tap, then a search for the rest
const ChallengePicker = ({
  onPick,
  busy,
}: {
  onPick: (playerId: number) => void;
  busy: boolean;
}) => {
  const mutuals = useMutuals();
  if (mutuals.isPending) {
    return (
      <div className='h-[62px] w-full animate-pulse rounded-lg bg-[#302d29]' />
    );
  }
  if (mutuals.isError) {
    return <p className='text-sm text-red-300'>{mutuals.error.message}</p>;
  }
  if (!mutuals.data.length) {
    return (
      <p className='text-[13px] text-[#a29e96]'>
        No one yet.{' '}
        <Link
          href={FIND_PLAYERS_PATH}
          className='font-semibold text-[#ffd27a] hover:underline'
        >
          Find players
        </Link>{' '}
        to follow. Once they follow you back, they show up here.
      </p>
    );
  }
  return (
    <div className='-mx-1 flex gap-1'>
      {mutuals.data.slice(0, SHOWN_PLAYERS).map((player) => (
        <PlayerChip
          key={player.id}
          player={player}
          busy={busy}
          onPick={onPick}
        />
      ))}
      <ChallengeSearch players={mutuals.data} busy={busy} onPick={onPick} />
    </div>
  );
};

// People who followed you since you last looked: follow back or dismiss
const NewFollowers = () => {
  const followers = useNewFollowers();
  const answer = useAnswerFollower();
  if (!followers.data?.length) return null;
  return (
    <section>
      <h2 className={h2}>New followers</h2>
      <div className='flex flex-col gap-2'>
        {followers.data.map((follower) => (
          <div
            key={follower.id}
            className='flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl bg-[#262421] p-2.5 pr-3'
          >
            <PlayerAvatar icon={follower.icon} className='size-10' />
            <span className='min-w-0 flex-[1_1_180px] text-[#e8e4dc]'>
              <PlayerLink id={follower.id} className='font-semibold text-white'>
                {follower.name}
              </PlayerLink>{' '}
              {follower.followingBack
                ? 'followed you back. You can challenge each other now.'
                : 'followed you.'}
            </span>
            <div className='ml-auto flex gap-2'>
              {!follower.followingBack && (
                <button
                  type='button'
                  className={cn(
                    small,
                    'border-[#c98a1c]/60 bg-[#c98a1c]/20 text-[#ffd27a] hover:bg-[#c98a1c]/30',
                  )}
                  disabled={answer.isPending}
                  onClick={() =>
                    answer.mutate({ id: follower.id, followBack: true })
                  }
                >
                  Follow back
                </button>
              )}
              <button
                type='button'
                className={small}
                disabled={answer.isPending}
                onClick={() =>
                  answer.mutate({ id: follower.id, followBack: false })
                }
              >
                {follower.followingBack ? 'OK' : 'Dismiss'}
              </button>
            </div>
          </div>
        ))}
      </div>
      {answer.isError && (
        <p className='mt-2 text-sm text-red-300'>{answer.error.message}</p>
      )}
    </section>
  );
};

// Under a paged list: loads its next page while there is one
const LoadMore = ({
  query,
}: {
  query: ReturnType<typeof useFinishedGames>;
}) => {
  if (!query.hasNextPage) return null;
  const pages = query.data?.pages ?? [];
  const shown = pages.reduce((sum, page) => sum + page.games.length, 0);
  const left = (pages[0]?.total ?? 0) - shown;
  return (
    <div className='mt-3 flex flex-col items-center gap-1'>
      <button
        type='button'
        className={small}
        disabled={query.isFetchingNextPage}
        onClick={() => query.fetchNextPage()}
      >
        {query.isFetchingNextPage
          ? 'Loading…'
          : `Show more${left > 0 ? ` (${left} left)` : ''}`}
      </button>
      {query.isFetchNextPageError && (
        <p className='text-xs text-red-300'>{query.error?.message}</p>
      )}
    </div>
  );
};

// Hidden until counted, and when the server can't count
const OnlineCount = () => {
  const online = useOnlineCount();
  const count = online.data?.count;
  if (!count) return null;
  return (
    <span className='flex items-center gap-1.5 text-sm font-normal text-[#a29e96] tabular-nums'>
      <span className='size-2 rounded-full bg-[#5cb85c] shadow-[0_0_6px_#5cb85c]' />
      {count} online
    </span>
  );
};

type BalanceMode = 'challenge' | 'online' | 'local';

// Each card's balance switch, remembered on this device. Before the switches
// split, one key held them all; it still seeds any card not yet set.
const balancedKey = (mode: BalanceMode) => `remorse-chess:balanced:${mode}`;

const useBalancedSettings = () => {
  const [balanced, setBalanced] = useState<Record<BalanceMode, boolean>>({
    challenge: false,
    online: false,
    local: false,
  });
  useEffect(() => {
    try {
      const shared = localStorage.getItem('remorse-chess:balanced');
      const read = (mode: BalanceMode) =>
        (localStorage.getItem(balancedKey(mode)) ?? shared) === 'true';
      setBalanced({
        challenge: read('challenge'),
        online: read('online'),
        local: read('local'),
      });
    } catch {
      // storage blocked: the switches start off
    }
  }, []);
  const set = (mode: BalanceMode) => (value: boolean) => {
    setBalanced((prev) => ({ ...prev, [mode]: value }));
    try {
      localStorage.setItem(balancedKey(mode), String(value));
    } catch {
      // storage blocked: remembered for this visit only
    }
  };
  const toggle = (mode: BalanceMode) => ({
    checked: balanced[mode],
    onChange: set(mode),
  });
  return { balanced, toggle };
};

const LobbyPage = ({ email }: { email: string }) => {
  const router = useRouter();
  const games = useGames();
  const stats = useStats();
  const profile = useProfile();
  const create = useCreateGame();
  const finished = useFinishedGames(false);
  const archived = useFinishedGames(true);
  const [showArchived, setShowArchived] = useState(false);
  const { balanced, toggle } = useBalancedSettings();
  const [timeControl, setTimeControl] = useTimeControlSetting();

  const open = ({ id }: { id: number }) => router.push(gamePath(id));
  const challenge = (playerId: number) =>
    create.mutate(
      { challenge: playerId, balanced: balanced.challenge, timeControl },
      { onSuccess: open },
    );
  const start = (mode: 'online' | 'local' | 'random') =>
    create.mutate(
      {
        mode,
        balanced: mode !== 'random' && balanced[mode],
        timeControl,
      },
      { onSuccess: open },
    );
  const rematch = (id: number, rematchBalanced?: boolean) =>
    create.mutate(
      { rematchOf: id, balanced: rematchBalanced },
      { onSuccess: open },
    );

  const list = useMemo(() => games.data ?? [], [games.data]);
  // Games waiting on you float to the top; games still missing a player
  // (invites, challenges, random searches) wait in their own section
  const active = list
    .filter((game) => !inviteOpen(game))
    .sort((a, b) => Number(b.yourMove) - Number(a.yourMove));
  const waiting = list
    .filter(inviteOpen)
    .sort(
      (a, b) =>
        Number(Boolean(b.challenge?.you)) - Number(Boolean(a.challenge?.you)),
    );
  const finishedGames = finished.data?.pages.flatMap((page) => page.games);
  const archivedGames = archived.data?.pages.flatMap((page) => page.games);
  const archivedTotal = archived.data?.pages[0]?.total ?? 0;

  // A game that leaves the open list has ended (or was canceled): refresh
  // the finished list so it shows up there
  const { refetch: refetchFinished } = finished;
  const openIds = useRef<Set<number> | null>(null);
  useEffect(() => {
    if (!games.data) return;
    const now = new Set(games.data.map((game) => game.id));
    const before = openIds.current;
    openIds.current = now;
    if (before && [...before].some((id) => !now.has(id))) refetchFinished();
  }, [games.data, refetchFinished]);

  const alerts = useMemo(
    () =>
      games.data
        ?.filter((game) => game.yourMove || game.challenge?.you)
        .map((game) => ({
          id: game.id,
          text: game.yourMove
            ? `Your move ${opponentOf(game, email)}`
            : opponentOf(game, email),
        })),
    [games.data, email],
  );
  const challenged = waiting.filter((game) => game.challenge?.you).length;
  const notify = useYourMoveAlerts(alerts);
  const yourMove = list.filter((game) => game.yourMove).length;

  const row = (game: GameSummary) => (
    <GameRow
      key={game.id}
      game={game}
      email={email}
      onRematch={rematch}
      rematchBusy={create.isPending}
    />
  );

  return (
    <RemorseLayout actions={<DefaultActions />}>
      <UsernamePrompt />
      <div className='mx-auto flex max-w-[760px] flex-col gap-9 pt-3 text-[15px] leading-relaxed'>
        <section>
          <div className='mb-6 flex flex-wrap items-center gap-x-3 gap-y-2'>
            {profile.data && (
              <PlayerAvatar
                icon={profile.data.icon}
                className='size-12 border-[3px]'
              />
            )}
            <h1 className='text-[clamp(26px,4.5vw,34px)] leading-tight font-bold tracking-tight text-white'>
              {profile.data?.username ?? (
                <span className='inline-block h-8 w-40 animate-pulse rounded-md bg-[#262421] align-middle' />
              )}
            </h1>
            <Link
              href='/projects/remorse-chess/profile'
              className='text-sm text-[#a29e96] hover:text-white'
              aria-label='Edit your username'
            >
              ✎ Edit
            </Link>
          </div>
          <h2 className={cn(h2, 'flex items-center justify-between gap-3')}>
            New game
            <OnlineCount />
          </h2>
          <TimeControlChips
            value={timeControl}
            onChange={setTimeControl}
            ratings={profile.data?.ratings}
          />
          {notify.permission === 'default' && (
            <button
              type='button'
              className='mb-4 cursor-pointer text-[15px] font-semibold text-[#ffd27a]'
              onClick={notify.enable}
            >
              Notify me when it&apos;s my move →
            </button>
          )}
          <div className='grid rounded-xl bg-[#262421] px-3.5 sm:grid-cols-[1fr_auto_1fr] sm:gap-x-5'>
            <ModeCard
              icon={<DieIcon />}
              title='Play someone random'
              text='Get paired with the next player looking for the same time control.'
            >
              <button
                type='button'
                className={primary}
                disabled={create.isPending}
                onClick={() => start('random')}
              >
                Find an opponent
              </button>
            </ModeCard>
            <ModeDivider className='sm:hidden' />
            <ColumnDivider />
            <ModeCard
              icon={<SwordsIcon />}
              title='Challenge a friend'
              text='Anyone you follow who follows you back. The game starts when they accept.'
              balance={toggle('challenge')}
            >
              <ChallengePicker onPick={challenge} busy={create.isPending} />
            </ModeCard>
            <ModeDivider />
            <div className='hidden sm:block' />
            <ModeDivider className='hidden sm:flex' />
            <ModeCard
              icon={<LetterIcon />}
              title='Invite by link'
              text='Get an invite link to send. They join from any device.'
              balance={toggle('online')}
            >
              <button
                type='button'
                className={ghost}
                disabled={create.isPending}
                onClick={() => start('online')}
              >
                Start online game
              </button>
            </ModeCard>
            <ModeDivider className='sm:hidden' />
            <ColumnDivider />
            <ModeCard
              icon={<BoardIcon />}
              title='Pass and play'
              text='Both sides on one device. Good for a table and a friend.'
              balance={toggle('local')}
            >
              <button
                type='button'
                className={ghost}
                disabled={create.isPending}
                onClick={() => start('local')}
              >
                Start local game
              </button>
            </ModeCard>
          </div>
          <Link
            href={TUTORIAL_PATH}
            className='mt-3 inline-block text-[15px] font-semibold text-[#ffd27a] hover:underline'
          >
            New to Remorse? Play the tutorial →
          </Link>
          {inlineError(create.error) && (
            <p className='mt-3 text-sm text-red-300'>
              {inlineError(create.error)}
            </p>
          )}
        </section>

        {games.isError && (
          <p className='text-sm text-red-300'>{games.error.message}</p>
        )}

        {games.isPending && (
          <div className='flex flex-col gap-2'>
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className='h-[76px] animate-pulse rounded-xl bg-[#262421]'
              />
            ))}
          </div>
        )}

        {games.isSuccess &&
          list.length === 0 &&
          finished.isSuccess &&
          !finishedGames?.length &&
          archivedTotal === 0 && (
            <section className='flex flex-col items-center gap-2 rounded-xl border border-dashed border-[#3a3733] px-4 py-8 text-center'>
              <Marker
                trauma='devastated'
                healed={false}
                turnsLeft={3}
                kills={0}
                className='block h-[62px] w-[58px]'
              />
              <strong className='text-white'>No games yet</strong>
              <p className={muted}>
                Start one above. Your pieces are already nervous.
              </p>
            </section>
          )}

        <NewFollowers />

        {active.length > 0 && (
          <section>
            <h2 className={cn(h2, 'flex items-center gap-2')}>
              In progress
              {yourMove > 0 && (
                <span
                  className='grid h-6 min-w-6 place-items-center rounded-full bg-[#c62828] px-1.5 text-xs font-bold text-white tabular-nums shadow-[0_1px_0_#120d0b]'
                  title={`${yourMove} waiting on your move`}
                  aria-label={`${yourMove} waiting on your move`}
                >
                  {yourMove}
                </span>
              )}
            </h2>
            <div className='flex flex-col gap-2'>{active.map(row)}</div>
          </section>
        )}

        {waiting.length > 0 && (
          <section>
            <h2 className={cn(h2, 'flex items-center gap-2')}>
              Waiting
              {challenged > 0 && (
                <span
                  className='grid h-6 min-w-6 place-items-center rounded-full bg-[#c62828] px-1.5 text-xs font-bold text-white tabular-nums shadow-[0_1px_0_#120d0b]'
                  title={`${challenged} waiting on your answer`}
                  aria-label={`${challenged} waiting on your answer`}
                >
                  {challenged}
                </span>
              )}
            </h2>
            <div className='flex flex-col gap-2'>{waiting.map(row)}</div>
          </section>
        )}

        {finished.isError && (
          <p className='text-sm text-red-300'>{finished.error.message}</p>
        )}

        {finishedGames && finishedGames.length > 0 && (
          <section>
            <h2 className={h2}>Finished</h2>
            <div className='flex flex-col gap-2'>{finishedGames.map(row)}</div>
            <LoadMore query={finished} />
          </section>
        )}

        {archivedTotal > 0 && (
          <section>
            <button
              type='button'
              className='cursor-pointer text-sm font-semibold text-[#a29e96] hover:text-white'
              onClick={() => setShowArchived(!showArchived)}
            >
              {showArchived ? '▾' : '▸'} Archived ({archivedTotal})
            </button>
            {showArchived && archivedGames && (
              <>
                <div className='mt-3 flex flex-col gap-2'>
                  {archivedGames.map(row)}
                </div>
                <LoadMore query={archived} />
              </>
            )}
          </section>
        )}

        {stats.data && (
          <section>
            <h2 className={h2}>Your record</h2>
            <RecordCard stats={stats.data} />
          </section>
        )}
      </div>
    </RemorseLayout>
  );
};

export const getServerSideProps = requireLogin('remorse-chess');

export default LobbyPage;
