import { ChevronDown } from 'lucide-react';

export function Select({
  label,
  id,
  options = [],
  hint,
  className = '',
  ...props
}) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {label && (
        <label htmlFor={id} className="text-xs font-medium text-[#111111]">
          {label}
        </label>
      )}
      <div className="relative">
        <select
          id={id}
          className="h-10 w-full appearance-none rounded-lg border border-zinc-200 bg-white pl-3 pr-9 text-sm text-[#111111] transition-colors duration-150 hover:border-zinc-300 focus:border-[#8B5CF6] focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]/15 disabled:bg-zinc-50 disabled:text-zinc-400"
          style={{ appearance: 'none', WebkitAppearance: 'none', MozAppearance: 'none' }}
          {...props}
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
      </div>
      {hint && <p className="text-xs text-zinc-500">{hint}</p>}
    </div>
  );
}
