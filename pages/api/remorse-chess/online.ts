import { remorseRoute } from '@/services/remorseApi';
import { countOnline } from '@/services/remorseOnline';

// How many players were active in the last couple of minutes, you included;
// null when it can't be counted
export default remorseRoute({
  GET: async () => ({ count: await countOnline() }),
});
