import { useState } from 'react';
import data from '../data/olivia.json';
import { VibeTalk } from './VibeTalk';

export function VibeRoute() {
  const [cardId, setCardId] = useState<string | null>(null);
  const card = data.guideQueries.find((query) => query.id === cardId);

  return (
    <main className="screen">
      <section className="result">
        {card && (
          <>
            <p>{card.id}</p>
            <ul>
              {card.modules.map((module) => (
                <li key={module.type}>{module.type}</li>
              ))}
            </ul>
          </>
        )}
      </section>
      <VibeTalk
        context={data.entryContexts.maps.context}
        candidates={data.guideQueries}
        onMatch={(result) => setCardId(result.cardId)}
        onCancel={() => setCardId(null)}
      />
    </main>
  );
}
