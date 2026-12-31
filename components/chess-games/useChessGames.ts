import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import type { RangeKey } from '@/lib/chess-games/ranges';
import type { ChessGame, ChessGamesResponse } from '@/types/chessGames';

const GAMES_KEY = ['chess-games'];

const fetchGames = async (
  opponent: string,
  range: RangeKey,
): Promise<ChessGame[]> => {
  const response = await fetch(
    `/api/chess-games?${new URLSearchParams({ opponent, range })}`,
  );
  if (!response.ok) throw new Error(`GET games failed: ${response.status}`);
  const { games }: ChessGamesResponse = await response.json();
  return games;
};

export const useChessGames = (opponent: string, range: RangeKey) =>
  useQuery({
    queryKey: [...GAMES_KEY, opponent, range],
    queryFn: () => fetchGames(opponent, range),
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
