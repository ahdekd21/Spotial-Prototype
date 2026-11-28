// 두 열 배치. 좌표는 440폭 피그마 단위(1:2502).
import type { Size, WidgetType } from './types';

export const GRID_TOP = 217;
export const COLUMN_X = [18, 222];
const GAP = 4;

export const TILE_SIZE: Record<WidgetType, Size> = {
  note: { w: 200, h: 200 },
  shadowing: { w: 200, h: 200 },
  map: { w: 200, h: 200 },
  video: { w: 200, h: 200 },
  article: { w: 200, h: 252 },
  image: { w: 200, h: 282 },
};

export const summarySize = (rows: number): Size => ({ w: 188, h: rows * 54 + Math.max(0, rows - 1) * 5 });

type Radii = [number, number, number, number];
const R = 54;
const R_IN = 20; // 가운데에서 맞닿는 모서리 하나만 작게

export type Placed<T> = T & { x: number; y: number; column: number; radii: Radii };

// 항상 더 짧은 열에 놓는다.
export function placeTiles<T extends { size: Size }>(items: T[]) {
  const bottoms = [GRID_TOP, GRID_TOP];
  const rows = [0, 0];
  const placed: Placed<T>[] = items.map((item) => {
    const column = bottoms[1] < bottoms[0] ? 1 : 0;
    const row = rows[column]++;
    const y = bottoms[column];
    bottoms[column] += item.size.h + GAP;
    const radii: Radii = [R, R, R, R];
    if (column === 0 && row === 0) radii[2] = R_IN;
    if (column === 1 && row === 0) radii[3] = R_IN;
    if (column === 0 && row === 1) radii[1] = R_IN;
    return { ...item, x: COLUMN_X[column] + (200 - item.size.w) / 2, y, column, radii };
  });
  return { placed, bottom: Math.max(...bottoms) - GAP };
}
