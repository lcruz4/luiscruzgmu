import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useEffect } from 'react';
import type { RangeKey, TimeClassKey } from '@/lib/chess-games/filters';
import type { ChessGamesResponse, Opponent } from '@/types/chessGames';

const GAMES_KEY = ['chess-games'];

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

export const useChessGames = (filters: GameFilters, page: number) =>
  useQuery({
    queryKey: [...GAMES_KEY, 'list', filters, page],
    queryFn: () => {
      const { opponent, range, timeClass } = filters;
      const params = new URLSearchParams({
        range,
        timeClass,
        page: String(page),
        ...(opponent && { opponent }),
      });
      return getJson<ChessGamesResponse>(`/api/chess-games?${params}`);
    },
    placeholderData: keepPreviousData,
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
