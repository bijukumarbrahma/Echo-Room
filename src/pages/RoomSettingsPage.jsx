import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Clock,
  Copy,
  Loader2,
  Shield,
  Trash2,
} from 'lucide-react';
import { Navbar } from '../components/layout/Navbar';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { Toast } from '../components/ui/Toast';
import { Toggle } from '../components/ui/Toggle';
import {
  MESSAGE_EXPIRATION_OPTIONS,
  ROOM_EXPIRATION_OPTIONS,
} from '../constants/room';
import { useCountdown } from '../hooks/useCountdown';
import { useRoom } from '../hooks/useRoom';
import { useToast } from '../hooks/useToast';
import { destroyRoom, updateRoomSettings } from '../services/roomService';
import {
  buildInviteUrl,
  copyTextToClipboard,
  formatCountdown,
} from '../utils/format';
import { validateRoomName } from '../utils/validation';

export function RoomSettingsPage() {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const { room, setRoom, membership, loading, notFound } = useRoom(roomId, {
    poll: false,
  });
  const { toast, showToast, dismissToast } = useToast();
  const { remainingMs, isExpired } = useCountdown(room?.expiresAt);

  const [name, setName] = useState('');
  const [nameError, setNameError] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [resetExpiry, setResetExpiry] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [allowNewParticipants, setAllowNewParticipants] = useState(true);
  const [messageExpirationMinutes, setMessageExpirationMinutes] = useState(0);

  const [saving, setSaving] = useState(false);
  const [destroyOpen, setDestroyOpen] = useState(false);
  const [destroying, setDestroying] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!room) return;
    setName(room.name);
    setDurationMinutes(room.durationMinutes || 60);
    setIsLocked(Boolean(room.isLocked));
    setAllowNewParticipants(room.allowNewParticipants !== false);
    setMessageExpirationMinutes(Number(room.messageExpirationMinutes || 0));
  }, [
    room?.id,
    room?.name,
    room?.durationMinutes,
    room?.isLocked,
    room?.allowNewParticipants,
    room?.messageExpirationMinutes,
  ]);

  const isOwner = Boolean(
    membership?.ownerToken &&
      room &&
      (membership.isOwner || room.ownerId === membership.participantId)
  );

  const handleCopyInvite = async () => {
    if (!room) return;
    const ok = await copyTextToClipboard(buildInviteUrl(room.id));
    if (ok) {
      setCopied(true);
      showToast('Invitation link copied');
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleSave = async (event) => {
    event.preventDefault();
    if (!room || !isOwner) return;

    const validationError = validateRoomName(name);
    if (validationError) {
      setNameError(validationError);
      return;
    }

    setNameError('');
    setSaving(true);

    const result = await updateRoomSettings(
      room.id,
      {
        name,
        isLocked,
        allowNewParticipants,
        messageExpirationMinutes: Number(messageExpirationMinutes),
        ...(resetExpiry ? { durationMinutes: Number(durationMinutes) } : {}),
      },
      membership?.username || 'Room owner'
    );

    setSaving(false);

    if (!result.ok) {
      showToast(result.error || 'Could not save settings');
      return;
    }

    setRoom(result.room);
    setResetExpiry(false);
    showToast('Room settings saved');
  };

  const handleDestroy = async () => {
    if (!room || !isOwner) return;
    setDestroying(true);
    const result = await destroyRoom(room.id);
    setDestroying(false);

    if (!result.ok) {
      showToast(result.error || 'Could not destroy room');
      return;
    }

    setDestroyOpen(false);
    navigate('/');
  };

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-white">
        <Loader2 className="h-5 w-5 animate-spin text-zinc-400" />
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
          <h1 className="text-xl font-semibold text-[#111111]">Room not found</h1>
          <p className="mt-2 text-sm text-zinc-500">
            This room may have expired or been permanently destroyed.
          </p>
          <div className="mt-6">
            <Button size="sm" onClick={() => navigate('/')}>
              Return home
            </Button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar minimal />

      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              to={`/room/${room.id}`}
              className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 transition-colors hover:text-[#111111]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to chat room
            </Link>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-semibold tracking-tight text-[#111111]">
                Room settings
              </h1>
              {isOwner ? (
                <Badge variant="violet">
                  <Shield className="h-2.5 w-2.5" />
                  Owner
                </Badge>
              ) : (
                <Badge variant="outline">View only</Badge>
              )}
            </div>
            <p className="mt-1.5 flex items-center gap-2 text-xs text-zinc-500">
              <span className="font-mono">{room.id}</span>
              <span>·</span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Clock className="h-3 w-3" />
                {isExpired ? 'Expired' : `${formatCountdown(remainingMs)} remaining`}
              </span>
            </p>
          </div>

          <Button variant="secondary" size="sm" onClick={handleCopyInvite}>
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#8B5CF6]" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy invite link
              </>
            )}
          </Button>
        </div>

        {!isOwner && (
          <div className="mb-6 rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-xs leading-relaxed text-zinc-600">
            Only the room creator can modify settings or destroy this room. Create your
            own room to manage owner controls.
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-8">
          {/* General section */}
          <section className="rounded-xl border border-zinc-200 bg-white p-5 sm:p-6">
            <h2 className="text-sm font-semibold text-[#111111]">General</h2>
            <p className="mt-1 text-xs text-zinc-500">
              Update how this room appears to current and invited participants.
            </p>

            <div className="mt-5 space-y-5">
              <Input
                id="settings-room-name"
                label="Room name"
                value={name}
                disabled={!isOwner}
                onChange={(e) => {
                  setName(e.target.value);
                  if (nameError) setNameError('');
                }}
                error={nameError}
                maxLength={48}
              />

              <div className="space-y-2.5">
                <Toggle
                  id="toggle-reset-expiry"
                  checked={resetExpiry}
                  disabled={!isOwner}
                  onChange={setResetExpiry}
                  label="Reset room expiration timer"
                  description="Start a fresh countdown from the moment you save changes."
                />
                {resetExpiry && (
                  <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-4">
                    {ROOM_EXPIRATION_OPTIONS.map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        disabled={!isOwner}
                        onClick={() => setDurationMinutes(option.value)}
                        className={`h-9 rounded-lg border text-xs font-medium transition-colors ${
                          durationMinutes === option.value
                            ? 'border-[#111111] bg-[#111111] text-white'
                            : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 hover:bg-zinc-50'
                        }`}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Access & Privacy */}
          <section className="rounded-xl border border-zinc-200 bg-white p-5 sm:p-6">
            <h2 className="text-sm font-semibold text-[#111111]">Access & privacy</h2>
            <p className="mt-1 text-xs text-zinc-500">
              Control who can enter and how long newly sent messages persist.
            </p>

            <div className="mt-5 divide-y divide-zinc-200/80">
              <div className="pb-5">
                <Toggle
                  id="toggle-lock-room"
                  checked={isLocked}
                  disabled={!isOwner}
                  onChange={setIsLocked}
                  label="Lock room"
                  description="Immediately blocks all new joins. Existing participants can keep chatting."
                />
              </div>

              <div className="py-5">
                <Toggle
                  id="toggle-allow-new"
                  checked={allowNewParticipants}
                  disabled={!isOwner}
                  onChange={setAllowNewParticipants}
                  label="Allow new participants"
                  description="Disable to pause incoming invite links without fully locking the room."
                />
              </div>

              <div className="pt-5">
                <Select
                  id="message-expiration"
                  label="Message expiration"
                  value={messageExpirationMinutes}
                  disabled={!isOwner}
                  onChange={(e) => setMessageExpirationMinutes(Number(e.target.value))}
                  options={MESSAGE_EXPIRATION_OPTIONS}
                  hint="Applies to messages sent after saving. Expired messages vanish automatically."
                />
              </div>
            </div>
          </section>

          {isOwner && (
            <div className="flex items-center justify-end gap-3">
              <Button
                variant="secondary"
                size="md"
                onClick={() => navigate(`/room/${room.id}`)}
              >
                Cancel
              </Button>
              <Button type="submit" loading={saving}>
                Save changes
              </Button>
            </div>
          )}
        </form>

        {/* Danger zone */}
        <section className="mt-10 rounded-xl border border-zinc-300 bg-zinc-50/60 p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-semibold text-[#111111]">Destroy room</h2>
              <p className="mt-1 text-xs leading-relaxed text-zinc-500">
                Permanently deletes this room, participant list, and all messages for
                everyone. This action cannot be undone.
              </p>
            </div>
            <Button
              variant="destructive"
              size="sm"
              disabled={!isOwner}
              onClick={() => setDestroyOpen(true)}
              className="shrink-0"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Destroy room
            </Button>
          </div>
        </section>
      </main>

      <ConfirmDialog
        open={destroyOpen}
        title="Destroy this room permanently?"
        description={`All messages and metadata for "${room.name}" (${room.id}) will be erased immediately for everyone. Invitation links will stop working.`}
        confirmLabel="Yes, destroy room"
        cancelLabel="Keep room"
        destructive
        loading={destroying}
        onConfirm={handleDestroy}
        onClose={() => setDestroyOpen(false)}
      />

      <Toast toast={toast} onDismiss={dismissToast} />
    </div>
  );
}
