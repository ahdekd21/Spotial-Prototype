import { describe, expect, it } from 'vitest';
import { dropPose, easeOut, handlePose, INPUT_MOTION, inputPose } from './handles';

const ends = (points: number[][]) => [points[0], points.at(-1)!].map((p) => p.map((v) => Math.round(v)));

describe('handlePose', () => {
  it('Full에서는 기기 모서리(Figma 1:2643, 1:2644)', () => {
    const pose = handlePose(0, 956);
    expect(ends(pose.top)).toEqual([[364, 15], [426, 77]]);
    expect(ends(pose.bottom)).toEqual([[76, 943], [14, 881]]);
    expect(pose.width).toBe(8);
  });

  it('Source View에서는 카드 모서리(Figma 11:1431, 11:1430)', () => {
    const pose = handlePose(1, 956);
    expect(ends(pose.top)).toEqual([[370, 200], [423, 253]]);
    expect(ends(pose.bottom)).toEqual([[70, 832], [17, 779]]);
    expect(pose.width).toBe(7);
  });

  it('화면이 낮으면 Full의 아래 핸들만 따라 올라온다', () => {
    expect(handlePose(0, 800).bottom[0][1]).toBeCloseTo(handlePose(0, 956).bottom[0][1] - 156);
    expect(handlePose(1, 800).bottomPath).toBe(handlePose(1, 956).bottomPath);
  });

  it('이즈아웃: 처음에 빠르고 끝에서 느려진다', () => {
    expect(easeOut(0)).toBe(0);
    expect(easeOut(1)).toBe(1);
    expect(easeOut(0.25)).toBeGreaterThan(0.6);
  });
});

describe('dropPose (위 핸들 → 상세 화면의 손잡이)', () => {
  const ends = (p: number) => {
    const { points } = dropPose(p);
    return [points[0], points.at(-1)!].map((point) => point.map((v) => Math.round(v)));
  };

  it('Full의 위 핸들에서 시작한다', () => {
    expect(ends(0)).toEqual([[364, 15], [426, 77]]);
    expect(dropPose(0).width).toBe(8);
  });

  it('y814의 가로 손잡이(103:216)로 끝난다', () => {
    expect(ends(1)).toEqual([[250, 814], [190, 814]]);
    expect(dropPose(1).points.every(([, y]) => Math.abs(y - 814) < 0.01)).toBe(true);
    expect(dropPose(1).width).toBe(6);
  });

  it('가는 동안 오른쪽 테두리를 따라 내려간다', () => {
    const middle = dropPose(0.45).points;
    expect(middle.some(([x]) => x > 424)).toBe(true);
    expect(Math.max(...middle.map(([x]) => x))).toBeLessThan(427);
    const lowest = [0, 0.2, 0.4, 0.6, 0.8, 1].map((p) => Math.max(...dropPose(p).points.map(([, y]) => y)));
    expect(lowest).toEqual([...lowest].sort((a, b) => a - b));
  });
});

describe('입력창 모션(피그마 135:1301~1210)', () => {
  // 135:1210의 입력창: x35, 버튼 360~406, 가운데 y902.5
  const row = { fieldLeft: 35, buttonX: 383, centerY: 902.5 };
  const rest = handlePose(0, 956);
  const at = (side: 'top' | 'bottom', t: number) => inputPose(rest[side], side, row, 956, t, 8);
  const box = (points: number[][]) => {
    const xs = points.map(([x]) => x);
    const ys = points.map(([, y]) => y);
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  };
  const near = (points: number[][], expected: number[], within: number) =>
    box(points).forEach((value, i) => expect(Math.abs(value - expected[i])).toBeLessThan(within));

  it('2초 동안 움직인다', () => {
    expect(INPUT_MOTION.ms).toBe(2000);
  });

  it('처음에는 화면의 핸들만 모서리에 있다', () => {
    near(at('top', 0).screen.points, [364, 15, 425.8, 76.8], 0.5);
    near(at('bottom', 0).screen.points, [14, 881, 75.8, 943], 0.5);
    expect(at('top', 0).screen).toMatchObject({ width: 8, head: 1, opacity: 1 });
    expect(at('top', 0).input.opacity).toBe(0);
  });

  it('화면의 핸들은 가장자리를 타는 선이 되며 사라진다', () => {
    near(at('top', 0.4).screen.points, [426, 116, 426, 235], 0.5);
    near(at('bottom', 0.4).screen.points, [14, 707, 14, 780], 0.5);
    expect(at('top', 0.3).screen.head).toBe(0);
    expect(at('top', 0.45).screen.opacity).toBe(0);
  });

  it('화면의 핸들은 입력창으로 가지 않는다', () => {
    for (let t = 0; t <= 1; t += 0.05) {
      expect(box(at('top', t).screen.points)[3]).toBeLessThan(240);
    }
  });

  it('입력창의 핸들은 따로 나타나, 위는 버튼의 오른쪽 위·아래는 입력창의 왼쪽 아래에서 시작한다', () => {
    near(at('top', 0.5).input.points, [378, 871.5, 411.5, 890.5], 2);
    near(at('bottom', 0.5).input.points, [30, 914.5, 60, 933.5], 2);
    expect(at('top', 0.5).input.opacity).toBeGreaterThan(0);
  });

  it('끝에는 위가 입력창의 왼쪽 위, 아래가 버튼의 오른쪽 아래를 감싼다', () => {
    near(at('top', 1).input.points, [29, 873.5, 49, 893], 2);
    near(at('bottom', 1).input.points, [392.5, 912.5, 412, 931.5], 2);
    expect(at('top', 1).input).toMatchObject({ width: INPUT_MOTION.width, head: 1, opacity: 1 });
    expect(at('top', 1).screen.opacity).toBe(0);
  });

  it('도는 동안 입력창 둘레를 벗어나지 않는다', () => {
    for (let t = 0.5; t <= 1; t += 0.02) {
      (['top', 'bottom'] as const).forEach((side) => {
        const [left, upper, right, lower] = box(at(side, t).input.points);
        expect(left).toBeGreaterThan(25);
        expect(right).toBeLessThan(415);
        expect(upper).toBeGreaterThan(870);
        expect(lower).toBeLessThan(935);
      });
    }
  });
});
