import { useEffect, useRef, useState } from 'react';
import { ArrowDown, MessageSquare } from 'lucide-react';
import { EmptyState } from '../ui/EmptyState';
import { MessageBubble } from './MessageBubble';
import { TypingIndicator } from './TypingIndicator';

export function MessageList({ messages = [], currentUserId, typingUsers = [] }) {
  const containerRef = useRef(null);
  const bottomRef = useRef(null);
  const [showScrollButton, setShowScrollButton] = useState(false);

  const isNearBottom = () => {
    const el = containerRef.current;
    if (!el) return true;
    return el.scrollHeight - el.scrollTop - el.clientHeight < 140;
  };

  useEffect(() => {
    if (isNearBottom()) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages.length, typingUsers.length]);

  const handleScroll = () => {
    setShowScrollButton(!isNearBottom());
  };

  const scrollToBottom = () => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    setShowScrollButton(false);
  };

  return (
    <div className="relative flex-1 min-h-0">
      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="minimal-scroll h-full overflow-y-auto px-4 py-4 sm:px-6"
      >
        <div className="mx-auto flex min-h-full max-w-3xl flex-col">
          {messages.length === 0 ? (
            <div className="my-auto">
              <EmptyState
                icon={MessageSquare}
                title="No messages yet"
                description="Send the first message below. Everything here disappears when the room expires."
              />
            </div>
          ) : (
            <div className="flex flex-1 flex-col justify-end">
              {messages.map((msg, index) => {
                const prev = index > 0 ? messages[index - 1] : null;
                const showHeader =
                  msg.type === 'user' &&
                  (!prev ||
                    prev.type !== 'user' ||
                    prev.senderId !== msg.senderId ||
                    msg.createdAt - prev.createdAt > 5 * 60 * 1000);

                return (
                  <MessageBubble
                    key={msg.id}
                    message={msg}
                    isOwn={msg.senderId === currentUserId}
                    showHeader={showHeader}
                  />
                );
              })}
              <div className="mt-2 min-h-[28px]">
                <TypingIndicator usernames={typingUsers} />
              </div>
              <div ref={bottomRef} />
            </div>
          )}
        </div>
      </div>

      {showScrollButton && (
        <button
          type="button"
          onClick={scrollToBottom}
          className="animate-fade-in absolute bottom-3 left-1/2 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-[#111111] shadow-md transition-colors hover:bg-zinc-50"
        >
          <ArrowDown className="h-3.5 w-3.5" />
          Latest
        </button>
      )}
    </div>
  );
}
