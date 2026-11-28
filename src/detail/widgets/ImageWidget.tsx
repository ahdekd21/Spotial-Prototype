import { Photo } from '../Photo';
import type { WidgetProps } from '../types';
import { Chip, StackDots } from './parts';

const LABELS: Record<string, string> = { screenshot: 'Screenshot', product: 'Product', ticket: 'Ticket' };

// 저장한 이미지를 안쪽 카드로 보이고, 아래쪽만 점점 흐려지게 한다.
export function ImageWidget({ save, saves }: WidgetProps) {
  return (
    <div className="sf-widget sf-image">
      <div className="sf-image-card">
        <Photo path={save.image} />
        <Photo path={save.image} className="sf-image-soft" />
      </div>
      <Chip label={LABELS[save.kind] ?? 'Photo'} tone="glass" />
      <StackDots count={saves.length} />
    </div>
  );
}
