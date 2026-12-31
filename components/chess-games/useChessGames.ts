import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useEffect } from 'react';
import type { RangeKey, TimeClassKey } from '@/lib/chess-games/filters';
import type {
  ChessGamesResponse,
  CurrentRatings,
  Opponent,
} from '@/types/chessGames';

const GAMES_KEY = ['chess-games'];

export interface RatingRange {
  min: number;
  max: number;
}

export interface GameFilters {
  // null for everyone
  opponent: string | null;
  range: RangeKey;
  timeClass: TimeClassKey;
}

const getJson = async <T>(url: string): Promise<T> => {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`GET ${url} failed: ${response.status}`);
  return response.json();
};

export const useChessGames = (
  filters: GameFilters,
  opponentRating: RatingRange | null,
  page: number,
) =>
  useQuery({
    queryKey: [...GAMES_KEY, 'list', filters, opponentRating, page],
    queryFn: () => {
      const { opponent, range, timeClass } = filters;
      const params = new URLSearchParams({
        range,
        timeClass,
        page: String(page),
        ...(opponent && { opponent }),
        ...(opponentRating && {
          minRating: String(opponentRating.min),
          maxRating: String(opponentRating.max),
        }),
      });
      return getJson<ChessGamesResponse>(`/api/chess-games?${params}`);
    },
    placeholderData: keepPreviousData,
  });

export const useCurrentRatings = () =>
  useQuery({
    queryKey: [...GAMES_KEY, 'ratings'],
    queryFn: () => getJson<CurrentRatings>('/api/chess-games/ratings'),
  });

export const useOpponents = (search: string) =>
  useQuery({
    queryKey: [...GAMES_KEY, 'opponents', search],
    queryFn: () =>
      getJson<Opponent[]>(
        `/api/chess-games/opponents?${new URLSearchParams({ q: search })}`,
      ),
    placeholderData: keepPreviousData,
  });

// Pulls new games from chess.com when the page opens; stored games show
// meanwhile and reload once it's done.
export const useSyncGames = () => {
  const queryClient = useQueryClient();
  const sync = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/chess-games/sync', { method: 'POST' });
      if (!response.ok) throw new Error(`Sync failed: ${response.status}`);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: GAMES_KEY }),
  });
  const { mutate } = sync;

  useEffect(() => mutate(), [mutate]);

  return sync;
};
