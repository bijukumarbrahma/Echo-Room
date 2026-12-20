import { Link, useLocation } from 'react-router-dom';
import { Logo } from '../ui/Logo';

export function Navbar({ minimal = false }) {
  const { pathname } = useLocation();

  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Logo />

        {!minimal ? (
          <nav className="flex items-center gap-1 sm:gap-2" aria-label="Main navigation">
            {pathname === '/' && (
              <a
                href="#features"
                className="hidden rounded-lg px-3 py-1.5 text-sm font-medium text-zinc-600 transition-colors hover:text-[#111111] sm:inline-flex"
              >
                Features
              </a>
            )}
            <Link
              to="/join"
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                pathname.startsWith('/join')
                  ? 'bg-zinc-100 text-[#111111]'
                  : 'text-zinc-600 hover:bg-zinc-50 hover:text-[#111111]'
              }`}
            >
              Join
            </Link>
            <Link
              to="/create"
              className="inline-flex h-8.5 items-center rounded-lg bg-[#111111] px-3.5 text-sm font-medium text-white transition-colors hover:bg-[#27272A]"
            >
              Create Room
            </Link>
          </nav>
        ) : (
          <Link
            to="/join"
            className="text-sm font-medium text-zinc-600 transition-colors hover:text-[#111111]"
          >
            Join a Room
          </Link>
        )}
      </div>
    </header>
  );
}
