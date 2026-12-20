import { useEffect, useRef } from 'react';
import { QUICK_EMOJIS } from '../../constants/room';

export function EmojiPicker({ open, onSelect, onClose }) {
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    const handleClickOutside = (event) => {
      if (ref.current && !ref.current.contains(event.target)) {
        onClose();
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      ref={ref}
      className="animate-fade-in absolute bottom-12 left-0 z-30 w-64 rounded-xl border border-zinc-200 bg-white p-2.5 shadow-lg"
      role="dialog"
      aria-label="Emoji picker"
    >
      <p className="mb-2 px-1 text-[11px] font-medium text-zinc-400">Quick reactions</p>
      <div className="grid grid-cols-6 gap-1">
        {QUICK_EMOJIS.map((emoji) => (
          <button
            key={emoji}
            type="button"
            onClick={() => onSelect(emoji)}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-base transition-colors hover:bg-zinc-100"
            aria-label={`Insert ${emoji}`}
          >
            {emoji}
          </button>
        ))}
      </div>
    </div>
  );
}
