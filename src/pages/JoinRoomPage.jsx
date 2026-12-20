import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Shuffle,
  Users,
} from 'lucide-react';
import { Navbar } from '../components/layout/Navbar';
import { Footer } from '../components/layout/Footer';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import {
  getRoomPreview,
  listActiveRooms,
  validateAndJoinRoom,
} from '../services/roomService';
import { extractRoomId, formatRelativeExpiry } from '../utils/format';
import { generateAlias } from '../utils/id';
import { validateRoomIdInput, validateUsername } from '../utils/validation';

export function JoinRoomPage() {
  const { roomId: paramRoomId } = useParams();
  const navigate = useNavigate();

  const [roomInput, setRoomInput] = useState(paramRoomId || '');
  const [username, setUsername] = useState(() => generateAlias());
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [preview, setPreview] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [activeRooms, setActiveRooms] = useState([]);

  useEffect(() => {
    if (paramRoomId) {
      setRoomInput(paramRoomId);
    }
  }, [paramRoomId]);

  useEffect(() => {
    let mounted = true;
    listActiveRooms().then((rooms) => {
      if (mounted) setActiveRooms(rooms);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const parsedRoomId = useMemo(() => extractRoomId(roomInput), [roomInput]);

  useEffect(() => {
    if (parsedRoomId.length < 4) {
      setPreview(null);
      setPreviewLoading(false);
      return undefined;
    }

    let cancelled = false;
    setPreviewLoading(true);
    const timer = window.setTimeout(async () => {
      const result = await getRoomPreview(parsedRoomId);
      if (!cancelled) {
        setPreview(result);
        setPreviewLoading(false);
      }
    }, 220);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [parsedRoomId]);

  const needsPassword = Boolean(preview?.hasPassword && !preview?.isReturningMember);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');

    const nextErrors = {
      roomInput: validateRoomIdInput(roomInput),
      username: validateUsername(username),
    };

    if (needsPassword && !password) {
      nextErrors.password = 'Enter the room password to join.';
    }

    if (nextErrors.roomInput || nextErrors.username || nextErrors.password) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);

    const result = await validateAndJoinRoom({
      roomId: parsedRoomId,
      username,
      password,
    });

    setSubmitting(false);

    if (!result.ok) {
      if (result.needsPassword) {
        setErrors((prev) => ({ ...prev, password: result.error }));
      } else {
        setFormError(result.error);
      }
      return;
    }

    navigate(`/room/${result.room.id}`);
  };

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar />

      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-4 py-12 sm:px-6 sm:py-16">
        <Link
          to="/"
          className="mb-8 inline-flex w-fit items-center gap-1.5 text-xs font-medium text-zinc-500 transition-colors hover:text-[#111111]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to home
        </Link>

        <h1 className="text-2xl font-semibold tracking-tight text-[#111111] sm:text-[28px]">
          Join a room
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-zinc-500">
          Paste a room ID or invitation link from a friend and pick a temporary username.
        </p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-5" noValidate>
          <Input
            id="room-id-input"
            label="Room ID or invitation link"
            placeholder="echo-7x4m-k9p2 or paste link"
            value={roomInput}
            onChange={(e) => {
              setRoomInput(e.target.value);
              setFormError('');
              if (errors.roomInput) setErrors((prev) => ({ ...prev, roomInput: '' }));
            }}
            error={errors.roomInput}
            inputClassName="font-mono text-xs"
            autoFocus={!paramRoomId}
          />

          {/* Live room preview indicator */}
          {previewLoading && parsedRoomId.length >= 4 && !preview && (
            <div className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50/80 px-3.5 py-2.5 text-xs text-zinc-500">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-zinc-400" />
              Checking room…
            </div>
          )}

          {preview && (
            <div className="animate-fade-in flex items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-zinc-50/80 px-3.5 py-2.5">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="truncate text-xs font-semibold text-[#111111]">
                    {preview.name}
                  </span>
                  {preview.isSample && <Badge variant="violet">Live</Badge>}
                  {preview.isLocked && <Badge variant="dark">Locked</Badge>}
                </div>
                <p className="mt-0.5 text-[11px] text-zinc-500">
                  {preview.participantCount}/{preview.maxParticipants} online ·{' '}
                  {formatRelativeExpiry(preview.expiresAt)}
                </p>
              </div>
              {preview.hasPassword && !preview.isReturningMember && (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-zinc-200 bg-white px-2 py-1 text-[11px] font-medium text-zinc-600">
                  <Lock className="h-3 w-3" />
                  Protected
                </span>
              )}
              {preview.isReturningMember && (
                <Badge variant="violet">Returning</Badge>
              )}
            </div>
          )}

          <Input
            id="join-username"
            label="Anonymous username"
            placeholder="Choose an alias"
            value={username}
            onChange={(e) => {
              setUsername(e.target.value);
              if (errors.username) setErrors((prev) => ({ ...prev, username: '' }));
            }}
            error={errors.username}
            maxLength={24}
            rightElement={
              <button
                type="button"
                onClick={() => {
                  setUsername(generateAlias());
                  setErrors((prev) => ({ ...prev, username: '' }));
                }}
                className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-[#111111]"
                aria-label="Generate random username"
              >
                <Shuffle className="h-3.5 w-3.5" />
              </button>
            }
          />

          {needsPassword && (
            <Input
              id="join-password"
              type={showPassword ? 'text' : 'password'}
              label="Room password"
              placeholder="Enter password to unlock"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setFormError('');
                if (errors.password) setErrors((prev) => ({ ...prev, password: '' }));
              }}
              error={errors.password}
              icon={Lock}
              autoFocus={Boolean(paramRoomId)}
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-[#111111]"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <EyeOff className="h-3.5 w-3.5" />
                  ) : (
                    <Eye className="h-3.5 w-3.5" />
                  )}
                </button>
              }
            />
          )}

          {formError && (
            <div
              role="alert"
              className="rounded-lg border border-[#111111] bg-zinc-50 px-3.5 py-2.5 text-xs font-medium text-[#111111]"
            >
              {formError}
            </div>
          )}

          <div className="pt-2">
            <Button type="submit" size="lg" loading={submitting} className="w-full">
              Join Room
              {!submitting && <ArrowRight className="h-4 w-4" />}
            </Button>
          </div>
        </form>

        {/* Public shared live room */}
        {activeRooms.length > 0 && (
          <section className="mt-10 border-t border-zinc-200/80 pt-7">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Open live room
              </h2>
              <span className="text-[11px] text-zinc-400">Shared across devices</span>
            </div>

            <div className="divide-y divide-zinc-200/80 rounded-xl border border-zinc-200">
              {activeRooms.map((item) => {
                const selected = parsedRoomId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setRoomInput(item.id);
                      setPassword('');
                      setFormError('');
                      setErrors({});
                    }}
                    className={`flex w-full items-center justify-between gap-3 px-3.5 py-3 text-left transition-colors first:rounded-t-xl last:rounded-b-xl ${
                      selected ? 'bg-[#8B5CF6]/6' : 'bg-white hover:bg-zinc-50'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-medium text-[#111111]">
                          {item.name}
                        </span>
                        <Badge variant="violet">Live</Badge>
                        {item.hasPassword && <Lock className="h-3 w-3 text-zinc-400" />}
                        {item.isLocked && <Badge variant="outline">Locked</Badge>}
                      </div>
                      <p className="mt-0.5 font-mono text-[11px] text-zinc-400">
                        {item.id}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-3 text-xs text-zinc-500">
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Users className="h-3.5 w-3.5 text-zinc-400" />
                        {item.participantCount}/{item.maxParticipants}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}
