import { X } from 'lucide-react';
import { type KeyboardEvent, useId, useRef, useState } from 'react';
import { useDebounced } from '@/hooks/useDebounced';
import { cn } from '@/lib/utils';
import { useOpponents } from './useChessGames';

const SEARCH_DEBOUNCE_MS = 200;

// Lists the most-played opponents until something is typed. Leaving without
// picking keeps the current opponent.
export const OpponentPicker = ({
  value,
  onChange,
}: {
  value: string | null;
  onChange: (opponent: string | null) => void;
}) => {
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [active, setActive] = useState(0);
  const typed = text.trim();
  const search = useDebounced(typed, SEARCH_DEBOUNCE_MS);
  const { data, isError, isPlaceholderData } = useOpponents(search);
  // Results for an earlier search must not be picked with Enter
  const stale = isPlaceholderData || search !== typed;
  const opponents = data ?? [];

  const close = () => {
    setOpen(false);
    setText('');
    setActive(0);
  };

  const pick = (opponent: string | null) => {
    onChange(opponent);
    inputRef.current?.blur();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') return inputRef.current?.blur();
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) return setOpen(true);
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActive(Math.max(0, Math.min(opponents.length - 1, active + step)));
    }
    if (event.key === 'Enter' && open && !stale) {
      const opponent = opponents.at(active);
      if (opponent) pick(opponent.username);
    }
  };

  return (
    <div className='relative w-full sm:w-72'>
      <input
        ref={inputRef}
        role='combobox'
        aria-label='Opponent'
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete='list'
        aria-activedescendant={
          open && opponents.length ? `${listId}-${active}` : undefined
        }
        autoComplete='off'
        spellCheck={false}
        value={open ? text : value ?? ''}
        placeholder={value ?? 'All opponents'}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onBlur={close}
        onChange={(event) => {
          setText(event.target.value);
          setActive(0);
          setOpen(true);
        }}
        onKeyDown={onKeyDown}
        className='w-full rounded border border-gray-600 bg-gray-700 py-2 pr-9 pl-3 text-base text-white placeholder:text-gray-400 focus:border-blue-400 focus:outline-none sm:text-sm'
      />
      {value && (
        <button
          type='button'
          aria-label='Clear opponent'
          // Keeps focus where it is, so the input's blur doesn't race the click
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => pick(null)}
          className='absolute inset-y-0 right-0 flex cursor-pointer items-center px-2.5 text-gray-400 hover:text-white'
        >
          <X size={16} aria-hidden />
        </button>
      )}
      {open && (
        <div
          onMouseDown={(event) => event.preventDefault()}
          className='absolute z-10 mt-1 w-full overflow-hidden rounded border border-gray-600 bg-gray-800 text-sm shadow-lg'
        >
          <p className='m-0 px-3 pt-2 pb-1 text-xs text-gray-400'>
            {typed ? 'Matches' : 'Most played'}
          </p>
          <ul
            id={listId}
            role='listbox'
            aria-label='Opponents'
            className={cn('m-0 list-none p-0', stale && 'opacity-60')}
          >
            {opponents.map(({ username, games }, index) => (
              <li
                key={username}
                id={`${listId}-${index}`}
                role='option'
                aria-selected={index === active}
                onMouseEnter={() => setActive(index)}
                onClick={() => pick(username)}
                className={cn(
                  'flex cursor-pointer justify-between gap-3 px-3 py-2',
                  index === active && 'bg-gray-700',
                )}
              >
                <span className='truncate'>{username}</span>
                <span className='text-gray-400 tabular-nums'>{games}</span>
              </li>
            ))}
          </ul>
          {!opponents.length && (
            <p className='m-0 px-3 pb-2 text-gray-400'>
              {isError
                ? 'Couldn’t load opponents.'
                : data
                ? 'No one you’ve played.'
                : 'Loading…'}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
