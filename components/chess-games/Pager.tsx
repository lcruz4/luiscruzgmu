import { PAGE_SIZE } from '@/lib/chess-games/filters';

const buttonClass =
  'cursor-pointer rounded bg-gray-700 px-3 py-2 text-white hover:bg-gray-600 disabled:cursor-default disabled:opacity-50';

export const Pager = ({
  page,
  total,
  onChange,
}: {
  page: number;
  total: number;
  onChange: (page: number) => void;
}) => {
  const first = (page - 1) * PAGE_SIZE + 1;

  return (
    <nav
      aria-label='Pages'
      className='flex items-center justify-between gap-3 text-sm tabular-nums'
    >
      <button
        type='button'
        disabled={page === 1}
        onClick={() => onChange(page - 1)}
        className={buttonClass}
      >
        Previous
      </button>
      <span className='text-gray-400'>
        {first}–{Math.min(first + PAGE_SIZE - 1, total)} of {total}
      </span>
      <button
        type='button'
        disabled={page * PAGE_SIZE >= total}
        onClick={() => onChange(page + 1)}
        className={buttonClass}
      >
        Next
      </button>
    </nav>
  );
};
