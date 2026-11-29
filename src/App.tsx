import { DetailRoute } from './detail/DetailRoute';

// 화면은 하나다. 바이브토크는 Spotlight 위에 열리고, 주소는 처음 모습만 정한다(detail/entry.ts).
export function App() {
  return <DetailRoute />;
}
