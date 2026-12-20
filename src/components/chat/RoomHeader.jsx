import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Clock,
  Link2,
  Lock,
  LogOut,
  Settings,
  Users,
} from 'lucide-react';
import { Logo } from '../ui/Logo';
import { Badge } from '../ui/Badge';
import { formatCountdown } from '../../utils/format';

export function RoomHeader({
  room,
  onlineCount,
  remainingMs,
  isLow,
  isExpired,
  isOwner,
  sidebarOpen,
  onToggleSidebar,
  onCopyInvite,
  onLeaveClick,
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const ok = await onCopyInvite();
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <header className="flex h-15 shrink-0 items-center justify-between gap-3 border-b border-zinc-200/80 bg-white px-3 sm:px-5">
      <div className="flex min-w-0 items-center gap-3">
        <div className="hidden sm:flex">
          <Logo size="sm" showWordmark={false} />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="truncate text-sm font-semibold text-[#111111] sm:text-[15px]">
              {room.name}
            </h1>
            {room.isLocked && (
              <Badge variant="dark" className="hidden sm:inline-flex">
                <Lock className="h-2.5 w-2.5" />
                Locked
              </Badge>
            )}
            {!room.allowNewParticipants && !room.isLocked && (
              <Badge variant="outline" className="hidden md:inline-flex">
                Paused
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-2 text-[11px] text-zinc-500">
            <span className="truncate font-mono">{room.id}</span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1 sm:gap-1.5">
        {/* Expiration countdown */}
        <div
          className={`hidden items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium tabular-nums md:inline-flex ${
            isExpired
              ? 'border-[#111111] bg-[#111111] text-white'
              : isLow
              ? 'border-[#8B5CF6]/40 bg-[#8B5CF6]/8 text-[#111111]'
              : 'border-zinc-200 bg-zinc-50 text-zinc-700'
          }`}
          title="Time until room expires"
        >
          <Clock className="h-3.5 w-3.5" />
          <span>{isExpired ? 'Expired' : formatCountdown(remainingMs)}</span>
        </div>

        {/* Copy invitation link */}
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex h-8.5 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-medium text-[#111111] transition-colors hover:bg-zinc-50"
          title="Copy invitation link"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-[#8B5CF6]" />
              <span className="hidden sm:inline">Copied</span>
            </>
          ) : (
            <>
              <Link2 className="h-3.5 w-3.5 text-zinc-500" />
              <span className="hidden sm:inline">Invite</span>
            </>
          )}
        </button>

        {/* Online participant toggle */}
        <button
          type="button"
          onClick={onToggleSidebar}
          className={`inline-flex h-8.5 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors ${
            sidebarOpen
              ? 'border-[#8B5CF6]/40 bg-[#8B5CF6]/10 text-[#111111]'
              : 'border-zinc-200 bg-white text-[#111111] hover:bg-zinc-50'
          }`}
          aria-expanded={sidebarOpen}
          aria-label="Toggle participants sidebar"
        >
          <Users className="h-3.5 w-3.5" />
          <span className="tabular-nums">{onlineCount}</span>
        </button>

        {/* Owner settings link */}
        <Link
          to={`/room/${room.id}/settings`}
          className="inline-flex h-8.5 w-8.5 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 transition-colors hover:bg-zinc-50 hover:text-[#111111]"
          title={isOwner ? 'Room settings' : 'Room details & settings'}
          aria-label="Room settings"
        >
          <Settings className="h-4 w-4" />
        </Link>

        {/* Leave room */}
        <button
          type="button"
          onClick={onLeaveClick}
          className="inline-flex h-8.5 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-700 transition-colors hover:border-[#111111] hover:bg-[#111111] hover:text-white"
          aria-label="Leave room"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span className="hidden lg:inline">Leave</span>
        </button>
      </div>
    </header>
  );
}
