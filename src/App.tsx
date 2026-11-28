import { VibeRoute } from './vibe/VibeRoute';

export function App() {
  if (window.location.pathname.replace(/\/$/, '') === '/vibe') return <VibeRoute />;

  return (
    <main className="screen">
      <a href="/vibe">Open VibeTalk</a>
    </main>
  );
}
