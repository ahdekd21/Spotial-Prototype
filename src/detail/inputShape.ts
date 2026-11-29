// 여러 줄 입력창의 치수와 모양(피그마 135:1286, Union 136:1477). 단위는 440폭 피그마 단위.

// 한 줄은 높이 46의 알약 모양. 다섯 줄(145)까지 위로 자라고, 그보다 길면 안에서 스크롤한다.
export const LINES = { max: 5, extendAt: 4, height: 21 };

export const fieldHeight = (lines: number) => 46 + (Math.min(Math.max(lines, 1), LINES.max) - 1) * 24.75;

export const EXTENSION = 54; // 버튼 위까지 넓어지는 폭(간격 8 + 버튼 46)
const NOTCH = 53; // 넓어진 윗부분의 아래 끝에서 입력창 바닥까지(버튼 46 + 틈 7)
const CORNER = 35.2; // 모서리 곡선이 변을 차지하는 길이(반지름 22, 부드러움 0.6)
const SMALL = 24; // 버튼 쪽 모서리의 길이(반지름 15)
const HOLLOW = 29; // 버튼을 감싸는 오목한 모서리의 반지름

// 큰 모서리를 이루는 점들. 꼭짓점에서 두 변을 따라 잰 길이의 비율.
const BIG = [
  [1, 0], [0.65, 0], [0.475, 0], [0.341, 0.068],
  [0.223, 0.128], [0.128, 0.223], [0.068, 0.341],
  [0, 0.475], [0, 0.65], [0, 1],
];

type Point = [number, number];

// 모서리 하나. corner에서 from 쪽 변으로 size만큼 간 곳에서 to 쪽 변의 size만큼 간 곳까지.
function corner([x, y]: Point, from: Point, to: Point, size: number): Point[] {
  return BIG.map(([a, b]) => [x + (from[0] * a + to[0] * b) * size, y + (from[1] * a + to[1] * b) * size]);
}

// width는 버튼 옆 기둥의 폭, extension은 오른쪽으로 더 넓어진 폭(0~54), scale은 화면 배율.
export function fieldPath(width: number, extension: number, height: number, scale = 1) {
  const right = width + extension;
  // 넓어지는 동안이나 낮을 때에는 버튼 쪽 모서리를 함께 줄인다.
  const k = Math.max(0, Math.min(1, extension / EXTENSION, (height - NOTCH) / (CORNER + SMALL)));
  const left = Math.min(1, height / (CORNER * 2));
  const big = CORNER * left;
  const xy = ([x, y]: Point) => `${Math.round(x * scale * 100) / 100} ${Math.round(y * scale * 100) / 100}`;
  const curve = (points: Point[]) =>
    `L${xy(points[0])}` + [1, 4, 7].map((i) => `C${points.slice(i, i + 3).map(xy).join(' ')}`).join('');

  const shelf = height - NOTCH;
  const hollow = HOLLOW * k;
  const round = 0.4477 * hollow;
  return [
    `M${xy([big, 0])}`,
    curve(corner([right, 0], [-1, 0], [0, 1], big)),
    curve(corner([right, shelf], [0, -1], [-1, 0], SMALL * k)),
    `L${xy([width + hollow, shelf])}`,
    `C${[
      [width + round, shelf],
      [width, shelf + round],
      [width, shelf + hollow],
    ]
      .map((point) => xy(point as Point))
      .join(' ')}`,
    curve(corner([width, height], [0, -1], [-1, 0], SMALL * left)),
    curve(corner([0, height], [1, 0], [0, -1], big)),
    curve(corner([0, 0], [0, 1], [1, 0], big)),
    'Z',
  ].join('');
}

// 스크롤 표시(136:1540). 입력창 위 끝에서 잰 자리와 길이.
const TRACK = { top: 21.5, length: 102, min: 25.5 };

// position은 스크롤한 정도(0~1).
export function scrollThumb(lines: number, position: number) {
  const length = Math.max(TRACK.min, (TRACK.length * LINES.max) / Math.max(lines, LINES.max));
  return { top: TRACK.top + (TRACK.length - length) * Math.min(1, Math.max(0, position)), length };
}
