// Figma의 진행형 배경 흐림(1:2642: 12% 지점의 0에서 바닥의 20까지)을 네 겹으로 근사한다.
export function ProgressiveBlur() {
  return (
    <div className="sf-blur" aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
    </div>
  );
}
