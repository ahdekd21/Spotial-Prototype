import { useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import linkIcon from './assets/link.svg';
import openIcon from './assets/open.svg';
import { BottomBlur } from './BottomBlur';
import { dateParts, getSaves } from './compose';
import { themeField } from './field';
import { dotWindow } from './gallery';
import { playHeroTransition } from './heroTransition';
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
const FLICK = 40; // 마우스로 끌어 다음 장으로 넘기는 거리
const SNAP_MS = 280;

// 상단 이미지 상세(103:192)와 Screenshots 상세(103:224). 이미지를 좌우로 넘긴다.
export function DetailGallery({ kind, card, chunk, chunks, closing = false, onBack, onOpenVibe }: Props) {
  const saves = getSaves(chunk.saveIds);
  const [index, setIndex] = useState(0);
  const start = useRef<{ x: number; y: number } | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; left: number; page: number } | null>(null);
  const frame = useRef(0);
  const shownIndex = useRef(0);
  shownIndex.current = index;

  // 상단 이미지 상세는 Full이 아래로 미끄러지며 열리고 닫힌다.
  useLayoutEffect(() => {
    if (kind !== 'hero' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    return playHeroTransition(root.current!, shownIndex.current, closing);
  }, [kind, closing]);

  useLayoutEffect(() => () => cancelAnimationFrame(frame.current), []);

  // 손가락은 브라우저의 가로 스크롤이 처리한다. 마우스는 직접 끌어 넘긴다.
  const dragStart = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse') return;
    const track = event.currentTarget;
    cancelAnimationFrame(frame.current);
    drag.current = { x: event.clientX, left: track.scrollLeft, page: Math.round(track.scrollLeft / track.clientWidth) };
    track.setPointerCapture(event.pointerId);
    track.style.scrollSnapType = 'none';
  };

  const dragMove = (event: PointerEvent<HTMLDivElement>) => {
    if (drag.current) event.currentTarget.scrollLeft = drag.current.left - (event.clientX - drag.current.x);
  };

  const dragEnd = (event: PointerEvent<HTMLDivElement>) => {
    const from = drag.current;
    if (!from) return;
    drag.current = null;
    const track = event.currentTarget;
    const moved = event.clientX - from.x;
    const step = moved < -FLICK ? 1 : moved > FLICK ? -1 : 0;
    const to = Math.min(saves.length - 1, Math.max(0, from.page + step)) * track.clientWidth;
    const begin = track.scrollLeft;
    const startedAt = performance.now();
    const slide = (now: number) => {
      const t = Math.min(1, (now - startedAt) / SNAP_MS);
      track.scrollLeft = begin + (to - begin) * (1 - (1 - t) ** 3);
      if (t < 1) frame.current = requestAnimationFrame(slide);
      else track.style.scrollSnapType = '';
    };
    frame.current = requestAnimationFrame(slide);
  };
  const save = saves[Math.min(index, saves.length - 1)];
  const date = dateParts(save.savedAt);
  const dots = dotWindow(saves.length, index);
  const link = (save.actions.find((action) => action.type === 'open_source') as { url?: string } | undefined)?.url;

  return (
    <div
      ref={root}
      className={`sf sf-source sf-gallery sf-gallery-${kind}${closing ? ' sf-source-closing' : ''}`}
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
          // 앞 장이 있으면 가장자리에서 밀어도 이전 이미지로 넘긴다.
        } else if (fromEdge && dx > SWIPE && index === 0) onBack();
      }}
    >
      <div
        className="sf-gallery-track"
        onPointerDown={dragStart}
        onPointerMove={dragMove}
        onPointerUp={dragEnd}
        onPointerCancel={dragEnd}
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
        <>
          <div className="sf-ghost" aria-hidden="true">
            <img alt="" />
            <span />
          </div>
          <div className="sf-peek" aria-hidden="true">
            <div className="sf-peek-grid">
              <WidgetGrid card={card} chunks={chunks} />
            </div>
            <div className="sf-peek-shade" />
            {/* 전환하는 동안만 보이는 Full의 제목 */}
            <h1 className="sf-heading sf-peek-title">{card.title}</h1>
          </div>
        </>
      )}
      <BottomBlur />

      {/* 데이터에 뒤로 가기 버튼이 없어, 유형 칩을 눌러도 돌아간다. */}
      <button data-chrome type="button" className="sf-chip sf-gallery-type" onClick={onBack} aria-label={`${TITLES[kind]}, back`}>
        <span className="sf-cap">{TITLES[kind]}</span>
      </button>
      {/* 저장에 원본 주소가 있을 때만 그린다. */}
      {link && (
        <div data-chrome className="sf-source-actions sf-gallery-actions">
          <button type="button" aria-label="Copy link" onClick={() => navigator.clipboard?.writeText(link)}>
            <img src={linkIcon} alt="" />
          </button>
          <a href={link} target="_blank" rel="noreferrer" aria-label="Open source">
            <img src={openIcon} alt="" />
          </a>
        </div>
      )}

      {saves.length > 1 && (
        <span data-chrome className="sf-dots sf-gallery-dots" aria-label={`${index + 1} of ${saves.length}`}>
          {Array.from({ length: dots.shown }, (_, i) => (
            <i key={i} data-on={i === dots.active || undefined} />
          ))}
        </span>
      )}

      <p data-chrome data-dim className="sf-gallery-app">{save.sourceApp}</p>
      {date && (
        <p data-chrome data-dim className="sf-gallery-saved">
          Saved
          <br />
          {date.day} {date.month.toUpperCase()} {date.year}
        </p>
      )}

      {kind === 'hero' && <button data-chrome type="button" className="sf-grabber" aria-label="Back to Spotlight" onClick={onBack} />}

      <InputRow
        placeholder="Ask about this source"
        onSubmit={(text) => console.info('[full] source_question', { saveId: save.id, text })}
        onOpenVibe={onOpenVibe}
      />
    </div>
  );
}
