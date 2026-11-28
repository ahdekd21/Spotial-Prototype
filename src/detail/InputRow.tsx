import { useState } from 'react';
import markIcon from '../vibe/assets/spot-mark.svg';

type Props = { placeholder: string; onSubmit: (text: string) => void; onOpenVibe?: () => void };

// 하단 입력 행(Figma 72:1068). 로고 버튼은 음성으로 내용 재구성.
export function InputRow({ placeholder, onSubmit, onOpenVibe }: Props) {
  const [draft, setDraft] = useState('');
  return (
    <form
      className="sf-input"
      onSubmit={(event) => {
        event.preventDefault();
        const text = draft.trim();
        if (!text) return;
        onSubmit(text);
        setDraft('');
      }}
    >
      <label className="sf-field">
        <input
          value={draft}
          aria-label={placeholder}
          enterKeyHint="send"
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            // 한글 조합 중의 Enter는 글자 확정이므로 보내지 않는다.
            if (event.key === 'Enter' && event.nativeEvent.isComposing) event.preventDefault();
          }}
        />
        {/* 글자의 대문자 높이를 Figma 좌표에 맞추려고 입력창의 placeholder 대신 쓴다. */}
        {!draft && (
          <span className="sf-placeholder sf-cap" aria-hidden="true">
            {placeholder}
          </span>
        )}
      </label>
      <button type="button" aria-label="Rearrange by voice" onClick={onOpenVibe}>
        <img src={markIcon} alt="" />
      </button>
    </form>
  );
}
