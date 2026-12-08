import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import data from '../data/olivia.json';
import { VibeTalk } from '../vibe/VibeTalk';
import { askScreen } from './ask';
import { glide, MERGE, mergeCard, splitCard, type CardSnapshot } from './cardSplit';
import { arrangeChunks, composeChunks, faceOf, galleryChunk, galleryKind, getSaves, setStudioRecords } from './compose';
import { DetailGallery } from './DetailGallery';
import { entryOf } from './entry';
import { Handles, type Grab } from './SharedHandles';
import { HERO_CLOSE_MS, HERO_OPEN_MS } from './heroTransition';
import { InputRow } from './InputRow';
import { OriginalView } from './OriginalView';
import { boxAt, watchPinch, type Pinch, type Point } from './pinch';
import { landText, morphCardToTile } from './sourceMorph';
import { rearrange } from './rearrange';
import { GRID_TOP } from './layout';
import { ScreenTalk, type Exchange } from './ScreenTalk';
import { SourceView } from './SourceView';
import { SpotlightFull } from './SpotlightFull';
import { studioChunks } from './studioChunks';
import type { Chunk, GalleryKind, Spotlight, WidgetType } from './types';
import { emerge, recede, surface, VIBE_EXIT_MS, VIBE_GLOW_MS } from './vibeTransition';

const CLOSE_MS = 280; // 위에 열린 화면이 흐려지며 닫히는 시간(CSS의 sf-close)
const MORPH_MS = 600; // 그 밖의 화면에서 입력창 폭이 바뀌는 시간
const RETURN_MS = 1200; // 타일들이 떠오르고 글이 자리 잡기까지. 그동안 옅어진 Source View를 남겨 둔다.
const ORIGINAL_CLOSE_MS = 460; // 원본 화면이 카드로 접히는 시간(CSS의 sf-original-close)
// 벌려서 열 수 있는 것(Full의 타일, 상단 이미지, Screenshots)
const OPENABLE = ['.sf-hit', '.sf-hero-hit', '.sf-cell-summary button']
  .map((it) => `.sf:not(.sf-source):not(.sf-original) ${it}`)
  .join(', ');

// Full 위에 열린 것. 방문 기록에 올려, Safari의 뒤로 가기 제스처로도 하나씩 닫히게 한다.
// original: Source View에서 한 단계 더 들어간 원본 소스(저장했던 앱 화면). from: Source View를 연 타일
type View = { source?: string; from?: string; original?: boolean; gallery?: GalleryKind; vibe?: boolean };
type Layer =
  | { source: string; from?: string; gallery?: undefined }
  | { gallery: GalleryKind; source?: undefined; from?: undefined };

// 새로고침 전에 남은 방문 기록은 지금 화면과 맞지 않으므로, 이번에 연 기록만 따른다.
const SESSION = Math.random().toString(36).slice(2);
const entry = (view: View) => ({ sf: view, session: SESSION });

// Feed(상위 창)가 Full에 빌려주는 것
type Host = Window & {
  takeFeedCard?: () => CardSnapshot | null; // 갈라지며 들어올 때, 카드의 배경을 넘기고 카드를 숨긴다.
  peekFeedCard?: () => CardSnapshot | null; // 돌아갈 카드의 자리와 배경
  grabFeedHandles?: () => { seek: (p: number) => void; end: (toCard: boolean) => void } | null;
};

// 앱의 하나뿐인 화면. Spotlight 위에 Source View, 이미지 상세, 바이브토크가 열린다.
const BACK_WAIT_MS = 350;

