import Head from 'next/head';
import Link from 'next/link';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import {
  authLogoutUrl,
  REMORSE_HOME,
  REMORSE_INSTALL_PATH,
  REMORSE_LANDING_PATH,
} from '@/lib/auth';
import {
  captureInviter,
  FIND_PLAYERS_PATH,
  friendInviteUrl,
  LEADERBOARD_PATH,
  shareOrCopyLink,
  TUTORIAL_PATH,
} from '@/lib/remorse/paths';
import { cn } from '@/lib/utils';
import type { TutorialKey } from '@/lib/remorse/tutorial';
import { DeployDialog } from './DeployDialog';
import { PlayerAvatar } from './PlayerAvatar';
import { RulesDialog } from './RulesDialog';
import { useProfile } from './useGame';
import { Wordmark } from './Wordmark';

const navItem = 'cursor-pointer text-left hover:text-white';
const menuPanel =
  'absolute top-full right-0 z-50 mt-1 flex min-w-44 flex-col gap-1 rounded-xl border border-[#3a3733] bg-[#262421] p-2 text-[15px] shadow-xl [&_a]:rounded-lg [&_a]:px-3 [&_a]:py-2 [&_a]:hover:bg-[#3a3733] [&_button]:rounded-lg [&_button]:px-3 [&_button]:py-2 [&_button]:hover:bg-[#3a3733]';
const divider = <hr className='my-1 border-[#3a3733]' />;

// Get the app stays in the header. Wide screens show play and learn links
// with account behind the avatar; narrow ones fold everything behind it.
export const DefaultActions = () => {
  const [rulesSlide, setRulesSlide] = useState<TutorialKey | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const profile = useProfile();
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const close = (e: PointerEvent) => {
      if (e.target instanceof Node && !menuRef.current?.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);

  // Stays open after copying so the label can say so
  const inviteFriend = async () => {
    const url = friendInviteUrl(profile.data?.id ?? null);
    if (!(await shareOrCopyLink(url))) {
      closeMenu();
      return;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const play = (
    <>
      <Link href={REMORSE_HOME} className={navItem} onClick={closeMenu}>
        Lobby
      </Link>
      <Link href={FIND_PLAYERS_PATH} className={navItem} onClick={closeMenu}>
        Find players
      </Link>
      <Link href={LEADERBOARD_PATH} className={navItem} onClick={closeMenu}>
        Leaderboard
      </Link>
      <button type='button' className={navItem} onClick={inviteFriend}>
        {copied ? 'Link copied' : 'Invite a friend'}
      </button>
    </>
  );
  const learn = (
    <>
      <button
        type='button'
        className={navItem}
        onClick={() => {
          closeMenu();
          setRulesSlide('intro');
        }}
      >
        Rules
      </button>
      <Link href={TUTORIAL_PATH} className={navItem} onClick={closeMenu}>
        Tutorial
      </Link>
    </>
  );
  const account = (
    <>
      <Link
        href='/projects/remorse-chess/profile'
        className={navItem}
        onClick={closeMenu}
      >
        Profile
      </Link>
      <button
        type='button'
        className={navItem}
        onClick={() => {
          window.location.href = authLogoutUrl(
            `${window.location.origin}${REMORSE_LANDING_PATH}`,
          );
        }}
      >
        Log out
      </button>
    </>
  );

  return (
    <nav className='flex items-center gap-4 text-sm whitespace-nowrap text-[#a29e96]'>
      <Link href={REMORSE_INSTALL_PATH} className='hover:text-white'>
        Get the app
      </Link>
      <div className='hidden items-center gap-4 lg:flex'>
        {play}
        <span aria-hidden className='h-4 w-px bg-[#3a3733]' />
        {learn}
      </div>
      <div ref={menuRef} className='relative'>
        <button
          type='button'
          aria-label='Menu'
          aria-expanded={menuOpen}
          className={cn(
            'flex cursor-pointer rounded-full ring-[#e6c48e] ring-offset-2 ring-offset-[#161512]',
            menuOpen && 'ring-2',
          )}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <PlayerAvatar icon={profile.data?.icon ?? null} className='size-9' />
        </button>
        {menuOpen && (
          <div className={menuPanel}>
            <div className='contents lg:hidden'>
              {play}
              {divider}
              {learn}
              {divider}
            </div>
            {account}
          </div>
        )}
      </div>
      <RulesDialog
        slide={rulesSlide}
        onSlide={setRulesSlide}
        onClose={() => setRulesSlide(null)}
      />
    </nav>
  );
};

// `actions` sits at the right of the header; defaults to rules, profile and
// log out
export const RemorseLayout = ({
  children,
  actions = <DefaultActions />,
  title = 'Remorse Chess',
}: {
  children: ReactNode;
  actions?: ReactNode;
  title?: string;
}) => {
  // Before sign-in, which leaves the site
  useEffect(captureInviter, []);
  return (
    <div className='min-h-dvh bg-[#161512] font-sans text-[#e8e6e1]'>
      <Head>
        <title>{title}</title>
        <link
          key='icon'
          rel='icon'
          href='/images/remorse-chess.svg'
          type='image/svg+xml'
        />
        <link rel='manifest' href='/manifests/remorse-chess.webmanifest' />
        <link
          rel='apple-touch-icon'
          href='/images/pwa/remorse-chess-apple-touch.png'
        />
        <meta name='apple-mobile-web-app-title' content='Remorse Chess' />
        <meta name='theme-color' content='#161512' />
        {/* Installed on iOS the page runs under the status bar, so the
          header pads itself clear of it */}
        <meta
          name='apple-mobile-web-app-status-bar-style'
          content='black-translucent'
        />
        <meta
          name='viewport'
          content='width=device-width, initial-scale=1, viewport-fit=cover'
        />
      </Head>
      <header className='flex items-center justify-between px-4 pt-[max(12px,env(safe-area-inset-top))] pb-3'>
        <Link href='/projects/remorse-chess' className='flex'>
          <Wordmark size='header' />
        </Link>
        {actions}
      </header>
      <main className='px-4 pb-8'>{children}</main>
      <DeployDialog />
    </div>
  );
};
