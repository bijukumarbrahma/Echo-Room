import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Clock,
  Link2,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { Navbar } from '../components/layout/Navbar';
import { Footer } from '../components/layout/Footer';
import { SAMPLE_ROOM_ID } from '../constants/room';

const FEATURES = [
  {
    icon: ShieldCheck,
    title: 'Zero registration',
    description:
      'Pick a temporary alias and start talking immediately. No email, phone number, or persistent profile.',
  },
  {
    icon: Clock,
    title: 'Self-destructing rooms',
    description:
      'Every room runs on a fixed timer—15 minutes up to 24 hours—with optional per-message expiration.',
  },
  {
    icon: Link2,
    title: 'Private invite links',
    description:
      'Share a single URL to bring people in. Lock the room or pause new arrivals at any moment.',
  },
];

export function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-[#111111]">
      <Navbar />

      <main className="flex-1">
        {/* Hero */}
        <section className="mx-auto max-w-4xl px-4 pb-16 pt-20 text-center sm:px-6 sm:pt-28 md:pb-24">
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-xs font-medium text-zinc-600">
            <span className="h-1.5 w-1.5 rounded-full bg-[#8B5CF6]" />
            Anonymous temporary messaging
          </div>

          <h1 className="mx-auto max-w-3xl text-4xl font-semibold leading-[1.08] tracking-[-0.035em] text-[#111111] sm:text-5xl md:text-[58px]">
            Conversations that leave no trace.
          </h1>

          <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-zinc-500 sm:text-[17px]">
            EchoRoom creates private, expiring chat rooms without accounts or message
            history. Open a room, share the link, and let it vanish when you are done.
          </p>

          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              to="/create"
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#111111] px-6 text-sm font-medium text-white shadow-[0_1px_2px_rgba(17,17,17,0.12)] transition-colors hover:bg-[#27272A] sm:w-auto"
            >
              Create a Room
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/join"
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-zinc-200 bg-white px-6 text-sm font-medium text-[#111111] transition-colors hover:border-zinc-300 hover:bg-zinc-50 sm:w-auto"
            >
              Join a Room
            </Link>
          </div>

          <p className="mt-5 text-xs text-zinc-400">
            Want to test right away?{' '}
            <Link
              to={`/join/${SAMPLE_ROOM_ID}`}
              className="font-medium text-zinc-600 underline decoration-zinc-300 underline-offset-4 transition-colors hover:text-[#111111] hover:decoration-[#8B5CF6]"
            >
              Open the live community room
            </Link>
          </p>
        </section>

        {/* Minimal Product Preview */}
        <section className="mx-auto max-w-4xl px-4 pb-20 sm:px-6 md:pb-28">
          <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-[0_20px_50px_-24px_rgba(17,17,17,0.12)]">
            {/* Mock window bar */}
            <div className="flex items-center justify-between border-b border-zinc-200/80 bg-zinc-50/70 px-4 py-3 sm:px-5">
              <div className="flex items-center gap-2.5">
                <span className="h-2 w-2 rounded-full bg-[#8B5CF6]" />
                <span className="text-xs font-semibold text-[#111111]">Product Sync</span>
                <span className="hidden font-mono text-[11px] text-zinc-400 sm:inline">
                  {SAMPLE_ROOM_ID}
                </span>
              </div>
              <div className="flex items-center gap-2 text-[11px] font-medium text-zinc-500">
                <span className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-white px-2 py-1 tabular-nums">
                  <Clock className="h-3 w-3" />
                  54:12
                </span>
                <span className="hidden items-center gap-1 rounded-md border border-zinc-200 bg-white px-2 py-1 sm:inline-flex">
                  <Lock className="h-3 w-3" />
                  Open
                </span>
              </div>
            </div>

            {/* Minimal conversation snapshot */}
            <div className="grid grid-cols-1 md:grid-cols-12">
              <div className="space-y-4 p-5 sm:p-6 md:col-span-8">
                <div className="flex flex-col items-start">
                  <span className="mb-1 text-[11px] font-medium text-zinc-500">
                    QuietHarbor14 · 14:02
                  </span>
                  <div className="max-w-md rounded-2xl rounded-tl-sm border border-zinc-200/80 bg-zinc-50 px-3.5 py-2.5 text-sm text-[#111111]">
                    Link is live for the next hour. Let’s finalize the launch checklist
                    here before the room clears.
                  </div>
                </div>

                <div className="flex flex-col items-end">
                  <span className="mb-1 text-[11px] font-medium text-zinc-500">
                    You · 14:03
                  </span>
                  <div className="max-w-md rounded-2xl rounded-tr-sm bg-[#111111] px-3.5 py-2.5 text-sm text-white">
                    Looks clean. No sign-ups, and I can lock the room once everyone joins.
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1 text-[11px] text-zinc-400">
                  <span className="inline-flex items-center gap-1 rounded-full border border-zinc-200 px-2 py-1">
                    <span className="typing-dot h-1 w-1 rounded-full bg-[#8B5CF6]" />
                    <span className="typing-dot h-1 w-1 rounded-full bg-[#8B5CF6]" />
                    <span className="typing-dot h-1 w-1 rounded-full bg-[#8B5CF6]" />
                  </span>
                  <span>SilverReed42 is typing</span>
                </div>
              </div>

              <div className="hidden border-l border-zinc-200/80 bg-zinc-50/40 p-5 md:col-span-4 md:block">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                  Active · 3 of 10
                </p>
                <ul className="mt-3 space-y-2.5 text-xs">
                  {[
                    { name: 'QuietHarbor14', role: 'Owner' },
                    { name: 'SilverReed42', role: 'Online' },
                    { name: 'SubtlePrism08', role: 'Online' },
                  ].map((member) => (
                    <li key={member.name} className="flex items-center justify-between">
                      <span className="flex items-center gap-2 font-medium text-[#111111]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#8B5CF6]" />
                        {member.name}
                      </span>
                      <span className="text-[11px] text-zinc-400">{member.role}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Feature highlights */}
        <section
          id="features"
          className="border-t border-zinc-200/80 bg-zinc-50/40 py-20 sm:py-24"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="grid grid-cols-1 gap-10 md:grid-cols-3 md:gap-12">
              {FEATURES.map(({ icon: Icon, title, description }) => (
                <div key={title} className="flex flex-col">
                  <div className="mb-4 flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 bg-white text-[#111111]">
                    <Icon className="h-4.5 w-4.5" strokeWidth={1.75} />
                  </div>
                  <h2 className="text-sm font-semibold tracking-tight text-[#111111]">
                    {title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-500">
                    {description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
