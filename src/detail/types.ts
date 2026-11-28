import data from '../data/olivia.json';

export type Save = (typeof data.saves)[number];
export type Spotlight = (typeof data.spotlights)[number];

export type WidgetType = 'note' | 'map' | 'article' | 'video' | 'shadowing' | 'image';
export type Chunk = { id: string; type: WidgetType; saveIds: string[] };

// 상세 갤러리로 가는 묶음. 상단 이미지(hero)와 구성 설명의 Screenshots는 id의 끝으로 구분한다.
export type GalleryKind = 'hero' | 'screenshots';

// 팀 합의 인터페이스(바꾸지 않는다).
export type SpotlightFullProps = {
  card: Spotlight;
  chunks: Chunk[];
  onSelectChunk: (chunk: Chunk) => void;
  onOpenVibe?: () => void;
};

export type Size = { w: number; h: number }; // 440폭 피그마 단위

export type WidgetProps = {
  save: Save; // 타일에 보이는 대표 저장
  saves: Save[]; // 묶인 저장 전체(점의 개수, 시간 목록)
  size: Size;
  theme: string; // spotlight.theme
};
