// 핸들(둥근 L자 코너)의 모양. 좌표는 440폭 피그마 단위이며, Figma의 벡터 경로 그대로다.
type Point = [number, number];

// Full(1:2643): 기기 모서리. 세 구간의 곡선, 상자 69.82, 선 8.
const FULL_SIZE = 69.8207;
const FULL: Point[] = [
  [4, 65.8206], [12.7365, 65.5285], [17.1047, 65.3825], [20.8127, 64.736], [43.2522, 60.824],
  [60.824, 43.2522], [64.736, 20.8127], [65.3825, 17.1047], [65.5285, 12.7365], [65.8206, 4],
];

// Source View(11:1431): 카드 모서리. 한 구간의 곡선, 상자 60.03, 선 7.
const SOURCE_SIZE = 60.0258;
const SOURCE_CURVE: Point[] = [[3.5001, 56.5257], [32.2396, 55.2484], [55.2484, 32.2396], [56.5257, 3.5001]];

const lerp = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

// 3차 곡선을 t에서 둘로 나눈다(de Casteljau).
function split([a, b, c, d]: Point[], t: number): [Point[], Point[]] {
  const ab = lerp(a, b, t);
  const bc = lerp(b, c, t);
  const cd = lerp(c, d, t);
  const abc = lerp(ab, bc, t);
  const bcd = lerp(bc, cd, t);
  const middle = lerp(abc, bcd, t);
  return [[a, ab, abc, middle], [middle, bcd, cd, d]];
}

// Full과 점을 하나씩 짝지을 수 있게 같은 세 구간으로 나눈다. 모양은 그대로다.
const [head, rest] = split(SOURCE_CURVE, 0.2);
const [body, tail] = split(rest, 0.75);
const SOURCE: Point[] = [...head, ...body.slice(1), ...tail.slice(1)];

type Place = (point: Point) => Point;

// 위 핸들은 위아래를, 아래 핸들은 좌우를 뒤집어 놓는다.
const fullTop: Place = ([x, y]) => [360 + x, 11 + FULL_SIZE - y];
const fullBottom = (height: number): Place => ([x, y]) => [10 + FULL_SIZE - x, height - 9 - FULL_SIZE + y];
const sourceTop: Place = ([x, y]) => [366.5 + x, 196.5 + SOURCE_SIZE - y];
const sourceBottom: Place = ([x, y]) => [13.5 + SOURCE_SIZE - x, 775.5 + y];

export const curvePath = (points: Point[]) => {
  const xy = ([x, y]: Point) => `${Math.round(x * 100) / 100} ${Math.round(y * 100) / 100}`;
  const [start, ...curves] = points;
  return `M${xy(start)}C${curves.map(xy).join(' ')}`;
};

// progress 0은 Full, 1은 Source View. height는 화면 높이(440폭 단위).
export function handlePose(progress: number, height: number) {
  const between = (from: Place, to: Place) => FULL.map((point, i) => lerp(from(point), to(SOURCE[i]), progress));
  const top = between(fullTop, sourceTop);
  const bottom = between(fullBottom(height), sourceBottom);
  return { top, bottom, topPath: curvePath(top), bottomPath: curvePath(bottom), width: 8 - progress };
}

export const HANDLE_MS = 620;

// 빠르게 출발해 부드럽게 멈춘다.
export const easeOut = (t: number) => 1 - (1 - t) ** 4;

// --- 위 핸들이 오른쪽 테두리를 타고 내려가 상세 화면의 손잡이(103:216)가 된다 ---

const BAR = { y: 814, from: 250, to: 190, width: 6 };

// 3차 곡선을 잘게 나눈 점들.
function sample([a, b, c, d]: Point[], steps = 24): Point[] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const at = (k: 0 | 1) =>
      (1 - t) ** 3 * a[k] + 3 * (1 - t) ** 2 * t * b[k] + 3 * (1 - t) * t ** 2 * c[k] + t ** 3 * d[k];
    return [at(0), at(1)];
  });
}

