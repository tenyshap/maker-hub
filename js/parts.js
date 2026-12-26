/* Part maker: turns a few measurements into a solid shape and an STL file.
   All sizes are millimetres. Every part sits flat on the bed (z = 0) and needs no supports. */
const Parts = (() => {
  const BED = 256;          // Bambu Lab A1 build size
  const SAFE = 250;         // leave a little margin at the edges
  const HOLE = 4.4;         // loose fit for an M4 screw

  // 5 x 7 block letters. Each string is one row, top to bottom.
  const FONT = {
    A: '01110 10001 10001 11111 10001 10001 10001', B: '11110 10001 10001 11110 10001 10001 11110',
    C: '01111 10000 10000 10000 10000 10000 01111', D: '11110 10001 10001 10001 10001 10001 11110',
    E: '11111 10000 10000 11110 10000 10000 11111', F: '11111 10000 10000 11110 10000 10000 10000',
    G: '01111 10000 10000 10011 10001 10001 01111', H: '10001 10001 10001 11111 10001 10001 10001',
    I: '11111 00100 00100 00100 00100 00100 11111', J: '00111 00010 00010 00010 00010 10010 01100',
    K: '10001 10010 10100 11000 10100 10010 10001', L: '10000 10000 10000 10000 10000 10000 11111',
    M: '10001 11011 10101 10101 10001 10001 10001', N: '10001 11001 10101 10011 10001 10001 10001',
    O: '01110 10001 10001 10001 10001 10001 01110', P: '11110 10001 10001 11110 10000 10000 10000',
    Q: '01110 10001 10001 10001 10101 10010 01101', R: '11110 10001 10001 11110 10100 10010 10001',
    S: '01111 10000 10000 01110 00001 00001 11110', T: '11111 00100 00100 00100 00100 00100 00100',
    U: '10001 10001 10001 10001 10001 10001 01110', V: '10001 10001 10001 10001 10001 01010 00100',
    W: '10001 10001 10001 10101 10101 11011 10001', X: '10001 10001 01010 00100 01010 10001 10001',
    Y: '10001 10001 01010 00100 00100 00100 00100', Z: '11111 00001 00010 00100 01000 10000 11111',
    0: '01110 10001 10011 10101 11001 10001 01110', 1: '00100 01100 00100 00100 00100 00100 01110',
    2: '01110 10001 00001 00110 01000 10000 11111', 3: '11110 00001 00001 01110 00001 00001 11110',
    4: '10001 10001 10001 11111 00001 00001 00001', 5: '11111 10000 11110 00001 00001 10001 01110',
    6: '01110 10000 10000 11110 10001 10001 01110', 7: '11111 00001 00010 00100 00100 00100 00100',
    8: '01110 10001 10001 01110 10001 10001 01110', 9: '01110 10001 10001 01111 00001 00001 01110',
    '-': '00000 00000 00000 11111 00000 00000 00000', '!': '00100 00100 00100 00100 00100 00000 00100',
    ' ': '00000 00000 00000 00000 00000 00000 00000'
  };

  const area = p => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
  const wind = (p, ccw) => (area(p) > 0) === ccw ? p : p.slice().reverse();

  // Push a flat outline (with optional holes) up from z0 to z1. Returns a list of triangles.
  function extrude(outline, holes, z0, z1) {
    const rings = [wind(outline, true), ...holes.map(h => wind(h, false))];
    const flat = [], starts = [], pts = [];
    rings.forEach((r, i) => { if (i) starts.push(pts.length); r.forEach(p => { pts.push(p); flat.push(p[0], p[1]); }); });
    const idx = earcut(flat, starts), out = [];
    for (let i = 0; i < idx.length; i += 3) {
      let [a, b, c] = [pts[idx[i]], pts[idx[i + 1]], pts[idx[i + 2]]];
      if (area([a, b, c]) < 0) [b, c] = [c, b];
      out.push([[...a, z1], [...b, z1], [...c, z1]], [[...a, z0], [...c, z0], [...b, z0]]);
    }
    rings.forEach(r => r.forEach((a, i) => {
      const b = r[(i + 1) % r.length];
      out.push([[...a, z0], [...b, z0], [...b, z1]], [[...a, z0], [...b, z1], [...a, z1]]);
    }));
    return out;
  }

  const circle = (x, y, d, n = 32) => Array.from({ length: n }, (_, i) => {
    const t = i / n * Math.PI * 2; return [x + Math.cos(t) * d / 2, y + Math.sin(t) * d / 2];
  });
  function rounded(x0, y0, x1, y1, r, n = 6) {
    r = Math.min(r, (x1 - x0) / 2 - 0.01, (y1 - y0) / 2 - 0.01);
    const out = [];
    [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]].forEach(([cx, cy, s]) => {
      for (let i = 0; i <= n; i++) { const t = (s + 90 * i / n) * Math.PI / 180; out.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]); }
    });
    return out;
  }
  const cleanName = s => String(s || '').toUpperCase().replace(/[^A-Z0-9 !-]/g, '').slice(0, 12);

  function nameplate(p) {
    const text = cleanName(p.text).trim() || 'ROBOT', px = p.letter / 7, over = px * 0.06;
    const w = text.length * 6 * px - px, m = p.margin + (p.holes ? 9 : 0);
    const W = w + m * 2, D = p.letter + p.margin * 2;
    const holes = p.holes ? [circle(6, D / 2, HOLE), circle(W - 6, D / 2, HOLE)] : [];
    const bodies = [{ color: 0, tris: extrude(rounded(0, 0, W, D, 4), holes, 0, p.thick) }];
    [...text].forEach((ch, c) => FONT[ch].split(' ').forEach((row, r) => {
      for (const run of row.matchAll(/1+/g)) {
        const x = m + (c * 6 + run.index) * px, y = p.margin + (6 - r) * px;
        bodies.push({ color: 1, tris: extrude([[x - over, y - over], [x + run[0].length * px + over, y - over],
          [x + run[0].length * px + over, y + px + over], [x - over, y + px + over]], [], p.thick - 0.2, p.thick + p.raise) });
      }
    }));
    return { bodies, swap: p.thick, file: 'name-plate' };
  }

  // Flat tab with two screw holes, plus a wall standing along its front edge.
  function bumper(p) {
    const W = p.width, T = 3, tab = 22, tabW = Math.min(W, p.spacing + 16), cx = W / 2;
    const holes = [circle(cx - p.spacing / 2, 9, p.hole), circle(cx + p.spacing / 2, 9, p.hole)];
    const bodies = [{ color: 0, tris: extrude(rounded(cx - tabW / 2, 0, cx + tabW / 2, tab + 1, 3), holes, 0, T) }];
    const n = 28, bulge = p.shape === 'curve' ? W * 0.12 : p.shape === 'plow' ? W * 0.22 : 0;
    const y = t => tab + (p.shape === 'curve' ? bulge * (1 - (2 * t - 1) ** 2) : p.shape === 'plow' ? bulge * (1 - Math.abs(2 * t - 1)) : 0);
    const ts = p.shape === 'curve' ? Array.from({ length: n + 1 }, (_, i) => i / n) : p.shape === 'plow' ? [0, 0.5, 1] : [0, 1];
    const back = ts.map(t => [t * W, y(t)]), front = ts.map(t => [t * W, y(t) + T]).reverse();
    bodies.push({ color: 0, tris: extrude([...back, ...front], [], 0, p.height) });
    // A floor joins the tab to a curved or pointed wall, so nothing floats.
    if (bulge) bodies.push({ color: 0, tris: extrude([...ts.map(t => [t * W, y(t) + T / 2]).reverse(), [0.01, tab + 0.2], [W - 0.01, tab + 0.2]], [], 0, T) });
    return { bodies, swap: T, file: 'bumper' };
  }

  function mount(p) {
    const holes = [circle(p.width / 2 - p.spacing / 2, p.depth / 2, p.hole), circle(p.width / 2 + p.spacing / 2, p.depth / 2, p.hole)];
    return { bodies: [{ color: 0, tris: extrude(rounded(0, 0, p.width, p.depth, 4), holes, 0, p.thick) }], swap: 0, file: 'mounting-plate' };
  }
  // A thin strip with the same holes: a quick print to check the fit first.
  const fitTest = p => ({ ...mount({ width: p.spacing + 16, depth: 14, thick: 1.6, spacing: p.spacing, hole: p.hole }), file: 'hole-test' });

  const num = (key, label, min, max, step, tip) => ({ key, label, min, max, step, tip });
  const KINDS = {
    nameplate: { name: 'Name plate', make: nameplate, start: { text: 'ROBOT', letter: 16, margin: 5, thick: 2.4, raise: 1.2, holes: false },
      fields: [num('letter', 'Letter height', 8, 40, 1, 'Bigger letters print more cleanly.'), num('margin', 'Border', 3, 15, 1, 'The space around your letters.'),
        num('thick', 'Plate thickness', 1.6, 5, 0.4, 'Thicker is stronger and takes longer.'), num('raise', 'How far letters stick up', 0.6, 4, 0.2, 'These layers get your second color.')] },
    bumper: { name: 'Bumper', make: bumper, start: { width: 100, height: 25, spacing: 32, hole: HOLE, shape: 'curve' },
      fields: [num('width', 'Width', 40, 250, 1, 'Measure across the front of your robot.'), num('height', 'Wall height', 8, 60, 1, 'Keep it out of the way of the distance sensor.'),
        num('spacing', 'Between the screw holes', 10, 120, 0.5, 'Measure from the middle of one hole to the middle of the other.'), num('hole', 'Screw hole size', 3, 6, 0.1, '4.4 mm gives an M4 screw a little wiggle room.')] },
    mount: { name: 'Mounting plate', make: mount, start: { width: 60, depth: 40, thick: 3, spacing: 32, hole: HOLE },
      fields: [num('width', 'Width', 20, 250, 1, 'Side to side.'), num('depth', 'Depth', 12, 250, 1, 'Front to back.'), num('thick', 'Thickness', 1.6, 8, 0.4, 'Thicker bends less.'),
        num('spacing', 'Between the screw holes', 8, 200, 0.5, 'Measure from the middle of one hole to the middle of the other.'), num('hole', 'Screw hole size', 3, 6, 0.1, '4.4 mm gives an M4 screw a little wiggle room.')] }
  };

  function build(kind, params) { const k = KINDS[kind]; return k.make({ ...k.start, ...params }); }
  function size(part) {
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    part.bodies.forEach(b => b.tris.forEach(t => t.forEach(v => v.forEach((n, i) => { lo[i] = Math.min(lo[i], n); hi[i] = Math.max(hi[i], n); }))));
    return { w: hi[0] - lo[0], d: hi[1] - lo[1], h: hi[2] - lo[2], lo, hi };
  }
  function problem(kind, params) {
    const p = { ...KINDS[kind].start, ...params }, s = size(build(kind, p));
    if (s.w > SAFE || s.d > SAFE || s.h > SAFE) return `Too big for your printer. The longest side can be ${SAFE} mm. Make it smaller.`;
    if (kind !== 'nameplate' && p.spacing + p.hole + 6 > p.width) return 'The screw holes run off the edge. Make the part wider or move the holes closer.';
    if (kind === 'mount' && p.hole + 6 > p.depth) return 'The plate is too narrow for those holes. Add more depth.';
    return '';
  }
  function stl(part) {
    const tris = part.bodies.flatMap(b => b.tris), v = new DataView(new ArrayBuffer(84 + tris.length * 50));
    v.setUint32(80, tris.length, true);
    tris.forEach((t, i) => {
      let o = 84 + i * 50; const [a, b, c] = t, u = b.map((n, k) => n - a[k]), w = c.map((n, k) => n - a[k]);
      const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n) || 1;
      [...n.map(x => x / l), ...a, ...b, ...c].forEach(x => { v.setFloat32(o, x, true); o += 4; });
    });
    return new Blob([v.buffer], { type: 'model/stl' });
  }
  return { BED, SAFE, KINDS, build, size, problem, stl, fitTest, cleanName };
})();
