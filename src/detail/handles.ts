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

const path = (points: Point[]) => {
  const xy = ([x, y]: Point) => `${Math.round(x * 100) / 100} ${Math.round(y * 100) / 100}`;
  const [start, ...curves] = points;
  return `M${xy(start)}C${curves.map(xy).join(' ')}`;
};

// progress 0은 Full, 1은 Source View. height는 화면 높이(440폭 단위).
export function handlePose(progress: number, height: number) {
  const between = (from: Place, to: Place) => FULL.map((point, i) => lerp(from(point), to(SOURCE[i]), progress));
  const top = between(fullTop, sourceTop);
  const bottom = between(fullBottom(height), sourceBottom);
  return { top, bottom, topPath: path(top), bottomPath: path(bottom), width: 8 - progress };
}

export const HANDLE_MS = 620;

// 빠르게 출발해 부드럽게 멈춘다.
export const easeOut = (t: number) => 1 - (1 - t) ** 4;
