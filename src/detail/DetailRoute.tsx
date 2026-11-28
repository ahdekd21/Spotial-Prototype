import { useEffect, useState } from 'react';
import data from '../data/olivia.json';
import { VibeTalk } from '../vibe/VibeTalk';
import { composeChunks, faceOf, galleryChunk, galleryKind, getSaves } from './compose';
import { DetailGallery } from './DetailGallery';
import { Handles } from './SharedHandles';
import { HERO_CLOSE_MS } from './heroTransition';
import { rearrange } from './rearrange';
import { SourceView } from './SourceView';
import { SpotlightFull } from './SpotlightFull';
import type { GalleryKind } from './types';

const CLOSE_MS = 280; // 위에 열린 화면이 흐려지며 닫히는 시간(CSS의 sf-close)

// Full 위에 열린 것. 방문 기록에 올려, Safari의 뒤로 가기 제스처로도 하나씩 닫히게 한다.
type View = { source?: string; gallery?: GalleryKind; vibe?: boolean };
type Layer = { source: string; gallery?: undefined } | { gallery: GalleryKind; source?: undefined };

// /full 확인용 화면. ?id=sp_bondi 처럼 다른 Spotlight를 볼 수 있다.
export function DetailRoute() {
  const id = new URLSearchParams(window.location.search).get('id');
  const first = data.spotlights.find((item) => item.id === id) ?? data.spotlights.find((item) => item.id === 'sp_harbour')!;
  const [asked, setAsked] = useState<{ cardId: string; run: number } | null>(null);
  const [view, setView] = useState<View>({});
  const card = (asked && rearrange(asked.cardId)) || first;
  const chunks = composeChunks(card);
  const openKey = view.source ?? view.gallery;
  // 닫히는 모션 동안에는 직전의 화면을 남겨 둔다.
  const [shown, setShown] = useState<Layer>();
  if (openKey && (shown?.source ?? shown?.gallery) !== openKey) {
    setShown(view.source ? { source: view.source } : { gallery: view.gallery! });
  }

  useEffect(() => {
    if (openKey || !shown) return;
    const closeMs = shown.gallery === 'hero' ? HERO_CLOSE_MS : CLOSE_MS;
    const timer = window.setTimeout(() => setShown(undefined), closeMs);
    return () => window.clearTimeout(timer);
  }, [openKey, shown]);

  useEffect(() => {
    const back = (event: PopStateEvent) => setView(event.state?.sf ?? {});
    window.addEventListener('popstate', back);
    return () => window.removeEventListener('popstate', back);
  }, []);

  const open = (next: View) => {
    window.history.pushState({ sf: next }, '');
    setView(next);
  };

  const goBack = () => window.history.back();
  const openVibe = () => open({ ...view, vibe: true });

  const closeVibe = () => {
    setView({ ...view, vibe: false });
    window.history.back();
  };

  // 열린 것을 모두 닫고, 고른 질문의 Spotlight로 Full을 바꾼다.
  const applyMatch = (cardId: string) => {
    const depth = Number(Boolean(openKey)) + Number(Boolean(view.vibe));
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
        chunks={chunks}
        onSelectChunk={(chunk) => {
          const gallery = galleryKind(chunk);
          open(gallery ? { gallery } : { source: faceOf(getSaves(chunk.saveIds), card.heroSaveId).id });
        }}
        onOpenVibe={openVibe}
      />
      {shown?.source && (
        <SourceView
          key={shown.source}
          save={getSaves([shown.source])[0]}
          theme={card.theme}
          closing={!openKey}
          onBack={goBack}
          onOpenVibe={openVibe}
        />
      )}
      {shown?.gallery && (
        <DetailGallery
          key={shown.gallery}
          kind={shown.gallery}
          card={card}
          chunk={galleryChunk(card, shown.gallery)}
          chunks={chunks}
          closing={!openKey}
          onBack={goBack}
          onOpenVibe={openVibe}
        />
      )}
      {/* 상단 이미지 상세에서는 위 핸들이 손잡이가 된다. Screenshots 상세(103:224)에는 핸들이 없다. */}
      <Handles
        mode={view.source ? 'source' : view.gallery === 'hero' ? 'images' : view.gallery ? 'hidden' : 'full'}
        theme={card.theme}
        onBack={goBack}
      />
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
