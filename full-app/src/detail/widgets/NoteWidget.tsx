import { Photo } from '../Photo';
import { noteCopy } from '../saves';
import type { WidgetProps } from '../types';
import { Chip } from './parts';

export function NoteWidget({ save, label, photo }: WidgetProps & {label?:string; photo?:boolean}) {
  const { chip, quote, from } = noteCopy(save);
  return (
    <div className="sf-widget sf-gradient sf-note">
      {photo && save.image && <Photo className="sf-chunk-wash" path={save.image} />}
      <Chip label={label || chip} />
      <div className="sf-note-body">
        {quote && <p className="sf-note-quote">{quote}</p>}
        <p className="sf-note-from">{from}</p>
      </div>
    </div>
  );
}
