const $app = document.getElementById('app');
let viewers = [], installEvent = null;

/* ---- small helpers ---- */
function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.className = v; else if (k === 'style') e.style.cssText = v;
    else if (k in e && k !== 'list' && !k.startsWith('aria')) e[k] = v; else e.setAttribute(k, v);
  }
  kids.flat(9).forEach(c => { if (c != null && c !== false) e.append(c.nodeType ? c : String(c)); });
  return e;
}
const btn = (label, fn, cls) => h('button', { type: 'button', class: cls || '', onclick: fn }, label);
const site = (key, cls) => h('a', { class: cls || 'button', href: SITES[key].url, target: '_blank', rel: 'noopener' }, 'Open ' + SITES[key].name);
function toast(msg) { const t = document.getElementById('toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 3500); }
function download(blob, name) { const a = h('a', { href: URL.createObjectURL(blob), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
async function copy(text, done) {
  try { await navigator.clipboard.writeText(text); } catch (e) { const t = h('textarea', { value: text }); document.body.append(t); t.select(); document.execCommand('copy'); t.remove(); }
  toast(done);
}
const slug = s => (s || 'part').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'part';
const find = id => Store.s.projects.find(p => p.id === id);
const colorsOf = p => p.colors.map(i => Store.s.settings.colors[i] || '#2468e5');
const colorName = hex => (FILAMENT.find(f => f[1] === hex) || ['Color'])[0];
const go = hash => { location.hash = hash; };
const mm = n => (Math.round(n * 10) / 10).toString();

function stage(part, colors, label) {
  const c = h('canvas', { class: 'stage', tabindex: '0', role: 'img', 'aria-label': label + '. Drag or use the arrow keys to turn it.' });
  let v = null; requestAnimationFrame(() => { v = PartViewer(c); viewers.push(v); if (v.ok) v.show(part, colors); else c.replaceWith(h('p', { class: 'note' }, 'The 3D view needs WebGL, which is off in this browser. Everything else still works.')); });
  return { el: c, show(p, cl) { if (v && v.ok) v.show(p, cl); } };
}
function choices(name, options, value, onpick) {
  return h('div', { class: 'choices', role: 'radiogroup', 'aria-label': name }, options.map(([id, title, text]) =>
    h('label', { class: 'choice' }, h('input', { type: 'radio', name: name.replace(/\W/g, ''), value: id, checked: id === value, onchange: () => onpick(id) }), h('span', {}, h('b', {}, title), text && h('small', {}, text)))));
}
function tasks(p, group, list, showWhy) {
  return h('ul', { class: 'tasks' }, list.map(([what, why], i) => {
    const key = group + ':' + i;
    return h('li', {}, h('label', {}, h('input', { type: 'checkbox', checked: !!p.checks[key], onchange: e => { p.checks[key] = e.target.checked; Store.save(); } }), h('span', {}, h('b', {}, what), showWhy && why && h('small', {}, why))));
  }));
}
function hintBox(p, key, list) {
  if (!list.length) return null;
  const box = h('div', { class: 'hints', 'aria-live': 'polite' });
  const draw = () => {
    const n = Math.min(p.hints[key] || 0, list.length); box.replaceChildren();
    if (n) box.append(h('ol', {}, list.slice(0, n).map(t => h('li', {}, t))));
    if (n < list.length) box.append(btn(n ? 'Next hint' : 'Show a hint', () => { p.hints[key] = n + 1; Store.save(); draw(); }, 'quiet'));
    else box.append(h('p', { class: 'small' }, 'No more hints. Try the coach for this one.'));
  };
  draw(); return box;
}

/* ---- home ---- */
function home() {
  const open = Store.s.projects.filter(p => !p.done), p = open[0], done = Store.s.projects.filter(x => x.done);
  const part = p ? Parts.build(p.partKind, p.params) : Parts.build('nameplate', { text: 'UNIT-01' });
  const view = stage(part, p ? colorsOf(p) : Store.s.settings.colors, p ? p.title + ' in 3D' : 'Sample name plate in 3D');
  const hero = h('section', { class: 'hero' }, h('div', { class: 'wrap' }, h('div', {},
    h('h1', {}, p ? p.title : 'Robotics workbench'),
    p ? [h('p', {}, 'Next up: ' + STEPS[p.step].name.toLowerCase() + '.'), track(p), h('a', { class: 'button big', href: '#project-' + p.id }, 'Continue')]
      : [h('p', {}, 'Design a part, print it, write the code, then test it on the robot.'), h('a', { class: 'button big', href: '#new-nameplate' }, 'Start with the name plate')]), view.el));
  const card = (kind, line) => { const m = MISSIONS[kind]; return h('a', { class: 'start ' + kind, href: '#new-' + kind }, h('b', {}, m.title), h('span', {}, line), h('small', {}, 'Skill: ' + m.skill.toLowerCase())); };
  return [hero,
    h('section', { class: 'wrap' }, h('h2', {}, p ? 'New project' : 'New project'), h('div', { class: 'starts' },
      card('nameplate', 'Two-color print with a startup message.'), card('bumper', 'A bolt-on part, plus sensor-guided pushing.'), card('own', 'Your own spec, plan and build.'))),
    open.length > 1 && h('section', { class: 'wrap' }, h('h2', {}, 'In progress'), h('ul', { class: 'rows' }, open.slice(1).map(x => h('li', {}, h('a', { href: '#project-' + x.id }, h('b', {}, x.title), h('span', {}, 'Next: ' + STEPS[x.step].name.toLowerCase())))))),
    done.length > 0 && h('section', { class: 'wrap' }, h('h2', {}, 'Completed'), h('ul', { class: 'rows' }, done.slice(0, 4).map(x => h('li', {}, h('a', { href: '#project-' + x.id }, h('b', {}, x.title), h('span', {}, 'Complete')))))),
    h('section', { class: 'tools' }, h('div', { class: 'wrap' }, h('h2', {}, 'Tools'), h('div', { class: 'toolrow' },
      Object.values(SITES).map(s => h('a', { href: s.url, target: '_blank', rel: 'noopener' }, h('b', {}, s.name), h('span', {}, s.does))),
      h('a', { href: '#parts' }, h('b', {}, 'Part maker'), h('span', {}, 'Parametric parts, STL export')),
      h('a', { href: 'bambustudio://open', onclick: () => toast('Nothing opened? Use the Bambu Studio icon on the desktop.') }, h('b', {}, 'Bambu Studio'), h('span', {}, 'Slice and print')))))];
}
function track(p, clickable) {
  return h('ol', { class: 'track' }, STEPS.map((s, i) => {
    const inner = clickable ? btn(s.name, () => { p.step = i; Store.save(); render(true); }) : h('span', {}, s.name);
    if (i === p.step && !p.done) inner.setAttribute('aria-current', 'step');
    return h('li', { class: p.done || i < p.step ? 'past' : i === p.step ? 'now' : '' }, inner);
  }));
}

/* ---- start a project ---- */
let draft = null;
function start(kind) {
  if (!MISSIONS[kind]) return home();
  if (!draft || draft.kind !== kind) draft = newProject(kind);
  const p = draft, m = MISSIONS[kind], err = h('p', { class: 'error', 'aria-live': 'polite', id: 'err' });
  const what = kind === 'own' ? [
    h('label', { class: 'field' }, 'Project name', h('input', { id: 'title', value: p.title === m.title ? '' : p.title, maxLength: 40, placeholder: 'Cable carrier', 'aria-describedby': 'err', oninput: e => { p.title = e.target.value.trim(); err.textContent = ''; } })),
    h('label', { class: 'field' }, 'What does it need to do?', h('textarea', { rows: 3, maxLength: 400, value: p.idea, placeholder: 'Carry a 200 g load across the room without tipping', oninput: e => { p.idea = e.target.value; } }))
  ] : [h('p', {}, m.goal), h('fieldset', {}, h('legend', {}, 'Variation'), h('div', { class: 'pills' },
      [['', 'Standard'], ...m.twists.map(t => [t, t])].map(([v, t]) => h('label', {}, h('input', { type: 'radio', name: 'twist', checked: p.twist === v, onchange: () => { p.twist = v; own.value = ''; } }), h('span', {}, t))))),
      h('label', { class: 'field' }, 'Or your own variation'), ];
  if (kind === 'nameplate') what.push(h('label', { class: 'field' }, 'Robot name', h('input', { value: p.params.text, maxLength: 12, autocomplete: 'off', oninput: e => { e.target.value = Parts.cleanName(e.target.value); p.params.text = e.target.value; } })));
  const own = h('input', { maxLength: 80, 'aria-label': 'Your own variation', value: m.twists.includes(p.twist) ? '' : p.twist, placeholder: 'Angle the front edge by 30 degrees', oninput: e => { p.twist = e.target.value; document.querySelectorAll('[name=twist]').forEach(r => { r.checked = false; }); } });
  if (kind !== 'own') what[2].append(own);
  const launch = () => {
    if (kind === 'own' && (!p.title || p.title === m.title)) { err.textContent = 'Enter a project name first.'; document.getElementById('title').focus(); return; }
    if (kind === 'own') p.ownPlan = ['Draw it on paper with its measurements', 'Decide what gets printed and what is made from something else', 'Make the smallest version that could work', 'Test it, then make it better'];
    Store.s.projects.unshift(p); draft = null; Store.save(); go('project-' + p.id);
  };
  return h('div', { class: 'wrap page' }, h('h1', {}, kind === 'own' ? 'Custom project' : m.title),
    h('section', {}, h('h2', {}, 'Project'), what, err),
    h('section', {}, h('h2', {}, 'Design method'), choices('Design tool', [['tinkercad', 'Tinkercad', 'Model it from shapes'], ['onshape', 'Onshape', 'Sketches, dimensions, extrudes'], ['maker', 'Part maker', 'Generate it from measurements']], p.design, v => { p.design = v; })),
    h('section', {}, h('h2', {}, 'Programming'), choices('Code with', [['blocks', 'Blocks', 'mBlock'], ['python', 'Python', 'Text-based code']], p.code, v => { p.code = v; p.level = v === 'python' ? 'peek' : 'blocks'; })),
    h('section', {}, h('h2', {}, 'Guidance'), choices('Help', HELP, p.help, v => { p.help = v; }), h('p', { class: 'small' }, 'You can change any of these later.')),
    btn('Create project', launch, 'big'));
}

/* ---- one project ---- */
function project(id) {
  const p = find(id); if (!p) return h('div', { class: 'wrap page' }, h('h1', {}, 'That project is not here'), h('a', { class: 'button', href: '#home' }, 'Go home'));
  p.step = Math.max(0, Math.min(5, p.step | 0));
  const s = STEPS[p.step], full = p.help === 'steps', body = { pick: planStep, design: designStep, print: printStep, code: codeStep, test: testStep, journal: journalStep }[s.id](p, full);
  const next = STEPS[p.step + 1];
  return [h('section', { class: 'top' }, h('div', { class: 'wrap' }, h('h1', {}, p.title), p.twist && h('p', {}, 'Variation: ' + p.twist), p.idea && h('p', {}, p.idea), track(p, true))),
    h('div', { class: 'wrap page' }, body,
      h('div', { class: 'nav' }, p.step > 0 && btn('Back', () => { p.step--; Store.save(); render(true); }, 'quiet'),
        next ? btn('Next: ' + next.name.toLowerCase(), () => { p.step++; Store.save(); render(true); }, 'big')
          : btn(p.done ? 'Reopen project' : 'Mark complete', () => { p.done = !p.done; Store.save(); if (p.done) toast('Marked complete and added to the build log.'); p.done ? go('home') : render(true); }, 'big')),
      h('details', { class: 'more' }, h('summary', {}, 'Project settings'),
        h('h3', {}, 'Guidance'), choices('Help level', HELP, p.help, v => { p.help = v; Store.save(); render(); }),
        h('h3', {}, 'Design'), choices('Design with', [['tinkercad', 'Tinkercad'], ['onshape', 'Onshape'], ['maker', 'Part maker']], p.design, v => { p.design = v; Store.save(); render(); }),
        btn('Delete this project', e => { if (e.target.dataset.sure) { Store.s.projects = Store.s.projects.filter(x => x !== p); Store.save(); go('home'); } else { e.target.dataset.sure = 1; e.target.textContent = 'Really delete it? Press again'; } }, 'quiet danger')),
      coachBox(p))];
}
function coachBox(p) {
  const url = Store.s.settings.coach;
  return h('aside', { class: 'coach' }, h('h2', {}, 'Ask the coach'),
    url ? [h('p', {}, 'Use it with an adult present. Copy the project details, then paste them into the chat.'), h('div', { class: 'row' }, btn('Copy project details', () => copy(summary(p), 'Copied. Paste it into the coach chat.')), h('a', { class: 'button', href: url, target: '_blank', rel: 'noopener' }, 'Open coach'))]
      : [h('p', {}, 'Copy the project details to share with someone who can help.'), btn('Copy project details', () => copy(summary(p), 'Copied.'))]);
}
function summary(p) {
  const m = MISSIONS[p.kind], sz = Parts.size(Parts.build(p.partKind, p.params)), lv = LEVELS.find(l => l[0] === p.level);
  return ['My project: ' + p.title, p.kind !== 'own' && 'Mission goal: ' + m.goal, p.idea && 'What it should do: ' + p.idea, p.twist && 'Variation: ' + p.twist,
    'Step I am on: ' + STEPS[p.step].name, 'Designing with: ' + (p.design === 'maker' ? `the part maker (${Parts.KINDS[p.partKind].name}, ${mm(sz.w)} x ${mm(sz.d)} x ${mm(sz.h)} mm)` : SITES[p.design].name),
    'Coding with: ' + (p.code === 'python' ? 'Python' : 'blocks') + (lv ? ', level ' + lv[1] : ''), 'Help I like: ' + HELP.find(x => x[0] === p.help)[1].toLowerCase(),
    p.ownPlan.length && 'My plan: ' + p.ownPlan.join('; '), p.trials.length && 'Tests: ' + p.trials.map((t, i) => `${i + 1}) ${{ Yes: 'pass', Almost: 'partial', No: 'fail' }[t.r] || t.r}${t.note ? ', ' + t.note : ''}`).join('; ')].filter(Boolean).join('\n');
}
function planStep(p, full) {
  const m = MISSIONS[p.kind];
  if (p.kind !== 'own') return h('section', {}, h('h2', {}, 'Plan'), h('p', {}, m.goal), p.help !== 'solo' && tasks(p, 'plan', m.plan, full), hintBox(p, 'plan', full ? [] : m.plan.map(x => x[1])));
  const list = h('ol', { class: 'edit' });
  const draw = focus => { list.replaceChildren(...p.ownPlan.map((t, i) => h('li', {},
    h('input', { type: 'checkbox', 'aria-label': 'Done: step ' + (i + 1), checked: !!p.checks['own:' + i], onchange: e => { p.checks['own:' + i] = e.target.checked; Store.save(); } }),
    h('input', { value: t, maxLength: 120, 'aria-label': 'Step ' + (i + 1), oninput: e => { p.ownPlan[i] = e.target.value; Store.save(); } }),
    btn('Remove', () => { p.ownPlan.splice(i, 1); for (let k = i; k <= p.ownPlan.length; k++) p.checks['own:' + k] = p.checks['own:' + (k + 1)]; Store.save(); draw(); }, 'quiet'))));
    if (focus) list.lastChild?.children[1].focus(); };
  draw();
  return h('section', {}, h('h2', {}, 'Plan'), h('p', {}, 'Edit these steps to fit your project.'), list, btn('Add a step', () => { p.ownPlan.push(''); Store.save(); draw(true); }, 'quiet'),
    hintBox(p, 'plan', ['What is the one thing it must do? Build that part first.', 'How big can it be? Your printer can make parts up to 250 mm on a side.', 'What could go wrong? Plan a quick test for that.']));
}
function maker(state, onsave) {
  const box = h('div', { class: 'maker' }), sizeLine = h('p', { class: 'size', 'aria-live': 'polite' }), err = h('p', { class: 'error', 'aria-live': 'polite' });
  let view, part;
  const cols = () => state.colors.map(i => Store.s.settings.colors[i]);
  const refresh = () => {
    part = Parts.build(state.partKind, state.params); view.show(part, cols());
    const z = Parts.size(part); sizeLine.textContent = `${mm(z.w)} × ${mm(z.d)} × ${mm(z.h)} mm (width, depth, height)`;
    err.textContent = Parts.problem(state.partKind, state.params); onsave();
  };
  const draw = () => {
    const k = Parts.KINDS[state.partKind], pr = state.params; part = Parts.build(state.partKind, pr); view = stage(part, cols(), k.name + ' in 3D');
    const f = [];
    if (state.partKind === 'nameplate') f.push(h('label', { class: 'field' }, 'Text', h('input', { value: pr.text, maxLength: 12, autocomplete: 'off', spellcheck: false, oninput: e => { e.target.value = Parts.cleanName(e.target.value); pr.text = e.target.value; refresh(); } })));
    k.fields.forEach(x => {
      const out = h('input', { type: 'number', min: x.min, max: x.max, step: x.step, value: pr[x.key], 'aria-label': x.label + ' in mm' }), sl = h('input', { type: 'range', min: x.min, max: x.max, step: x.step, value: pr[x.key], 'aria-label': x.label });
      const set = (v, from) => { if (v === '' || isNaN(v)) return; v = Math.max(x.min, Math.min(x.max, +v)); pr[x.key] = v; if (from !== out) out.value = v; if (from !== sl) sl.value = v; refresh(); };
      out.addEventListener('input', () => set(out.value, out)); out.addEventListener('change', () => { out.value = pr[x.key]; }); sl.addEventListener('input', () => set(sl.value, sl));
      f.push(h('div', { class: 'slide' }, h('b', {}, x.label), h('span', { class: 'mm' }, out, ' mm'), sl, h('small', {}, x.tip)));
    });
    if (state.partKind === 'bumper') f.push(h('fieldset', {}, h('legend', {}, 'Shape'), h('div', { class: 'pills' }, [['flat', 'Flat'], ['curve', 'Curved'], ['plow', 'Plow']].map(([v, t]) => h('label', {}, h('input', { type: 'radio', name: 'shape', checked: pr.shape === v, onchange: () => { pr.shape = v; refresh(); } }), h('span', {}, t))))));
    if (state.partKind === 'nameplate') f.push(h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: pr.holes, onchange: e => { pr.holes = e.target.checked; refresh(); } }), h('span', {}, 'Add a screw hole at each end')));
    f.push(h('div', { class: 'two' }, state.colors.slice(0, state.partKind === 'nameplate' ? 2 : 1).map((c, n) => h('fieldset', {}, h('legend', {}, state.partKind === 'nameplate' ? ['Plate color', 'Letter color'][n] : 'Color'),
      h('div', { class: 'swatches' }, Store.s.settings.colors.map((hex, i) => h('label', { title: colorName(hex) }, h('input', { type: 'radio', name: 'col' + n, checked: c === i, 'aria-label': colorName(hex), onchange: () => { state.colors[n] = i; refresh(); } }), h('span', { style: 'background:' + hex }))))))));
    const saveIt = (make, msg) => () => { if (err.textContent && make !== 'test') { err.focus?.(); toast('Fix the size first.'); return; }
      const out = make === 'test' ? Parts.fitTest({ ...k.start, ...pr }) : part; download(Parts.stl(out), (state.title ? slug(state.title) + '-' : '') + out.file + '.stl'); toast(msg); };
    box.replaceChildren(h('div', { class: 'look' }, view.el, sizeLine, err), h('div', {}, f, h('div', { class: 'row' }, btn('Export STL', saveIt('part', 'Saved to your Downloads folder as an STL file.')), 'spacing' in pr && btn('Export hole test', saveIt('test', 'Print this strip first to check the hole spacing.'), 'quiet'))));
    const z = Parts.size(part); sizeLine.textContent = `${mm(z.w)} × ${mm(z.d)} × ${mm(z.h)} mm (width, depth, height)`; err.textContent = Parts.problem(state.partKind, pr);
  };
  draw(); return { el: box, draw };
}
function designStep(p, full) {
  const m = MISSIONS[p.kind];
  const cad = SITES[p.design]; if (cad) return h('section', {}, h('h2', {}, 'Design in ' + cad.name), p.help !== 'solo' ? tasks(p, p.design === 'onshape' ? 'onshape' : 'tinker', p.design === 'onshape' ? m.onshape : m.tinker, full) : h('p', {}, 'Design your part, then export it as an STL file.'), site(p.design, 'button big'),
    h('p', { class: 'small' }, cad.name + ' opens in a new tab. You sign in there.'), hintBox(p, 'design', m.designHints));
  const mk = maker(p, Store.save);
  return h('section', {}, h('h2', {}, 'Part design'), p.kind === 'own' && h('div', { class: 'pills' }, Object.entries(Parts.KINDS).map(([id, k]) => h('label', {}, h('input', { type: 'radio', name: 'kind', checked: p.partKind === id, onchange: () => { p.partKind = id; p.params = { ...k.start }; Store.save(); mk.draw(); } }), h('span', {}, k.name)))),
    mk.el, hintBox(p, 'design', m.designHints), h('p', { class: 'small' }, 'To modify it further, import the STL into Tinkercad.'));
}
function printStep(p, full) {
  const list = PRINT.tasks.slice(), raised = p.design === 'maker' ? p.partKind === 'nameplate' && Parts.build('nameplate', p.params).swap : MISSIONS[p.kind].color && 2.4;
  if (raised) list.push(PRINT.color(mm(raised)));
  const start = h('p', { class: 'ready', 'aria-live': 'polite' });
  const safe = PRINT.safety.map((t, i) => h('li', {}, h('label', {}, h('input', { type: 'checkbox', checked: !!p.checks['safe:' + i], onchange: e => { p.checks['safe:' + i] = e.target.checked; Store.save(); say(); } }), h('span', {}, h('b', {}, t)))));
  const say = () => { start.textContent = PRINT.safety.every((_, i) => p.checks['safe:' + i]) ? 'Ready. Click Print plate in Bambu Studio.' : 'Complete all four checks before printing.'; };
  say();
  return h('section', {}, h('h2', {}, 'Print'), p.help !== 'solo' && tasks(p, 'print', list, full),
    h('a', { class: 'button', href: 'bambustudio://open', onclick: () => toast('Nothing opened? Use the Bambu Studio icon on the desktop.') }, 'Open Bambu Studio'), hintBox(p, 'print', PRINT.hints),
    h('div', { class: 'safety' }, h('h2', {}, 'Pre-print safety check'), h('ul', { class: 'tasks' }, safe), start, btn('Reset checks for a new print', () => { PRINT.safety.forEach((_, i) => delete p.checks['safe:' + i]); Store.save(); render(); }, 'quiet')),
    h('p', { class: 'small' }, 'You can write the program while it prints.'));
}
function codeStep(p, full) {
  const m = MISSIONS[p.kind], name = Parts.cleanName(p.params.text).trim() || 'ROBOT', code = m.code(name), panel = h('div', { class: 'panel' });
  const pre = t => h('pre', { tabindex: '0' }, h('code', {}, t));
  const reveal = (label, text) => { const d = h('div', { 'aria-live': 'polite' }); d.append(btn(label, () => d.replaceChildren(h('p', { class: 'answer' }, text)), 'quiet')); return d; };
  const tools = () => h('div', { class: 'row' }, btn('Copy the code', () => copy(code, 'Copied. Paste it into the Python editor.')), site('python'), btn('Save as a file', () => download(new Blob([code], { type: 'text/x-python' }), slug(p.title) + '.py'), 'quiet'));
  const views = {
    blocks: () => [h('p', {}, p.help === 'solo' ? m.trials : 'Build this in mBlock. Before you run it, predict what it does.'), p.help !== 'solo' && h('ol', { class: 'blocks' }, m.blocks.map(([c, t]) => h('li', { class: c + (t.startsWith(' ') ? ' in' : '') }, t.trim().replace('NAME', name)))), site('mblock'), h('p', { class: 'small' }, 'Block names can look a little different in your version of mBlock.')],
    peek: () => [h('p', {}, 'The same program in Python.'), pre(code), h('p', {}, h('b', {}, m.peek[0])), reveal('Check my answer', m.peek[1]), tools()],
    tweak: () => [h('p', {}, 'Change one value, predict the result, then run it.'), pre(code), tools(), h('ol', { class: 'plain' }, m.tweak.map(t => h('li', {}, t)))],
    fix: () => [h('p', {}, 'This code has one bug. Find it.'), pre(m.bug[0]), reveal('Show me the bug', m.bug[1])],
    write: () => [h('p', {}, m.write), h('p', {}, 'Start from the code you have, or from an empty page.'), tools()]
  };
  const tabs = h('div', { class: 'levels', role: 'group', 'aria-label': 'Code level' }, LEVELS.map(([id, t, sub]) => h('button', { type: 'button', 'aria-pressed': String(p.level === id), onclick: () => { p.level = id; Store.save(); draw(); } }, h('b', {}, t), h('small', {}, sub))));
  const draw = () => { [...tabs.children].forEach((b, i) => b.setAttribute('aria-pressed', String(LEVELS[i][0] === p.level))); panel.replaceChildren(...views[views[p.level] ? p.level : 'blocks']().flat().filter(Boolean)); };
  draw();
  return h('section', {}, h('h2', {}, 'Code'), tabs, panel, h('h3', {}, 'Load it onto the robot'),
    p.help !== 'solo' && tasks(p, 'robot', [['Put the robot on the floor and switch it on', 'It can drive off a table.'], ['Plug in its USB cable and click Connect', 'The browser may ask you to select the device the first time.'], ['Choose Upload mode and upload', 'The program stays on the robot after you unplug the cable.'], ['Unplug it, clear some space and press A', 'Keep it away from stairs.']], full), hintBox(p, 'code', m.codeHints));
}
function testStep(p) {
  const list = h('ol', { class: 'trials' });
  const draw = () => list.replaceChildren(...p.trials.map((t, i) => h('li', {}, h('b', { class: { Yes: 'yes', Almost: 'almost', No: 'no' }[t.r] || '' }, { Yes: 'Pass', Almost: 'Partial', No: 'Fail' }[t.r] || t.r), h('input', { value: t.note, maxLength: 120, 'aria-label': 'What happened in test ' + (i + 1), placeholder: 'Observation', oninput: e => { t.note = e.target.value; Store.save(); } }), btn('Remove', () => { p.trials.splice(i, 1); Store.save(); draw(); }, 'quiet'))));
  draw();
  return h('section', {}, h('h2', {}, 'Test: three trials'), h('p', {}, p.idea && p.kind === 'own' ? `Requirement: ${p.idea} Does it meet it?` : MISSIONS[p.kind].trials),
    h('div', { class: 'row' }, ['Yes', 'Almost', 'No'].map(r => btn({ Yes: 'Pass', Almost: 'Partial', No: 'Fail' }[r], () => { p.trials.push({ r, note: '' }); Store.save(); draw(); list.lastChild.children[1].focus(); }, 'result ' + r.toLowerCase()))), list,
    h('p', {}, 'If it fails, change one variable and retest. Change two and you will not know which one mattered.'),
    h('div', { class: 'row' }, btn('Change the design', () => { p.step = 1; Store.save(); render(true); }, 'quiet'), btn('Change the code', () => { p.step = 3; Store.save(); render(true); }, 'quiet')));
}
function journalStep(p) {
  const shots = h('div', { class: 'shots' });
  const draw = () => shots.replaceChildren(...p.photos.map((src, i) => h('figure', {}, h('img', { src, alt: `Photo ${i + 1} of ${p.title}` }), btn('Remove', () => { p.photos.splice(i, 1); Store.save(); draw(); }, 'quiet'))));
  draw();
  const add = async e => { for (const f of e.target.files) { if (p.photos.length >= 8) { toast('Eight photos is the most for one project.'); break; } try { p.photos.push(await shrink(f)); } catch (x) { toast('That picture could not be opened. Try a JPG or PNG.'); } } e.target.value = ''; Store.save(); draw(); };
  const area = (label, key, ph) => h('label', { class: 'field' }, label, h('textarea', { rows: 3, maxLength: 1000, value: p[key], placeholder: ph, oninput: e => { p[key] = e.target.value; Store.save(); } }));
  return h('section', {}, h('h2', {}, 'Build log'), area('What worked?', 'worked', 'Hole spacing was correct on the second print'), area('What would you change next time?', 'change', 'Reduce the wall height'),
    h('label', { class: 'button file' }, 'Add photos', h('input', { type: 'file', accept: 'image/*', multiple: true, onchange: add })), shots);
}
function shrink(file) {
  return new Promise((ok, no) => { const im = new Image(), u = URL.createObjectURL(file); im.onerror = () => { URL.revokeObjectURL(u); no(); };
    im.onload = () => { const s = Math.min(1, 1000 / Math.max(im.width, im.height)), c = h('canvas', { width: im.width * s, height: im.height * s }); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL('image/jpeg', 0.82)); }; im.src = u; });
}

/* ---- other pages ---- */
const bench = { partKind: 'nameplate', params: { ...Parts.KINDS.nameplate.start }, colors: [0, 1] };
function partsPage() {
  const mk = maker(bench, () => {});
  return h('div', { class: 'wrap page' }, h('h1', {}, 'Part maker'), h('div', { class: 'pills' }, Object.entries(Parts.KINDS).map(([id, k]) => h('label', {}, h('input', { type: 'radio', name: 'kind', checked: bench.partKind === id, onchange: () => { bench.partKind = id; bench.params = { ...k.start }; mk.draw(); } }), h('span', {}, k.name)))), mk.el);
}
function journal() {
  const all = Store.s.projects.filter(p => p.done || p.worked || p.change || p.photos.length);
  return h('div', { class: 'wrap page' }, h('h1', {}, 'Build log'), all.length ? all.map(p => h('article', { class: 'entry' }, h('h2', {}, h('a', { href: '#project-' + p.id }, p.title)), h('p', { class: 'small' }, (p.done ? 'Finished' : 'Still building') + ', started ' + new Date(p.made).toLocaleDateString(undefined, { month: 'long', day: 'numeric' })),
    p.photos.length > 0 && h('div', { class: 'shots' }, p.photos.map((src, i) => h('img', { src, alt: `Photo ${i + 1} of ${p.title}` }))), p.worked && h('p', {}, h('b', {}, 'What worked: '), p.worked), p.change && h('p', {}, h('b', {}, 'Next revision: '), p.change)))
    : h('p', {}, 'Your photos and notes show up here once you reach the Log step of a project.'));
}
function grownups() {
  const s = Store.s.settings, msg = h('p', { class: 'error', 'aria-live': 'polite' });
  const coach = h('input', { value: s.coach, type: 'url', placeholder: 'https://claude.ai/...', 'aria-label': 'Coach link' });
  return h('div', { class: 'wrap page' }, h('h1', {}, 'Settings'),
    h('section', {}, h('h2', {}, 'Install it as an app'), h('p', {}, 'Then it opens from the desktop in its own window, even offline.'), installEvent ? btn('Install Maker Hub', async () => { installEvent.prompt(); await installEvent.userChoice; installEvent = null; render(); }) : h('p', { class: 'small' }, matchMedia('(display-mode: standalone)').matches ? 'It is installed.' : 'In Chrome or Edge, use the install icon at the right end of the address bar.')),
    h('section', {}, h('h2', {}, 'Coach link'), h('p', {}, 'Optional. Paste the link to a private coach page. It is saved only on this computer. An adult signs in, stays nearby, and signs out afterward.'), h('div', { class: 'row' }, coach, btn('Save the link', () => { const v = coach.value.trim(); if (v && !coachOk(v)) { msg.textContent = 'The link needs to start with https://claude.ai/'; return; } msg.textContent = ''; s.coach = v; Store.save(); toast(v ? 'Coach link saved.' : 'Coach link removed.'); })), msg),
    h('section', {}, h('h2', {}, 'Filament in the printer'), h('p', {}, 'Match the four spools, so the 3D preview shows the real colors.'), h('div', { class: 'spools' }, s.colors.map((c, i) => h('label', { class: 'field' }, 'Spool ' + (i + 1), h('select', { onchange: e => { s.colors[i] = e.target.value; e.target.nextSibling.style.background = e.target.value; Store.save(); } }, FILAMENT.map(([n, hex]) => h('option', { value: hex, selected: hex === c }, n))), h('i', { style: 'background:' + c }))))),
    h('section', {}, h('h2', {}, 'Backup'), h('p', {}, 'Projects and photos are saved in this browser on this computer. Clearing browsing data erases them, so save a backup now and then.'),
      h('div', { class: 'row' }, btn('Save a backup', () => download(Store.backup(), 'maker-hub-backup-' + new Date().toLocaleDateString('en-CA') + '.json')), h('label', { class: 'button quiet file' }, 'Load a backup', h('input', { type: 'file', accept: '.json,application/json', onchange: async e => { const f = e.target.files[0]; if (!f) return; try { await Store.restore(await f.text()); render(); toast('Backup loaded.'); } catch (x) { toast('That file is not a Maker Hub backup.'); } } })),
        btn('Erase everything', e => { if (e.target.dataset.sure) { Store.erase().then(() => { toast('Everything was erased.'); go('home'); }); } else { e.target.dataset.sure = 1; e.target.textContent = 'Really erase all projects? Press again'; } }, 'quiet danger')), h('p', { class: 'small' }, 'Loading a backup replaces what is here now.')),
    h('section', {}, h('h2', {}, 'First-time setup'), h('ul', { class: 'plain' }, ['Tinkercad: accounts for under-13s need parent approval.', 'Onshape: for under-13s, a parent creates or authorizes a free education account. On the regular Free plan, every document is public.', 'mBlock: open it in Chrome or Edge and try Connect with the robot plugged in. If it cannot find the robot, install mLink or the mBlock app from mblock.cc.', 'Bambu Studio: sign in, pick the A1, and print one of its test models together.', 'Keep the printer where an adult can see it. The nozzle and plate get hot, and the arm and bed move fast.'].map(t => h('li', {}, t)))));
}

/* ---- routing ---- */
function render(moved) {
  viewers.forEach(v => v.close && v.close()); viewers = [];
  const hash = location.hash.slice(1) || 'home', y = scrollY;
  const view = hash.startsWith('project-') ? project(hash.slice(8)) : hash.startsWith('new-') ? start(hash.slice(4)) : { home, parts: partsPage, journal, grownups }[hash]?.() || home();
  $app.replaceChildren(...[view].flat().filter(Boolean));
  document.querySelectorAll('header nav a').forEach(a => a.getAttribute('href') === '#' + hash ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  document.title = ($app.querySelector('h1')?.textContent || 'Maker Hub') + (hash === 'home' ? '' : ' - Maker Hub');
  if (moved) { scrollTo(0, 0); const t = $app.querySelector(hash.startsWith('project-') ? '.page h2' : 'h1'); if (t) { t.tabIndex = -1; t.focus({ preventScroll: true }); } } else scrollTo(0, y);
  if (!Store.working) toast('This browser is not saving your work. Check that private browsing is off.');
}
addEventListener('hashchange', () => render(true));
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvent = e; if (location.hash === '#grownups') render(); });
Store.load().then(() => render());
try { if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) {}
