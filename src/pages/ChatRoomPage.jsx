import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, Clock, Loader2 } from 'lucide-react';
import { RoomHeader } from '../components/chat/RoomHeader';
import { MessageList } from '../components/chat/MessageList';
import { Composer } from '../components/chat/Composer';
import { ParticipantSidebar } from '../components/chat/ParticipantSidebar';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Button } from '../components/ui/Button';
import { Toast } from '../components/ui/Toast';
import { Navbar } from '../components/layout/Navbar';
import { useCountdown } from '../hooks/useCountdown';
import { useRoom } from '../hooks/useRoom';
import { useToast } from '../hooks/useToast';
import {
  leaveRoom,
  sendMessage,
  sendTypingStatus,
  updateRoomSettings,
} from '../services/roomService';
import { buildInviteUrl, copyTextToClipboard } from '../utils/format';

export function ChatRoomPage() {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const {
    room,
    setRoom,
    membership,
    loading,
    notFound,
    isMember,
    connectionStatus,
    refresh,
  } = useRoom(roomId);
  const { toast, showToast, dismissToast } = useToast();

  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [leaveDialogOpen, setLeaveDialogOpen] = useState(false);
  const typingThrottleRef = useRef(0);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(min-width: 1024px)');
    const handleChange = (event) => {
      if (!event.matches) setSidebarOpen(false);
    };
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  const { remainingMs, isExpired, isLow } = useCountdown(room?.expiresAt);

  const onlineCount = useMemo(
    () => (room?.participants || []).filter((p) => p.isOnline).length,
    [room?.participants]
  );

  const typingUsers = useMemo(
    () =>
      (room?.participants || [])
        .filter((p) => p.isTyping && p.id !== membership?.participantId)
        .map((p) => p.username),
    [room?.participants, membership?.participantId]
  );

  const isOwner = Boolean(
    membership && room && (membership.isOwner || room.ownerId === membership.participantId)
  );

  const handleCopyInvite = async () => {
    if (!room) return false;
    const ok = await copyTextToClipboard(buildInviteUrl(room.id));
    showToast(ok ? 'Invitation link copied' : 'Could not copy link');
    return ok;
  };

  const handleTyping = useCallback(
    (isTyping) => {
      if (!room || isExpired) return;
      const now = Date.now();
      if (isTyping && now - typingThrottleRef.current < 1800) {
        return;
      }
      typingThrottleRef.current = isTyping ? now : 0;
      sendTypingStatus(room.id, isTyping);
    },
    [room?.id, isExpired]
  );

  const handleSendMessage = async ({ text, attachment }) => {
    if (!room || !membership || isExpired) return;

    const tempId = `temp_${Date.now()}`;
    const optimisticMsg = {
      id: tempId,
      type: 'user',
      senderId: membership.participantId,
      senderName: membership.username,
      senderIsOwner: isOwner,
      text,
      attachment,
      createdAt: Date.now(),
      expiresAt: null,
    };

    setRoom((prev) =>
      prev ? { ...prev, messages: [...(prev.messages || []), optimisticMsg] } : prev
    );

    const result = await sendMessage(room.id, { text, attachment });
    if (!result.ok) {
      setRoom((prev) =>
        prev
          ? {
              ...prev,
              messages: (prev.messages || []).filter((m) => m.id !== tempId),
            }
          : prev
      );
      showToast(result.error || 'Could not send message');
      return;
    }

    setRoom((prev) => {
      if (!prev) return prev;
      const existing = prev.messages || [];
      const alreadyHasReal = existing.some((m) => m.id === result.message.id);
      if (alreadyHasReal) {
        return {
          ...prev,
          messages: existing.filter((m) => m.id !== tempId),
        };
      }
      return {
        ...prev,
        messages: existing.map((m) => (m.id === tempId ? result.message : m)),
      };
    });
    refresh({ silent: true });
  };

  const handleToggleLock = async () => {
    if (!room || !isOwner) return;
    const nextLocked = !room.isLocked;
    const result = await updateRoomSettings(
      room.id,
      { isLocked: nextLocked },
      membership?.username || 'Owner'
    );
    if (!result.ok) {
      showToast(result.error || 'Could not update lock state');
      return;
    }
    setRoom(result.room);
    showToast(nextLocked ? 'Room locked' : 'Room unlocked');
  };

  const handleConfirmLeave = async () => {
    if (room && membership) {
      await leaveRoom(room.id, membership.participantId, membership.username);
    }
    setLeaveDialogOpen(false);
    navigate('/');
  };

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-white">
        <Loader2 className="h-5 w-5 animate-spin text-zinc-400" />
        <p className="mt-3 text-xs text-zinc-500">Connecting to room…</p>
      </div>
    );
  }

  if (notFound || !room) {
    return (
      <div className="flex min-h-screen flex-col bg-white">
        <Navbar />
        <main className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center px-4 py-16 text-center">
          <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl border border-zinc-200 bg-zinc-50 text-[#111111]">
            <AlertCircle className="h-5 w-5" />
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-[#111111]">
            Room not found
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-zinc-500">
            This room may have expired or been destroyed by its owner.
          </p>
          <div className="mt-6 flex items-center gap-3">
            <Button variant="secondary" size="sm" onClick={() => navigate('/join')}>
              Join another room
            </Button>
            <Button size="sm" onClick={() => navigate('/create')}>
              Create a room
            </Button>
          </div>
        </main>
      </div>
    );
  }

  if (!membership || !isMember) {
    return (
      <div className="flex min-h-screen flex-col bg-white">
        <Navbar />
        <main className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center px-4 py-16 text-center">
          <h1 className="text-xl font-semibold tracking-tight text-[#111111]">
            Join “{room.name}”
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-zinc-500">
            Pick an anonymous username before entering{' '}
            <span className="font-mono text-xs text-zinc-700">{room.id}</span>.
          </p>
          <div className="mt-6">
            <Button onClick={() => navigate(`/join/${room.id}`)}>
              Continue to join
            </Button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-white">
      <RoomHeader
        room={room}
        onlineCount={onlineCount}
        remainingMs={remainingMs}
        isLow={isLow}
        isExpired={isExpired}
        isOwner={isOwner}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
        onCopyInvite={handleCopyInvite}
        onLeaveClick={() => setLeaveDialogOpen(true)}
      />

      {isExpired && (
        <div className="flex items-center justify-center gap-2 border-b border-zinc-200 bg-[#111111] px-4 py-2 text-xs font-medium text-white">
          <Clock className="h-3.5 w-3.5 text-[#8B5CF6]" />
          <span>This room has expired. Messaging is now closed.</span>
        </div>
      )}

      {connectionStatus === 'error' && (
        <div className="flex items-center justify-center gap-2 border-b border-zinc-200 bg-zinc-50 px-4 py-1.5 text-[11px] font-medium text-zinc-600">
          Reconnecting to live room…
        </div>
      )}

      <div className="flex min-h-0 flex-1 overflow-hidden">
        <main className="flex min-w-0 flex-1 flex-col bg-white">
          <MessageList
            messages={room.messages}
            currentUserId={membership.participantId}
            typingUsers={typingUsers}
          />
          <Composer
            disabled={isExpired}
            placeholder={
              isExpired
                ? 'Room expired — create a new room to continue'
                : `Message ${room.name}…`
            }
            onSend={handleSendMessage}
            onTyping={handleTyping}
          />
        </main>

        <ParticipantSidebar
          room={room}
          currentUserId={membership.participantId}
          typingUsers={typingUsers}
          remainingMs={remainingMs}
          isExpired={isExpired}
          connectionStatus={connectionStatus}
          isOwner={isOwner}
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          onToggleLock={handleToggleLock}
          onCopyInvite={handleCopyInvite}
        />
      </div>

      <ConfirmDialog
        open={leaveDialogOpen}
        title="Leave this room?"
        description={
          isOwner
            ? 'You are the room owner. Leaving marks you offline, and you can rejoin via the link before the room expires.'
            : 'You will be disconnected from this temporary conversation. You can rejoin with the invitation link while the room is active.'
        }
        confirmLabel="Leave room"
        destructive={false}
        onConfirm={handleConfirmLeave}
        onClose={() => setLeaveDialogOpen(false)}
      />

      <Toast toast={toast} onDismiss={dismissToast} />
    </div>
  );
}
