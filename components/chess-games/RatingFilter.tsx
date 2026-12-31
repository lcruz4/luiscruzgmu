import { type RatingRange } from './useChessGames';

export const RatingFilter = ({
  value,
  onChange,
  range,
}: {
  value: string;
  onChange: (value: string) => void;
  range: RatingRange | null;
}) => (
  <label className='flex flex-wrap items-center gap-2 text-sm text-gray-400'>
    Opponent within ±
    <input
      type='number'
      inputMode='numeric'
      min={0}
      step={25}
      value={value}
      placeholder='any'
      onChange={(event) =>
        onChange(event.target.value.replace(/\D/g, '').slice(0, 4))
      }
      className='w-24 rounded border border-gray-600 bg-gray-700 px-3 py-2 text-base text-white placeholder:text-gray-400 focus:border-blue-400 focus:outline-none sm:text-sm'
    />
    of my rating
    {range && (
      <output className='text-white tabular-nums'>
        {range.min}–{range.max}
      </output>
    )}
  </label>
);
