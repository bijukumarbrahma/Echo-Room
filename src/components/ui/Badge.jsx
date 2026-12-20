const STYLES = {
  neutral: 'bg-zinc-100 text-zinc-700 border-zinc-200/80',
  outline: 'bg-white text-zinc-600 border-zinc-200',
  violet: 'bg-[#8B5CF6]/10 text-[#111111] border-[#8B5CF6]/30',
  dark: 'bg-[#111111] text-white border-[#111111]',
};

export function Badge({ children, variant = 'neutral', className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium leading-4 whitespace-nowrap ${
        STYLES[variant] || STYLES.neutral
      } ${className}`}
    >
      {children}
    </span>
  );
}
