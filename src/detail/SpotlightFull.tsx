import { useId, type CSSProperties, type ComponentType } from 'react';
import '@fontsource/space-grotesk/500.css';
import '@fontsource/space-grotesk/700.css';
import bottomShape from './assets/bottom-shape.svg';
import handleBottom from './assets/handle-bottom.svg';
import handleTop from './assets/handle-top.svg';
import { RiseText } from '../vibe/Rise';
import '../vibe/VibeTalk.css'; // 타이포 모션(.vt-rise)
import { faceOf, getSaves, summaryCounts } from './compose';
import { InputRow } from './InputRow';
import { GRID_TOP, placeTiles, summarySize, TILE_SIZE } from './layout';
import { Photo } from './Photo';
import { squirclePath } from './squircle';
import { themeVars } from './theme';
import type { Chunk, Size, SpotlightFullProps, WidgetProps, WidgetType } from './types';
import { ArticleWidget } from './widgets/ArticleWidget';
import { ImageWidget } from './widgets/ImageWidget';
import { MapWidget } from './widgets/MapWidget';
import { NoteWidget } from './widgets/NoteWidget';
import { ShadowingWidget } from './widgets/ShadowingWidget';
import { SummaryPills } from './widgets/SummaryPills';
import { VideoWidget } from './widgets/VideoWidget';
import './SpotlightFull.css';

const WIDGETS: Record<WidgetType, ComponentType<WidgetProps>> = {
  note: NoteWidget,
  map: MapWidget,
  article: ArticleWidget,
  video: VideoWidget,
  shadowing: ShadowingWidget,
  image: ImageWidget,
};

const STAGGER_MS = 80;

const unit = (value: number) => `calc(${value} * var(--u))`;

export function SpotlightFull({ card, chunks, onSelectChunk, onOpenVibe }: SpotlightFullProps) {
  const clip = useId().replace(/:/g, '');
  const counts = summaryCounts(card);
  const items: { size: Size; chunk: Chunk | null }[] = [
    ...chunks.map((chunk) => ({ size: TILE_SIZE[chunk.type], chunk })),
    ...(counts.length ? [{ size: summarySize(counts.length), chunk: null }] : []),
  ];
  const { placed, bottom } = placeTiles(items);
  // 위에서 아래 순서로 차례로 나타난다.
  const order = [...placed].sort((a, b) => a.y - b.y || a.column - b.column);
  const hero = getSaves([card.heroSaveId])[0];

  return (
    // onTouchStart: iOS Safari에서 :active(누름 반응)가 켜지게 한다.
    <div className="sf" style={themeVars(card.theme)} onTouchStart={() => {}}>
      <img className="sf-bottom-shape" src={bottomShape} alt="" />

      <div className="sf-scroll">
        <div className="sf-content" style={{ height: unit(bottom + 150) }}>
          <header className="sf-hero">
            <Photo path={hero?.image} />
          </header>
          <h1 className="sf-heading" key={card.id}>
            <RiseText text={card.title} />
          </h1>

          {placed.map((item) => {
            const position = {
              left: unit(item.x),
              top: unit(item.y),
              width: unit(item.size.w),
              height: unit(item.size.h),
              '--delay': `${order.indexOf(item) * STAGGER_MS}ms`,
              // 공통 그라디언트를 타일 좌표만큼 밀어, 타일 경계에서 색이 이어지게 한다.
              '--x': unit(18 - item.x),
              '--y': unit(GRID_TOP - item.y),
            } as CSSProperties;
            const { chunk } = item;
            if (!chunk) {
              return (
                <div key="summary" className="sf-cell sf-cell-summary" style={position}>
                  <SummaryPills rows={counts} />
                </div>
              );
            }
            const saves = getSaves(chunk.saveIds);
            const face = faceOf(saves, card.heroSaveId);
            const Widget = WIDGETS[chunk.type];
            const clipId = `${clip}-${chunk.type}`;
            return (
              <div
                key={chunk.id}
                className="sf-cell"
                style={position}
                data-type={chunk.type}
                data-top={item.y === GRID_TOP || undefined}
              >
                <svg width="0" height="0" aria-hidden="true">
                  <clipPath id={clipId} clipPathUnits="objectBoundingBox">
                    <path
                      d={squirclePath(item.size.w, item.size.h, item.radii)}
                      transform={`scale(${1 / item.size.w} ${1 / item.size.h})`}
                    />
                  </clipPath>
                </svg>
                <div className="sf-clip" style={{ clipPath: `url(#${clipId})` }}>
                  <Widget save={face} saves={saves} size={item.size} theme={card.theme} />
                </div>
                <button
                  type="button"
                  className="sf-hit"
                  aria-label={`Open ${face.title}`}
                  onClick={() => onSelectChunk(chunk)}
                />
              </div>
            );
          })}
        </div>
      </div>

      <div className="sf-blur" />
      <img className="sf-handle sf-handle-top" src={handleTop} alt="" />
      <img className="sf-handle sf-handle-bottom" src={handleBottom} alt="" />
      <InputRow
        placeholder="Ask or rearrange this grid"
        // 1차는 기록만 한다. 재구성은 매칭 연결 뒤에.
        onSubmit={(text) => console.info('[full] rearrange_request', { spotlightId: card.id, text })}
        onOpenVibe={onOpenVibe}
      />
    </div>
  );
}
