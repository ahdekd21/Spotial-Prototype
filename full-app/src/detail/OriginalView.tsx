import { Photo } from './Photo';
import { themeVars } from './theme';
import type { Save } from './types';
import { VirtualAppScreen } from './VirtualAppScreen';
import './SpotlightFull.css';

type Props = { save: Save; theme: string; closing?: boolean; onBack?: () => void };

// 원본 소스: 저장했던 앱 화면을 화면 가득 다시 본다. Source View의 카드가 화면 크기로 펼쳐진다.
export function OriginalView({ save, theme, closing = false }: Props) {
  const captures = save as Save & { appScreenAssetId?: string; savedScreenAssetId?: string };
  const capture = captures.appScreenAssetId ?? captures.savedScreenAssetId;

  return (
    <div
      className={closing ? 'sf sf-original sf-original-closing' : 'sf sf-original'}
      style={themeVars(theme)}
      role="dialog"
      aria-label={`${save.sourceApp} screen`}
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
