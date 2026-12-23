/* Reads the plain-text lesson files in /content. The format is explained in content/README.txt. */
const attrs = s => { const o = {}; for (const m of (s || '').matchAll(/(\w+)=("[^"]*"|\S+)/g)) o[m[1]] = m[2].replace(/^"|"$/g, ''); return o; };
const list = s => s === undefined ? [] : s.split(',').map(x => x.trim());
export function parseLessons(txt, track) {
  const out = []; let unit = '';
  for (const part of txt.replace(/\r/g, '').split(/^(?=# [a-z0-9]+-\d+ \|)/m)) {
    const u = /^== (.+)$/m.exec(part); const head = /^# ([a-z0-9]+-\d+ \|.+)$/m.exec(part); if (head) { const [id, t, ref] = head[1].split('|').map(x => x.trim()), body = part.slice(part.indexOf('\n') + 1).replace(/^== .+$/m, ''); out.push({ id, t, ref: ref || '', unit, track, ...parseBody(body) }); } if (u) unit = u[1].trim();
  }
  return out;
}
export function parseBody(src) {
  const L = src.split('\n'), b = [], q = []; let i = 0, para = [], cur = null; const flush = () => { if (para.length) b.push({ k: 'p', t: para.join(' ') }); para = []; };
  const grab = () => { const o = []; let deep = 0; for (i++; i < L.length; i++) { const t = L[i].trim(); if (t === ':::' && !deep--) break; if (/^:::(?!gate|fig|photo)\w/.test(t)) deep++; o.push(L[i]); } return o.join('\n').replace(/\s+$/, ''); };
  for (; i < L.length; i++) {
    const l = L[i], s = l.trim(); let m;
    if ((m = /^:::(\w+)\s*(.*)$/.exec(s))) { flush(); const a = m[1] === 'ex' ? { t: m[2] } : attrs(m[2]), one = /^(gate|fig|photo)$/.test(m[1]), code = one ? m[2] : grab(); (!one && cur && cur.k !== 'mcq' && cur.k !== 'short' && !cur.code ? Object.assign(cur, { code }) : b.push({ k: m[1], a, code })); continue; }
    if ((m = /^\? (.+)$/.exec(s))) { flush(); q.push(cur = { k: 'mcq', q: m[1], o: [], why: '' }); continue; }
    if ((m = /^\?= (.+)$/.exec(s))) { flush(); q.push(cur = { k: 'short', q: m[1], a: [], why: '' }); continue; }
    if ((m = /^\?(t|o)\s*((?:\w+=(?:"[^"]*"|\S+)\s*)*)(.*)$/.exec(s))) { flush(); const a = attrs(m[2]); q.push(cur = { k: m[1] === 't' ? 'trace' : 'out', q: m[3] || (m[1] === 't' ? 'Complete the trace table.' : 'What does this algorithm print?'), in: list(a.in), cols: list(a.cols), flow: a.flow === '1', why: '' }); continue; }
    if (cur && cur.k === 'mcq' && (m = /^([-+]) (.+)$/.exec(s))) { if (m[1] === '+') cur.a = cur.o.length; cur.o.push(m[2]); continue; }
    if (cur && cur.k === 'short' && (m = /^= (.+)$/.exec(s))) { cur.a = m[1].split('|').map(x => x.trim()); continue; }
    if (cur && (m = /^~ (.+)$/.exec(s))) { cur.why = m[1]; continue; }
    if ((m = /^## (.+)$/.exec(s))) { flush(); b.push({ k: 'h', t: m[1] }); continue; }
    if ((m = /^> (.+)$/.exec(s))) { flush(); b.push({ k: 'note', t: m[1] }); continue; }
    if ((m = /^([-*]|\d+\.) (.+)$/.exec(s))) { flush(); const o = /\d/.test(m[1]), z = b.at(-1); z && z.k === 'ul' && z.o === o ? z.i.push(m[2]) : b.push({ k: 'ul', o, i: [m[2]] }); continue; }
    if (s.startsWith('|')) { flush(); const r = s.replace(/^\||\|$/g, '').split('|').map(x => x.trim()), z = b.at(-1); z && z.k === 'table' ? z.r.push(r) : b.push({ k: 'table', r: [r] }); continue; }
    if (!s) { flush(); continue; } para.push(s);
  }
  flush(); return { b, q };
}
/* Exercises: @ id | kind | track | level | title, then named parts */
export function parseTasks(txt) { return txt.replace(/\r/g, '').split(/^@ /m).slice(1).map(p => { const [h, ...r] = p.split('\n'), [id, kind, track, level, t] = h.split('|').map(x => x.trim()), o = { id, kind, track, level: +level, t, hints: [], tests: [] }; let key = 'text', buf = []; const put = () => { const v = buf.join('\n').replace(/^\n+|\s+$/g, ''); if (key === 'hint') o.hints.push(v); else if (key === 'tests') o.tests = v.split('\n').map(x => x.trim() === '-' ? [] : list(x)); else o[key] = v; buf = []; }; for (const l of r) { const m = /^--(\w+)\s*(.*)$/.exec(l); if (m) { put(); key = m[1]; if (m[2]) buf.push(m[2]); } else buf.push(l); } put(); o.words = o.words ? list(o.words.toLowerCase()) : []; return o; }); }
/* Papers: % id | title | track | minutes | about, then "* number | marks | section" questions, each followed by --marks and "[n] point" lines.
   A question that contains quiz questions is marked by the page. The others are marked by the learner with the marking points. */
export function parsePapers(txt) {
  return txt.replace(/\r/g, '').split(/^% /m).slice(1).map(p => {
    const [h, ...rest] = p.split('\n'), [id, t, track, mins, about] = h.split('|').map(x => x.trim());
    const qs = rest.join('\n').split(/^\* /m).slice(1).map(x => { const [qh, ...r] = x.split('\n'), [n, marks, sec] = qh.split('|').map(y => y.trim()), [ask, ms = ''] = r.join('\n').split(/^--marks$/m), P = parseBody(ask); let sol = ''; const pts = ms.replace(/^:::code\n([\s\S]*?)\n:::$/m, (_, s) => (sol = s, '')).split('\n').map(y => /^\[(\d+)\] (.+)$/.exec(y.trim())).filter(Boolean).map(m => ({ m: +m[1], t: m[2] })); return { n, marks: +marks, sec: sec || '', b: P.b, auto: P.q, ms: pts, sol }; });
    return { id, t, track, mins: +mins, about, qs, marks: qs.reduce((a, q) => a + q.marks, 0) }; });
}
/* Compares what a program printed with what the model answer printed: numbers and key words in order. */
export function values(out, words = []) { const s = out.join('\n').toLowerCase(), re = new RegExp(`${words.map(w => '\\b' + w + '\\b|').join('')}(?<![\\w.])-?\\d+(?:\\.\\d+)?`, 'g'); return (s.match(re) || []).map(x => words.includes(x) ? x : +x); }
export const agree = (a, b, words) => { const x = values(a, words), y = values(b, words); return x.length === y.length && x.every((v, i) => typeof v === 'number' && typeof y[i] === 'number' ? Math.abs(v - y[i]) < 0.011 : v === y[i]); };
