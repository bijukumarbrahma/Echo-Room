import { useNavigate } from 'react-router-dom';
import { Navbar } from '../components/layout/Navbar';
import { Footer } from '../components/layout/Footer';
import { Button } from '../components/ui/Button';

export function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar />
      <main className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center px-4 py-20 text-center">
        <span className="font-mono text-xs font-medium text-zinc-400">404</span>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#111111]">
          Page not found
        </h1>
        <p className="mt-2 text-sm text-zinc-500">
          Like an expired room, this page doesn’t exist anymore.
        </p>
        <div className="mt-6 flex items-center gap-3">
          <Button variant="secondary" size="sm" onClick={() => navigate('/')}>
            Go home
          </Button>
          <Button size="sm" onClick={() => navigate('/create')}>
            Create a room
          </Button>
        </div>
      </main>
      <Footer />
    </div>
  );
}
