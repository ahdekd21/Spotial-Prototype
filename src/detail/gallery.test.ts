import { describe, expect, it } from 'vitest';
import data from '../data/olivia.json';
import { galleryChunk, galleryKind } from './compose';
import { dotWindow } from './gallery';

const card = (id: string) => data.spotlights.find((spotlight) => spotlight.id === id)!;

describe('상세 갤러리', () => {
  it('상단 이미지는 대표 이미지부터 보여 준다', () => {
    const chunk = galleryChunk(card('sp_harbour'), 'hero');
    expect(chunk.saveIds[0]).toBe('sv_017');
    expect(chunk.saveIds).toHaveLength(7);
    expect(galleryKind(chunk)).toBe('hero');
  });

  it('Screenshots는 스크린샷 저장만 보여 준다', () => {
    const chunk = galleryChunk(card('sp_harbour'), 'screenshots');
    expect(chunk.saveIds).toEqual(['sv_013']);
    expect(galleryKind(chunk)).toBe('screenshots');
  });

  it('점은 다섯 개까지이고 보는 자리를 따라간다', () => {
    expect(dotWindow(7, 0)).toEqual({ shown: 5, active: 0 });
    expect(dotWindow(7, 3)).toEqual({ shown: 5, active: 2 });
    expect(dotWindow(7, 6)).toEqual({ shown: 5, active: 4 });
    expect(dotWindow(3, 1)).toEqual({ shown: 3, active: 1 });
  });
});
