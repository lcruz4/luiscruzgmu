import { remorseRoute } from '@/services/remorseApi';
import { listMutuals, searchPlayers } from '@/services/remorseDb';

// No query: the players you can challenge (you follow each other).
// `?q=<name>`: players to find and follow; an empty q suggests some.
export default remorseRoute({
  GET: (req, email) => {
    const { q } = req.query;
    if (q === undefined) return listMutuals(email);
    const query = typeof q === 'string' ? q.trim().slice(0, 40) : '';
    return searchPlayers(email, query);
  },
});
