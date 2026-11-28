import { DetailRoute } from './detail/DetailRoute';
import { VibeRoute } from './vibe/VibeRoute';

export function App() {
  const path = window.location.pathname.replace(/\/$/, '');
  if (path === '/vibe') return <VibeRoute />;
  if (path === '/full') return <DetailRoute />;

  return (
    <main className="screen">
      <a href="/vibe">Open VibeTalk</a>
      <br />
      <a href="/full">Open Spotlight</a>
    </main>
  );
}
