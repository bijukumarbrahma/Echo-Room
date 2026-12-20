import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary:
    'bg-[#111111] text-white hover:bg-[#27272A] border border-transparent shadow-[0_1px_2px_rgba(17,17,17,0.08)]',
  secondary:
    'bg-white text-[#111111] border border-zinc-200 hover:bg-zinc-50 hover:border-zinc-300',
  violet:
    'bg-[#8B5CF6] text-white hover:bg-[#8B5CF6]/90 border border-transparent',
  ghost:
    'bg-transparent text-zinc-600 hover:text-[#111111] hover:bg-zinc-100 border border-transparent',
  destructive:
    'bg-white text-[#111111] border border-zinc-300 hover:bg-[#111111] hover:text-white hover:border-[#111111]',
  destructiveSolid:
    'bg-[#111111] text-white border border-[#111111] hover:bg-[#27272A]',
};

const SIZES = {
  sm: 'h-8 px-3 text-xs rounded-lg gap-1.5',
  md: 'h-10 px-4 text-sm rounded-lg gap-2',
  lg: 'h-11 px-5 text-sm rounded-lg gap-2',
  icon: 'h-9 w-9 rounded-lg justify-center',
  iconSm: 'h-8 w-8 rounded-lg justify-center',
};

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  type = 'button',
  className = '',
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center font-medium transition-colors duration-150 whitespace-nowrap disabled:opacity-45 disabled:pointer-events-none ${VARIANTS[variant] || VARIANTS.primary} ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin shrink-0" />}
      {children}
    </button>
  );
}
