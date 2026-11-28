// 색은 모두 임시값이다. 여기만 고치면 Full과 Source View 전체가 바뀐다.
import type { CSSProperties } from 'react';

const COLORS = {
  lime: '#baff71', // 위젯 그라디언트의 위쪽
  accent: '#ceff5b', // 구성 목록 숫자, 시간 목록 타일
  accentInk: '#32470f',
  accentInkSoft: '#477329',
  ink: '#313336',
  chip: '#212224',
  field: 'rgb(255 255 255 / 70%)',
  fieldText: '#3a3c40',
  button: 'rgb(255 255 255 / 30%)',
  glass: 'rgb(0 0 0 / 30%)',
  text: '#ffffff',
  quote: 'rgb(0 0 0 / 85%)',
  quoteSoft: 'rgb(0 0 0 / 50%)',
  scrim: 'rgb(0 0 0 / 22%)', // 흰 글씨 타일의 밝은 배경을 눌러 준다
  mediaTop: '#0e0f10',
  mediaBottom: '#676f76',
  placeholder: '#3b3d40',
  background: '#000000',
};

const kebab = (name: string) => name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

// theme: 대표 이미지에서 뽑은 색(spotlight.theme). 그라디언트의 아래쪽이 된다.
export function themeVars(theme: string) {
  const vars = Object.fromEntries(Object.entries(COLORS).map(([key, value]) => [`--sf-${kebab(key)}`, value]));
  return { ...vars, '--sf-theme': theme } as CSSProperties;
}
