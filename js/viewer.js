/* A small 3D view: the part on a printer bed. Drag, or use the arrow keys, to turn it. */
function PartViewer(canvas) {
  const gl = canvas.getContext('webgl', { antialias: true, alpha: true, preserveDrawingBuffer: true });
  if (!gl) return { show() {}, ok: false };
  const compile = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, `attribute vec3 p,n,c;uniform mat4 m;uniform vec3 mid;varying vec3 vc;
    void main(){float l=.62+.38*max(0.,dot(n,normalize(vec3(-.35,-.55,.85))));vc=c*l;gl_Position=m*vec4(p-mid,1.);}`));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, 'precision mediump float;varying vec3 vc;void main(){gl_FragColor=vec4(vc,1.);}'));
  gl.linkProgram(prog); gl.useProgram(prog);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  ['p', 'n', 'c'].forEach((name, i) => { const l = gl.getAttribLocation(prog, name); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 36, i * 12); });
  const uM = gl.getUniformLocation(prog, 'm'), uMid = gl.getUniformLocation(prog, 'mid');
  let count = 0, mid = [0, 0, 0], reach = 100, spin = -0.5, tilt = 0.9;
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  const mul = (a, b) => { const o = new Array(16).fill(0); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };

  function draw() {
    const d = Math.min(devicePixelRatio || 1, 2), W = canvas.clientWidth * d | 0, H = canvas.clientHeight * d | 0;
    if (!W || !H) return;
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST);
    const cs = Math.cos(spin), ss = Math.sin(spin), ct = Math.cos(tilt), st = Math.sin(tilt);
    const rz = [cs, ss, 0, 0, -ss, cs, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], rx = [1, 0, 0, 0, 0, ct, -st, 0, 0, st, ct, 0, 0, 0, 0, 1];
    const dist = reach * 2.45, asp = W / H, f = 2.4 * Math.min(1, asp / 1.25), near = dist * 0.1, far = dist * 4;
    const pr = [f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, 2 * far * near / (near - far), 0];
    const tr = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, -dist, 1];
    gl.uniformMatrix4fv(uM, false, mul(pr, mul(tr, mul(rx, rz)))); gl.uniform3fv(uMid, mid);
    gl.drawArrays(gl.TRIANGLES, 0, count);
  }
  function show(part, colors) {
    const s = Parts.size(part), data = []; reach = Math.max(s.w, s.d, 40) * 0.62;
    mid = [(s.lo[0] + s.hi[0]) / 2, (s.lo[1] + s.hi[1]) / 2, s.h / 2];
    const add = (t, col) => {
      const [a, b, c] = t, u = b.map((x, k) => x - a[k]), w = c.map((x, k) => x - a[k]);
      const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n) || 1;
      t.forEach(v => data.push(...v, ...n.map(x => x / l), ...col));
    };
    const quad = (x0, y0, x1, y1, z, col) => { add([[x0, y0, z], [x1, y0, z], [x1, y1, z]], col); add([[x0, y0, z], [x1, y1, z], [x0, y1, z]], col); };
    const pad = Math.max(12, Math.max(s.w, s.d) * 0.13), x0 = s.lo[0] - pad, x1 = s.hi[0] + pad, y0 = s.lo[1] - pad, y1 = s.hi[1] + pad;
    const bed = rgb('#39424a'), line = rgb('#58646e'), th = Math.max(s.w, s.d) * 0.004 + 0.2, g = reach / 500 + 0.05;
    quad(x0, y0, x1, y1, -g * 2, bed);
    const step = Math.max(s.w, s.d) > 130 ? 20 : 10;
    for (let x = Math.ceil(x0 / step) * step; x < x1; x += step) quad(x - th / 2, y0, x + th / 2, y1, -g, line);
    for (let y = Math.ceil(y0 / step) * step; y < y1; y += step) quad(x0, y - th / 2, x1, y + th / 2, -g, line);
    part.bodies.forEach(b => b.tris.forEach(t => add(t, rgb(colors[b.color] || colors[0]))));
    count = data.length / 9; gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); draw();
  }
  let last = null;
  canvas.addEventListener('pointerdown', e => { last = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if (!last) return;
    spin += (e.clientX - last[0]) * 0.01; tilt = Math.max(0.15, Math.min(1.45, tilt - (e.clientY - last[1]) * 0.01)); last = [e.clientX, e.clientY]; draw();
  });
  ['pointerup', 'pointercancel'].forEach(n => canvas.addEventListener(n, () => { last = null; }));
  canvas.addEventListener('keydown', e => {
    const k = { ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [0, -0.1], ArrowDown: [0, 0.1] }[e.key]; if (!k) return;
    e.preventDefault(); spin += k[0]; tilt = Math.max(0.15, Math.min(1.45, tilt + k[1])); draw();
  });
  const ro = new ResizeObserver(draw); ro.observe(canvas);
  return { show, ok: true, close() { ro.disconnect(); const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } };
}
