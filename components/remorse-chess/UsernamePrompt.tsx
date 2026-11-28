import Link from 'next/link';
import { useRouter } from 'next/router';
import { type FormEvent, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { buttonMd, ghostButton, goldButton } from './buttons';
import type { PlayerIcon } from '@/lib/remorse/icons';
import { gamePath, TUTORIAL_PATH } from '@/lib/remorse/paths';
import type { TutorialKey } from '@/lib/remorse/tutorial';
import { IconPicker } from './IconPicker';
import { PlayerPreview } from './PlayerPreview';
import { RulesDialog } from './RulesDialog';
import { useTimeControlSetting } from './TimeControls';
import {
  useCreateGame,
  useFollowInviter,
  usePlayer,
  useProfile,
  useUpdateProfile,
} from './useGame';

const dialogClass =
  'max-w-[calc(100%-32px)] gap-0 font-sans rounded-2xl border-[#3a3733] bg-[#262421] p-5 text-[#e8e6e1] sm:max-w-md sm:rounded-2xl [&>button]:text-[#a29e96]';

// Follows the name prompt: points a new player at the tutorial or the rules,
// or at a game with whoever invited them
const LearnPrompt = ({
  inviterId,
  onRules,
  onClose,
}: {
  inviterId: number | null;
  onRules: () => void;
  onClose: () => void;
}) => {
  const router = useRouter();
  const inviter = usePlayer(inviterId ?? undefined);
  const create = useCreateGame();
  const [timeControl] = useTimeControlSetting();
  // A game invite already seats them with their inviter
  const canChallenge =
    inviter.data?.followsYou &&
    router.pathname !== '/projects/remorse-chess/[id]';

  const challenge = () => {
    if (inviterId === null) return;
    create.mutate(
      { challenge: inviterId, timeControl },
      {
        onSuccess: ({ id }) => {
          onClose();
          router.push(gamePath(id));
        },
      },
    );
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className={dialogClass}>
        <div className='flex flex-col gap-3'>
          <div className='pr-6'>
            <DialogTitle className='text-xl font-bold text-white'>
              New to Remorse Chess?
            </DialogTitle>
            <DialogDescription className='text-[13.5px] text-[#a29e96]'>
              Pieces feel what they do here. The tutorial plays you through it
              in a few minutes, or read the rules first.
            </DialogDescription>
          </div>
          {create.isError && (
            <p className='text-sm text-red-300'>{create.error.message}</p>
          )}
          <div className='flex flex-col gap-2'>
            <Link href={TUTORIAL_PATH} className={cn(goldButton, buttonMd)}>
              Play the tutorial
            </Link>
            <button
              type='button'
              className={cn(ghostButton, buttonMd)}
              onClick={onRules}
            >
              Read the rules
            </button>
            {canChallenge && (
              <button
                type='button'
                className={cn(ghostButton, buttonMd)}
                disabled={create.isPending}
                onClick={challenge}
              >
                Challenge {inviter.data?.name}
              </button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

// Asks a new player to pick a name once. Closing it keeps the default (their
// email before the @) and stops it asking again. Then offers the tutorial.
export const UsernamePrompt = () => {
  const inviterId = useFollowInviter();
  const profile = useProfile();
  const update = useUpdateProfile();
  const [username, setUsername] = useState<string | null>(null);
  const [icon, setIcon] = useState<PlayerIcon | undefined>();
  const [learn, setLearn] = useState(false);
  const [rulesSlide, setRulesSlide] = useState<TutorialKey | null>(null);

  const rules = (
    <RulesDialog
      slide={rulesSlide}
      onSlide={setRulesSlide}
      onClose={() => setRulesSlide(null)}
    />
  );
  if (learn || rulesSlide) {
    return (
      <>
        {learn && (
          <LearnPrompt
            inviterId={inviterId}
            onRules={() => {
              setLearn(false);
              setRulesSlide('intro');
            }}
            onClose={() => setLearn(false)}
          />
        )}
        {rules}
      </>
    );
  }
  if (!profile.data || profile.data.chosen) return null;
  const value = username ?? profile.data.username;

  const finish = (body: { username: string | null; icon?: PlayerIcon }) =>
    update.mutate(body, { onSuccess: () => setLearn(true) });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    finish({ username: value.trim(), icon });
  };

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !update.isPending) finish({ username: null });
      }}
    >
      <DialogContent className={dialogClass}>
        <form onSubmit={submit} className='flex flex-col gap-3'>
          <div className='pr-6'>
            <DialogTitle className='text-xl font-bold text-white'>
              Pick a name and icon
            </DialogTitle>
            <DialogDescription className='text-[13.5px] text-[#a29e96]'>
              Opponents see these instead of your email. You can change it later
              on your profile.
            </DialogDescription>
          </div>
          <PlayerPreview icon={icon ?? profile.data.icon} username={value} />
          <input
            value={value}
            onChange={(event) => setUsername(event.target.value)}
            maxLength={20}
            autoFocus
            autoComplete='username'
            autoCapitalize='none'
            spellCheck={false}
            aria-label='Username'
            className={cn(
              'rounded-lg border-2 border-[#514d47] bg-[#161512] px-3 py-2 text-white outline-none focus:border-[#c98a1c]',
              update.isError && 'border-red-400/70',
            )}
          />
          <p className='text-[13px] text-[#a29e96]'>
            3 to 20 letters, numbers, dashes or underscores.
          </p>
          <span className='mt-1 text-sm font-semibold text-white'>
            Your icon
          </span>
          <IconPicker
            value={icon ?? profile.data.icon}
            onChange={setIcon}
            disabled={update.isPending}
          />
          {update.isError && (
            <p className='text-sm text-red-300'>{update.error.message}</p>
          )}
          <div className='flex flex-wrap justify-end gap-2'>
            <button
              type='button'
              className={cn(ghostButton, buttonMd)}
              disabled={update.isPending}
              onClick={() => finish({ username: null, icon })}
            >
              Keep {profile.data.username}
            </button>
            <button
              type='submit'
              className={cn(goldButton, buttonMd)}
              disabled={update.isPending}
            >
              Save
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
