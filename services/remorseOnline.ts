import { logger } from './logger';
import { redis } from './redis';

const KEY = 'remorse-chess:online';
// A background lobby polls every minute; two leaves room for a slow one
const WINDOW_MS = 120_000;

// Any API call counts as being online
export const markOnline = (email: string) => {
  redis
    .zAdd(KEY, Date.now(), email)
    .catch((error) => logger.warn('Remorse online mark failed:', error));
};

// Players seen in the window; null when Redis is down
export const countOnline = async () => {
  try {
    return await redis.zCountFrom(KEY, Date.now() - WINDOW_MS);
  } catch (error) {
    logger.warn('Remorse online count failed:', error);
    return null;
  }
};
