import labelIcon from './assets/spot-label.svg';
import { riseStyle, RiseWords } from './Rise';
import { riseSentence, riseSettleMs, WORD_RISE_MS } from './typeMotion';
import type { GuideQuery } from './types';

const PAUSE_MS = 500; // 첫 문장이 자리 잡은 뒤, 나머지가 올라오기까지
const SUGGESTION_START_MS = 600; // 둘째 줄이 올라오는 중에 예시 질문이 뒤따른다
const SUGGESTION_STEP_MS = 220;

// 첫 문장은 첫 줄에, 나머지는 둘째 줄에 놓고 한 박 뒤에 올린다.
export function noticeTiming(text: string) {
  const [first, ...others] = text.split(/(?<=[.?!])\s+/);
  const rest = others.join(' ');
  const restAt = rest ? riseSettleMs(first) + PAUSE_MS : 0;
  const suggestionAt = (index: number) => restAt + SUGGESTION_START_MS + index * SUGGESTION_STEP_MS;
  return { first, rest, restAt, suggestionAt };
}

type Props = {
  text: string;
  suggestions: GuideQuery[];
  onPick: (candidate: GuideQuery) => void;
};

// 못 알아들었을 때의 안내(피그마 117:643 → 72:1034). Spot 옆에 왼쪽 정렬로 말하고, 예시 질문을 말풍선으로 내민다.
export function Notice({ text, suggestions, onPick }: Props) {
  const { first, rest, restAt, suggestionAt } = noticeTiming(text);

  return (
    <div className="vt-notice" role="status">
      <img className="vt-notice-spot" src={labelIcon} alt="" />
      <p aria-hidden="true">
        <RiseWords words={riseSentence(first)} />
        {rest && (
          <>
            <br />
            <RiseWords words={riseSentence(rest, restAt)} />
          </>
        )}
      </p>
      {/* 화면 낭독기에는 움직이는 조각 대신 전체 문장을 한 번에 준다. */}
      <span className="vt-sr-only">{text}</span>
      {suggestions.map((candidate, index) => (
        <button
          key={candidate.id}
          type="button"
          className="vt-rise"
          style={riseStyle({ delay: suggestionAt(index), duration: WORD_RISE_MS })}
          onClick={() => onPick(candidate)}
        >
          <span>{candidate.en}</span>
        </button>
      ))}
    </div>
  );
}
