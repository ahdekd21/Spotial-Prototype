// 바닥의 흰 빛. 배경 전용이라 위젯 아래에 놓는다.
// 가장자리가 보이지 않게 바깥으로 갈수록 서서히 사라지는 타원 세 겹이며, 각자 다른 속도로 숨쉰다.
export function BottomGlow() {
  return (
    <div className="sf-glow" aria-hidden="true">
      <i />
      <i />
      <i />
    </div>
  );
}
