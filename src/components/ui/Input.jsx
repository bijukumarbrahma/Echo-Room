export function Input({
  label,
  id,
  error,
  hint,
  icon: Icon,
  rightElement,
  className = '',
  inputClassName = '',
  ...props
}) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {label && (
        <label htmlFor={id} className="text-xs font-medium text-[#111111]">
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        {Icon && (
          <Icon className="pointer-events-none absolute left-3 h-4 w-4 text-zinc-400" />
        )}
        <input
          id={id}
          className={`h-10 w-full rounded-lg border bg-white px-3 text-sm text-[#111111] placeholder:text-zinc-400 transition-colors duration-150 focus:outline-none focus:border-[#8B5CF6] focus:ring-2 focus:ring-[#8B5CF6]/15 disabled:bg-zinc-50 disabled:text-zinc-400 ${
            Icon ? 'pl-9' : ''
          } ${rightElement ? 'pr-11' : ''} ${
            error ? 'border-[#111111]' : 'border-zinc-200 hover:border-zinc-300'
          } ${inputClassName}`}
          {...props}
        />
        {rightElement && (
          <div className="absolute right-1.5 flex items-center">{rightElement}</div>
        )}
      </div>
      {error ? (
        <p className="text-xs font-medium text-[#111111]">{error}</p>
      ) : hint ? (
        <p className="text-xs text-zinc-500">{hint}</p>
      ) : null}
    </div>
  );
}