// 지나가는 길: 위 핸들의 모서리 → 오른쪽 변 → 같은 모양의 아래 모서리 → y814의 가로선을 왼쪽으로.
function route(): Point[] {
  const corner = FULL.map(fullTop);
  const top = [0, 3, 6].flatMap((i) => sample(corner.slice(i, i + 4)).slice(i ? 1 : 0));
  const [, startY] = corner[0];
  // 위 모서리를 위아래로 뒤집고 순서를 거꾸로 하면 아래 모서리가 된다.
  const bottom = [...top].reverse().map(([x, y]): Point => [x, BAR.y + startY - y]);
  return [...top, ...bottom, [BAR.to, BAR.y]];
}

const ROUTE = route();
const LENGTHS = ROUTE.reduce<number[]>((sum, point, i) => {
  if (i) sum.push(sum[i - 1] + Math.hypot(point[0] - ROUTE[i - 1][0], point[1] - ROUTE[i - 1][1]));
  return sum;
}, [0]);

const TOTAL = LENGTHS[LENGTHS.length - 1];
const CORNER = LENGTHS[3 * 24]; // 시작할 때의 길이(위 핸들 그대로)
const BAR_LENGTH = BAR.from - BAR.to;

function pointAt(distance: number): Point {
  const next = Math.max(1, LENGTHS.findIndex((length) => length >= distance));
  const span = LENGTHS[next] - LENGTHS[next - 1];
  return lerp(ROUTE[next - 1], ROUTE[next], span ? (distance - LENGTHS[next - 1]) / span : 0);
}

const WINDOW_POINTS = 48;
const STRETCH = 0.1; // 가는 동안 꼬리가 조금 늦어 몸이 늘어난다

// progress 0은 Full의 위 핸들, 1은 상세 화면의 손잡이.
export function dropPose(progress: number) {
  const p = Math.min(1, Math.max(0, progress));
  const head = CORNER + (TOTAL - CORNER) * p;
  const tail = (TOTAL - BAR_LENGTH) * Math.max(0, p - STRETCH * Math.sin(Math.PI * p));
  const points = Array.from({ length: WINDOW_POINTS }, (_, i) => pointAt(tail + ((head - tail) * i) / (WINDOW_POINTS - 1)));
  const d = points.map(([x, y], i) => `${i ? 'L' : 'M'}${Math.round(x * 100) / 100} ${Math.round(y * 100) / 100}`).join('');
  return { points, path: d, width: 8 + (BAR.width - 8) * p };
}

// --- 입력창 모션(피그마 "바이브톡" 페이지 135:1301 → 1016, 135:1102 → 1210) ---
// 화면의 핸들과 입력창의 핸들은 서로 이어지지 않는 별개의 것이다.
// 화면의 핸들은 가장자리를 타고 선처럼 늘어지며 사라지고(1301 → 1016),
// 이어서 입력창의 핸들이 따로 나타나 입력창 둘레를 돌아 자리를 잡는다(1102 → 1210).
//   위: 로고 버튼의 오른쪽 위 → 입력창의 왼쪽 위. 아래: 입력창의 왼쪽 아래 → 로고 버튼의 오른쪽 아래.

// 입력창 줄의 자리(440폭 단위). 왼쪽 끝, 버튼의 가운데, 세로 가운데.
export type Row = { fieldLeft: number; buttonX: number; centerY: number };

export const INPUT_MOTION = { ms: 2000, radius: 30.5, width: 4 };
const CAP = 23; // 입력창 끝 둥근 부분의 중심까지
const EDGE_X = 14; // 가장자리를 타는 선의 x(오른쪽은 440에서 뺀 값)
const FRAME_H = 956;
const POINTS = 32;
const LINE_WIDTH = 6;

// 전체 시간(0~1) 가운데 각 움직임의 구간
const SCREEN = { move: [0, 0.4], tail: [0, 0.3], gone: [0.3, 0.45] };
const INPUT = { appear: [0.42, 0.58], travel: [0.52, 1] };
const APPEAR_HEAD = 0.35; // 나타날 때 앞서가는 끝의 진하기

const within = ([from, to]: number[], t: number) => Math.min(1, Math.max(0, (t - from) / (to - from)));
const smooth = (t: number) => t * t * t * (t * (6 * t - 15) + 10); // 천천히 출발해 천천히 멈춘다.
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

