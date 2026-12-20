import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Eye,
  EyeOff,
  Lock,
  Shuffle,
} from 'lucide-react';
import { Navbar } from '../components/layout/Navbar';
import { Footer } from '../components/layout/Footer';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import {
  PARTICIPANT_LIMIT_OPTIONS,
  ROOM_EXPIRATION_OPTIONS,
} from '../constants/room';
import { createRoom } from '../services/roomService';
import { generateAlias } from '../utils/id';
import { buildInviteUrl, copyTextToClipboard } from '../utils/format';
import {
  validatePassword,
  validateRoomName,
  validateUsername,
} from '../utils/validation';

export function CreateRoomPage() {
  const navigate = useNavigate();

  const [roomName, setRoomName] = useState('');
  const [username, setUsername] = useState(() => generateAlias());
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [maxParticipants, setMaxParticipants] = useState(10);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [createdRoom, setCreatedRoom] = useState(null);
  const [copied, setCopied] = useState(false);

  const handleGenerateAlias = () => {
    setUsername(generateAlias());
    setErrors((prev) => ({ ...prev, username: '' }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitError('');

    const nextErrors = {
      roomName: validateRoomName(roomName),
      username: validateUsername(username),
      password: validatePassword(password),
    };

    if (nextErrors.roomName || nextErrors.username || nextErrors.password) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);

    try {
      const room = await createRoom({
        name: roomName,
        username,
        durationMinutes,
        maxParticipants,
        password,
      });
      setCreatedRoom(room);
    } catch (err) {
      setSubmitError(err?.message || 'Could not create room. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const inviteUrl = createdRoom ? buildInviteUrl(createdRoom.id) : '';

  const handleCopyInvite = async () => {
    if (!inviteUrl) return;
    const ok = await copyTextToClipboard(inviteUrl);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const selectedDurationLabel =
    ROOM_EXPIRATION_OPTIONS.find((opt) => opt.value === createdRoom?.durationMinutes)
      ?.label || '';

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

        {!createdRoom ? (
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-[#111111] sm:text-[28px]">
              Create a room
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-zinc-500">
              Configure a live, temporary space. Share the generated link so anyone can
              join from any phone or browser.
            </p>

            <form onSubmit={handleSubmit} className="mt-8 space-y-5" noValidate>
              <Input
                id="room-name"
                label="Room name"
                placeholder="e.g. Design Review, Late Night Q&A"
                value={roomName}
                onChange={(e) => {
                  setRoomName(e.target.value);
                  if (errors.roomName) setErrors((prev) => ({ ...prev, roomName: '' }));
                }}
                error={errors.roomName}
                maxLength={48}
                autoFocus
              />

              <Input
                id="creator-username"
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
                    onClick={handleGenerateAlias}
                    className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-[#111111]"
                    title="Generate random username"
                    aria-label="Generate random username"
                  >
                    <Shuffle className="h-3.5 w-3.5" />
                  </button>
                }
              />

              {/* Room expiration selector */}
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-[#111111]">
                  Room expiration
                </span>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {ROOM_EXPIRATION_OPTIONS.map((option) => {
                    const active = durationMinutes === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => setDurationMinutes(option.value)}
                        className={`h-10 rounded-lg border text-xs font-medium transition-colors ${
                          active
                            ? 'border-[#111111] bg-[#111111] text-white'
                            : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 hover:bg-zinc-50'
                        }`}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <Select
                id="max-participants"
                label="Maximum participants"
                value={maxParticipants}
                onChange={(e) => setMaxParticipants(Number(e.target.value))}
                options={PARTICIPANT_LIMIT_OPTIONS}
              />

              <Input
                id="room-password"
                type={showPassword ? 'text' : 'password'}
                label="Room password (optional)"
                placeholder="Leave blank for link-only access"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errors.password) setErrors((prev) => ({ ...prev, password: '' }));
                }}
                error={errors.password}
                icon={Lock}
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

              {submitError && (
                <div
                  role="alert"
                  className="rounded-lg border border-[#111111] bg-zinc-50 px-3.5 py-2.5 text-xs font-medium text-[#111111]"
                >
                  {submitError}
                </div>
              )}

              <div className="pt-2">
                <Button type="submit" size="lg" loading={submitting} className="w-full">
                  Create Room
                  {!submitting && <ArrowRight className="h-4 w-4" />}
                </Button>
              </div>
            </form>
          </div>
        ) : (
          <div className="animate-fade-in">
            <div className="mb-5 flex h-10 w-10 items-center justify-center rounded-xl bg-[#8B5CF6]/12 text-[#8B5CF6]">
              <Check className="h-5 w-5" strokeWidth={2.25} />
            </div>

            <h1 className="text-2xl font-semibold tracking-tight text-[#111111]">
              Your room is live
            </h1>
            <p className="mt-2 text-sm text-zinc-500">
              Send this link to your friends on any device to join{' '}
              <span className="font-medium text-[#111111]">{createdRoom.name}</span>.
            </p>

            {/* Generated invitation link box */}
            <div className="mt-7 rounded-xl border border-zinc-200 bg-zinc-50/70 p-4">
              <div className="flex items-center justify-between text-[11px] font-medium text-zinc-500">
                <span>Invitation link</span>
                <span className="font-mono text-zinc-600">{createdRoom.id}</span>
              </div>

              <div className="mt-2.5 flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={inviteUrl}
                  aria-label="Room invitation link"
                  onFocus={(e) => e.target.select()}
                  className="h-9 min-w-0 flex-1 rounded-lg border border-zinc-200 bg-white px-3 font-mono text-xs text-[#111111] focus:border-[#8B5CF6] focus:outline-none"
                />
                <Button
                  variant={copied ? 'violet' : 'secondary'}
                  size="sm"
                  onClick={handleCopyInvite}
                  className="h-9 shrink-0"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </>
                  )}
                </Button>
              </div>
            </div>

            {/* Room summary */}
            <dl className="mt-5 grid grid-cols-3 gap-3 rounded-xl border border-zinc-200/80 p-4 text-xs">
              <div>
                <dt className="text-zinc-400">Expires</dt>
                <dd className="mt-0.5 font-medium text-[#111111]">
                  {selectedDurationLabel}
                </dd>
              </div>
              <div>
                <dt className="text-zinc-400">Capacity</dt>
                <dd className="mt-0.5 font-medium text-[#111111]">
                  {createdRoom.maxParticipants} max
                </dd>
              </div>
              <div>
                <dt className="text-zinc-400">Access</dt>
                <dd className="mt-0.5 font-medium text-[#111111]">
                  {createdRoom.hasPassword ? 'Password' : 'Open link'}
                </dd>
              </div>
            </dl>

            <div className="mt-7 flex flex-col gap-2.5">
              <Button
                size="lg"
                className="w-full"
                onClick={() => navigate(`/room/${createdRoom.id}`)}
              >
                Enter Room
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="w-full"
                onClick={() => {
                  setCreatedRoom(null);
                  setRoomName('');
                  setPassword('');
                  setUsername(generateAlias());
                }}
              >
                Create another room
              </Button>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
