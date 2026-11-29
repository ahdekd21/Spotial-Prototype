// 아이폰의 키보드. iOS는 화면 크기를 줄이지 않고 보이는 영역(visualViewport)만 줄인 뒤 화면을 밀어 올려,
// 아래가 뚝 끊겨 보인다. 밀린 만큼 화면을 되돌려 바탕은 키보드 뒤까지 그대로 두고, 입력창만 키보드 위로 올린다.
const SMALLEST = 80; // 이보다 작은 차이는 브라우저 막대 같은 것이다.

type Viewport = { layoutHeight: number; visualHeight: number; offsetTop: number; scale: number };

export function keyboardState({ layoutHeight, visualHeight, offsetTop, scale }: Viewport) {
  const covered = Math.round(layoutHeight - visualHeight);
  const open = scale <= 1.01 && covered > SMALLEST;
  // covered: 아래에서 가려진 높이, pan: 화면이 위로 밀린 거리
  return open ? { covered, pan: Math.max(0, Math.round(offsetTop)) } : { covered: 0, pan: 0 };
}

// <html>에 --keyboard, --pan과 data-keyboard를 맞춘다.
export function watchKeyboard() {
  const viewport = window.visualViewport;
  if (!viewport) return;
  const root = document.documentElement;
  const apply = () => {
    const { covered, pan } = keyboardState({
      layoutHeight: Math.max(root.clientHeight, window.innerHeight),
      visualHeight: viewport.height,
      offsetTop: viewport.offsetTop,
      scale: viewport.scale,
    });
    root.style.setProperty('--keyboard', `${covered}px`);
    root.style.setProperty('--pan', `${pan}px`);
    root.toggleAttribute('data-keyboard', covered > 0);
  };
  apply();
  viewport.addEventListener('resize', apply);
  viewport.addEventListener('scroll', apply);
}
