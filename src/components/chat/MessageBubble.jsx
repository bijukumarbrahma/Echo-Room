import { Clock, Download, FileText } from 'lucide-react';
import { formatFileSize, formatRelativeExpiry, formatTimestamp } from '../../utils/format';

export function MessageBubble({ message, isOwn, showHeader = true }) {
  if (message.type === 'system') {
    return (
      <div className="my-3 flex justify-center px-2">
        <p className="rounded-full border border-zinc-200/80 bg-zinc-50 px-3 py-1 text-center text-[11px] font-medium text-zinc-500">
          {message.text}
        </p>
      </div>
    );
  }

  const attachment = message.attachment;
  const isImage = attachment?.type?.startsWith('image/') && Boolean(attachment?.dataUrl);

  return (
    <div className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'} ${showHeader ? 'mt-4' : 'mt-1'}`}>
      {showHeader && (
        <div
          className={`mb-1 flex items-center gap-1.5 px-1 text-[11px] ${
            isOwn ? 'flex-row-reverse' : ''
          }`}
        >
          <span className="font-medium text-[#111111]">
            {isOwn ? 'You' : message.senderName}
          </span>
          {message.senderIsOwner && !isOwn && (
            <span className="rounded bg-[#8B5CF6]/12 px-1.5 py-px text-[10px] font-medium text-[#8B5CF6]">
              Owner
            </span>
          )}
          <span className="text-zinc-400">{formatTimestamp(message.createdAt)}</span>
        </div>
      )}

      <div
        className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed sm:max-w-[70%] ${
          isOwn
            ? 'rounded-tr-sm bg-[#111111] text-white'
            : 'rounded-tl-sm border border-zinc-200/80 bg-zinc-50 text-[#111111]'
        }`}
      >
        {attachment && (
          <div className={message.text ? 'mb-2' : ''}>
            {isImage ? (
              <a
                href={attachment.dataUrl}
                download={attachment.name}
                className="block overflow-hidden rounded-xl border border-zinc-200/30"
              >
                <img
                  src={attachment.dataUrl}
                  alt={attachment.name}
                  className="max-h-56 w-full object-cover"
                />
                <div
                  className={`flex items-center justify-between gap-2 px-2.5 py-1.5 text-[11px] ${
                    isOwn ? 'bg-white/10 text-zinc-200' : 'bg-white text-zinc-600'
                  }`}
                >
                  <span className="truncate">{attachment.name}</span>
                  <span className="shrink-0">{formatFileSize(attachment.size)}</span>
                </div>
              </a>
            ) : (
              <div
                className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 ${
                  isOwn
                    ? 'border-white/15 bg-white/10 text-white'
                    : 'border-zinc-200 bg-white text-[#111111]'
                }`}
              >
                <FileText className="h-4 w-4 shrink-0 opacity-75" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium">{attachment.name}</p>
                  <p className={`text-[10px] ${isOwn ? 'text-zinc-300' : 'text-zinc-500'}`}>
                    {formatFileSize(attachment.size)}
                  </p>
                </div>
                {attachment.dataUrl && (
                  <a
                    href={attachment.dataUrl}
                    download={attachment.name}
                    className={`rounded-md p-1 transition-colors ${
                      isOwn ? 'hover:bg-white/15' : 'hover:bg-zinc-100'
                    }`}
                    aria-label={`Download ${attachment.name}`}
                  >
                    <Download className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            )}
          </div>
        )}

        {message.text && (
          <p className="whitespace-pre-wrap break-words">{message.text}</p>
        )}
      </div>

      {message.expiresAt && (
        <span className="mt-1 inline-flex items-center gap-1 px-1 text-[10px] text-zinc-400">
          <Clock className="h-2.5 w-2.5" />
          {formatRelativeExpiry(message.expiresAt)}
        </span>
      )}
    </div>
  );
}
