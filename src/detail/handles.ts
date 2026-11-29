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

// --- 입력창 모션(피그마 "바이브톡" 페이지 135:1301 → 1016 → 1102 → 1210) ---
// 두 핸들이 화면 가장자리를 타고 선처럼 늘어져 입력창으로 가서, 입력창 둘레를 돌아 반대쪽 모서리를 감싼다.
// 위: 오른쪽 위 모서리 → 오른쪽 변 → 로고 버튼의 오른쪽 위 → 위를 지나 입력창의 왼쪽 위.
// 아래: 왼쪽 아래 모서리 → 왼쪽 변 → 입력창의 왼쪽 아래 → 아래를 지나 로고 버튼의 오른쪽 아래.

// 입력창 줄의 자리(440폭 단위). 왼쪽 끝, 버튼의 가운데, 세로 가운데.
export type Row = { fieldLeft: number; buttonX: number; centerY: number };

export const INPUT_MOTION = { ms: 950, radius: 30.5, width: 4 };
const CAP = 23; // 입력창 끝 둥근 부분의 중심까지
const EDGE_X = 14; // 가장자리를 타는 선의 x(오른쪽은 440에서 뺀 값)
const FRAME_H = 956;
const POINTS = 32;
const TIMES = [0, 0.34, 0.67, 1]; // 네 장면의 때
const WIDTHS = [6, INPUT_MOTION.width, INPUT_MOTION.width]; // 둘째 장면부터의 선 굵기
const HEADS = [1, 0, 0.35, 1]; // 앞서가는 끝의 진하기. 가는 동안 앞쪽이 옅은 꼬리가 된다.

// 점들을 길이에 따라 같은 간격의 count개로 다시 놓는다.
function spaced(points: Point[], count = POINTS): Point[] {
  const lengths = points.reduce<number[]>((sum, point, i) => {
    if (i) sum.push(sum[i - 1] + Math.hypot(point[0] - points[i - 1][0], point[1] - points[i - 1][1]));
    return sum;
  }, [0]);
  const total = lengths[lengths.length - 1];
  return Array.from({ length: count }, (_, i) => {
    const at = (total * i) / (count - 1);
    const next = Math.max(1, lengths.findIndex((length) => length >= at - 1e-9));
    const span = lengths[next] - lengths[next - 1];
    return lerp(points[next - 1], points[next], span ? (at - lengths[next - 1]) / span : 0);
  });
}

const line = (from: Point, to: Point) => spaced([from, to]);

// 각도는 화면 좌표(아래가 +y)의 도. -90이 위다.
const arc = (x: number, y: number, from: number, to: number) =>
  Array.from({ length: POINTS }, (_, i): Point => {
    const angle = ((from + ((to - from) * i) / (POINTS - 1)) * Math.PI) / 180;
    return [x + INPUT_MOTION.radius * Math.cos(angle), y + INPUT_MOTION.radius * Math.sin(angle)];
  });

// 장면 사이를 속도가 끊기지 않고, 장면 너머로 튀지도 않는 곡선으로 잇는다(단조 3차 보간).
function through(values: number[], t: number) {
  const next = Math.max(1, TIMES.findIndex((time) => time >= t));
  const slopes = values.slice(1).map((value, i) => (value - values[i]) / (TIMES[i + 1] - TIMES[i]));
  const tangent = (i: number) => {
    if (i === 0 || i === values.length - 1) return 0;
    const [a, b] = [slopes[i - 1], slopes[i]];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  const span = TIMES[next] - TIMES[next - 1];
  const s = Math.min(1, Math.max(0, (t - TIMES[next - 1]) / span));
  const [s2, s3] = [s * s, s * s * s];
  return (
    (2 * s3 - 3 * s2 + 1) * values[next - 1] +
    (s3 - 2 * s2 + s) * span * tangent(next - 1) +
    (-2 * s3 + 3 * s2) * values[next] +
    (s3 - s2) * span * tangent(next)
  );
}

// rest는 지금 핸들의 3차 곡선 점들(handlePose), progress는 0(제자리)에서 1(입력창).
// 점은 뒤쪽 끝에서 앞서가는 끝의 순서다.
export function inputPose(rest: Point[], side: 'top' | 'bottom', row: Row, height: number, progress: number, width: number) {
  const start = spaced([0, 3, 6].flatMap((i) => sample(rest.slice(i, i + 4)).slice(i ? 1 : 0)));
  const y = (frameY: number) => (frameY / FRAME_H) * height;
  const field = row.fieldLeft + CAP;
  const scenes =
    side === 'top'
      ? [
          start,
          line([440 - EDGE_X, y(116)], [440 - EDGE_X, y(235)]),
          arc(row.buttonX, row.centerY, -23, -99),
          arc(field, row.centerY, -107, -162),
        ]
      : [
          start,
          line([EDGE_X, y(780)], [EDGE_X, y(707)]),
          arc(field, row.centerY, 157, 86),
          arc(row.buttonX, row.centerY, 72, 19),
        ];
  const points = start.map(
    (_, i) => [0, 1].map((k) => through(scenes.map((scene) => scene[i][k]), progress)) as Point,
  );
  return { points, width: through([width, ...WIDTHS], progress), head: through(HEADS, progress) };
}

export const linePath = (points: Point[]) =>
  points.map(([x, y], i) => `${i ? 'L' : 'M'}${Math.round(x * 100) / 100} ${Math.round(y * 100) / 100}`).join('');

