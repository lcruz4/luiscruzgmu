// `interval` is a Postgres interval; null means no cutoff
export const RANGES = [
  { key: '7d', label: '7 days', interval: '7 days' },
  { key: '14d', label: '14 days', interval: '14 days' },
  { key: '1m', label: '1 month', interval: '1 month' },
  { key: '3m', label: '3 months', interval: '3 months' },
  { key: 'all', label: 'All time', interval: null },
] as const;

export type RangeKey = (typeof RANGES)[number]['key'];

export const TIME_CLASSES = [
  { key: 'all', label: 'All' },
  { key: 'daily', label: 'Daily' },
  { key: 'rapid', label: 'Rapid' },
  { key: 'blitz', label: 'Blitz' },
  { key: 'bullet', label: 'Bullet' },
] as const;

export type TimeClassKey = (typeof TIME_CLASSES)[number]['key'];

export const PAGE_SIZE = 50;
