import { useRef, useState, type CSSProperties } from 'react';
import linkIcon from './assets/link.svg';
import openIcon from './assets/open.svg';
import { BottomBlur } from './BottomBlur';
import { dateParts, getSaves } from './compose';
import { themeField } from './field';
import { dotWindow } from './gallery';
import { InputRow } from './InputRow';
import { Photo } from './Photo';
import { themeVars } from './theme';
import type { Chunk, GalleryKind, Spotlight } from './types';
import { WidgetGrid } from './WidgetGrid';
import './SpotlightFull.css';

type Props = {
  kind: GalleryKind;
  card: Spotlight;
  chunk: Chunk; // 보여 줄 저장들
  chunks: Chunk[]; // 아래에 엿보이는 Full의 위젯
  closing?: boolean;
  onBack: () => void;
  onOpenVibe?: () => void;
};

const TITLES: Record<GalleryKind, string> = { hero: 'Images', screenshots: 'Screenshots' };
const EDGE = 28; // 왼쪽 가장자리에서 시작한 밀기(px)
const SWIPE = 70;
const PULL = 50; // 아래 손잡이를 위로 끌거나, 화면을 아래로 쓸어 닫는 거리

// 상단 이미지 상세(103:192)와 Screenshots 상세(103:224). 이미지를 좌우로 넘긴다.
export function DetailGallery({ kind, card, chunk, chunks, closing = false, onBack, onOpenVibe }: Props) {
  const saves = getSaves(chunk.saveIds);
  const [index, setIndex] = useState(0);
  const start = useRef<{ x: number; y: number } | null>(null);
  const save = saves[Math.min(index, saves.length - 1)];
  const date = dateParts(save.savedAt);
  const dots = dotWindow(saves.length, index);
  const link = (save.actions.find((action) => action.type === 'open_source') as { url?: string } | undefined)?.url;

  return (
    <div
      className={closing ? 'sf sf-source sf-gallery sf-source-closing' : 'sf sf-source sf-gallery'}
      style={{ ...themeVars(card.theme), '--sf-field-image': `url(${themeField(card.theme)})` } as CSSProperties}
      role="dialog"
      aria-label={TITLES[kind]}
      onPointerDown={(event) => {
        start.current = { x: event.clientX, y: event.clientY };
      }}
      onPointerUp={(event) => {
        const from = start.current;
        start.current = null;
        if (!from) return;
        const fromEdge = from.x - event.currentTarget.getBoundingClientRect().left < EDGE;
        const dx = event.clientX - from.x;
        const dy = event.clientY - from.y;
        if (Math.abs(dy) > Math.abs(dx)) {
          if (dy > PULL || (kind === 'hero' && dy < -PULL)) onBack();
        } else if (fromEdge && dx > SWIPE) onBack();
      }}
    >
      <div
        className="sf-gallery-track"
        onScroll={(event) => {
          const track = event.currentTarget;
          setIndex(Math.round(track.scrollLeft / track.clientWidth));
        }}
      >
        {saves.map((item) => (
          <figure key={item.id} aria-label={item.title}>
            <Photo path={item.image} />
          </figure>
        ))}
      </div>

      {/* 상단 이미지 상세에만: 아래에 Full의 위젯이 흐리게 엿보이고, 손잡이로 돌아간다. */}
      {kind === 'hero' && (
        <div className="sf-peek" aria-hidden="true">
          <div>
            <WidgetGrid card={card} chunks={chunks} />
          </div>
        </div>
      )}
      <BottomBlur />

      {/* 데이터에 뒤로 가기 버튼이 없어, 유형 칩을 눌러도 돌아간다. */}
      <button type="button" className="sf-chip sf-gallery-type" onClick={onBack} aria-label={`${TITLES[kind]}, back`}>
        <span className="sf-cap">{TITLES[kind]}</span>
      </button>
      <div className="sf-source-actions sf-gallery-actions">
        <button
          type="button"
          aria-label="Copy link"
          aria-disabled={!link}
          onClick={() => link && navigator.clipboard?.writeText(link)}
        >
          <img src={linkIcon} alt="" />
        </button>
        <a href={link} target="_blank" rel="noreferrer" aria-label="Open source" aria-disabled={!link}>
          <img src={openIcon} alt="" />
        </a>
      </div>

      {saves.length > 1 && (
        <span className="sf-dots sf-gallery-dots" aria-label={`${index + 1} of ${saves.length}`}>
          {Array.from({ length: dots.shown }, (_, i) => (
            <i key={i} data-on={i === dots.active || undefined} />
          ))}
        </span>
      )}

      <p className="sf-gallery-app">{save.sourceApp}</p>
      {date && (
        <p className="sf-gallery-saved">
          Saved
          <br />
          {date.day} {date.month.toUpperCase()} {date.year}
        </p>
      )}

      {kind === 'hero' && <button type="button" className="sf-grabber" aria-label="Back to Spotlight" onClick={onBack} />}

      <InputRow
        placeholder="Ask about this source"
        onSubmit={(text) => console.info('[full] source_question', { saveId: save.id, text })}
        onOpenVibe={onOpenVibe}
      />
    </div>
  );
}
