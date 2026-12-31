import { cn } from '@/lib/utils';

export const FilterButtons = <T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  // `detail` shows dimmed after the label
  options: readonly { key: T; label: string; detail?: number }[];
  value: T;
  onChange: (value: T) => void;
}) => (
  <div role='group' aria-label={label} className='flex flex-wrap gap-2'>
    {options.map((option) => (
      <button
        key={option.key}
        type='button'
        aria-pressed={value === option.key}
        onClick={() => onChange(option.key)}
        className={cn(
          'cursor-pointer rounded px-3 py-2 text-sm text-white',
          value === option.key
            ? 'bg-blue-600'
            : 'bg-gray-700 hover:bg-gray-600',
        )}
      >
        {option.label}
        {option.detail !== undefined && (
          <span className='ml-1.5 text-gray-300 tabular-nums'>
            {option.detail}
          </span>
        )}
      </button>
    ))}
  </div>
);
