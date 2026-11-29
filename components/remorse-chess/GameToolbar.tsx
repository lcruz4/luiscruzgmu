import { type ReactNode, useState } from 'react';
import { cn } from '@/lib/utils';
import type { GameResponse } from '@/types/remorse';
import { buttonSm, ghostButton, redButton } from './buttons';

const tool =
  'flex h-11 flex-1 cursor-pointer items-center justify-center rounded-lg text-[#a29e96] hover:bg-[#302d29] hover:text-white disabled:cursor-default disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-[#a29e96]';

const Icon = ({ children }: { children: ReactNode }) => (
  <svg
    viewBox='0 0 24 24'
    className='size-5'
    fill='none'
    stroke='currentColor'
    strokeWidth='2.2'
    strokeLinecap='round'
    strokeLinejoin='round'
    aria-hidden='true'
  >
    {children}
  </svg>
);

interface GameToolbarProps {
  game: GameResponse;
  // steps from here on are still animating on the board
  hiddenFrom: number | null;
  busy: boolean;
  cancelPending: boolean;
  canBack: boolean;
  canForward: boolean;
  onBack: () => void;
  onForward: () => void;
  onFlip: () => void;
  onRules: () => void;
  onResign: () => void;
  onAbort: () => void;
}

// Under the board: step through the moves, flip, rules, and abort or resign
export const GameToolbar = ({
  game,
  hiddenFrom,
  busy,
  cancelPending,
  canBack,
  canForward,
  onBack,
  onForward,
  onFlip,
  onRules,
  onResign,
  onAbort,
}: GameToolbarProps) => {
  const [confirmResign, setConfirmResign] = useState(false);
  const { state } = game;
  const started =
    !state.winner &&
    game.you.length > 0 &&
    Boolean(game.whiteEmail && game.blackEmail);
  // Before your first move you can call the game off instead
  const canAbort =
    started && !game.steps.some((step) => game.you.includes(step.color));
  const canResign = hiddenFrom === null && started && !canAbort;
  const local = game.mode === 'local';

  if (canResign && confirmResign) {
    return (
      <div className='mt-1.5 flex items-center gap-2 rounded-xl bg-[#3a1d1d] p-1.5 pl-3.5'>
        <span className='flex-1 text-sm font-semibold text-white'>
          {local
            ? `Resign for ${state.turn === 'w' ? 'white' : 'black'}?`
            : 'Resign this game?'}
        </span>
        <button
          type='button'
          className={cn(redButton, buttonSm)}
          disabled={busy}
          onClick={() => {
            setConfirmResign(false);
            onResign();
          }}
        >
          Resign
        </button>
        <button
          type='button'
          className={cn(ghostButton, buttonSm)}
          onClick={() => setConfirmResign(false)}
        >
          Keep playing
        </button>
      </div>
    );
  }

  return (
    <div className='mt-1.5 flex gap-1 rounded-xl bg-[#262421] p-1'>
      <button
        type='button'
        className={tool}
        disabled={!canBack}
        onClick={onBack}
        aria-label='Previous move'
        title='Previous move (←)'
      >
        <Icon>
          <path d='m15 6-6 6 6 6' />
        </Icon>
      </button>
      <button
        type='button'
        className={tool}
        disabled={!canForward}
        onClick={onForward}
        aria-label='Next move'
        title='Next move (→)'
      >
        <Icon>
          <path d='m9 6 6 6-6 6' />
        </Icon>
      </button>
      <span aria-hidden className='my-2 w-px bg-[#3a3733]' />
      <button
        type='button'
        className={tool}
        onClick={onFlip}
        aria-label='Flip board'
        title='Flip board'
      >
        <Icon>
          <path d='M7 4v16M3 8l4-4 4 4M17 20V4M13 16l4 4 4-4' />
        </Icon>
      </button>
      <button
        type='button'
        className={tool}
        onClick={onRules}
        aria-label='Rules'
        title='Rules'
      >
        <Icon>
          <circle cx='12' cy='12' r='9' />
          <path d='M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17h.01' />
        </Icon>
      </button>
      {canAbort && (
        <button
          type='button'
          className={tool}
          disabled={cancelPending}
          onClick={onAbort}
          aria-label='Abort'
          title='Abort: call the game off before your first move. It won’t count.'
        >
          <Icon>
            <path d='M6 6l12 12M18 6 6 18' />
          </Icon>
        </button>
      )}
      {canResign && (
        <button
          type='button'
          className={tool}
          disabled={busy}
          onClick={() => setConfirmResign(true)}
          aria-label='Resign'
          title='Resign'
        >
          <Icon>
            <path d='M5 21V4M5 4h11l-2 4 2 4H5' />
          </Icon>
        </button>
      )}
    </div>
  );
};
