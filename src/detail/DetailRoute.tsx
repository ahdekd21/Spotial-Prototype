import { useEffect, useState } from 'react';
import data from '../data/olivia.json';
import { VibeTalk } from '../vibe/VibeTalk';
import { composeChunks, faceOf, getSaves } from './compose';
import { Handles } from './SharedHandles';
import { rearrange } from './rearrange';
import { SourceView } from './SourceView';
import { SpotlightFull } from './SpotlightFull';
import type { Save } from './types';

const CLOSE_MS = 280; // Source View가 흐려지며 닫히는 시간(CSS의 sf-close)

// Full 위에 열린 것. 방문 기록에 올려, Safari의 뒤로 가기 제스처로도 하나씩 닫히게 한다.
type View = { source?: string; vibe?: boolean };

// /full 확인용 화면. ?id=sp_bondi 처럼 다른 Spotlight를 볼 수 있다.
export function DetailRoute() {
  const id = new URLSearchParams(window.location.search).get('id');
  const first = data.spotlights.find((item) => item.id === id) ?? data.spotlights.find((item) => item.id === 'sp_harbour')!;
  const [asked, setAsked] = useState<{ cardId: string; run: number } | null>(null);
  const [view, setView] = useState<View>({});
  const card = (asked && rearrange(asked.cardId)) || first;
  const source = view.source ? getSaves([view.source])[0] : undefined;
  // 닫히는 모션 동안에는 직전의 Source View를 남겨 둔다.
  const [shown, setShown] = useState<Save>();
  if (source && source !== shown) setShown(source);

  useEffect(() => {
    if (source || !shown) return;
    const timer = window.setTimeout(() => setShown(undefined), CLOSE_MS);
    return () => window.clearTimeout(timer);
  }, [source, shown]);

  useEffect(() => {
    const back = (event: PopStateEvent) => setView(event.state?.sf ?? {});
    window.addEventListener('popstate', back);
    return () => window.removeEventListener('popstate', back);
  }, []);

  const open = (next: View) => {
    window.history.pushState({ sf: next }, '');
    setView(next);
  };

  const openVibe = () => open({ ...view, vibe: true });

  const closeVibe = () => {
    setView({ ...view, vibe: false });
    window.history.back();
  };

  // 열린 것을 모두 닫고, 고른 질문의 Spotlight로 Full을 바꾼다.
  const applyMatch = (cardId: string) => {
    const depth = Number(Boolean(view.source)) + Number(Boolean(view.vibe));
    setAsked((previous) => ({ cardId, run: (previous?.run ?? 0) + 1 }));
    setView({});
    if (depth) window.history.go(-depth);
  };

  return (
    <main>
      {/* Full은 아래에 그대로 두어 읽던 위치가 남는다. 재구성하면 key가 바뀌어 처음부터 다시 나타난다. */}
      <SpotlightFull
        key={`${card.id}:${asked?.run ?? 0}`}
        card={card}
        chunks={composeChunks(card)}
        onSelectChunk={(chunk) => open({ source: faceOf(getSaves(chunk.saveIds), card.heroSaveId).id })}
        onOpenVibe={openVibe}
      />
      {shown && (
        <SourceView
          key={shown.id}
          save={shown}
          theme={card.theme}
          closing={!source}
          onBack={() => window.history.back()}
          onOpenVibe={openVibe}
        />
      )}
      <Handles source={Boolean(source)} theme={card.theme} onBack={() => window.history.back()} />
      {/* /vibe와 같은 바이브토크를 Full과 Source View 위에 놓는다. */}
      {view.vibe && (
        <div className="sf-vibe">
          <VibeTalk
            context={{ ...data.entryContexts.maps.context, for: card.intents }}
            candidates={data.guideQueries}
            onMatch={(result) => applyMatch(result.cardId)}
            onCancel={closeVibe}
          />
        </div>
      )}
    </main>
  );
}
