// Soft animated light for the hero section. No dependencies.
// Usage: const stop = startHeroBackground(canvas); // call stop() on unmount

export const HERO_BACKGROUND = {
  strength: 1.45,
  softness: 0.08,
  speed: 1,
};

const VERTEX = 'attribute vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }';

const FRAGMENT = `
precision highp float;
uniform vec2 R;
uniform float T, S, K;
uniform float M;
void main() {
  vec2 uv = gl_FragCoord.xy / R;
  vec3 bg = mix(vec3(.953, .965, 1.), vec3(1.), uv.y);
  vec3 col = bg;
  float rise = smoothstep(mix(.38, -.15, M), mix(1.15, 1.30, M), uv.x);
  float lit = clamp(rise * 1.5, 0., 1.);
  float tall = mix(1., .74, M);
  for (int n = 0; n < 5; n++) {
    float i = float(n);
    float h = ((1.30 - i * .25) * rise * (.88 + .12 * sin(uv.x * 2.6 + i))
      + rise * .10 * sin(uv.x * 5.2 - T * .30 + i * 1.25)
      + rise * .04 * sin(uv.x * 8. + T * .20 + i * 2.1)) * tall - .03;
    float d = h - uv.y;
    float blur = S * (.35 + .65 * rise);
    float sh = 1. / (1. + exp(-(d + blur * .5) / (blur * .55)));
    col *= 1. - vec3(.105, .08, .035) * sh * lit;
    vec3 veil = mix(vec3(1.), vec3(.875, .905, .99), smoothstep(0., .42, d));
    veil = mix(veil, vec3(.925, .915, 1.), .55 * mod(i, 2.));
    col = mix(col, veil, smoothstep(-blur, blur, d) * lit);
  }
  col = clamp(bg + (col - bg) * K, 0., 1.);
  float g = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  gl_FragColor = vec4(col + (g - .5) / 160., 1.);
}`;

export function startHeroBackground(canvas, options = {}) {
  const { strength, softness, speed } = { ...HERO_BACKGROUND, ...options };
  const gl = canvas.getContext('webgl', { antialias: false, powerPreference: 'low-power' });
  if (!gl) return () => {};

  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return () => {};
  gl.useProgram(program);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'a');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  const u = (name) => gl.getUniformLocation(program, name);
  const uR = u('R'), uT = u('T'), uM = u('M');
  gl.uniform1f(u('S'), softness);
  gl.uniform1f(u('K'), strength);

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let time = 9, last = 0, frame = 0, visible = true;

  const draw = () => {
    gl.uniform1f(uT, time);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    canvas.width = w;
    canvas.height = h;
    gl.viewport(0, 0, w, h);
    gl.uniform2f(uR, w, h);
    gl.uniform1f(uM, Math.min(1, Math.max(0, (960 - w) / 320)));
    draw();
  };

  const loop = (now) => {
    time += Math.min((now - last) / 1000, 0.05) * speed;
    last = now;
    draw();
    frame = requestAnimationFrame(loop);
  };

  const update = () => {
    cancelAnimationFrame(frame);
    if (visible && !reduced.matches) {
      last = performance.now();
      frame = requestAnimationFrame(loop);
    }
  };

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  const viewObserver = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  });
  viewObserver.observe(canvas);
  reduced.addEventListener('change', update);
  resize();
  update();

  return () => {
    cancelAnimationFrame(frame);
    resizeObserver.disconnect();
    viewObserver.disconnect();
    reduced.removeEventListener('change', update);
  };
}
