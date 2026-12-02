import { useRef } from 'react';
import { Photo } from './Photo';
import { themeVars } from './theme';
import type { Save } from './types';
import { VirtualAppScreen } from './VirtualAppScreen';
import './SpotlightFull.css';

type Props = { save: Save; theme: string; closing?: boolean; onBack?: () => void };

const EDGE = 28;
const SWIPE = 70;

// 원본 소스: 저장했던 앱 화면을 화면 가득 다시 본다. Source View의 카드가 화면 크기로 펼쳐진다.
export function OriginalView({ save, theme, closing = false, onBack }: Props) {
  const start = useRef<number | null>(null);
  const captures = save as Save & { appScreenAssetId?: string; savedScreenAssetId?: string };
  const capture = captures.appScreenAssetId ?? captures.savedScreenAssetId;

  return (
    <div
      className={closing ? 'sf sf-original sf-original-closing' : 'sf sf-original'}
      style={themeVars(theme)}
      role="dialog"
      aria-label={`${save.sourceApp} screen`}
      onPointerDown={(event) => {
        if (!event.isPrimary) {
          start.current = null;
          return;
        }
        const left = event.currentTarget.getBoundingClientRect().left;
        start.current = event.clientX - left < EDGE ? event.clientX : null;
      }}
      onPointerUp={(event) => {
        if (start.current !== null && event.clientX - start.current > SWIPE) onBack?.();
        start.current = null;
      }}
    >
      {capture ? (
        <Photo path={capture} className="sf-original-shot" />
      ) : (
        <div className="sf-original-vas-wrap">
          <VirtualAppScreen save={save} />
        </div>
      )}
    </div>
  );
}
