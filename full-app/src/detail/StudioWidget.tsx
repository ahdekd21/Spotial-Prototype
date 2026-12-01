import { Photo } from './Photo';
import { mediaNote } from './saves';
import { chunkCopy } from './studioChunks';
import type { WidgetProps } from './types';
import { ArticleWidget } from './widgets/ArticleWidget';
import { CircleWidget } from './widgets/CircleWidget';
import { ImageWidget } from './widgets/ImageWidget';
import { MapWidget } from './widgets/MapWidget';
import { MediaCard } from './widgets/MediaCard';
import { MemoWidget } from './widgets/MemoWidget';
import { NoteWidget } from './widgets/NoteWidget';
import { ShadowingWidget } from './widgets/ShadowingWidget';
import { Chip } from './widgets/parts';

export function StudioWidget({form,...props}: WidgetProps & {form:string}) {
  const raw = props.save;
  const edit = chunkCopy(raw);
  const save = {...raw,title:edit.title || raw.title,body:edit.body || raw.body,quote:edit.body || raw.quote,image:edit.image || raw.image};
  const widget = {...props,save};
  const caption = edit.body || mediaNote(save);
  const photos = [save.image,...(edit.moreImages || [])].filter(Boolean);
  const collection = photos.map((image,i)=>({...save,image,id:save.id+'-'+i}));
  switch (form) {
    case 'map': return <MapWidget {...widget} label={edit.title} />;
    case 'note': return <NoteWidget {...widget} photo label={edit.title} />;
    case 'article': return <ArticleWidget {...widget} photo excerpt={edit.body} />;
    case 'memo': return <MemoWidget {...widget} />;
    case 'shadowing': return <ShadowingWidget {...widget} page={props.page?.kind === 'save'
      ? {kind:'quote',saveIds:[save.id],text:edit.body || save.quote || save.body || save.title,by:edit.title || save.sourceApp} : props.page} />;
    case 'circle': return <CircleWidget {...widget} save={collection[0] || save} saves={collection} label={edit.title} />;
    case 'image':
    case 'inset-caption': return <div className="sf-widget sf-studio-inset"><ImageWidget {...widget} inset /><div className="sf-studio-caption">{form==='inset-caption' && <><p className="sf-title">{save.title}</p><p className="sf-meta">{caption}</p></>}</div></div>;
    case 'video':
    case 'hero':
    case 'square':
    case 'hero-action': return <div className={'sf-widget sf-form-'+form}><MediaCard save={save} chip={save.sourceApp} note={caption} play={form==='video'} />
      {form==='hero-action' && <span className="sf-studio-action">{save.actions.find(a=>a.type!=='source_view')?.label || 'Source View'} ↗</span>}</div>;
  }
  const progress = edit.progress ?? '';
  const goal = edit.goal ?? '';
  return <div className={'sf-widget sf-collection sf-form-'+form}>
    {form==='ring' || form==='add' ? <Photo path={save.image} label={save.sourceApp}/> :
      <div className="sf-layers">{collection.slice(0,3).map(item=><div key={item.id}><Photo path={item.image}/></div>)}</div>}
    {form==='ring' && <div className="sf-ring"><b>{progress || '–'}</b>{goal && <small>/ {goal}</small>}</div>}
    {form==='add' && <span className="sf-add-mark">+</span>}
    <Chip label={edit.title || (form==='stack' ? photos.length+' Photos' : save.title)} tone="glass"/>
  </div>;
}
