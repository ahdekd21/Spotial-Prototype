// 위젯들이 함께 쓰는 조각.
export function Chip({ label, tone = 'dark' }: { label: string; tone?: 'dark' | 'glass' | 'outline' }) {
  return <span className={`sf-chip sf-chip-${tone}`}>{label}</span>;
}

// 같은 묶음의 저장 개수(최대 5개까지 그린다).
export function StackDots({ count, dark = false }: { count: number; dark?: boolean }) {
  if (count < 2) return null;
  return (
    <span className={dark ? 'sf-dots sf-dots-dark' : 'sf-dots'} aria-label={`${count} saves`}>
      {Array.from({ length: Math.min(count, 5) }, (_, i) => (
        <i key={i} />
      ))}
    </span>
  );
}
