import { useMemo, type CSSProperties, type ComponentType } from 'react';
import '@fontsource/syncopate/400.css';
import '@fontsource/syncopate/700.css';
import { RiseText } from '../vibe/Rise';
import '../vibe/VibeTalk.css'; // 타이포 모션(.vt-rise)
import { BottomBlur } from './BottomBlur';
import { BottomGlow } from './BottomGlow';
import { faceOf, getSaves, summaryCounts } from './compose';
import { themeField } from './field';
import { InputRow } from './InputRow';
import { GRID_LEFT, GRID_TOP, placeTiles, summarySize, TILE_SIZE } from './layout';
import { Photo } from './Photo';
import { topFade } from './scrollFade';
import { Squircle } from './SmoothBox';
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
const SCROLL_END = 138; // 마지막 위젯 아래의 여백(440폭 단위). 바닥 흐림(130)보다 크게

const unit = (value: number) => `calc(${value} * var(--u))`;

export function SpotlightFull({ card, chunks, onSelectChunk, onOpenVibe }: SpotlightFullProps) {
  const counts = summaryCounts(card);
  const field = useMemo(() => themeField(card.theme), [card.theme]);
  const tile = (chunk: Chunk) => ({ size: TILE_SIZE[chunk.type], chunk, summary: false });
  // 구성 설명은 이미지보다 먼저 놓아, 첫 화면이 Figma(1:2502)의 배치가 되게 한다.
  const items: { size: Size; chunk: Chunk | null; summary: boolean }[] = [
    ...chunks.filter((chunk) => chunk.type !== 'image').map(tile),
    ...(counts.length ? [{ size: summarySize(counts.length), chunk: null, summary: true }] : []),
    ...chunks.filter((chunk) => chunk.type === 'image').map(tile),
  ];
  const { placed, bottom } = placeTiles(items);
  // 위에서 아래 순서로 차례로 나타난다.
  const order = [...placed].sort((a, b) => a.y - b.y || a.column - b.column);
  const hero = getSaves([card.heroSaveId])[0];

  return (
    // onTouchStart: iOS Safari에서 :active(누름 반응)가 켜지게 한다.
    <div
      className="sf"
      style={{ ...themeVars(card.theme), '--sf-field-image': `url(${field})` } as CSSProperties}
      onTouchStart={() => {}}
    >
      <BottomGlow />

      <div
        className="sf-scroll"
        // 스크롤마다 다시 그리지 않도록 CSS 변수만 바꾼다.
        onScroll={(event) => {
          const element = event.currentTarget;
          const fade = topFade(element.scrollTop / (element.clientWidth / 440));
          element.parentElement?.style.setProperty('--fade', fade.toFixed(3));
        }}
      >
        {/* 끝까지 올리면 마지막 위젯이 아래 흐림 위로 나온다. */}
        <div className="sf-content" style={{ height: unit(bottom + SCROLL_END) }}>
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
              // 공통 필드를 타일 좌표만큼 밀어, 타일 경계에서 색이 이어지게 한다.
              '--x': unit(GRID_LEFT - item.x),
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
            return (
              <div
                key={chunk.id}
                className="sf-cell"
                style={position}
                data-type={chunk.type}
                data-top={item.y === GRID_TOP || undefined}
              >
                <Squircle size={item.size} radii={item.radii} className="sf-clip">
                  <Widget save={face} saves={saves} size={item.size} theme={card.theme} />
                </Squircle>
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

      <div className="sf-top-fade" aria-hidden="true" />
      <BottomBlur />
      <InputRow
        placeholder="Ask or rearrange this grid"
        // 1차는 기록만 한다. 재구성은 매칭 연결 뒤에.
        onSubmit={(text) => console.info('[full] rearrange_request', { spotlightId: card.id, text })}
        onOpenVibe={onOpenVibe}
      />
    </div>
  );
}
