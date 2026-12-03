// Spotial Spot Activation — WebGL Optical Fold & Rim Aurora Shader
// Renders a zero-banding, rounded-SDF seamless black fold gradient + subtle organic
// emerald/lime/cyan prism rim aura + angular bezel glint matching 스팟활성화.png / .svg.
// Paired with CSS multi-stage progressive backdrop-filter blur to melt the shrunk app edge into black.
(() => {
  const VERT_SRC = `
    attribute vec2 a_pos;
    varying vec2 v_uv;
    void main() {
      v_uv = a_pos * 0.5 + 0.5;
      gl_Position = vec4(a_pos, 0.0, 1.0);
    }
  `;

  const FRAG_SRC = `
    precision mediump float;
    varying vec2 v_uv;

    uniform vec2 u_res;
    uniform float u_time;
    uniform float u_act;
    uniform float u_pull;
    uniform float u_glow;
    uniform float u_spotY;
    uniform float u_radius;

    // Interleaved gradient noise for band-free dark gradients
    float ign(vec2 p) {
      return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
    }

    // Signed distance to rounded box (negative inside, 0 at bezel)
    float sdRoundBox(vec2 p, vec2 b, float r) {
      vec2 q = abs(p) - b + vec2(r);
      return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
    }

    void main() {
      float vis = clamp(u_act, 0.0, 1.0) * clamp(1.0 - smoothstep(0.52, 0.98, u_pull), 0.0, 1.0);
      if (vis <= 0.001) {
        gl_FragColor = vec4(0.0);
        return;
      }

      // uv: (0,0) = top-left, (1,1) = bottom-right
      vec2 uv = vec2(v_uv.x, 1.0 - v_uv.y);
      float aspect = u_res.y / max(u_res.x, 1.0);

      // Metric coordinates in width units (width = 1.0, height = aspect)
      vec2 p = (uv - 0.5) * vec2(1.0, aspect);
      vec2 halfBox = vec2(0.5, 0.5 * aspect);
      float r = clamp(u_radius, 0.02, 0.24);

      // d = distance inward from the outer rounded bezel (in width units)
      float d = max(0.0, -sdRoundBox(p, halfBox, r));

      // 1) Seamless top/bottom-ramping black fold gradient:
      // Middle vertical zone keeps the shrunk app screen's crisp left/right edge clearly visible;
      // toward the top & bottom ends of the device, blur + black fold progressively swallow the boundary.
      float topEnd = 1.0 - smoothstep(0.0, 0.24, uv.y);
      float botEnd = 1.0 - smoothstep(0.0, 0.27, 1.0 - uv.y);
      float endMix = max(topEnd, botEnd);

      // Thin bezel seal strictly outside shrunk screen in the middle, widening smoothly near top/bottom ends
      float sealInner = mix(0.008, 0.036, pow(endMix, 0.85));
      float outerSeal = 1.0 - smoothstep(0.002, sealInner, d);

      // Top & bottom curved dark fold gradients (matching 스팟활성화.png)
      float topCurve = smoothstep(0.0, 0.195, uv.y);
      float topDark = pow(1.0 - topCurve, 1.6) * 0.90;

      float botCurve = smoothstep(0.0, 0.23, 1.0 - uv.y);
      float botDark = pow(1.0 - botCurve, 1.5) * 0.93;

      // Side darkening only enters toward top & bottom ends so the middle vertical edge stays crisp
      float sideDist = min(uv.x, 1.0 - uv.x);
      float sideDark = pow(1.0 - smoothstep(0.0, 0.072, sideDist), 1.9) * 0.72 * pow(endMix, 1.1);

      // Smooth rounded-corner nestling at top & bottom curves
      float cornerMask = pow(1.0 - smoothstep(0.0, 0.145, d), 2.2) * 0.72 * pow(endMix, 0.9);

      // Subtle pull darkening as user drags Spot inward
      float pullVignette = u_pull * 0.28 * (1.0 - smoothstep(0.0, 0.35, d));

      // Combine dark fold alpha smoothly
      float blackA = 1.0 - (1.0 - outerSeal)
                         * (1.0 - topDark)
                         * (1.0 - botDark)
                         * (1.0 - sideDark)
                         * (1.0 - cornerMask)
                         * (1.0 - pullVignette);

      // 2) Organic emerald-lime-cyan optical rim aurora (concentrated at top/bottom curves, 스팟활성화.png)
      float t = u_time;
      float waveA = 0.5 + 0.5 * sin(uv.x * 5.2 + t * 0.55 + sin(uv.y * 3.1 - t * 0.32));
      float waveB = 0.5 + 0.5 * cos(uv.y * 4.4 - t * 0.42 + cos(uv.x * 3.8 + t * 0.28));

      float topAuraBand = pow(1.0 - smoothstep(0.0, 0.14, uv.y), 1.75);
      float botAuraBand = pow(1.0 - smoothstep(0.0, 0.16, 1.0 - uv.y), 1.75);
      float perimeterBand = pow(1.0 - smoothstep(0.0, 0.068, d), 2.1) * endMix;

      float cornerBias = 0.56 + 0.44 * pow(abs(uv.x - 0.5) * 2.0, 1.35);
      float auraMask = max((topAuraBand + botAuraBand) * cornerBias, perimeterBand * 0.42);

      // Proximity to the active Spot on the right edge
      vec2 spotDelta = vec2(uv.x - 1.0, (uv.y - u_spotY) * aspect);
      float spotProx = exp(-dot(spotDelta, spotDelta) * 4.2);

      // Color blend: deep emerald base -> luminous olive-lime -> faint cyan top/bottom prism
      vec3 colEmerald = vec3(0.11, 0.28, 0.12);
      vec3 colLime    = vec3(0.66, 0.94, 0.34);
      vec3 colCyan    = vec3(0.30, 0.84, 0.90);

      vec3 auraCol = mix(colEmerald, colLime, clamp(0.24 + 0.34 * waveA + 0.34 * spotProx, 0.0, 1.0));
      // Delicate cyan prism hint in the middle of top/bottom rim (matching spot-rim.png)
      float centerPrism = (1.0 - abs(uv.x - 0.5) * 1.85);
      auraCol = mix(auraCol, colCyan, clamp(centerPrism * (topAuraBand + botAuraBand) * 0.32 * waveB, 0.0, 0.38));

      float glowStrength = clamp(u_glow, 0.0, 1.6);
      float breathe = 0.92 + 0.08 * sin(t * 1.15);
      vec3 glowRgb = auraCol * auraMask * (0.26 * glowStrength * breathe);

      // 3) Hairline angular lime bezel glint (Figma paint10_angular: bright on right near Spot, dark on left)
      float rimLine = (1.0 - smoothstep(0.001, 0.0048, d)) * smoothstep(0.0, 0.0012, d + 0.0008);
      vec2 angP = vec2((uv.x - 0.68), (uv.y - u_spotY) * 1.15);
      float rightBias = smoothstep(0.05, 0.96, normalize(angP + vec2(0.0001)).x);
      float rimGlint = rimLine * (0.38 * rightBias + 0.28 * spotProx) * glowStrength;
      glowRgb += vec3(0.806, 1.0, 0.356) * rimGlint * 0.52;

      // Apply overall activation visibility & band-free dithering
      float finalA = clamp(blackA * vis, 0.0, 1.0);
      vec3 finalRgb = glowRgb * vis;

      // Premultiplied alpha invariant: rgb <= alpha
      finalA = max(finalA, max(finalRgb.r, max(finalRgb.g, finalRgb.b)));
      finalRgb = min(finalRgb, vec3(finalA));

      float dither = (ign(gl_FragCoord.xy) - 0.5) / 255.0;
      finalA = clamp(finalA + dither * step(0.004, finalA), 0.0, 1.0);
      finalRgb = clamp(finalRgb + dither * step(0.004, finalA), 0.0, finalA);

      gl_FragColor = vec4(finalRgb, finalA);
    }
  `;

  function compileShader(gl, type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }

  class SpotRimShader {
    constructor(canvas) {
      this.canvas = canvas;
      this.state = { act: 0, pull: 0, glow: 1, spotY: 0.532, radius: 0.118 };
      this.raf = 0;
      this.startTime = performance.now();
      this.mode = "none";
      this._init();
    }

    _init() {
      const gl = this.canvas.getContext("webgl", {
        alpha: true,
        premultipliedAlpha: true,
        antialias: false,
        depth: false,
        stencil: false,
        preserveDrawingBuffer: false
      });

      if (gl) {
        const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
        const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
        if (vs && fs) {
          const prog = gl.createProgram();
          gl.attachShader(prog, vs);
          gl.attachShader(prog, fs);
          gl.linkProgram(prog);
          if (gl.getProgramParameter(prog, gl.LINK_STATUS)) {
            this.gl = gl;
            this.prog = prog;
            this.mode = "webgl";

            const buf = gl.createBuffer();
            gl.bindBuffer(gl.ARRAY_BUFFER, buf);
            gl.bufferData(
              gl.ARRAY_BUFFER,
              new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
              gl.STATIC_DRAW
            );
            const loc = gl.getAttribLocation(prog, "a_pos");
            gl.enableVertexAttribArray(loc);
            gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

            this.u = {
              res: gl.getUniformLocation(prog, "u_res"),
              time: gl.getUniformLocation(prog, "u_time"),
              act: gl.getUniformLocation(prog, "u_act"),
              pull: gl.getUniformLocation(prog, "u_pull"),
              glow: gl.getUniformLocation(prog, "u_glow"),
              spotY: gl.getUniformLocation(prog, "u_spotY"),
              radius: gl.getUniformLocation(prog, "u_radius")
            };
            this.resize();
            return;
          }
        }
      }

      // Lightweight 2D Canvas fallback if WebGL is unavailable
      this.ctx2d = this.canvas.getContext("2d");
      this.mode = this.ctx2d ? "2d" : "none";
      this.resize();
    }

    resize() {
      const rect = this.canvas.getBoundingClientRect();
      const w = Math.max(120, Math.round((rect.width || 390) * 0.5));
      const h = Math.max(240, Math.round((rect.height || 844) * 0.5));
      if (this.canvas.width !== w || this.canvas.height !== h) {
        this.canvas.width = w;
        this.canvas.height = h;
      }
      if (this.gl) this.gl.viewport(0, 0, w, h);
    }

    update(next) {
      Object.assign(this.state, next);
      const active = this.state.act > 0.002 && this.state.pull < 0.99;
      if (active) {
        this._draw(performance.now());
        if (!this.raf) {
          const loop = (now) => {
            if (this.state.act <= 0.002 || this.state.pull >= 0.99) {
              this.raf = 0;
              this._clear();
              return;
            }
            this._draw(now);
            this.raf = requestAnimationFrame(loop);
          };
          this.raf = requestAnimationFrame(loop);
        }
      } else {
        if (this.raf) {
          cancelAnimationFrame(this.raf);
          this.raf = 0;
        }
        this._clear();
      }
    }

    _clear() {
      if (this.gl) {
        this.gl.clearColor(0, 0, 0, 0);
        this.gl.clear(this.gl.COLOR_BUFFER_BIT);
      } else if (this.ctx2d) {
        this.ctx2d.clearRect(0, 0, this.canvas.width, this.canvas.height);
      }
    }

    _draw(now) {
      if (this.mode === "webgl") {
        const gl = this.gl;
        const t = (now - this.startTime) * 0.001;
        gl.useProgram(this.prog);
        gl.uniform2f(this.u.res, this.canvas.width, this.canvas.height);
        gl.uniform1f(this.u.time, t);
        gl.uniform1f(this.u.act, this.state.act);
        gl.uniform1f(this.u.pull, this.state.pull);
        gl.uniform1f(this.u.glow, this.state.glow);
        gl.uniform1f(this.u.spotY, this.state.spotY);
        gl.uniform1f(this.u.radius, this.state.radius);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      } else if (this.mode === "2d") {
        const ctx = this.ctx2d;
        const w = this.canvas.width;
        const h = this.canvas.height;
        const vis = Math.max(0, Math.min(1, this.state.act * (1 - this.state.pull)));
        ctx.clearRect(0, 0, w, h);
        if (vis <= 0.002) return;
        ctx.save();
        ctx.globalAlpha = vis;
        const topG = ctx.createLinearGradient(0, 0, 0, h * 0.18);
        topG.addColorStop(0, "rgba(0,0,0,0.92)");
        topG.addColorStop(0.45, "rgba(8,22,10,0.42)");
        topG.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = topG;
        ctx.fillRect(0, 0, w, h * 0.18);

        const botG = ctx.createLinearGradient(0, h, 0, h * 0.78);
        botG.addColorStop(0, "rgba(0,0,0,0.95)");
        botG.addColorStop(0.45, "rgba(8,22,10,0.45)");
        botG.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = botG;
        ctx.fillRect(0, h * 0.78, w, h * 0.22);
        ctx.restore();
      }
    }

    destroy() {
      if (this.raf) cancelAnimationFrame(this.raf);
      this.raf = 0;
    }
  }

  window.SpotialRimShader = SpotRimShader;
})();
