export function TypingIndicator({ usernames = [] }) {
  if (!usernames.length) return null;

  const label =
    usernames.length === 1
      ? `${usernames[0]} is typing`
      : `${usernames.slice(0, 2).join(', ')} are typing`;

  return (
    <div className="flex items-center gap-2 px-1 py-1 text-xs text-zinc-500" role="status">
      <span className="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-white px-2.5 py-1.5">
        <span className="typing-dot h-1.5 w-1.5 rounded-full bg-[#8B5CF6]" />
        <span className="typing-dot h-1.5 w-1.5 rounded-full bg-[#8B5CF6]" />
        <span className="typing-dot h-1.5 w-1.5 rounded-full bg-[#8B5CF6]" />
      </span>
      <span className="truncate">{label}</span>
    </div>
  );
}
