import { remorseRoute } from '@/services/remorseApi';
import { leaderboard } from '@/services/remorseDb';

export default remorseRoute({
  GET: (_req, email) => leaderboard(email),
});
