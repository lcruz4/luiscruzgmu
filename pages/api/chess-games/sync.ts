import { NO_CONTENT } from '@/services/api';
import { publicRoute } from '@/services/chessGamesApi';
import { syncChessGames } from '@/services/chessGamesSync';

const sync = async () => {
  await syncChessGames();
  return NO_CONTENT;
};

export default publicRoute({ POST: sync });
