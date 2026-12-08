// Move the card's actual paths between the deck, the transition surface and Full.

// Full ⇄ Source View의 핸들과 같은 시간·곡선(full-app/src/detail/handles.ts의 HANDLE_MS, easeOut).
// 빠르게 출발해 부드럽게 멈춘다.
const SOURCE_HANDLE = { ms: 620, ease: t => 1 - (1 - t) ** 4 };

function createFeedHandles(flow, phone, frame) {
  const layer = phone.querySelector(".transition-handles");
  const paths = flow.handlePathEls;
  let ordered = paths;
  let phase = "summary";
  let raf = 0;
  window.takeFeedHandles = () => phase === "full" ? ordered : undefined;

  // Sample curves in phone coordinates, including the desktop preview scale.
  function geometry(path) {
    const matrix = path.getScreenCTM();
    const box = phone.getBoundingClientRect();
    const scale = box.width / phone.clientWidth;
    const embedded = path.ownerDocument !== document;
    const origin = embedded ? frame.getBoundingClientRect() : box;
    const factor = embedded ? origin.width / frame.clientWidth : 1;
    const length = path.getTotalLength();
    const points = Array.from({ length: 33 }, (_, i) => {
      const p = path.getPointAtLength(length * i / 32).matrixTransform(matrix);
      return embedded
        ? [(origin.left - box.left + p.x * factor) / scale, (origin.top - box.top + p.y * factor) / scale]
        : [(p.x - box.left) / scale, (p.y - box.top) / scale];
    });
    const width = Number(path.getAttribute("stroke-width")) * Math.hypot(matrix.a, matrix.b) * factor / scale;
    return { points, width };
  }

  function summaryGeometry() {
    flow.handleSvg.append(...paths);
    flow.render();
    return ordered.map(geometry);
  }

  function fullGeometry() {
    const art = Math.min(phone.clientWidth, matchMedia("(pointer: coarse)").matches ? 440 : 402);
    const unit = art / 440;
    const left = (phone.clientWidth - art) / 2;
    const curve = [[4,65.8206],[12.7365,65.5285],[17.1047,65.3825],[20.8127,64.736],
      [43.2522,60.824],[60.824,43.2522],[64.736,20.8127],[65.3825,17.1047],[65.5285,12.7365],[65.8206,4]];
    return [true, false].map(top => {
      const xy = curve.map(([x,y]) => top
        ? [left + (360+x)*unit, (80.8207-y)*unit]
        : [left + (79.8207-x)*unit, phone.clientHeight + (y-78.8207)*unit]);
      const guide = document.createElementNS(layer.namespaceURI, "path");
      guide.setAttribute("d", "M" + xy[0] + "C" + xy.slice(1).join(" "));
      const length = guide.getTotalLength();
      return { width: 8*unit, points: Array.from({length:33}, (_,i) => {
        const p = guide.getPointAtLength(length*i/32);
        return [p.x,p.y];
      }) };
    });
  }

  // Source View의 핸들 자리(카드 모서리). 모양은 full-app의 handlePose가 정하고, 여기서는 같은 좌표를 화면에 맞춰 쓴다.
  function sourceGeometry() {
    const pose = frame.contentWindow?.spotialHandlePose;
    if (!pose) return fullGeometry();
    const sx = phone.clientWidth / 440;
    const result = pose(1, phone.clientHeight / sx);
    return [result.top, result.bottom].map(pts => {
      const xy = pts.map(([x, y]) => [x * sx, y * sx]);
      const guide = document.createElementNS(layer.namespaceURI, "path");
      guide.setAttribute("d", "M" + xy[0] + "C" + xy.slice(1).join(" "));
      const length = guide.getTotalLength();
      return { width: result.width * sx, points: Array.from({ length: 33 }, (_, i) => {
        const p = guide.getPointAtLength(length * i / 32);
        return [p.x, p.y];
      }) };
    });
  }

  // 지금 자리와 갈 자리를 재어 두고, 그 사이를 그리는 함수를 돌려준다(0은 지금, 1은 도착).
  function prepare(toFull) {
    cancelAnimationFrame(raf);
    if (phase === "summary") ordered = flow.handleConfig.clockwiseFlow ? paths : [...paths].reverse();
    const from = ordered.map(geometry);
    phase = "moving";
    const to = toFull === "source" ? sourceGeometry() : toFull ? fullGeometry() : summaryGeometry();
    layer.setAttribute("viewBox", `0 0 ${phone.clientWidth} ${phone.clientHeight}`);
    layer.append(...ordered);
    ordered.forEach((path, i) => {
      path.style.removeProperty("filter");
      path.style.removeProperty("opacity");
      path.removeAttribute("opacity");
      path.removeAttribute("stroke");
      // 두 모양의 점 순서를 맞춘다. 자리가 아니라 모양의 방향(첫 점 → 끝 점)을 견준다.
      // 자리로 견주면 멀리 옮기는 핸들의 순서가 뒤집혀, 접혔다가 돌아 펴지는 것처럼 보인다.
      const chord = ({ points }) => [points.at(-1)[0]-points[0][0], points.at(-1)[1]-points[0][1]];
      const [a, b] = [chord(from[i]), chord(to[i])];
      if (a[0]*b[0] + a[1]*b[1] < 0) to[i].points.reverse();
    });
    return ease => ordered.forEach((path,i) => {
      const outline = from[i].points.map(([x,y],j) => {
        const [u,v] = to[i].points[j];
        return (x+(u-x)*ease).toFixed(2) + "," + (y+(v-y)*ease).toFixed(2);
      });
      path.setAttribute("d", "M"+outline.join("L"));
      path.setAttribute("stroke-width", from[i].width+(to[i].width-from[i].width)*ease);
    });
  }

  // 카드의 핸들 층은 전환이 끝날 때까지(is-full-morphing) 가려져 있다. 그 전에 핸들을 돌려보내면
  // 사라졌다가 다시 켜진다. 층이 보일 때까지는 전환용 층에 제자리로 두고 settle에서 돌려보낸다.
  function arrive(toFull, force) {
    phase = toFull ? "full" : "summary";
    if (toFull) { settleNeeded = false; return; }
    if (!force && phone.classList.contains("is-full-morphing")) { settleNeeded = true; return; }
    settleNeeded = false;
    summaryGeometry();
  }

  function move(toFull, duration, done, easing = t => t * t * (3 - 2 * t)) {
    const draw = prepare(toFull);
    const start = performance.now();
    const instant = matchMedia("(prefers-reduced-motion: reduce)").matches;
    function step(now) {
      const t = instant ? 1 : Math.min(1, (now-start)/duration);
      draw(easing(t));
      if (t < 1) raf = requestAnimationFrame(step);
      else {
        arrive(toFull);
        done?.();
      }
    }
    step(start);
  }

  // Full이 손가락을 따라(또는 타일이 모이는 시간에 맞춰) 진행을 정한다. 0은 Full, 1은 Summary 카드.
  window.grabFeedHandles = () => {
    if (phase !== "full") return null;
    const draw = prepare(false);
    draw(0);
    return {
      seek: draw,
      end(toCard) {
        draw(toCard ? 1 : 0);
        arrive(!toCard);
      }
    };
  };
  // 이미지 상세: 카드가 틀로 모핑하는 동안, 가장 가까운 핸들(보이는 것 중 가장 아래)이 카드의 아래쪽 외곽선을 따라
  // 손잡이 자리(x190–250)로 간다. 새 핸들을 만들지 않고 그 핸들이 그대로 움직이며, 나머지 핸들은 제자리에서 0%로 녹는다.
  // 진행(e)과 카드의 모양은 Full이 매 프레임 알려 준다. forward가 false이면 같은 길을 거꾸로 간다.
  let imagePair = null;
  let landedHook = null;
  let settleNeeded = false;
  function settleImage() {
    if (!settleNeeded) return;
    settleNeeded = false;
    if (imagePair) for (const path of [imagePair.move, imagePair.other]) path.removeAttribute("opacity");
    imagePair = null;
    arrive(false, true);
  }
  // 어느 경로로 전환이 끝나든, 층이 다시 보이는 같은 틱(그리기 전)에 돌려보낸다.
  new MutationObserver(() => {
    if (settleNeeded && !phone.classList.contains("is-full-morphing")) settleImage();
  }).observe(phone, { attributes: true, attributeFilter: ["class"] });
  const trace = d => "M" + d.map(([x, y]) => x.toFixed(2) + "," + y.toFixed(2)).join("L");
  const smooth = t => t * t * (3 - 2 * t);
  const clamp01 = t => Math.min(1, Math.max(0, t));

  // 누르는 즉시 핸들을 전환용 층으로 옮겨 그 자리에 그대로 둔다. 카드의 층이 숨겨져도 핸들은 끊기지 않는다.
  function holdImage() {
    settleImage();
    if (phase !== "summary") return phase === "moving" && Boolean(imagePair);
    ordered = flow.handleConfig.clockwiseFlow ? paths : [...paths].reverse();
    const rest = ordered.map(geometry);
    const shown = ordered.map(path => parseFloat(getComputedStyle(path).opacity) || 0);
    let pick = -1, low = -Infinity;
    ordered.forEach((path, i) => {
      const y = rest[i].points[16][1];
      if (shown[i] > 0.5 && y > low) { low = y; pick = i; }
    });
    if (pick < 0) pick = 1;
    const other = 1 - pick;
    imagePair = {
      original: ordered,
      move: ordered[pick], other: ordered[other],
      restMove: rest[pick], restOther: rest[other],
      otherOpacity: shown[other],
      side: null
    };
    phase = "moving";
    layer.setAttribute("viewBox", `0 0 ${phone.clientWidth} ${phone.clientHeight}`);
    layer.append(ordered[0], ordered[1]);
    ordered.forEach((path, i) => {
      path.style.removeProperty("filter");
      path.style.removeProperty("opacity");
      path.removeAttribute("stroke");
      path.setAttribute("d", trace(rest[i].points));
      path.setAttribute("stroke-width", rest[i].width);
      path.setAttribute("opacity", String(shown[i]));
    });
    return true;
  }

  window.moveFeedImageHandles = (forward, shell) => {
    cancelAnimationFrame(raf);
    if (forward) holdImage();
    else if (phase !== "full") return null;
    if (!imagePair) return null;
    // 돌아올 때는 카드가 지금 선 자리에서 핸들의 진짜 자리를 다시 잰다. 처음에 잰 값이 아니라 지금 카드의 것이어야 같은 자리에 선다.
    if (!forward) {
      const now = summaryGeometry();
      imagePair.restMove = now[0];
      imagePair.restOther = now[1];
    }
    const { original, move, other, restMove, restOther, otherOpacity } = imagePair;
    const start = shell.box;
    phase = "moving";
    layer.setAttribute("viewBox", `0 0 ${phone.clientWidth} ${phone.clientHeight}`);
    layer.append(move, other);
    for (const path of [move, other]) {
      path.style.removeProperty("filter");
      path.style.removeProperty("opacity");
      path.removeAttribute("stroke");
    }
    // 핸들이 카드의 왼쪽 모서리에 있으면 그대로, 오른쪽이면 좌우를 뒤집어 같은 식으로 계산한다.
    const axis0 = start.left + start.width / 2;
    const right = restMove.points[16][0] > axis0;
    const flip = (x, axis) => right ? 2 * axis - x : x;
    // 점을 옆 변의 끝 → 아래 변의 끝 순서로 맞춘다(위쪽 끝이 먼저).
    const corner = restMove.points.map(([x, y]) => [flip(x, axis0), y]);
    if (corner[0][1] > corner.at(-1)[1]) corner.reverse();

    // 카드의 아래쪽 외곽선을 gap만큼 띄운 길: 옆 변 → 둥근 모서리 → 아래 변(끝은 손잡이의 안쪽 끝).
    // Full에서 핸들이 기기 테두리를 따라가듯, 카드의 윤곽을 같은 간격으로 따라간다.
    const outline = (left, bottomY, radius, gap, until) => {
      const points = [];
      const arcR = radius + gap;
      const cx = left + radius, cy = bottomY - radius;
      const lead = 140;
      for (let i = 0; i <= 14; i++) points.push([left - gap, cy - lead + lead * i / 14]);
      for (let i = 1; i <= 24; i++) {
        const a = Math.PI - (Math.PI / 2) * i / 24;
        points.push([cx + arcR * Math.cos(a), cy + arcR * Math.sin(a)]);
      }
      const span = Math.max(until - cx, 1);
      for (let i = 1; i <= 40; i++) points.push([cx + span * i / 40, bottomY + gap]);
      const lengths = [0];
      for (let i = 1; i < points.length; i++) {
        lengths.push(lengths[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
      }
      return { points, lengths, total: lengths[lengths.length - 1], arcStart: lengths[14], arcEnd: lengths[38] };
    };
    const along = (path, distance) => {
      const k = Math.min(path.points.length - 1, Math.max(1, path.lengths.findIndex(length => length >= distance)));
      const span = path.lengths[k] - path.lengths[k - 1];
      const f = span ? clamp01((distance - path.lengths[k - 1]) / span) : 0;
      const [a, b] = [path.points[k - 1], path.points[k]];
      return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    };
    // 지금(카드 모서리에 붙은) 핸들이 외곽선 어디에 있는지: 가장 가까운 점의 길이
    const startBottom = start.top + start.height;
    const [mx, my] = corner[Math.floor(corner.length / 2)];
    const restGap = Math.max(2, Math.hypot(mx - (start.left + shell.radius), my - (startBottom - shell.radius)) - shell.radius);
    const rest = outline(start.left, startBottom, shell.radius, restGap, start.left + start.width);
    const reach = point => {
      let best = 0, near = Infinity;
      rest.points.forEach(([px, py], i) => {
        const dist = Math.hypot(px - point[0], py - point[1]);
        if (dist < near) { near = dist; best = rest.lengths[i]; }
      });
      return best;
    };
    const tail0 = reach(corner[0]);
    const head0 = reach(corner.at(-1));
    // 처음 위치는 외곽선의 구간(옆 변, 모서리, 아래 변) 안에서의 상대 위치로 기억한다.
    // 카드가 커지거나 간격이 넓어져도 핸들이 제자리에서 출발한다. 길이를 비율로 줄이면 출발할 때 위로 밀려 올라간다.
    const rebase = (s0, now) => {
      if (s0 <= rest.arcStart) return s0;
      if (s0 <= rest.arcEnd) return now.arcStart + (s0 - rest.arcStart) / (rest.arcEnd - rest.arcStart) * (now.arcEnd - now.arcStart);
      return now.arcEnd + (s0 - rest.arcEnd);
    };

    const seek = (e, shape, unit) => {
      const axis = shape.left + shape.width / 2;
      const bottomY = shape.top + shape.height;
      const gap = restGap + (21 * unit - restGap) * smooth(e);
      const barSpan = 60 * unit;
      const path = outline(shape.left, bottomY, shape.radii[0], gap, axis + barSpan / 2);
      const headFrom = rebase(head0, path);
      const head = headFrom + (path.total - headFrom) * e;
      const tailEnd = path.total - barSpan;
      const tailFrom = rebase(tail0, path);
      const tail = tailFrom + (tailEnd - tailFrom) * Math.max(0, e - 0.08 * Math.sin(Math.PI * e));
      const sampled = Array.from({ length: 33 }, (_, i) => {
        const [x, y] = along(path, tail + (head - tail) * i / 32);
        return [flip(x, axis), y];
      });
      move.setAttribute("d", trace(sampled));
      move.setAttribute("stroke-width", restMove.width + (6 * unit - restMove.width) * e);
      move.setAttribute("opacity", "1");
      // 함께 가지 않는 핸들은 그 자리에서 0%로 녹는다. 카드의 모서리는 따라가되 움직임은 없다.
      const otherRight = restOther.points[16][0] > axis0;
      const dxs = otherRight ? shape.left + shape.width - (start.left + start.width) : shape.left - start.left;
      const dyo = restOther.points[16][1] < (start.top + startBottom) / 2 ? shape.top - start.top : bottomY - startBottom;
      other.setAttribute("d", trace(restOther.points.map(([x, y]) => [x + dxs, y + dyo])));
      other.setAttribute("stroke-width", restOther.width);
      other.setAttribute("opacity", String(otherOpacity * (1 - smooth(clamp01(e / 0.55)))));
    };
    return {
      seek,
      end(atBar) {
        if (atBar) {
          // Full이 이어받을 수 있게, 손잡이가 된 핸들을 앞에 둔다.
          ordered = [move, other];
          phase = "full";
          landedHook?.();
        } else {
          // 카드의 핸들 층은 Full이 걷힐 때까지 가려져 있다. 그때까지 핸들은 전환용 층에 제자리로 두고(settleImage),
          // 층이 다시 보이는 같은 틱에 카드로 돌려보낸다. 돌려보내다 사라졌다 켜지지 않게.
          ordered = original;
          phase = "summary";
          settleNeeded = true;
        }
      }
    };
  };
  return {
    move,
    atFull: () => phase === "full",
    active: () => phase !== "summary",
    holdImage,
    settleImage,
    onImageLanded: fn => { landedHook = fn; }
  };
}