// 점들을 길이에 따라 같은 간격의 count개로 다시 놓는다. from~to는 쓰는 길이의 범위.
function spaced(points: Point[], from = 0, to = Infinity, count = POINTS): Point[] {
  const lengths = points.reduce<number[]>((sum, point, i) => {
    if (i) sum.push(sum[i - 1] + Math.hypot(point[0] - points[i - 1][0], point[1] - points[i - 1][1]));
    return sum;
  }, [0]);
  const end = Math.min(to, lengths[lengths.length - 1]);
  return Array.from({ length: count }, (_, i) => {
    const at = from + ((end - from) * i) / (count - 1);
    const found = lengths.findIndex((length) => length >= at - 1e-9);
    const next = Math.max(1, found < 0 ? lengths.length - 1 : found);
    const span = lengths[next] - lengths[next - 1];
    return lerp(points[next - 1], points[next], span ? (at - lengths[next - 1]) / span : 0);
  });
}

// 각도는 화면 좌표(아래가 +y)의 도. -90이 위다.
const arc = (x: number, y: number, from: number, to: number, count = POINTS) =>
  Array.from({ length: count }, (_, i): Point => {
    const angle = ((from + ((to - from) * i) / (count - 1)) * Math.PI) / 180;
    return [x + INPUT_MOTION.radius * Math.cos(angle), y + INPUT_MOTION.radius * Math.sin(angle)];
  });

// 입력창의 핸들이 도는 길(입력창 둘레의 위 또는 아래)과, 처음과 끝에 놓이는 구간의 길이.
function orbit(side: 'top' | 'bottom', row: Row) {
  const field = row.fieldLeft + CAP;
  const length = (degrees: number) => (Math.abs(degrees) * Math.PI * INPUT_MOTION.radius) / 180;
  const straight = Math.abs(row.buttonX - field);
  // 처음의 각, 곧은 구간이 시작되는 각, 곧은 구간이 끝나는 각, 마지막 각
  const [start, turn, last, startCenter, endCenter] =
    side === 'top' ? [-23, -90, -162, row.buttonX, field] : [157, 90, 19, field, row.buttonX];
  const path = [...arc(startCenter, row.centerY, start, turn), ...arc(endCenter, row.centerY, turn, last)];
  const first = length(start - turn);
  const total = first + straight + length(turn - last);
  // 135:1102와 135:1210에서 잰 구간의 [뒤끝, 앞끝] 각도
  const [from, to] = side === 'top' ? [[-23, -99], [-107, -162]] : [[157, 86], [72, 19]];
  return {
    path,
    from: [length(start - from[0]), first + length(turn - from[1])],
    to: [first + straight + length(turn - to[0]), total],
  };
}

export type Stroke = { points: Point[]; width: number; head: number; opacity: number };

// rest는 지금 핸들의 3차 곡선 점들(handlePose), progress는 0(평소)에서 1(입력 중)까지의 시간.
// 점은 뒤쪽 끝에서 앞서가는 끝의 순서다. head는 앞서가는 끝의 진하기.
export function inputPose(
  rest: Point[],
  side: 'top' | 'bottom',
  row: Row,
  height: number,
  progress: number,
  width: number,
): { screen: Stroke; input: Stroke } {
  const y = (frameY: number) => (frameY / FRAME_H) * height;
  const start = spaced([0, 3, 6].flatMap((i) => sample(rest.slice(i, i + 4)).slice(i ? 1 : 0)));
  const line = spaced(
    side === 'top'
      ? [[440 - EDGE_X, y(116)], [440 - EDGE_X, y(235)]]
      : [[EDGE_X, y(780)], [EDGE_X, y(707)]],
  );
  const slide = smooth(within(SCREEN.move, progress));
  const screen = {
    points: start.map((point, i) => lerp(point, line[i], slide)),
    width: mix(width, LINE_WIDTH, slide),
    head: 1 - within(SCREEN.tail, progress),
    opacity: 1 - within(SCREEN.gone, progress),
  };

  const { path, from, to } = orbit(side, row);
  const turn = smooth(within(INPUT.travel, progress));
  const input = {
    points: spaced(path, mix(from[0], to[0], turn), mix(from[1], to[1], turn)),
    width: INPUT_MOTION.width,
    head: mix(APPEAR_HEAD, 1, turn),
    opacity: within(INPUT.appear, progress),
  };
  return { screen, input };
}

export const linePath = (points: Point[]) =>
  points.map(([x, y], i) => `${i ? 'L' : 'M'}${Math.round(x * 100) / 100} ${Math.round(y * 100) / 100}`).join('');
