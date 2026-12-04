import { useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import linkIcon from './assets/link.svg';
import openIcon from './assets/open.svg';
import { BottomBlur } from './BottomBlur';
import { dateParts, getSaves } from './compose';
import type { CardSnapshot } from './cardSplit';
import { themeField } from './field';
import { placeImageCard, playImageCard } from './imageCard';
import { playHeroTransition } from './heroTransition';
import { Photo } from './Photo';
import { Squircle } from './SmoothBox';
import { follow, landing, nearest, SWIPE } from './tileStack';
import { themeVars } from './theme';
import type { Chunk, GalleryKind, Spotlight } from './types';
import './SpotlightFull.css';

type Props = {
  kind: GalleryKind;
  card: Spotlight;
  chunk: Chunk; // 보여 줄 저장들
  initialIndex?: number;
  closing?: boolean;
  instantOpen?: boolean; // Feed 카드에서 직행할 때는 Full→Gallery 모핑을 생략하고, 카드가 이미지 상세의 틀로 모핑한다
  openRun?: number; // 직행으로 열린 횟수(같은 카드를 다시 열 때 모핑을 다시 건다)
  leaving?: boolean; // 직행에서 돌아가는 중: 틀이 카드로 다시 모핑한다
  onShow?: (saveId: string) => void; // 보고 있는 이미지가 바뀔 때
  onBack: () => void;
};

const TITLES: Record<GalleryKind, string> = { hero: 'Images', screenshots: 'Screenshots' };
const PULL = 50; // 아래 손잡이를 위로 끌거나, 화면을 아래로 쓸어 닫는 거리
const FLICK = 40; // 마우스로 끌어 다음 장으로 넘기는 거리
const SNAP_MS = 280;
const IDLE_MS = 160; // 스크롤이 멈춘 뒤 이만큼 지나도 중간이면 가까운 장으로 붙인다

// 상단 이미지 상세(103:192)와 Screenshots 상세(103:224). 이미지를 좌우로 넘긴다.
type Handles = { seek: (e: number, shape: unknown, unit: number) => void; end: (atBar: boolean) => void };
type Host = Window & {
  takeFeedImageCard?: () => CardSnapshot | null;
  peekFeedImageCard?: () => CardSnapshot | null;
  moveFeedImageHandles?: (forward: boolean, shell: CardSnapshot) => Handles | null;
};

export function DetailGallery({ kind, card, chunk, initialIndex = 0, closing = false, instantOpen = false, openRun = 0, leaving = false, onShow, onBack }: Props) {
  const direct = instantOpen && kind === 'hero'; // 카드의 이미지에서 곧바로 온 이미지 상세(피그마 357:13)
  const cardRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLDivElement>(null);
  const field = useMemo(() => themeField(card.theme), [card.theme]);
  const taken = useRef<{ run: number; shell: CardSnapshot | null } | null>(null);
  const saves = getSaves(chunk.saveIds);
  const [index, setIndex] = useState(initialIndex);
  const start = useRef<{ x: number; y: number } | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; last: number; left: number; page: number } | null>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const touching = useRef(false);
  const idle = useRef(0);
  const frame = useRef(0);
  const shownIndex = useRef(0);
  shownIndex.current = index;

  // 마지막으로 본 이미지부터 연다.
  useLayoutEffect(() => {
    const track = root.current?.querySelector('.sf-gallery-track');
    if (track) track.scrollLeft = initialIndex * track.clientWidth;
  }, [initialIndex]);

  // 상단 이미지 상세는 Full이 아래로 미끄러지며 열리고 닫힌다. (카드 직행 모드에서는 Full이 없으므로 즉시 표시)
  useLayoutEffect(() => {
    if (kind !== 'hero' || instantOpen) return;
    return playHeroTransition(root.current!, shownIndex.current, closing);
  }, [kind, closing, instantOpen]);

  // 카드가 이미지 상세의 틀로 모핑하며 열린다. 핸들은 같은 진행으로 카드의 테두리를 따라 손잡이 자리로 간다.
  const chromeOf = () => Array.from(root.current?.querySelectorAll<HTMLElement>('[data-chrome]') ?? []);
  useLayoutEffect(() => {
    if (!direct || leaving) return;
    const element = root.current!;
    const unit = element.clientWidth / 440;
    const host = window.parent as Host;
    const track = trackRef.current!;
    const parts = { card: cardRef.current!, track, back: backRef.current!, unit };
    if (taken.current?.run !== openRun) {
      taken.current = { run: openRun, shell: window.parent !== window ? (host.takeFeedImageCard?.() ?? null) : null };
    }
    const shell = taken.current.shell;
    if (!shell) {
      placeImageCard(parts, 1);
      return;
    }
    const handles = host.moveFeedImageHandles?.(true, shell) ?? null;
    return playImageCard({
      ...parts,
      chrome: chromeOf(),
      shell,
      closing: false,
      onProgress: (e, shape) => handles?.seek(e, shape, unit),
      onDone: () => handles?.end(true),
    });
  }, [direct, openRun]);

  // 돌아갈 때는 틀이 들어온 그 카드(Feed면 Feed, Summary면 Summary)로 다시 모핑하고, 그 자리에서 카드가 된다.
  useLayoutEffect(() => {
    if (!direct || !leaving) return;
    const host = window.parent as Host;
    const unit = root.current!.clientWidth / 440;
    const shell = window.parent !== window ? (host.peekFeedImageCard?.() ?? null) : null;
    if (!shell) {
      window.parent.postMessage({ type: 'spotial-exit-full' }, '*');
      return;
    }
    const handles = host.moveFeedImageHandles?.(false, shell) ?? null;
    window.parent.postMessage({ type: 'spotial-exit-full', merge: true }, '*');
    return playImageCard({
      card: cardRef.current!,
      track: trackRef.current!,
      back: backRef.current!,
      chrome: chromeOf(),
      unit,
      shell,
      closing: true,
      onProgress: (e, shape) => handles?.seek(e, shape, unit),
      onNear: () => window.parent.postMessage({ type: 'spotial-merge-near' }, '*'),
      onDone: () => {
        handles?.end(false);
        window.parent.postMessage({ type: 'spotial-merged' }, '*');
      },
    });
  }, [direct, leaving]);

  // 닫으면 지금 보는 이미지가 Full의 상단 이미지가 된다.
  const shownId = saves[Math.min(index, saves.length - 1)]?.id;
  useEffect(() => {
    if (!closing) onShow?.(shownId);
  }, [shownId]);

  // 손가락은 브라우저의 가로 스크롤이 처리한다. 마우스는 직접 끌어 넘긴다.
  const slideTo = (page: number) => {
    const track = trackRef.current;
    if (!track) return;
    cancelAnimationFrame(frame.current);
    const to = Math.min(saves.length - 1, Math.max(0, page)) * track.clientWidth;
    const begin = track.scrollLeft;
    const startedAt = performance.now();
    track.style.scrollSnapType = 'none';
    const slide = (now: number) => {
      const t = Math.min(1, (now - startedAt) / SNAP_MS);
      track.scrollLeft = begin + (to - begin) * (1 - (1 - t) ** 3);
      if (t < 1) frame.current = requestAnimationFrame(slide);
      else {
        frame.current = 0;
        track.style.scrollSnapType = '';
      }
    };
    frame.current = requestAnimationFrame(slide);
  };

  const dragStart = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse' || event.button > 0) return;
    const track = event.currentTarget;
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    const { clientX } = event;
    drag.current = { x: clientX, last: clientX, left: track.scrollLeft, page: Math.round(track.scrollLeft / track.clientWidth) };
    track.setPointerCapture(event.pointerId);
    track.style.scrollSnapType = 'none';
  };

  const dragEnd = () => {
    const from = drag.current;
    if (!from) return;
    drag.current = null;
    const moved = from.last - from.x;
    slideTo(from.page + (moved < -FLICK ? 1 : moved > FLICK ? -1 : 0));
  };

  const dragMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    // 창 밖에서 단추를 놓으면 놓았다는 신호가 오지 않는다.
    if (!(event.buttons & 1)) return dragEnd();
    drag.current.last = event.clientX;
    event.currentTarget.scrollLeft = drag.current.left - (event.clientX - drag.current.x);
  };

  // 어떤 이유로든 두 장 사이에 멈춰 있으면 가까운 장으로 붙인다.
  const settleLater = () => {
    window.clearTimeout(idle.current);
    idle.current = window.setTimeout(() => {
      const track = trackRef.current;
      if (!track || drag.current || touching.current || frame.current) return;
      const page = track.scrollLeft / track.clientWidth;
      if (Math.abs(page - Math.round(page)) * track.clientWidth > 1) slideTo(Math.round(page));
    }, IDLE_MS);
  };

  useEffect(() => {
    // 화면 갈무리 도구 등이 마우스를 가져가면 끌기를 끝낸다.
    window.addEventListener('blur', dragEnd);
    return () => {
      window.removeEventListener('blur', dragEnd);
      window.clearTimeout(idle.current);
      cancelAnimationFrame(frame.current);
      frame.current = 0;
    };
  }, []);
  // --- 캐러셀: 젠유아이 타일을 넘길 때와 같다(tileStack.ts). 쪽마다 둥근 카드, 넘기는 동안 카드가 줄어 뒤의 바탕이 드러나고,
  // 놓으면 튕기듯 자리에 앉는다. ---
  const [paging, setPaging] = useState(false);
  const [dot, setDot] = useState<number>();
  const pager = useRef<{ id: number; x: number; y: number; dx: number; active: boolean; at: number; last: number; velocity: number } | null>(null);
  const pagerSettle = useRef(0);
  const pagerSwiped = useRef(0);
  const pagerWatch = useRef<(() => void) | null>(null);
  const pagerWheel = useRef({ sum: 0, quiet: 0, done: false });
  const count = saves.length;
  const lift = () => {
    window.clearTimeout(pagerSettle.current);
    setPaging(true);
  };
  const rest = () => {
    window.clearTimeout(pagerSettle.current);
    pagerSettle.current = window.setTimeout(() => setPaging(false), SWIPE.settleMs);
  };
  const pagerRelease = (cancelled: boolean) => {
    pagerWatch.current?.();
    const it = pager.current;
    pager.current = null;
    if (!it?.active) return;
    const element = trackRef.current!;
    element.removeAttribute('data-dragging');
    element.style.removeProperty('--drag');
    pagerSwiped.current = performance.now();
    const velocity = performance.now() - it.at > 80 ? 0 : it.velocity;
    if (!cancelled) setIndex((now) => landing(now, count, it.dx, velocity, element.offsetWidth));
    setDot(undefined);
    rest();
  };
  const latestRelease = useRef(pagerRelease);
  latestRelease.current = pagerRelease;
  const watchPager = () => {
    const up = () => latestRelease.current(false);
    const cancel = () => latestRelease.current(true);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
    pagerWatch.current = () => {
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
      pagerWatch.current = null;
    };
  };
  useEffect(
    () => () => {
      pagerWatch.current?.();
      window.clearTimeout(pagerSettle.current);
      window.clearTimeout(pagerWheel.current.quiet);
    },
    [],
  );
  const pagerEvents =
    direct && count > 1
      ? {
          onPointerDown: (event: PointerEvent<HTMLDivElement>) => {
            pagerRelease(true);
            if (!event.isPrimary || event.button) return;
            const { pointerId: id, clientX: x, clientY: y } = event;
            pager.current = { id, x, y, dx: 0, active: false, at: performance.now(), last: x, velocity: 0 };
          },
          onPointerMove: (event: PointerEvent<HTMLDivElement>) => {
            const it = pager.current;
            if (!it || it.id !== event.pointerId) return;
            const dx = event.clientX - it.x;
            if (!it.active) {
              const dy = Math.abs(event.clientY - it.y);
              if (dy > SWIPE.slop && dy > Math.abs(dx)) pager.current = null; // 위아래는 닫기
              if (Math.abs(dx) <= SWIPE.slop || Math.abs(dx) <= dy) return;
              it.active = true;
              event.currentTarget.setPointerCapture(it.id);
              event.currentTarget.setAttribute('data-dragging', '');
              lift();
              watchPager();
            }
            const now = performance.now();
            if (now > it.at) it.velocity = (event.clientX - it.last) / (now - it.at);
            Object.assign(it, { dx, at: now, last: event.clientX });
            const width = event.currentTarget.offsetWidth;
            event.currentTarget.style.setProperty('--drag', `${follow(shownIndex.current, count, dx)}px`);
            setDot(nearest(shownIndex.current, count, dx, width));
          },
          onPointerUp: () => pagerRelease(false),
          onPointerCancel: () => pagerRelease(true),
          onClickCapture: (event: { stopPropagation: () => void; preventDefault: () => void }) => {
            if (performance.now() - pagerSwiped.current > SWIPE.clickMs) return;
            event.stopPropagation();
            event.preventDefault();
          },
          // PC에서는 트랙패드를 옆으로 쓸어 넘긴다. 한 번 쓸면 한 장.
          onWheel: (event: React.WheelEvent<HTMLDivElement>) => {
            if (event.ctrlKey || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
            const it = pagerWheel.current;
            window.clearTimeout(it.quiet);
            it.quiet = window.setTimeout(() => Object.assign(it, { sum: 0, done: false }), 200);
            it.sum += event.deltaX;
            if (it.done || Math.abs(it.sum) < 40) return;
            it.done = true;
            lift();
            setIndex((now) => Math.min(count - 1, Math.max(0, now + Math.sign(it.sum))));
            rest();
          },
        }
      : {};

  const save = saves[Math.min(index, saves.length - 1)];
  if (!save) return null;
  const date = dateParts(save.savedAt);
  const link = (save.actions.find((action) => action.type === 'open_source') as { url?: string } | undefined)?.url;

  return (
    <div
      ref={root}
      className={`sf sf-source sf-gallery sf-gallery-${kind}${direct ? ' sf-gallery-card' : ''}${closing ? ' sf-source-closing' : ''}`}
      style={themeVars(card.theme)}
      role="dialog"
      aria-label={TITLES[kind]}
      onPointerDown={(event) => {
        // 둘째 손가락이 닿으면 핀치다. 당겨서 닫기로 보지 않는다.
        start.current = event.isPrimary ? { x: event.clientX, y: event.clientY } : null;
      }}
      onPointerUp={(event) => {
        const from = start.current;
        start.current = null;
        if (!from) return;
        const dx = event.clientX - from.x;
        const dy = event.clientY - from.y;
        if (Math.abs(dy) > Math.abs(dx)) {
          if (dy > PULL || (kind === 'hero' && dy < -PULL)) onBack();
        }
      }}
    >
      {direct && <div ref={backRef} className="sf-imgback" style={{ backgroundImage: `url(${field})` }} />}
      <div
        ref={cardRef}
        className={direct ? 'sf-imgcard' : 'sf-imgplain'}
        style={direct ? { backgroundImage: `url(${field})` } : undefined}
      >
      {direct ? (
        <div
          ref={trackRef}
          className="sf-imgstack"
          data-paging={paging || undefined}
          {...pagerEvents}
        >
          {saves.map((item, i) => (
            <div
              key={item.id}
              className="sf-imgpage"
              style={{ '--at': i - Math.min(index, count - 1) } as React.CSSProperties}
              data-on={i === Math.min(index, count - 1) || undefined}
              inert={i !== Math.min(index, count - 1)}
              aria-label={item.title}
            >
              <Squircle size={{ w: 384, h: 592 }} radii={[54, 54, 54, 54]} smoothing={0.7} className="sf-imgpage-card">
                <Photo path={item.image} />
              </Squircle>
            </div>
          ))}
        </div>
      ) : (
      <div
        ref={trackRef}
        className="sf-gallery-track"
        onPointerDown={dragStart}
        onPointerMove={dragMove}
        onPointerUp={dragEnd}
        onPointerCancel={dragEnd}
        onLostPointerCapture={dragEnd}
        onTouchStart={() => {
          touching.current = true;
        }}
        onTouchEnd={() => {
          touching.current = false;
          settleLater();
        }}
        onTouchCancel={() => {
          touching.current = false;
          settleLater();
        }}
        onScroll={(event) => {
          const track = event.currentTarget;
          setIndex(Math.round(track.scrollLeft / track.clientWidth));
          settleLater();
        }}
      >
        {saves.map((item) => (
          <figure key={item.id} aria-label={item.title}>
            <Photo path={item.image} />
          </figure>
        ))}
      </div>
      )}
      </div>

      {/* 상단 이미지 상세의 아래쪽은 실제 Full의 위젯이 내려와 보인다(heroTransition.ts). */}
      {kind === 'screenshots' && <BottomBlur />}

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
        <span data-chrome data-late className="sf-dots sf-gallery-dots" aria-label={`${index + 1} of ${saves.length}`}>
          {/* 이미지 한 장에 점 하나. 보고 있는 장이 진하다. */}
          {saves.map((item, i) => (
            <i key={item.id} data-on={i === (dot ?? index) || undefined} />
          ))}
        </span>
      )}

      {direct ? (
        <>
          {/* 이미지 상세(357:13): 저장 날짜와 출처 앱, 제목이 틀 위에 놓인다. */}
          {date && (
            <p data-chrome key={`saved-${save.id}`} className="sf-source-saved sf-swap">
              Saved
              <br />
              {date.day} {date.month.toUpperCase()} {date.year}
            </p>
          )}
          <p data-chrome key={`app-${save.id}`} className="sf-source-app sf-swap">{save.sourceApp}</p>
          <h1 data-chrome key={save.id} className="sf-source-title sf-swap">
            <span>{save.title}</span>
          </h1>
        </>
      ) : (
        <>
          <p data-chrome data-late data-dim className="sf-gallery-app">{save.sourceApp}</p>
          {date && (
            <p data-chrome data-late data-dim className="sf-gallery-saved">
              Saved
              <br />
              {date.day} {date.month.toUpperCase()} {date.year}
            </p>
          )}
        </>
      )}

      {kind === 'hero' && <button data-chrome type="button" className="sf-grabber" aria-label="Back to Spotlight" onClick={onBack} />}

    </div>
  );
}
