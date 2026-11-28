import playIcon from '../assets/play.svg';
import { Photo } from '../Photo';
import type { WidgetProps } from '../types';
import { Chip, StackDots } from './parts';

// 영상 청크(Figma 84:13). 재생 시간은 데이터에 없어 출처 앱만 적는다.
export function VideoWidget({ save, saves }: WidgetProps) {
  return (
    <div className="sf-widget sf-video">
      <Photo path={save.image} />
      <span className="sf-video-shade" />
      <Chip label="Video" tone="glass" />
      <StackDots count={saves.length} />
      <img className="sf-play" src={playIcon} alt="" />
      <div className="sf-copy">
        <p className="sf-title">{save.title}</p>
        <p className="sf-meta">{save.sourceApp}</p>
      </div>
    </div>
  );
}
