import { Photo } from '../Photo';
import { articleCopy } from '../saves';
import type { WidgetProps } from '../types';
import { Chip } from './parts';

export function ArticleWidget({ save, excerpt: edited, photo }: WidgetProps & {excerpt?:string; photo?:boolean}) {
  const { chip, excerpt } = articleCopy(save);
  return (
    <div className="sf-widget sf-gradient sf-article">
      {photo && save.image && <Photo className="sf-chunk-wash" path={save.image} />}
      <span className="sf-article-sheen" />
      <Chip label={chip} tone="glass" />
      <div className="sf-copy sf-article-copy">
        <p className="sf-title">{save.title}</p>
        {(edited || excerpt) && <p className="sf-meta">{edited || excerpt}</p>}
      </div>
    </div>
  );
}
