import { useState } from 'react';
import data from '../data/olivia.json';
import { VibeTalk } from './VibeTalk';
import './VibeRoute.css';

export function VibeRoute() {
  const [cardId, setCardId] = useState<string | null>(null);
  const card = data.guideQueries.find((query) => query.id === cardId);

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
