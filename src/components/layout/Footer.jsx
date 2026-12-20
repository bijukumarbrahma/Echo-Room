import { Link } from 'react-router-dom';
import { Logo } from '../ui/Logo';
import { SAMPLE_ROOM_ID } from '../../constants/room';

export function Footer() {
  return (
    <footer className="border-t border-zinc-200/80 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex flex-col gap-1.5">
          <Logo size="sm" />
          <p className="text-xs text-zinc-500">
            Anonymous, temporary chat rooms. Local preview mode active.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-zinc-500">
          <Link to="/create" className="transition-colors hover:text-[#111111]">
            Create a Room
          </Link>
          <Link to="/join" className="transition-colors hover:text-[#111111]">
            Join a Room
          </Link>
          <Link
            to={`/join/${SAMPLE_ROOM_ID}`}
            className="transition-colors hover:text-[#111111]"
          >
            Demo Room
          </Link>
          <span className="text-zinc-400">© {new Date().getFullYear()} EchoRoom</span>
        </div>
      </div>
    </footer>
  );
}
