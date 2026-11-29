import { REMORSE_LANDING_PATH } from '@/lib/auth';

export const gamePath = (id: number) => `/projects/remorse-chess/${id}`;

export const FIND_PLAYERS_PATH = '/projects/remorse-chess/players';

export const LEADERBOARD_PATH = '/projects/remorse-chess/leaderboard';

export const TUTORIAL_PATH = '/projects/remorse-chess/tutorial';

export const playerPath = (id: number) =>
  `/projects/remorse-chess/players/${id}`;

// Who sent a link; a new player who signs up from it follows them
export const INVITER_PARAM = 'from';

const withInviter = (url: string, inviterId: number | null) =>
  inviterId === null
    ? url
    : `${url}${url.includes('?') ? '&' : '?'}${INVITER_PARAM}=${inviterId}`;

// Only someone who opens this link can take the game's open seat
export const inviteUrl = (
  id: number,
  token: string,
  inviterId: number | null,
) =>
  withInviter(
    `${window.location.origin}${gamePath(id)}?invite=${token}`,
    inviterId,
  );

// To the landing page, which explains the game before signing up
export const friendInviteUrl = (inviterId: number | null) =>
  withInviter(`${window.location.origin}${REMORSE_LANDING_PATH}`, inviterId);

export const canShare = () => typeof navigator.share === 'function';

export const shareLink = (url: string) =>
  navigator
    .share({ title: 'Remorse Chess', text: 'Play me?', url })
    .catch(() => {});

// The share sheet where there is one, else the clipboard. True once copied.
export const shareOrCopyLink = async (url: string) => {
  if (canShare()) {
    await shareLink(url);
    return false;
  }
  try {
    await navigator.clipboard.writeText(url);
    return true;
  } catch {
    return false;
  }
};

const INVITER_KEY = 'remorse-inviter';

const inviterIn = (search: string) => {
  const id = Number(new URLSearchParams(search).get(INVITER_PARAM));
  return Number.isInteger(id) && id > 0 ? id : null;
};

const returnToSearch = (returnTo: string | null) => {
  if (!returnTo) return '';
  try {
    return new URL(returnTo, window.location.origin).search;
  } catch {
    return '';
  }
};

// Keeps the link's inviter for after sign-in, which leaves the site. When
// sign-in is needed the landing page gets the link inside returnTo.
export const captureInviter = () => {
  const { search } = window.location;
  const id =
    inviterIn(search) ??
    inviterIn(returnToSearch(new URLSearchParams(search).get('returnTo')));
  if (id === null) return;
  try {
    sessionStorage.setItem(INVITER_KEY, String(id));
  } catch {}
};

// The kept inviter, once
export const takeInviter = () => {
  try {
    const id = Number(sessionStorage.getItem(INVITER_KEY));
    sessionStorage.removeItem(INVITER_KEY);
    return id > 0 ? id : null;
  } catch {
    return null;
  }
};
