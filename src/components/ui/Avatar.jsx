import { getInitials } from '../../utils/id';

export function Avatar({ name, isOwner = false, isSelf = false, isOnline = true, size = 'md' }) {
  const dims = size === 'sm' ? 'h-7 w-7 text-[10px]' : 'h-8 w-8 text-[11px]';
  const dotDims = size === 'sm' ? 'h-2 w-2' : 'h-2.5 w-2.5';

  let surface = 'bg-zinc-100 text-zinc-700 border-zinc-200';
  if (isSelf) {
    surface = 'bg-[#111111] text-white border-[#111111]';
  } else if (isOwner) {
    surface = 'bg-[#8B5CF6]/10 text-[#111111] border-[#8B5CF6]/30';
  }

  return (
    <div className="relative shrink-0">
      <div
        className={`${dims} ${surface} inline-flex items-center justify-center rounded-full border font-semibold tracking-tight select-none`}
        aria-hidden="true"
      >
        {getInitials(name)}
      </div>
      <span
        className={`${dotDims} absolute -bottom-0.5 -right-0.5 rounded-full border-2 border-white ${
          isOnline ? 'bg-[#8B5CF6]' : 'bg-zinc-300'
        }`}
        aria-hidden="true"
      />
    </div>
  );
}
