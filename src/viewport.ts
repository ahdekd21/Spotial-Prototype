type Screen = { standalone: boolean; screenHeight: number; innerWidth: number; innerHeight: number };

// 홈 화면에서 연 아이폰 웹앱은 위 상태 막대까지 겹쳐 쓸 때, 화면 높이가 그 막대만큼 짧게 잡혀 아래가 빈다.
// 그때는 기기 화면의 높이를 그대로 쓴다. 그 밖에는 null(CSS의 100%).
export function appHeight({ standalone, screenHeight, innerWidth, innerHeight }: Screen) {
  const portrait = innerHeight >= innerWidth;
  return standalone && portrait && screenHeight > innerHeight ? screenHeight : null;
}

// 화면을 채우는 층들이 쓰는 --app-height를 맞춘다.
export function watchViewport() {
  const apply = () => {
    const height = appHeight({
      // iOS의 홈 화면 앱에만 있는 값. PC에 설치한 웹앱은 창 높이가 화면과 달라 해당되지 않는다.
      standalone: (navigator as Navigator & { standalone?: boolean }).standalone === true,
      screenHeight: window.screen.height,
      innerWidth: window.innerWidth,
      innerHeight: window.innerHeight,
    });
    const style = document.documentElement.style;
    if (height) style.setProperty('--app-height', `${height}px`);
    else style.removeProperty('--app-height');
  };
  apply();
  window.addEventListener('resize', apply);
}
