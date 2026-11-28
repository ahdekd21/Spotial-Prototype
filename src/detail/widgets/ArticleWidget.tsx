import { Photo } from '../Photo';
import type { WidgetProps } from '../types';
import { Chip, StackDots } from './parts';

export function ArticleWidget({ save, saves }: WidgetProps) {
  const excerpt = save.quote ?? save.body;
  return (
    <div className="sf-widget sf-gradient sf-article">
      <Photo path={save.image} className="sf-texture" />
      <Chip label={save.kind === 'post' ? 'Post' : 'Article'} tone="glass" />
      <StackDots count={saves.length} />
      <div className="sf-copy">
        <p className="sf-title">{save.title}</p>
        {excerpt && <p className="sf-meta sf-excerpt">{excerpt}</p>}
      </div>
    </div>
  );
}
