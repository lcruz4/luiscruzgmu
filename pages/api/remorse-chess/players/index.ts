import { remorseRoute } from '@/services/remorseApi';
import {
  listFollowing,
  listMutuals,
  searchPlayers,
} from '@/services/remorseDb';

// No query: the players you can challenge (you follow each other).
// `?q=<name>`: players to find and follow; an empty q suggests some.
// `?following=true`: everyone you follow.
export default remorseRoute({
  GET: (req, email) => {
    if (req.query.following === 'true') return listFollowing(email);
    const { q } = req.query;
    if (q === undefined) return listMutuals(email);
    const query = typeof q === 'string' ? q.trim().slice(0, 40) : '';
    return searchPlayers(email, query);
  },
});
