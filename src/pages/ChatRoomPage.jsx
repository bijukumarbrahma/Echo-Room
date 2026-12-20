import { useEffect, useMemo, useState } from 'react';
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
import { useSocket } from '../hooks/useSocket';
import { useToast } from '../hooks/useToast';
import {
  addMessage,
  leaveRoom,
  updateRoomSettings,
} from '../services/roomService';
import { buildInviteUrl, copyTextToClipboard } from '../utils/format';

export function ChatRoomPage() {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const { room, membership, loading } = useRoom(roomId);
  const { toast, showToast, dismissToast } = useToast();

  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [leaveDialogOpen, setLeaveDialogOpen] = useState(false);
  const [mockTypingUsers, setMockTypingUsers] = useState([]);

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
  const { connectionStatus, emitTyping } = useSocket(
    room?.id,
    membership?.username || ''
  );

  // Subtle mock typing indicator strictly when previewing rooms with mock participants
  useEffect(() => {
    if (!room || isExpired || connectionStatus === 'connected') {
      setMockTypingUsers([]);
      return undefined;
    }

    const mockPeers = (room.participants || []).filter(
      (p) => p.isMock && p.isOnline && p.id !== membership?.participantId
    );
    if (mockPeers.length === 0) {
      setMockTypingUsers([]);
      return undefined;
    }

    let timeoutId;
    const cycle = () => {
      const peer = mockPeers[Math.floor(Math.random() * mockPeers.length)];
      setMockTypingUsers([peer.username]);
      timeoutId = window.setTimeout(() => {
        setMockTypingUsers([]);
        timeoutId = window.setTimeout(cycle, 6500);
      }, 2800);
    };

    timeoutId = window.setTimeout(cycle, 2200);
    return () => window.clearTimeout(timeoutId);
  }, [room?.id, room?.participants?.length, isExpired, connectionStatus, membership?.participantId]);

  const onlineCount = useMemo(
    () => (room?.participants || []).filter((p) => p.isOnline).length,
    [room?.participants]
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

  const handleSendMessage = ({ text, attachment }) => {
    if (!room || !membership || isExpired) return;
    addMessage(room.id, {
      senderId: membership.participantId,
      senderName: membership.username,
      senderIsOwner: isOwner,
      text,
      attachment,
    });
  };

  const handleToggleLock = () => {
    if (!room || !isOwner) return;
    const nextLocked = !room.isLocked;
    updateRoomSettings(room.id, { isLocked: nextLocked }, membership?.username || 'Owner');
    showToast(nextLocked ? 'Room locked' : 'Room unlocked');
  };

  const handleConfirmLeave = () => {
    if (room && membership) {
      leaveRoom(room.id, membership.participantId, membership.username);
    }
    setLeaveDialogOpen(false);
    navigate('/');
  };

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-white">
        <Loader2 className="h-5 w-5 animate-spin text-zinc-400" />
        <p className="mt-3 text-xs text-zinc-500">Loading room…</p>
      </div>
    );
  }

  if (!room) {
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
            This room may have expired, been destroyed, or only exists in another
            browser while running in local preview mode.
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

  if (!membership) {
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

      <div className="flex min-h-0 flex-1 overflow-hidden">
        <main className="flex min-w-0 flex-1 flex-col bg-white">
          <MessageList
            messages={room.messages}
            currentUserId={membership.participantId}
            typingUsers={mockTypingUsers}
          />
          <Composer
            disabled={isExpired}
            placeholder={
              isExpired
                ? 'Room expired — create a new room to continue'
                : `Message ${room.name}…`
            }
            onSend={handleSendMessage}
            onTyping={emitTyping}
          />
        </main>

        <ParticipantSidebar
          room={room}
          currentUserId={membership.participantId}
          typingUsers={mockTypingUsers}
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
            ? 'You are the room owner. Leaving removes your active session, though you can rejoin via the link before the room expires.'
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
