import { getSaves } from './compose';
import { factPages } from './genUi';
import type { Chunk, Save, Spotlight, WidgetType } from './types';

export type AssetCopy = { title?: string; body?: string; image?: string; moreImages?: string[]; progress?: string; goal?: string };
export const chunkCopy = (save: Save) => (save as Save & {assets?: {chunk?: AssetCopy}}).assets?.chunk ?? {};

// Figma 223:565, the Bondi and Beach Kit device frames, and photo variations 41:13 / 45:14.
export const forms: Record<string, [WidgetType, number]> = {
  note:['note',200], map:['map',200], article:['article',252], shadowing:['shadowing',200],
  video:['video',252], memo:['memo',219], image:['image',282], circle:['circle',164],
  hero:['image',252], square:['image',200], 'inset-caption':['image',282], 'hero-action':['image',252],
  stack:['image',252], folder:['circle',200], add:['image',200], ring:['image',200],
};
export function studioChunks(card: Spotlight, assignments: {type:string;saveIds:string[]}[] = []): Chunk[] {
  const assigned = new Map(assignments.flatMap(a => a.saveIds.map(id=>[id,a.type] as const)));
  return getSaves(card.saveIds).map(save => {
    const requested = assigned.get(save.id) || 'note';
    const form = Object.hasOwn(forms,requested) ? requested : 'note';
    const [type, height] = forms[form];
    const copy = chunkCopy(save);
    const facts = type === 'shadowing' && !copy.body ? factPages([save]) : [];
    return {id:card.id+':save:'+save.id, type, studioForm:form, studioHeight:height, saveIds:[save.id],
      pages:facts.length ? facts : [{kind:'save',saveIds:[save.id]}]};
  });
}
