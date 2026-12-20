import { useRef, useState } from 'react';
import { ArrowUp, FileText, Paperclip, Smile, X } from 'lucide-react';
import { EmojiPicker } from './EmojiPicker';
import { formatFileSize } from '../../utils/format';
import { validateAttachment } from '../../utils/validation';

export function Composer({ disabled = false, placeholder = 'Write a message…', onSend, onTyping }) {
  const [text, setText] = useState('');
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [attachment, setAttachment] = useState(null);
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);
  const textareaRef = useRef(null);

  const adjustHeight = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 132)}px`;
  };

  const handleTextChange = (event) => {
    setText(event.target.value);
    setError('');
    adjustHeight();
    onTyping?.(event.target.value.trim().length > 0);
  };

  const handleSelectEmoji = (emoji) => {
    setText((prev) => `${prev}${emoji}`);
    setEmojiOpen(false);
    textareaRef.current?.focus();
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const validationError = validateAttachment(file);
    if (validationError) {
      setError(validationError);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setAttachment({
        name: file.name,
        size: file.size,
        type: file.type || 'application/octet-stream',
        dataUrl: typeof reader.result === 'string' ? reader.result : null,
      });
      setError('');
    };
    reader.onerror = () => {
      setError('Could not read the selected file.');
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (event) => {
    event?.preventDefault();
    if (disabled) return;
    const trimmed = text.trim();
    if (!trimmed && !attachment) return;

    onSend({ text: trimmed, attachment });
    setText('');
    setAttachment(null);
    setEmojiOpen(false);
    setError('');
    onTyping?.(false);

    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      handleSubmit();
    }
  };

  const canSend = !disabled && (text.trim().length > 0 || Boolean(attachment));

  return (
    <div className="border-t border-zinc-200/80 bg-white px-4 py-3 sm:px-6">
      <div className="mx-auto max-w-3xl">
        {attachment && (
          <div className="mb-2 flex items-center gap-2 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs">
            <FileText className="h-4 w-4 shrink-0 text-zinc-500" />
            <span className="truncate font-medium text-[#111111]">{attachment.name}</span>
            <span className="shrink-0 text-zinc-400">{formatFileSize(attachment.size)}</span>
            <button
              type="button"
              onClick={() => setAttachment(null)}
              className="ml-auto rounded p-0.5 text-zinc-400 hover:bg-zinc-200 hover:text-[#111111]"
              aria-label="Remove attachment"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {error && (
          <p className="mb-2 text-xs font-medium text-[#111111]">{error}</p>
        )}

        <form
          onSubmit={handleSubmit}
          className="relative flex items-end gap-1.5 rounded-xl border border-zinc-200 bg-white p-1.5 transition-colors focus-within:border-[#8B5CF6] focus-within:ring-2 focus-within:ring-[#8B5CF6]/15"
        >
          <div className="relative flex items-center gap-0.5 pb-0.5">
            <button
              type="button"
              disabled={disabled}
              onClick={() => setEmojiOpen((prev) => !prev)}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-[#111111] disabled:opacity-40"
              aria-label="Add emoji"
              aria-expanded={emojiOpen}
            >
              <Smile className="h-4.5 w-4.5" />
            </button>

            <EmojiPicker
              open={emojiOpen}
              onSelect={handleSelectEmoji}
              onClose={() => setEmojiOpen(false)}
            />

            <button
              type="button"
              disabled={disabled}
              onClick={() => fileInputRef.current?.click()}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-[#111111] disabled:opacity-40"
              aria-label="Attach file"
            >
              <Paperclip className="h-4.5 w-4.5" />
            </button>

            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              onChange={handleFileChange}
              tabIndex={-1}
            />
          </div>

          <textarea
            ref={textareaRef}
            rows={1}
            value={text}
            disabled={disabled}
            onChange={handleTextChange}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            aria-label="Message input"
            className="max-h-32 min-h-[34px] flex-1 resize-none bg-transparent px-1.5 py-1.5 text-sm leading-relaxed text-[#111111] placeholder:text-zinc-400 focus:outline-none disabled:text-zinc-400"
          />

          <button
            type="submit"
            disabled={!canSend}
            aria-label="Send message"
            className={`mb-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors ${
              canSend
                ? 'bg-[#111111] text-white hover:bg-[#27272A]'
                : 'bg-zinc-100 text-zinc-400'
            }`}
          >
            <ArrowUp className="h-4 w-4" strokeWidth={2.25} />
          </button>
        </form>

        <div className="mt-1.5 flex items-center justify-between px-1 text-[11px] text-zinc-400">
          <span>Enter to send · Shift + Enter for new line</span>
          <span className="hidden sm:inline">Max attachment 2 MB</span>
        </div>
      </div>
    </div>
  );
}
