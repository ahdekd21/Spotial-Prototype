import { useState } from 'react';
import type { Save } from './types';

// 저장 이미지. 파일이 없으면 회색 자리표시를 둔다(다른 이미지로 대신하지 않는다).
export function Photo({ path, className = '' }: { path: Save['image'] | undefined; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (!path || failed) return <span className={`sf-photo sf-photo-empty ${className}`} />;
  return (
    <img className={`sf-photo ${className}`} src={`/${path}`} alt="" draggable={false} onError={() => setFailed(true)} />
  );
}
