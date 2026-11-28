import { useState } from 'react';
import data from '../data/olivia.json';
import { VibeTalk } from './VibeTalk';
import './VibeRoute.css';

export function VibeRoute() {
  const [cardId, setCardId] = useState<string | null>(null);
  // 매칭 결과 글자는 ?debug=1일 때만 보인다(전시 모드에서는 숨김).
  const debug = new URLSearchParams(window.location.search).get('debug') === '1';
  const card = debug ? data.guideQueries.find((query) => query.id === cardId) : undefined;

  return (
    <main>
      <VibeTalk
        context={data.entryContexts.maps.context}
        candidates={data.guideQueries}
        onMatch={(result) => setCardId(result.cardId)}
        onCancel={() => setCardId(null)}
      />
      {/* 결과 화면이 생기기 전까지의 임시 표시 */}
      {card && (
        <p className="vibe-result">
          {card.id}
          <br />
          {card.modules.map((module) => module.type).join(', ')}
        </p>
      )}
    </main>
  );
}
