import { useEffect, useState } from 'react';
import data from '../data/olivia.json';
import { composeChunks, faceOf, getSaves } from './compose';
import { SourceView } from './SourceView';
import { SpotlightFull } from './SpotlightFull';
import type { Save } from './types';

// /full 확인용 화면. ?id=sp_bondi 처럼 다른 Spotlight를 볼 수 있다.
export function DetailRoute() {
  const id = new URLSearchParams(window.location.search).get('id');
  const card = data.spotlights.find((spotlight) => spotlight.id === id) ?? data.spotlights.find((s) => s.id === 'sp_harbour')!;
  const [source, setSource] = useState<Save | null>(null);

  // Source View를 방문 기록에 올려, Safari의 뒤로 가기 제스처로도 Full로 돌아오게 한다.
  useEffect(() => {
    const back = () => setSource(null);
    window.addEventListener('popstate', back);
    return () => window.removeEventListener('popstate', back);
  }, []);

  // TODO(VibeTalk overlay): VibeTalk에 entry="overlay"가 생기면 여기에서 Full 위에 띄우고,
  // onMatch의 cardId에 해당하는 Spotlight로 card와 chunks를 바꾼다.
  const openVibe = () => console.info('[full] open_vibe_requested', { spotlightId: card.id });

  return (
    <main>
      {/* Full은 아래에 그대로 두어 읽던 위치가 남는다. */}
      <SpotlightFull
        card={card}
        chunks={composeChunks(card)}
        onSelectChunk={(chunk) => {
          window.history.pushState({ chunk: chunk.id }, '');
          setSource(faceOf(getSaves(chunk.saveIds), card.heroSaveId));
        }}
        onOpenVibe={openVibe}
      />
      {source && (
        <SourceView save={source} theme={card.theme} onBack={() => window.history.back()} onOpenVibe={openVibe} />
      )}
    </main>
  );
}
