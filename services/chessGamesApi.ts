import { route } from './api';

// No login: these games are already public on chess.com
export const publicRoute = route(async () => '');
