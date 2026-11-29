import { idField } from '@/services/api';
import { remorseRoute } from '@/services/remorseApi';
import { gameStates } from '@/services/remorseDb';

// Every position the game has been in, for stepping back through its moves
export default remorseRoute({
  GET: (req) => gameStates(idField(req.query.id, 'id')),
});