export function DetailRoute() {
  const [start] = useState(() => {
    const hash = window.location.hash.replace(/^#/, '');
    if (hash.startsWith('/')) {
      const [hashPath, hashQuery = ''] = hash.split('?');
      return entryOf(hashPath, hashQuery ? `?${hashQuery}` : window.location.search);
    }
    return entryOf(window.location.pathname, window.location.search);
  });
  const [asked, setAsked] = useState<{ cardId: string; run: number } | null>(null);
  const [externalCard, setExternalCard] = useState<{ id: string; custom?: Spotlight; chunks?: Chunk[]; run: number } | null>(null);
  const [view, setView] = useState<View>(start.startsWithVibe ? { vibe: true } : {});
  const [exitingToSummary, setExitingToSummary] = useState(false);
  const [fromFeedPrompt, setFromFeedPrompt] = useState(false);
  const [directMode, setDirectMode] = useState(false);
  const [directImage, setDirectImage] = useState(false); // 카드의 이미지에서 이미지 상세(357:13)로 직행: 카드가 틀로 모핑하고, 가까운 핸들이 손잡이가 된다
  const [leavingImage, setLeavingImage] = useState(false); // 이미지 상세가 카드로 다시 모핑하는 중
  const [directSource, setDirectSource] = useState(false); // 카드의 알약에서 Source View로 직행: Feed의 핸들이 모서리로 모핑해 넘어온다
  const pendingOpenTimer = useRef<number>(0);
  const splitWanted = useRef(false); // Feed의 카드가 타일로 갈라지며 들어오는 중
  const collapsing = useRef<(Grab & { abort: () => void }) | null>(null); // 타일들이 카드로 모이는 중
  const [adopt, setAdopt] = useState(0);
  const feedPair = window.frameElement?.id === 'full-frame';
  const [handlesHiddenForMorph, setHandlesHiddenForMorph] = useState(feedPair);
  const isEmbedded = window.parent !== window;
  // Feed가 바닥의 흰 빛을 띄우고 있으면 그리지 않는다. 같은 빛이 전환 중에 새로 켜지면 번쩍인다.
  const [hostGlow] = useState(() => feedPair && Boolean(window.parent.document.querySelector('.feed-glow')));
  const base =
    (asked && rearrange(asked.cardId)) ||
    externalCard?.custom ||
    (externalCard && data.spotlights.find((item) => item.id === externalCard.id)) ||
    start.card;
  // Spotlight마다 마지막으로 본 이미지. 돌아오면 그 이미지가 상단에 남는다.
  const [covers, setCovers] = useState<Record<string, string>>({});
  const card = { ...base, coverSaveId: covers[base.id] };
  const cover = card.coverSaveId ?? card.heroSaveId;
  // 화면 대화: 마지막 주고받음과, 대화로 맨 위에 올려 둔 타일
  const [talk, setTalk] = useState<Exchange & { focus: string[] }>();
  const [lead, setLead] = useState<{ card: string; types: WidgetType[] }>();
  const chunks = arrangeChunks((!asked && externalCard?.chunks) || composeChunks(card), {
    lead: lead?.card === card.id ? lead.types : [],
    focus: talk?.focus,
  });
  const openKey = view.source ?? view.gallery;
  // 닫히는 모션 동안에는 직전의 화면을 남겨 둔다.
  const [shown, setShown] = useState<Layer>();
  if (openKey && (shown?.source ?? shown?.gallery) !== openKey) {
    setShown(view.source ? { source: view.source, from: view.from } : { gallery: view.gallery! });
  }

  useEffect(() => {
    if (openKey || !shown) return;
    // 움직임이 끝난 직후에 치운다.
    const closeMs = shown.gallery === 'hero' ? HERO_CLOSE_MS + 40 : shown.from ? RETURN_MS : CLOSE_MS;
    const timer = window.setTimeout(() => setShown(undefined), closeMs);
    return () => window.clearTimeout(timer);
  }, [openKey, shown]);

  // 바이브토크. 닫은 뒤에도 걷히는 동안은 남겨 두고, 열 때마다 새로 시작한다.
  const vibeOpen = Boolean(view.vibe);
  const [vibe, setVibe] = useState({ open: false, mounted: false, run: 0 });
  if (vibeOpen !== vibe.open) {
    setVibe({ open: vibeOpen, mounted: true, run: vibe.run + Number(vibeOpen) });
  }
  const vibeLeaving = vibe.mounted && !vibeOpen;
  // 시작 화면의 바이브토크. 아래에서 열고 들어오는 전환 없이 처음부터 떠 있다.
  const cold = start.startsWithVibe && vibe.run === 1;

  useEffect(() => {
    if (!vibeLeaving) return;
    const timer = window.setTimeout(() => setVibe((it) => ({ ...it, mounted: false })), VIBE_EXIT_MS);
    return () => window.clearTimeout(timer);
  }, [vibeLeaving]);

  // 열리면 화면의 모듈들이 뒤로 물러나고, 닫히면 돌아온다.
  const stage = useRef<HTMLElement>(null);
  const receded = useRef<Animation[]>([]);
  useLayoutEffect(() => {
    if (vibeOpen) {
      receded.current.forEach((animation) => animation.cancel());
      receded.current = recede(stage.current!);
      // 시작 화면에서는 뒤의 Spotlight를 움직임 없이 물러난 상태로 둔다. 닫으면 앞으로 돌아온다.
      if (cold) receded.current.forEach((animation) => animation.finish());
    } else if (receded.current.length) {
      emerge(stage.current!, receded.current);
      receded.current = [];
    }
  }, [vibeOpen]);

  // 다른 화면으로 가거나 다른 Spotlight가 되면 대화는 걷힌다.
  useEffect(() => setTalk(undefined), [openKey, vibeOpen, card.id]);

  // 입력창의 말: 지금 보는 화면에 대해 답하고 배치를 바꾼다(ask.ts). 다른 것을 찾아오는 일은 바이브토크의 몫이다.
  const ask = (text: string) => {
    const source = Boolean(openKey);
    const saves = getSaves(source ? [view.source ?? cover] : card.saveIds);
    const answer = askScreen(text, { saves, source });
    console.info('[ask]', { status: answer.status, intent: answer.intent, text, spotlightId: card.id });
    setTalk({ key: Date.now(), query: answer.query, reply: answer.reply, focus: source ? [] : answer.focus });
    if (answer.front) setLead(answer.front === 'reset' ? undefined : { card: card.id, types: answer.front });
  };

  // 대답에 해당하는 타일이 대화의 그늘 위에 보이도록 옮긴다. 배치를 바꾼 때에는 맨 위로.
  useEffect(() => {
    if (!talk || openKey) return;
    const scroll = stage.current!.querySelector<HTMLElement>('.sf-scroll');
    const tile = stage.current!.querySelector<HTMLElement>('.sf-cell[data-focus]');
    if (!scroll || !tile) return;
    const unit = scroll.clientWidth / 440;
    const moved = chunks.some((chunk) => chunk.lead);
    // 방금 자리를 옮긴 타일은 목표 자리(style)로 잰다.
    const top = parseFloat(tile.style.top.replace(/[^\d.]*([\d.]+).*/, '$1')) * unit;
    const hidden = top + tile.offsetHeight - scroll.scrollTop > scroll.clientHeight - 300 * unit;
    if (moved || hidden || top < scroll.scrollTop) {
      scroll.scrollTo({ top: moved ? 0 : Math.max(0, top - GRID_TOP * unit), behavior: 'smooth' });
    }
  }, [talk?.key]);

  const [typing, setTyping] = useState(false); // 하단 입력창에 입력하는 중
  const [lines, setLines] = useState(1); // 하단 입력창의 줄 수
  const leaving = useRef(false); // 뒤로 가는 중
  const backTimer = useRef(0); // 뒤로 가기에 답(popstate)이 없을 때를 대비한 시계
  const directRef = useRef(false);
  const exitRef = useRef<() => void>(() => {});

  useEffect(() => {
    // 바닥은 아무것도 열지 않은 Full이다. 바이브토크로 시작하면 그 위에 한 칸을 쌓아, 닫기와 뒤로 가기가 같게 한다.
    window.history.replaceState(entry({}), '');
    if (start.startsWithVibe) window.history.pushState(entry({ vibe: true }), '');
    const back = (event: PopStateEvent) => {
      leaving.current = false;
      window.clearTimeout(backTimer.current);
      const next: View = event.state?.session === SESSION ? event.state.sf : {};
      // 카드에서 직행한 화면은 바닥이 없다. 뒤로 가기가 한 번 더 겹쳐 빈 화면으로 떨어지면, 까만 화면에 남지 말고 카드로 돌아간다.
      if (directRef.current && !next.source && !next.gallery && !next.vibe) {
        exitRef.current();
        return;
      }
      setView(next);
    };
    window.addEventListener('popstate', back);
    return () => window.removeEventListener('popstate', back);
  }, []);

  const open = (next: View) => {
    window.history.pushState(entry(next), '');
    setView(next);
  };

  // 카드에서 이미지/Pill로 직행한 전용 화면에서 핀치줌아웃/뒤로가기 시 바로 카드 스크린으로 복귀
  const exitDirectToFeed = () => {
    if (exitingToSummary || (directImage && leavingImage)) return;
    // 이미지 상세에서는 틀이 카드로 다시 모핑한다(DetailGallery). 핸들도 그 길을 거꾸로 간다.
    if (directImage && window.parent !== window) {
      setLeavingImage(true);
      return;
    }
    setExitingToSummary(true);
    setHandlesHiddenForMorph(true);
    if (window.parent !== window) {
      window.parent.postMessage({ type: 'spotial-exit-full' }, '*');
    }
  };

  // 손잡이를 끌면 밀기와 누르기가 함께 들어올 수 있어, 한 번만 뒤로 간다.
  directRef.current = directMode;
  exitRef.current = exitDirectToFeed;
  const goBack = () => {
    if (directMode && !view.original) {
      exitDirectToFeed();
      return;
    }
    if (leaving.current) return;
    leaving.current = true;
    const from = view;
    window.history.back();
    // 방문 기록은 다른 iframe과 함께 쓴다. 뒤로 가기가 다른 틀의 기록을 되감으면 여기에는 popstate가 오지 않아
    // 화면에 갇힌다. 잠시 기다려도 답이 없으면 직접 한 단계 닫는다.
    window.clearTimeout(backTimer.current);
    backTimer.current = window.setTimeout(() => {
      if (!leaving.current) return;
      leaving.current = false;
      const next: View = from.vibe ? { ...from, vibe: false } : from.original ? { ...from, original: false } : {};
      if (directRef.current && !next.source && !next.gallery && !next.vibe) {
        exitRef.current();
        return;
      }
      window.history.replaceState(entry(next), '');
      setView(next);
    }, BACK_WAIT_MS);
  };
  const openVibe = () => open({ ...view, vibe: true });

  // 원본 화면도 닫히는 모션 동안에는 남겨 둔다.
  const originalOpen = Boolean(view.source && view.original);
  const [original, setOriginal] = useState<string>();
  if (originalOpen && original !== view.source) setOriginal(view.source);
  useEffect(() => {
    if (originalOpen || !original) return;
    const timer = window.setTimeout(() => setOriginal(undefined), ORIGINAL_CLOSE_MS);
    return () => window.clearTimeout(timer);
  }, [originalOpen, original]);

  // Source View가 닫히는 동안, 가운데의 카드가 눌렀던 타일로 모핑하고 나머지 타일은 떠오른다.
  const returning = !openKey && shown?.source ? shown.from : undefined;
  useLayoutEffect(() => {
    if (!returning) return;
    const root = stage.current!;
    const card = root.querySelector<HTMLElement>('.sf-source:not(.sf-gallery) .sf-capture');
    const tile = root.querySelector<HTMLElement>(`.sf-cell[data-chunk="${CSS.escape(returning)}"]`);
    if (!card || !tile) return;
    const others = Array.from(
      root.querySelectorAll('.sf-cell:not(.sf-cell-summary), .sf-cell .sf-summary li'),
    ).filter((it) => it !== tile);
    const moving = [...surface(root, others), ...landText(tile)];
    const settle = morphCardToTile(card, tile);
    return () => {
      settle();
      moving.forEach((animation) => animation.cancel());
    };
  }, [returning]);

  useEffect(() => {
    if (window.parent === window) return;
    // 상위 .phone의 #000 배경을 그대로 공유해 검은 박스 덮기 현상을 원천 제거 (color-scheme: dark 일치로 흰 캔버스 방지)
    const prevHtmlBg = document.documentElement.style.background;
    const prevBodyBg = document.body.style.background;
    const prevColorScheme = document.documentElement.style.colorScheme;
    document.documentElement.style.colorScheme = 'dark';
    document.documentElement.style.background = 'transparent';
    document.body.style.background = 'transparent';
    window.parent.postMessage({ type: 'spotial-full-booted' }, '*');
    const onMessage = (event: MessageEvent) => {
      if (event.source !== window.parent || event.origin !== window.location.origin) return;
      const msg = event.data;
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'spotial-show-full' || msg.type === 'spotial-hide-full') {
        // 지난번의 '뒤로 가는 중'이 남아 있으면 이번 화면의 닫기가 전부 무시된다.
        leaving.current = false;
        window.clearTimeout(backTimer.current);
        window.clearTimeout(pendingOpenTimer.current);
        collapsing.current?.abort();
      }
      if (msg.type === 'spotial-show-full') {
        setAsked(null);
        setView({});
        setShown(undefined);
        setOriginal(undefined);
        setTalk(undefined);
        setLead(undefined);
        setExitingToSummary(false);
        setLeavingImage(false); // 이미지 상세에서 돌아온 뒤 hide가 오지 않아도, 다음 직행(알약·이미지)의 닫기가 막히지 않게 한다.
        setHandlesHiddenForMorph(feedPair);
        splitWanted.current = Boolean(msg.split);
        // Feed의 안내 문구("Ask Spotial anything...")에서 Full 문구로 SwapText 모션이 자연스럽게 이어지도록 트리거
        setFromFeedPrompt(feedPair);
        const studio = location.hash.startsWith('#/studio-full') && Array.isArray(msg.records);
        if (studio) setStudioRecords(msg.records);
        setCovers({});
        let custom: Spotlight | undefined;
        if (msg.bundle && typeof msg.bundle === 'object' && Array.isArray(msg.bundle.saveIds)) {
          const validSaves = getSaves(msg.bundle.saveIds);
          if (validSaves.length) {
            const validIds = validSaves.map((s) => s.id);
            const heroSaveId =
              typeof msg.bundle.heroSaveId === 'string' && validIds.includes(msg.bundle.heroSaveId)
                ? msg.bundle.heroSaveId
                : (validSaves.find((s) => s.image)?.id ?? validIds[0]);
            custom = {
              id: typeof msg.bundle.id === 'string' && msg.bundle.id ? msg.bundle.id : 'sp_custom',
              title: typeof msg.bundle.title === 'string' && msg.bundle.title ? msg.bundle.title : 'Curated Spotlight',
              intents:
                Array.isArray(msg.bundle.intents) && msg.bundle.intents.length
                  ? msg.bundle.intents.map(String)
                  : ['Plan'],
              theme: typeof msg.bundle.theme === 'string' && msg.bundle.theme ? msg.bundle.theme : '#E3361C',
              heroSaveId,
              saveIds: validIds,
            };
          }
        }
        const targetCardId = custom?.id || (typeof msg.id === 'string' && msg.id ? msg.id : 'sp_harbour');
        const target = msg.openTarget && typeof msg.openTarget === 'object' ? msg.openTarget : null;
        if (target?.gallery === 'hero' && typeof target.saveId === 'string' && target.saveId) {
          setCovers({ [targetCardId]: target.saveId });
        }
        setExternalCard((prev) => ({
          id: targetCardId,
          custom,
          chunks: studio && custom ? studioChunks(custom, msg.bundle.chunks) : undefined,
          run: (prev?.run ?? 0) + 1,
        }));
        if (target?.gallery === 'hero') {
          // 카드 원형 이미지 직행 전용 모드: 중간 Full을 마운트하지 않고 갤러리만 단독 표시
          setDirectMode(true);
          setDirectSource(false);
          setDirectImage(true);
          setLeavingImage(false);
          setHandlesHiddenForMorph(feedPair);
          window.history.replaceState(entry({ gallery: 'hero' }), '');
          setView({ gallery: 'hero' });
          setShown({ gallery: 'hero' });
        } else if (typeof target?.source === 'string' && target.source) {
          // 카드 Pill 직행 전용 모드: 중간 Full을 마운트하지 않고 SourceView만 단독 표시
          setDirectMode(true);
          setDirectImage(false);
          // Feed가 핸들을 Source View의 모서리까지 옮기고 나면(spotial-handles-landed) 넘겨받는다.
          setDirectSource(feedPair);
          setHandlesHiddenForMorph(feedPair);
          window.history.replaceState(entry({ source: target.source }), '');
          setView({ source: target.source });
          setShown({ source: target.source });
        } else {
          setDirectMode(false);
          setDirectSource(false);
          setDirectImage(false);
          window.history.replaceState(entry({}), '');
        }
        requestAnimationFrame(() => {
          window.parent.postMessage({ type: 'spotial-full-ready' }, '*');
          requestAnimationFrame(() => setFromFeedPrompt(false));
        });
      } else if (msg.type === 'spotial-handles-landed') {
        setHandlesHiddenForMorph(false);
      } else if (msg.type === 'spotial-hide-full') {
        setDirectMode(false);
        setDirectSource(false);
        setDirectImage(false);
        setLeavingImage(false);
        setView({});
        setShown(undefined);
        setOriginal(undefined);
        setTalk(undefined);
        setExitingToSummary(false);
        setHandlesHiddenForMorph(true);
        setFromFeedPrompt(true);
      }
    };
    window.addEventListener('message', onMessage);
    return () => {
      window.removeEventListener('message', onMessage);
      document.documentElement.style.background = prevHtmlBg;
      document.body.style.background = prevBodyBg;
      document.documentElement.style.colorScheme = prevColorScheme;
    };
  }, []);

  // 새 타일이 놓인 바로 그때 Feed의 카드를 넘겨받아, 같은 모습에서 갈라지기 시작한다(cardSplit.ts).
  useLayoutEffect(() => {
    if (!splitWanted.current) return;
    splitWanted.current = false;
    const card = (window.parent as Host).takeFeedCard?.();
    if (card) return splitCard(stage.current!, card);
  }, [externalCard?.run]);

  // Summary 카드로 돌아가기 시작한다. 진행은 부르는 쪽이 정하며(끌기), release(true)면 끝까지 간다.
  const startCollapse = () => {
    if (collapsing.current || exitingToSummary || openKey || view.vibe || typing || !feedPair) return null;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
    const host = window.parent as Host;
    const target = host.peekFeedCard?.();
    if (!target) return null;
    const merge = mergeCard(stage.current!, target);
    const hands = host.grabFeedHandles?.();
    let progress = 0;
    let stop = () => {};
    let going = false; // 놓아서 카드로 가는 중
    let near = false;
    const seek = (next: number) => {
      progress = next;
      merge.seek(next);
      hands?.seek(next);
      // 타일이 거의 모이면, 다 닿기를 기다리지 않고 Feed가 카드의 내용을 띄우기 시작한다.
      if (going && !near && next >= MERGE.handover) {
        near = true;
        window.parent.postMessage({ type: 'spotial-merge-near' }, '*');
      }
    };
    const grab = {
      seek: (next: number) => {
        stop();
        seek(next);
      },
      release: (done: boolean) => {
        stop();
        if (done) {
          // 입력창은 Feed의 것으로 넘기고, 맥락칩과 카드 더미를 불러온다.
          setHandlesHiddenForMorph(true);
          window.parent.postMessage({ type: 'spotial-exit-full', merge: true }, '*');
          going = true;
          seek(progress); // 이미 거의 모인 채로 놓았으면 바로 알린다.
        }
        stop = glide(progress, done ? 1 : 0, seek, () => {
          hands?.end(done);
          if (done) {
            window.parent.postMessage({ type: 'spotial-merged' }, '*');
            return;
          }
          merge.reset();
          collapsing.current = null;
          setAdopt((it) => it + 1);
        });
      },
      abort: () => {
        stop();
        merge.reset();
        collapsing.current = null;
      },
    };
    collapsing.current = grab;
    return grab;
  };

  const exitToSummary = () => {
    if (collapsing.current || exitingToSummary || openKey || view.vibe || typing) return;
    const grab = startCollapse();
    if (grab) {
      grab.release(true);
      return;
    }
    setExitingToSummary(true);
    setHandlesHiddenForMorph(true);
    if (window.parent !== window) {
      window.parent.postMessage({ type: 'spotial-exit-full' }, '*');
    }
  };

  // 벌리면 한 단계 들어가고(Full → Source View → 원본), 오므리면 한 단계 돌아온다.
  // Full에서 오므리면 임베드된 상위 Summary 카드로 복귀한다.
  const pinch = (kind: Pinch, at: Point) => {
    if (view.vibe) return;
    if (openKey) {
      if (kind === 'squeeze') goBack();
      else if (view.source && !view.original) open({ ...view, original: true });
      return;
    }
    if (kind === 'squeeze') {
      exitToSummary();
      return;
    }
    if (kind !== 'spread') return;
    const targets = Array.from(stage.current!.querySelectorAll<HTMLButtonElement>(OPENABLE));
    const target = targets[boxAt(targets.map((it) => it.getBoundingClientRect()), at)];
    if (!target) return;
    target.click(); // 누른 것과 같은 길로, 같은 모션으로 연다.
  };
  const latestPinch = useRef(pinch);
  latestPinch.current = pinch;
  useEffect(() => watchPinch((kind, at) => latestPinch.current(kind, at)), []);

  const closeVibe = () => {
    if (!vibeOpen) return; // 걷히는 중
    setView({ ...view, vibe: false });
    window.history.back();
  };

  // 열린 것을 모두 닫고, 고른 질문의 Spotlight로 Full을 바꾼다.
  const applyMatch = (cardId: string) => {
    if (!vibeOpen) return;
    const depth = Number(Boolean(openKey)) + Number(Boolean(view.vibe));
    setAsked((previous) => ({ cardId, run: (previous?.run ?? 0) + 1 }));
    setView({});
    if (depth) window.history.go(-depth);
  };

  return (
    <main
      ref={stage}
      data-embedded={isEmbedded || undefined}
      data-host-glow={hostGlow || undefined}
      data-exiting={exitingToSummary || undefined}
      data-morphing={handlesHiddenForMorph || undefined}
      // 대화의 그늘 안에서 화면을 누르면 대화만 걷는다. 그늘은 손길을 통과시키므로 스크롤은 그대로 된다.
      onClickCapture={(event) => {
        if (!talk || !(event.target as Element).closest('.sf-scroll, .sf-source')) return;
        const shade = stage.current!.querySelector('.sf-talk-shade');
        if (!shade || event.clientY < shade.getBoundingClientRect().top) return;
        event.stopPropagation();
        setTalk(undefined);
      }}
    >
      {/* 카드 직행 전용 모드(directMode)에서는 중간 Full 스크린을 마운트하지 않아 인터랙션·레이아웃 충돌을 원천 차단 */}
      {!directMode && (
        <SpotlightFull
          key={`${card.id}:${asked?.run ?? 0}:${externalCard?.run ?? 0}`}
          card={card}
          chunks={chunks}
          onSelectChunk={(chunk) => {
            const gallery = galleryKind(chunk);
            const face = chunk.faceId ?? faceOf(getSaves(chunk.saveIds), card.heroSaveId)?.id;
            if (!face) return;
            open(gallery ? { gallery } : { source: face, from: chunk.id });
          }}
          onOpenVibe={openVibe}
        />
      )}
      {shown?.source && (
        <SourceView
          key={shown.source}
          save={getSaves([shown.source])[0]}
          theme={card.theme}
          closing={!openKey}
          morphing={Boolean(returning)}
          onBack={goBack}
          onOpenOriginal={() => {
            if (view.source && !view.original) open({ ...view, original: true });
          }}
        />
      )}
      {original && (
        <OriginalView
          key={`original:${original}`}
          save={getSaves([original])[0]}
          theme={card.theme}
          closing={!originalOpen}
          onBack={goBack}
        />
      )}
      {shown?.gallery && (
        <DetailGallery
          key={shown.gallery}
          kind={shown.gallery}
          card={card}
          chunk={galleryChunk(card, shown.gallery)}
          initialIndex={
            shown.gallery === 'hero' ? Math.max(0, galleryChunk(card, 'hero').saveIds.indexOf(cover)) : 0
          }
          closing={!openKey}
          instantOpen={directMode}
          openRun={externalCard?.run}
          leaving={leavingImage}
          onShow={
            shown.gallery === 'hero' ? (saveId) => setCovers((all) => ({ ...all, [card.id]: saveId })) : undefined
          }
          onBack={goBack}
        />
      )}
      <InputRow
        hidden={originalOpen}
        placeholder={
          openKey
            ? 'Ask about this source'
            : fromFeedPrompt
              ? 'Ask Spotial anything...'
              : 'Ask or rearrange this grid'
        }
        wide={Boolean(openKey)}
        morphMs={view.gallery === 'hero' ? HERO_OPEN_MS : shown?.gallery === 'hero' ? HERO_CLOSE_MS : MORPH_MS}
        theme={card.theme}
        onSubmit={ask}
        onOpenVibe={openVibe}
        onTyping={setTyping}
        onLines={setLines}
      />
      <ScreenTalk exchange={talk} lines={lines} source={Boolean(view.source)} />
      {/* 상단 이미지 상세에서는 위 핸들이 손잡이가 된다. Screenshots 상세(103:224)에는 핸들이 없다. */}
      <Handles
        feedPair={feedPair && (!directMode || directSource || directImage)}
        landed={directMode && !directSource && !directImage ? true : !handlesHiddenForMorph}
        bar={directImage ? 825 : undefined}
        snap={directMode}
        mode={
          !directMode && handlesHiddenForMorph && !feedPair
            ? 'hidden'
            : originalOpen
              ? 'hidden'
              : view.source
                ? 'source'
                : view.gallery === 'hero'
                  ? 'images'
                  : view.gallery
                    ? 'hidden'
                    : 'full'
        }
        theme={card.theme}
        typing={typing}
        lines={lines}
        onBack={goBack}
        onExitFull={window.parent !== window ? exitToSummary : undefined}
        onGrab={startCollapse}
        adopt={adopt}
      />
      {/* 바이브토크를 Full과 Source View 위에 놓는다. */}
      {vibe.mounted && (
        <div
          key={vibe.run}
          className="sf-vibe"
          data-leaving={vibeLeaving || undefined}
          style={
            { '--vibe-enter': `${cold ? 1 : VIBE_GLOW_MS}ms`, '--vibe-exit': `${VIBE_EXIT_MS}ms` } as CSSProperties
          }
          // 닫기를 누르면 바이브토크가 처음 화면으로 되돌아가기 전에, 보이는 모습 그대로 걷어 낸다.
          onClickCapture={(event) => {
            if (!(event.target as Element).closest('.vt-close')) return;
            event.stopPropagation();
            closeVibe();
          }}
        >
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
