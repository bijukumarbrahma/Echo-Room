import { Link } from 'react-router-dom';
import {
  Clock,
  Lock,
  Settings,
  Shield,
  Unlock,
  X,
} from 'lucide-react';
import { Avatar } from '../ui/Avatar';
import { Badge } from '../ui/Badge';
import { formatCountdown } from '../../utils/format';

export function ParticipantSidebar({
  room,
  currentUserId,
  typingUsers = [],
  remainingMs,
  isExpired,
  connectionStatus,
  isOwner,
  open,
  onClose,
  onToggleLock,
  onCopyInvite,
}) {
  const sortedParticipants = [...(room.participants || [])].sort((a, b) => {
    if (a.id === currentUserId) return -1;
    if (b.id === currentUserId) return 1;
    if (a.isOnline !== b.isOnline) return a.isOnline ? -1 : 1;
    if (a.isOwner !== b.isOwner) return a.isOwner ? -1 : 1;
    return a.username.localeCompare(b.username);
  });

  const onlineCount = sortedParticipants.filter((p) => p.isOnline).length;
  const msgExpiry = room.messageExpirationMinutes || 0;

  const content = (
    <div className="flex h-full flex-col bg-white">
      <div className="flex h-15 shrink-0 items-center justify-between border-b border-zinc-200/80 px-4">
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
            Participants
          </h2>
          <p className="text-[11px] text-zinc-400 tabular-nums">
            {onlineCount} online · {room.maxParticipants} max
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-[#111111]"
          aria-label="Close sidebar"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="minimal-scroll flex-1 overflow-y-auto px-3 py-3">
        {/* Connection status notice */}
        <div className="mb-4 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2.5">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#111111]">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                connectionStatus === 'connected' ? 'bg-[#8B5CF6]' : 'bg-zinc-400'
              }`}
            />
            {connectionStatus === 'connected'
              ? 'Live room connected'
              : connectionStatus === 'error'
              ? 'Reconnecting…'
              : 'Connecting…'}
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-zinc-500">
            {connectionStatus === 'connected'
              ? 'Share the invite link so anyone can join and reply from any device.'
              : 'Checking connection to the live room server.'}
          </p>
        </div>

        {/* Participant list */}
        <ul className="space-y-1">
          {sortedParticipants.map((participant) => {
            const isSelf = participant.id === currentUserId;
            const isTyping = typingUsers.includes(participant.username);

            return (
              <li
                key={participant.id}
                className="flex items-center gap-2.5 rounded-lg px-2 py-2 transition-colors hover:bg-zinc-50"
              >
                <Avatar
                  name={participant.username}
                  isOwner={participant.isOwner}
                  isSelf={isSelf}
                  isOnline={participant.isOnline}
                  size="sm"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-xs font-medium text-[#111111]">
                      {participant.username}
                    </span>
                    {isSelf && (
                      <span className="text-[10px] font-medium text-zinc-400">(you)</span>
                    )}
                  </div>
                  <p className="text-[10px] text-zinc-400">
                    {isTyping
                      ? 'typing…'
                      : participant.isOnline
                      ? participant.isOwner
                        ? 'Owner · Online'
                        : 'Online'
                      : 'Away'}
                  </p>
                </div>
                {participant.isOwner && (
                  <Badge variant="violet" className="px-1.5 text-[10px]">
                    <Shield className="h-2.5 w-2.5" />
                    Host
                  </Badge>
                )}
              </li>
            );
          })}
        </ul>

        {/* Mobile countdown + room rules */}
        <div className="mt-5 space-y-2 border-t border-zinc-200/80 pt-4">
          <p className="px-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            Room details
          </p>
          <div className="space-y-2 px-1 text-xs">
            <div className="flex items-center justify-between text-zinc-600">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-zinc-400" />
                Expires in
              </span>
              <span className="font-medium tabular-nums text-[#111111]">
                {isExpired ? 'Expired' : formatCountdown(remainingMs)}
              </span>
            </div>
            <div className="flex items-center justify-between text-zinc-600">
              <span>Message lifetime</span>
              <span className="font-medium text-[#111111]">
                {msgExpiry === 0
                  ? 'Room lifetime'
                  : msgExpiry >= 60
                  ? `${msgExpiry / 60}h`
                  : `${msgExpiry}m`}
              </span>
            </div>
            <div className="flex items-center justify-between text-zinc-600">
              <span>Access</span>
              <span className="font-medium text-[#111111]">
                {room.isLocked
                  ? 'Locked'
                  : !room.allowNewParticipants
                  ? 'Paused'
                  : room.hasPassword
                  ? 'Password'
                  : 'Open link'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Owner controls footer */}
      <div className="shrink-0 space-y-2 border-t border-zinc-200/80 p-3">
        {isOwner ? (
          <>
            <button
              type="button"
              onClick={onToggleLock}
              className="flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-zinc-200 bg-white text-xs font-medium text-[#111111] transition-colors hover:bg-zinc-50"
            >
              {room.isLocked ? (
                <>
                  <Unlock className="h-3.5 w-3.5" />
                  Unlock room
                </>
              ) : (
                <>
                  <Lock className="h-3.5 w-3.5" />
                  Lock room
                </>
              )}
            </button>
            <Link
              to={`/room/${room.id}/settings`}
              className="flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-[#111111] text-xs font-medium text-white transition-colors hover:bg-[#27272A]"
            >
              <Settings className="h-3.5 w-3.5" />
              Room settings
            </Link>
          </>
        ) : (
          <button
            type="button"
            onClick={onCopyInvite}
            className="flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-zinc-200 bg-white text-xs font-medium text-[#111111] transition-colors hover:bg-zinc-50"
          >
            Copy invite link
          </button>
        )}
      </div>
    </div>
  );

  if (!open) return null;

  return (
    <>
      {/* Desktop docked sidebar */}
      <aside className="hidden w-72 shrink-0 border-l border-zinc-200/80 lg:block">
        {content}
      </aside>

      {/* Mobile / tablet overlay drawer */}
      <div
        className="fixed inset-0 z-40 flex justify-end bg-[#111111]/25 backdrop-blur-[1px] lg:hidden"
        onClick={onClose}
      >
        <aside
          className="h-full w-72 max-w-[85vw] border-l border-zinc-200 bg-white shadow-xl"
          onClick={(e) => e.stopPropagation()}
        >
          {content}
        </aside>
      </div>
    </>
  );
}
