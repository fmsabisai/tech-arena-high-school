/* Pseudocode as Namibian exam papers write it: arrows, IF THEN ELSE ENDIF, CASE OF, FOR TO NEXT, WHILE DO ENDWHILE,
   REPEAT UNTIL, PROCEDURE, FUNCTION, arrays. It is forgiving about small differences between papers (= or <-, ENDFOR or NEXT).
   parse(text) -> program; run(program, {input, onStep}) is a generator so that a page can go line by line. */
export class PseudoError extends Error { constructor(msg, line, kind = 'syntax') { super(msg); this.line = line; this.kind = kind; } }
const KW = new Set('IF THEN ELSE ELSEIF ENDIF CASE OF OTHERWISE ENDCASE FOR TO DOWNTO STEP DO NEXT ENDFOR WHILE ENDWHILE REPEAT UNTIL INPUT READ OUTPUT PRINT DISPLAY WRITE DECLARE CONST CONSTANT ARRAY PROCEDURE ENDPROCEDURE FUNCTION ENDFUNCTION SUBROUTINE ENDSUBROUTINE RETURN RETURNS CALL AND OR NOT XOR MOD DIV TRUE FALSE BEGIN START STOP END BYREF BYVAL'.split(' '));
const TYPES = { INTEGER: 0, INT: 0, REAL: 0, FLOAT: 0, STRING: '', CHAR: '', TEXT: '', BOOLEAN: false, BOOL: false, DATE: '' };
export function lex(src) {
  const out = []; let line = 1, i = 0; const push = (t, v) => out.push({ t, v, line });
  src = src.replace(/\r/g, '').replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/[–—−]/g, '-').replace(/≤/g, '<=').replace(/≥/g, '>=').replace(/≠/g, '<>').replace(/×/g, '*').replace(/÷/g, '/');
  while (i < src.length) {
    const c = src[i], two = src.slice(i, i + 2);
    if (c === '\n') { push('nl', '\n'); line++; i++; continue; }
    if (/\s/.test(c)) { i++; continue; }
    if (two === '//' || c === '#') { while (i < src.length && src[i] !== '\n') i++; continue; }
    if (c === '"' || c === "'") { let j = i + 1; while (j < src.length && src[j] !== c && src[j] !== '\n') j++; if (src[j] !== c) throw new PseudoError('A text in quotes is not closed. Add ' + c + ' at the end.', line); push('str', src.slice(i + 1, j)); i = j + 1; continue; }
    if (/\d/.test(c)) { const m = /^\d+(\.\d+)?/.exec(src.slice(i))[0]; push('num', +m); i += m.length; continue; }
    if (/[A-Za-z_]/.test(c)) {
      let m = /^[A-Za-z_]\w*/.exec(src.slice(i))[0]; i += m.length; let u = m.toUpperCase();
      if (u === 'END') { const n = /^[ \t]+(IF|CASE|WHILE|FOR|PROCEDURE|FUNCTION|SUBROUTINE)\b/i.exec(src.slice(i)); if (n) { u += n[1].toUpperCase(); i += n[0].length; } }
      if (u === 'ELSE') { const n = /^[ \t]+IF\b/i.exec(src.slice(i)); if (n) { u = 'ELSEIF'; i += n[0].length; } }
      if (u === 'ELIF') u = 'ELSEIF'; if (u === 'OTHERWISE' || u === 'DEFAULT') u = 'OTHERWISE';
      KW.has(u) ? push('kw', u) : push('id', m); continue;
    }
    if (c === '←') { push('op', '<-'); i++; continue; }
    if (two === '<-') { if (/[\d(]/.test(src[i + 2] || '') && /(IF|WHILE|UNTIL|ELSEIF)\b[^\n]*$/i.test(src.slice(0, i).split('\n').pop())) { push('op', '<'); i++; continue; } push('op', '<-'); i += 2; continue; }
    if (['<=', '>=', '<>', '!=', '=='].includes(two)) { push('op', two === '!=' ? '<>' : two === '==' ? '=' : two); i += 2; continue; }
    if ('+-*/^=<>()[],:&'.includes(c)) { push('op', c); i++; continue; }
    if (c === ';' ) { i++; continue; }
    throw new PseudoError(`The sign ${c} is not used in pseudocode.`, line);
  }
  push('nl', '\n'); push('end', ''); return out;
}
export function parse(src) {
  const T = lex(src); let p = 0; const procs = {};
  const at = () => T[p], is = (v, t) => (t ? at().t === t : at().t === 'kw' || at().t === 'op') && at().v === v, eat = v => is(v) ? T[p++] : null;
  const say = t => t.t === 'nl' ? 'the end of the line' : t.t === 'end' ? 'the end' : `"${t.v}"`;
  const need = (v, why) => { const t = eat(v); if (!t) throw new PseudoError(`Expected ${v === '<-' ? 'an arrow ←' : v}${why ? ' ' + why : ''}, but found ${say(at())}.`, at().t === 'end' ? T[p - 1].line - (T[p - 1].t === 'nl' ? 0 : 0) : at().line); return t; };
  const name = why => { if (at().t !== 'id') { if (at().t === 'kw') throw new PseudoError(`${at().v} is a word of the language, so it cannot be a name. Choose another name.`, at().line); throw new PseudoError(`Expected a name ${why}, but found ${say(at())}.`, at().line); } return T[p++].v; };
  const nls = () => { while (at().t === 'nl') p++; };
  const eol = () => { if (at().t !== 'nl' && at().t !== 'end') throw new PseudoError(`${say(at())} does not belong here. Put each instruction on its own line.`, at().line); };
  /* expressions, weakest first */
  const bin = (ops, next) => () => { let a = next(); while ((at().t === 'op' || at().t === 'kw') && ops.includes(at().v)) { const o = T[p++]; a = { k: 'bin', op: o.v, a, b: next(), line: o.line }; } return a; };
  const prim = () => {
    const t = at();
    if (t.t === 'num' || t.t === 'str') { p++; return { k: 'lit', v: t.v }; }
    if (is('TRUE') || is('FALSE')) { p++; return { k: 'lit', v: t.v === 'TRUE' }; }
    if (eat('(')) { const e = expr(); need(')', 'to close the bracket'); return { k: 'par', e }; }
    if (eat('[')) { const items = []; if (!is(']')) do items.push(expr()); while (eat(',')); need(']', 'to close the list'); return { k: 'list', items }; }
    if (is('-')) { p++; return { k: 'neg', a: pow(), line: t.line }; } if (eat('+')) return pow();
    if (t.t === 'id') { p++; if (eat('(')) { const args = []; if (!is(')')) do args.push(expr()); while (eat(',')); need(')', `after ${t.v}(`); return { k: 'call', name: t.v, args, line: t.line }; } return index({ k: 'var', name: t.v, line: t.line }); }
    throw new PseudoError(`Something is missing: expected a value, but found ${say(t)}.`, t.line);
  };
  const index = v => { while (is('[')) { const l = T[p++].line, ix = [expr()]; while (eat(',')) ix.push(expr()); need(']', 'to close the array position'); v = { k: 'idx', a: v, ix, line: l }; } return v; };
  const pow = () => { const a = prim(); if (is('^')) { const l = T[p++].line; return { k: 'bin', op: '^', a, b: pow(), line: l }; } return a; };
  const mul = bin(['*', '/', 'MOD', 'DIV'], pow), add = bin(['+', '-', '&'], mul), cmp = bin(['=', '<>', '<', '>', '<=', '>='], add);
  const not = () => { if (is('NOT')) { const l = T[p++].line; return { k: 'not', a: not(), line: l }; } return cmp(); };
  const and = bin(['AND'], not), expr = bin(['OR', 'XOR'], and);
  const block = stops => { const out = []; for (; ;) { nls(); const t = at(); if (t.t === 'end') { if (stops) return out; return out; } if (stops && t.t === 'kw' && stops.includes(t.v)) return out; const s = stmt(); if (s) out.push(s); eol(); } };
  const close = (word, line, opened) => { if (!eat(word)) throw new PseudoError(`${opened} on line ${line} has no ${word}.`, line); };
  const type = () => { if (eat('ARRAY')) { const dims = dimsOf(); need('OF'); return { arr: dims, of: type().one }; } const t = name('for the data type').toUpperCase(); if (!(t in TYPES)) throw new PseudoError(`${t} is not a data type. Use INTEGER, REAL, STRING, CHAR, BOOLEAN or DATE.`, T[p - 1].line); return { one: t }; };
  const dimsOf = () => { need('[', 'for the size of the array'); const d = []; do { const a = expr(); if (eat(':')) d.push([a, expr()]); else d.push([{ k: 'lit', v: 1 }, a]); } while (eat(',')); need(']'); return d; };
  const params = () => { const out = []; if (eat('(')) { if (!is(')')) do { const ref = !!eat('BYREF'); eat('BYVAL'); const n = name('for the parameter'); if (eat(':')) type(); out.push({ n, ref }); } while (eat(',')); need(')', 'after the parameters'); } return out; };
  function stmt() {
    const t = at(), L = t.line;
    if (t.t === 'id') {
      p++; if (is('(')) { p--; const c = prim(); return { k: 'call', c, line: L }; }
      const v = index({ k: 'var', name: t.v, line: L });
      if (eat('<-') || eat('=')) return { k: 'set', v, e: expr(), line: L };
      if (is(':')) throw new PseudoError('To make a variable, write DECLARE first.', L);
      throw new PseudoError(`${t.v} on its own does nothing. Did you mean ${t.v} ← a value?`, L);
    }
    if (t.t !== 'kw') throw new PseudoError(`A line cannot begin with ${say(t)}.`, L);
    p++;
    switch (t.v) {
      case 'BEGIN': case 'START': return null;
      case 'STOP': case 'END': return { k: 'stop', line: L };
      case 'INPUT': case 'READ': { let prompt = null; if (at().t === 'str') { prompt = T[p++].v; eat(','); } const vs = []; do vs.push(index({ k: 'var', name: name('after ' + t.v), line: L })); while (eat(',')); return { k: 'input', vs, prompt, line: L }; }
      case 'OUTPUT': case 'PRINT': case 'DISPLAY': case 'WRITE': { const es = []; if (at().t !== 'nl') do es.push(expr()); while (eat(',')); return { k: 'output', es, line: L }; }
      case 'DECLARE': { const ns = []; do ns.push(name('after DECLARE')); while (eat(',')); if (is('[')) { const d = dimsOf(); let of = 'INTEGER'; if (eat(':') || eat('OF')) of = type().one; return { k: 'declare', ns, ty: { arr: d, of }, line: L }; } if (!eat(':')) need('OF'); return { k: 'declare', ns, ty: type(), line: L }; }
      case 'CONST': case 'CONSTANT': { const n = name('for the constant'); if (!eat('=')) need('<-'); return { k: 'const', n, e: expr(), line: L }; }
      case 'IF': { const c = expr(); nls(); need('THEN', 'after the condition'); const a = block(['ELSE', 'ELSEIF', 'ENDIF']); let b = null; if (is('ELSEIF')) { const s = at(); b = [stmtIf()]; return { k: 'if', c, a, b, line: L, elif: s.line }; } if (eat('ELSE')) b = block(['ENDIF']); close('ENDIF', L, 'The IF'); return { k: 'if', c, a, b, line: L }; }
      case 'CASE': { const e = (eat('OF'), expr()); eat('OF'); const arms = []; let other = null; for (; ;) { nls(); if (is('ENDCASE') || at().t === 'end') break; if (eat('OTHERWISE') || eat('ELSE')) { eat(':'); other = caseBody(); continue; } const vs = [], l = at().line; do { const a = add(); vs.push(eat('TO') ? [a, add()] : [a]); } while (eat(',')); need(':', 'after the case value'); arms.push({ vs, body: caseBody(), line: l }); } close('ENDCASE', L, 'The CASE'); return { k: 'case', e, arms, other, line: L }; }
      case 'FOR': { const v = name('after FOR'); if (!eat('<-')) need('=', 'after the counter'); const a = expr(), down = is('DOWNTO'); if (!eat('DOWNTO')) need('TO'); const b = expr(), s = eat('STEP') ? expr() : null; eat('DO'); const body = block(['NEXT', 'ENDFOR']); if (is('NEXT')) { const l = T[p++].line; if (at().t === 'id') { const n = T[p++].v; if (n.toLowerCase() !== v.toLowerCase()) throw new PseudoError(`This loop counts with ${v}, but NEXT says ${n}.`, l); } } else close('ENDFOR', L, 'The FOR loop'); return { k: 'for', v, a, b, s, down, body, line: L }; }
      case 'WHILE': { const c = expr(); eat('DO'); const body = block(['ENDWHILE']); close('ENDWHILE', L, 'The WHILE loop'); return { k: 'while', c, body, line: L }; }
      case 'REPEAT': { const body = block(['UNTIL']); const l = at().line; close('UNTIL', L, 'The REPEAT loop'); return { k: 'repeat', body, c: expr(), line: L, uline: l }; }
      case 'PROCEDURE': case 'FUNCTION': case 'SUBROUTINE': { const n = name('after ' + t.v), ps = params(); if (eat('RETURNS') || eat(':')) type(); const body = block(['END' + t.v]); close('END' + t.v, L, t.v + ' ' + n); procs[n.toLowerCase()] = { n, ps, body, line: L, kind: t.v }; return null; }
      case 'RETURN': return { k: 'return', e: at().t === 'nl' ? null : expr(), line: L };
      case 'CALL': { const n = name('after CALL'); const args = []; if (eat('(')) { if (!is(')')) do args.push(expr()); while (eat(',')); need(')'); } return { k: 'call', c: { k: 'call', name: n, args, line: L }, line: L }; }
    }
    const pair = { ELSE: 'IF', ELSEIF: 'IF', ENDIF: 'IF', THEN: 'IF', NEXT: 'FOR', ENDFOR: 'FOR', ENDWHILE: 'WHILE', UNTIL: 'REPEAT', ENDCASE: 'CASE', OTHERWISE: 'CASE' }[t.v];
    throw new PseudoError(pair ? `${t.v} has no ${pair} before it.` : `A line cannot begin with ${t.v}.`, L);
  }
  const stmtIf = () => { const L = T[p++].line, c = expr(); nls(); need('THEN', 'after the condition'); const a = block(['ELSE', 'ELSEIF', 'ENDIF']); if (is('ELSEIF')) return { k: 'if', c, a, b: [stmtIf()], line: L }; let b = null; if (eat('ELSE')) b = block(['ENDIF']); close('ENDIF', L, 'The IF'); return { k: 'if', c, a, b, line: L }; };
  function caseBody() { const out = []; for (; ;) { nls(); const t = at(); if (t.t === 'end' || is('ENDCASE') || is('OTHERWISE') || is('ELSE')) break; const q = p; /* a value and a colon begin the next case */ let j = p; while (T[j].t !== 'nl' && !(T[j].t === 'op' && (T[j].v === ':' || T[j].v === '<-'))) j++; if (T[j].v === ':' && t.v !== 'DECLARE') { p = q; break; } const s = stmt(); if (s) out.push(s); if (at().t !== 'nl') eol(); } return out; }
  const body = block(null); return { body, procs, lines: src.split('\n').length };
}
export const show = v => v === undefined ? '' : v === true ? 'TRUE' : v === false ? 'FALSE' : Array.isArray(v) ? '[' + v.map(show).join(', ') + ']' : v instanceof Arr ? v.text() : typeof v === 'number' ? String(+v.toFixed(10)) : String(v);
/* An array remembers its first position, because some papers count from 0 and others from 1. */
export class Arr {
  constructor(dims, def) { this.lo = dims[0][0]; this.hi = dims[0][1]; this.dims = dims; this.d = []; for (let i = this.lo; i <= this.hi; i++) this.d.push(dims.length > 1 ? new Arr(dims.slice(1), def) : def); }
  static from(list, lo = 0) { const a = Object.create(Arr.prototype); a.lo = lo; a.hi = lo + list.length - 1; a.dims = [[a.lo, a.hi]]; a.d = list; return a; }
  text() { return '[' + this.d.map(show).join(', ') + ']'; }
}
class Return { constructor(v) { this.v = v; } } class Stop { }
const num = (v, line, op) => { if (typeof v !== 'number') throw new PseudoError(`${op} needs numbers, but ${typeof v === 'string' ? `"${v}" is text` : show(v) + ' is not a number'}.`, line, 'runtime'); return v; };
const BUILT = {
  LENGTH: a => a instanceof Arr ? a.d.length : String(a).length, MID: (s, i, n) => String(s).substr(i - 1, n), LEFT: (s, n) => String(s).slice(0, n), RIGHT: (s, n) => n ? String(s).slice(-n) : '', UPPER: s => String(s).toUpperCase(), LOWER: s => String(s).toLowerCase(),
  INT: x => Math.trunc(x), ROUND: (x, n = 0) => { const k = 10 ** n; return Math.round((x + Number.EPSILON) * k) / k; }, ABS: x => Math.abs(x), SQRT: x => Math.sqrt(x), NUM_TO_STR: x => show(x), STR_TO_NUM: s => Number(s), ASC: c => String(c).charCodeAt(0), CHR: n => String.fromCharCode(n),
  IS_NUM: s => typeof s === 'number' || /^-?\d+(\.\d+)?$/.test(String(s).trim())
};
const ALIAS = { LEN: 'LENGTH', ARRAYLENGTH: 'LENGTH', SIZE: 'LENGTH', SUBSTRING: 'MID', UCASE: 'UPPER', LCASE: 'LOWER', TO_UPPER: 'UPPER', TO_LOWER: 'LOWER', STRTONUM: 'STR_TO_NUM', NUMTOSTR: 'NUM_TO_STR', TRUNC: 'INT', ISNUM: 'IS_NUM' };
export const builtins = Object.keys(BUILT);
/* input(prompt) gives the next typed text. Every executed line yields {line, vars, out, cond}. */
export function* run(prog, { input, limit = 60000 } = {}) {
  const out = []; let steps = 0, depth = 0; const globals = { v: new Map(), c: new Set(), up: null }, order = [];
  const look = (sc, n) => { const k = n.toLowerCase(); for (let s = sc; s; s = s.up) if (s.v.has(k)) return s; return null; };
  const get = (sc, n, line) => { const s = look(sc, n); if (!s) throw new PseudoError(`${n} has no value yet. Give it a starting value first.`, line, 'runtime'); let c = s.v.get(n.toLowerCase()); while (c.ref) c = c.ref; return c; };
  const put = (sc, n, val, line) => { const k = n.toLowerCase(); let s = look(sc, n); if (s && s.c.has(k)) throw new PseudoError(`${n} is a constant, so it cannot change.`, line, 'runtime'); if (!s) { s = sc; s.v.set(k, { n }); } let c = s.v.get(k); while (c.ref) c = c.ref; c.val = val; if (!order.includes(n) && !order.some(x => x.toLowerCase() === k)) order.push(n); };
  const snap = sc => { const o = {}; for (let s = sc; s; s = s.up) for (const [k, c] of s.v) { let r = c; while (r.ref) r = r.ref; if (!(k in o)) o[k] = { n: c.n, v: show(r.val) }; } return Object.fromEntries(Object.values(o).map(x => [x.n, x.v])); };
  const conv = s => { const t = String(s).trim(); return /^-?(0|[1-9]\d*)(\.\d+)?$/.test(t) ? Number(t) : /^(true|false)$/i.test(t) ? /^true$/i.test(t) : String(s); };
  const cell = function* (sc, e) { let a = e.a.k === 'var' ? get(sc, e.a.name, e.line).val : yield* ev(sc, e.a); for (let n = 0; n < e.ix.length; n++) { const i = yield* ev(sc, e.ix[n]); if (typeof a === 'string' && n === e.ix.length - 1) return { str: a, i }; if (!(a instanceof Arr)) throw new PseudoError(`${e.a.name || 'This'} is not an array.`, e.line, 'runtime'); if (!Number.isInteger(i) || i < a.lo || i > a.hi) throw new PseudoError(`Position ${show(i)} is outside the array. It goes from ${a.lo} to ${a.hi}.`, e.line, 'runtime'); if (n === e.ix.length - 1) return { a, i: i - a.lo }; a = a.d[i - a.lo]; } };
  function* ev(sc, e) {
    switch (e.k) {
      case 'lit': return e.v; case 'par': return yield* ev(sc, e.e);
      case 'list': { const l = []; for (const x of e.items) l.push(yield* ev(sc, x)); return Arr.from(l); }
      case 'var': { const k = e.name.toLowerCase(); if (!look(sc, e.name) && prog.procs[k]) return yield* callP(sc, { name: e.name, args: [], line: e.line }); const v = get(sc, e.name, e.line).val; if (v === undefined) throw new PseudoError(`${e.name} has no value yet. Give it a starting value first.`, e.line, 'runtime'); return v; }
      case 'idx': { const c = yield* cell(sc, e); return c.str !== undefined ? c.str[c.i] ?? '' : c.a.d[c.i]; }
      case 'neg': return -num(yield* ev(sc, e.a), e.line, 'A minus');
      case 'not': { const a = yield* ev(sc, e.a); if (typeof a !== 'boolean') throw new PseudoError('NOT needs TRUE or FALSE.', e.line, 'runtime'); return !a; }
      case 'call': return yield* callP(sc, e);
      case 'bin': {
        const a = yield* ev(sc, e.a), o = e.op;
        if (o === 'AND' || o === 'OR' || o === 'XOR') { const b = yield* ev(sc, e.b); if (typeof a !== 'boolean' || typeof b !== 'boolean') throw new PseudoError(`${o} joins two conditions. Write each one in full, such as mark >= 0 ${o} mark <= 100.`, e.line, 'runtime'); return o === 'AND' ? a && b : o === 'OR' ? a || b : a !== b; }
        const b = yield* ev(sc, e.b);
        if (o === '=' || o === '<>') return (a === b) === (o === '=');
        if ('< > <= >='.split(' ').includes(o)) { if (typeof a !== typeof b) throw new PseudoError(`Cannot compare ${typeof a === 'string' ? `the text "${a}"` : show(a)} with ${typeof b === 'string' ? `the text "${b}"` : show(b)}.`, e.line, 'runtime'); return o === '<' ? a < b : o === '>' ? a > b : o === '<=' ? a <= b : a >= b; }
        if (o === '&' || (o === '+' && (typeof a === 'string' || typeof b === 'string'))) return show(a) + show(b);
        num(a, e.line, o); num(b, e.line, o);
        if ((o === '/' || o === 'MOD' || o === 'DIV') && b === 0) throw new PseudoError('Division by zero is not possible.', e.line, 'runtime');
        const r = o === '+' ? a + b : o === '-' ? a - b : o === '*' ? a * b : o === '/' ? a / b : o === '^' ? a ** b : o === 'DIV' ? Math.floor(a / b) : a - b * Math.floor(a / b); return +r.toFixed(10);
      }
    }
  }
  function* callP(sc, e) {
    const pr = prog.procs[e.name.toLowerCase()];
    if (!pr) { const up = e.name.toUpperCase(), f = BUILT[ALIAS[up] || up]; if (!f) { const s = look(sc, e.name); if (s) { return yield* ev(sc, { k: 'idx', a: { k: 'var', name: e.name, line: e.line }, ix: e.args, line: e.line }); } throw new PseudoError(`There is no procedure or function called ${e.name}.`, e.line, 'runtime'); } const a = []; for (const x of e.args) a.push(yield* ev(sc, x)); if (a.length < f.length) throw new PseudoError(`${e.name} needs ${f.length} values, but got ${a.length}.`, e.line, 'runtime'); return f(...a); }
    if (pr.ps.length !== e.args.length) throw new PseudoError(`${pr.n} needs ${pr.ps.length} values, but got ${e.args.length}.`, e.line, 'runtime');
    if (++depth > 200) throw new PseudoError(`${pr.n} keeps calling itself and never stops.`, e.line, 'runtime');
    const loc = { v: new Map(), c: new Set(), up: globals };
    for (let i = 0; i < pr.ps.length; i++) { const q = pr.ps[i], x = e.args[i]; if (q.ref && x.k === 'var') { loc.v.set(q.n.toLowerCase(), { n: q.n, ref: get(sc, x.name, e.line) }); } else loc.v.set(q.n.toLowerCase(), { n: q.n, val: yield* ev(sc, x) }); if (!order.some(z => z.toLowerCase() === q.n.toLowerCase())) order.push(q.n); }
    yield tick(loc, pr.line, { call: pr.n }); let r; try { yield* exec(loc, pr.body); } catch (x) { if (x instanceof Return) r = x.v; else throw x; } depth--; return r;
  }
  const tick = (sc, line, more = {}) => { if (++steps > limit) throw new PseudoError('This has run for a very long time. Is there a loop that never ends?', line, 'runtime'); return { line, vars: snap(sc), order, out, ...more }; };
  function* assign(sc, v, val, line) { if (v.k === 'var') put(sc, v.name, val, line); else { const c = yield* cell(sc, v); if (!c.a) throw new PseudoError('One letter of a text cannot be changed like this.', line, 'runtime'); c.a.d[c.i] = val; } }
  const truth = (v, line) => { if (typeof v !== 'boolean') throw new PseudoError('A condition must be TRUE or FALSE, such as total > 10.', line, 'runtime'); return v; };
  function* exec(sc, body) {
    for (const s of body) switch (s.k) {
      case 'set': { let v = yield* ev(sc, s.e); if (v instanceof Arr && s.e.k === 'var') { const c = Arr.from([...v.d], v.lo); v = c; } else if (v instanceof Arr && s.e.k === 'list' && s.v.k === 'var') { const o = look(sc, s.v.name); if (o) { const w = get(sc, s.v.name).val; if (w instanceof Arr) v.lo = w.lo, v.hi = w.lo + v.d.length - 1; } } if (v === undefined) throw new PseudoError('This procedure gives nothing back. Use a FUNCTION with RETURN.', s.line, 'runtime'); yield* assign(sc, s.v, v, s.line); yield tick(sc, s.line, { set: s.v.name || s.v.a.name }); break; }
      case 'const': { const v = yield* ev(sc, s.e); put(sc, s.n, v, s.line); sc.c.add(s.n.toLowerCase()); yield tick(sc, s.line); break; }
      case 'declare': for (const n of s.ns) { let v; if (s.ty.arr) { const d = []; for (const [a, b] of s.ty.arr) d.push([yield* ev(sc, a), yield* ev(sc, b)]); if (d.some(([a, b]) => b - a > 5000)) throw new PseudoError('That array is too big for this page.', s.line, 'runtime'); v = new Arr(d, TYPES[s.ty.of]); } sc.v.set(n.toLowerCase(), { n, val: v, ty: s.ty.one }); if (v && !order.includes(n)) order.push(n); } yield tick(sc, s.line); break;
      case 'input': for (const v of s.vs) { const t = yield { ask: true, line: s.line, prompt: s.prompt, name: v.name || v.a.name, vars: snap(sc), order, out }; const got = t !== undefined ? t : input ? input(v.name) : undefined; if (got === undefined || got === null) throw new PseudoError('The program asked for more input than there is.', s.line, 'input'); const ty = v.k === 'var' && look(sc, v.name) ? get(sc, v.name, s.line).ty : ''; yield* assign(sc, v, /^(STRING|CHAR|TEXT|DATE)$/.test(ty || '') ? String(got) : conv(got), s.line); } yield tick(sc, s.line, { set: s.vs[0].name }); break;
      case 'output': { const l = []; for (const e of s.es) l.push(show(yield* ev(sc, e))); let t = ''; l.forEach((x, i) => { t += (i && !/\s$/.test(t) && !/^\s/.test(x) ? ' ' : '') + x; }); out.push(t); yield tick(sc, s.line, { printed: t }); break; }
      case 'if': { const c = truth(yield* ev(sc, s.c), s.line); yield tick(sc, s.line, { cond: c }); yield* exec(sc, c ? s.a : s.b || []); break; }
      case 'case': { const v = yield* ev(sc, s.e); yield tick(sc, s.line); let hit = null; for (const a of s.arms) { for (const r of a.vs) { const lo = yield* ev(sc, r[0]), hi = r[1] ? yield* ev(sc, r[1]) : lo; if (r[1] ? v >= lo && v <= hi : v === lo || String(v).toLowerCase() === String(lo).toLowerCase()) hit = a; } if (hit) break; } yield* exec(sc, hit ? hit.body : s.other || []); break; }
      case 'for': { const a = num(yield* ev(sc, s.a), s.line, 'FOR'), b = num(yield* ev(sc, s.b), s.line, 'FOR'), st = s.s ? num(yield* ev(sc, s.s), s.line, 'STEP') : s.down ? -1 : 1; if (!st) throw new PseudoError('STEP 0 never ends.', s.line, 'runtime'); for (let i = a; st > 0 ? i <= b : i >= b; i = +(i + st).toFixed(10)) { put(sc, s.v, i, s.line); yield tick(sc, s.line, { set: s.v }); yield* exec(sc, s.body); i = get(sc, s.v).val; } break; }
      case 'while': for (; ;) { const c = truth(yield* ev(sc, s.c), s.line); yield tick(sc, s.line, { cond: c }); if (!c) break; yield* exec(sc, s.body); } break;
      case 'repeat': for (; ;) { yield* exec(sc, s.body); const c = truth(yield* ev(sc, s.c), s.uline); yield tick(sc, s.uline, { cond: c }); if (c) break; } break;
      case 'call': yield tick(sc, s.line); yield* callP(sc, s.c); break;
      case 'return': throw new Return(s.e ? yield* ev(sc, s.e) : undefined);
      case 'stop': throw new Stop();
    }
  }
  try { yield* exec(globals, prog.body); } catch (x) { if (x instanceof Stop) return { out }; if (x instanceof Return) return { out }; throw x; }
  return { out };
}
/* Runs to the end with a list of inputs. */
export function runAll(src, inputs = [], opt = {}) { const g = run(parse(src), opt), steps = []; let i = 0, r = g.next(); while (!r.done) { if (r.value.ask) { r = g.next(i < inputs.length ? inputs[i++] : null); continue; } if (opt.keep) steps.push({ ...r.value, out: undefined, order: undefined }); r = g.next(); } return { out: r.value.out, steps }; }
/* Trace table: one row for each change of the chosen variables, the way a memorandum shows it. */
export function trace(src, inputs, cols) {
  const { steps } = runAll(src, inputs, { keep: true }), rows = []; let last = {}, row = null;
  const val = (s, c) => { const m = /^(\w+)\[(\d+)\]$/.exec(c); if (m) { const a = Object.entries(s.vars).find(([k]) => k.toLowerCase() === m[1].toLowerCase()); if (!a) return ''; const l = a[1].slice(1, -1).split(', '); return l[m[2] - 0] ?? ''; } const e = Object.entries(s.vars).find(([k]) => k.toLowerCase() === c.toLowerCase()); return e ? e[1] : ''; };
  for (const s of steps) for (const c of cols) {
    const v = c === 'OUTPUT' ? s.printed : val(s, c); if (v === undefined || v === '' || (c !== 'OUTPUT' && v === last[c] && s.set?.toLowerCase() !== c.toLowerCase())) continue;
    const ci = cols.indexOf(c); if (!row || cols.slice(ci).some(x => row[x] !== undefined)) { row = {}; rows.push(row); } row[c] = v; if (c !== 'OUTPUT') last[c] = v;
  }
  return rows.map(r => cols.map(c => r[c] ?? ''));
}
/* Tidy layout: capitals, arrows, indentation. */
export function tidy(src) { let d = 0; return src.split('\n').map(l => { let s = l.trim().replace(/<-(?!\d)|<--/g, '←'); s = s.replace(/^(\w+(?:\[[^\]]*\])?)\s*=\s*(?!=)/, (m, a) => KW.has(a.toUpperCase()) ? m : a + ' ← ').replace(/"[^"]*"|\b[A-Za-z_]+\b/g, w => w[0] === '"' ? w : KW.has(w.toUpperCase()) ? w.toUpperCase() : w); const u = s.toUpperCase(); if (/^(ENDIF|END IF|ENDWHILE|END WHILE|ENDFOR|NEXT|UNTIL|ELSE|ELSEIF|ENDCASE|END CASE|ENDPROCEDURE|ENDFUNCTION|ENDSUBROUTINE)\b/.test(u)) d = Math.max(0, d - 1); const r = s ? '    '.repeat(d) + s : ''; if (/^(IF\b.*|ELSE\b.*|ELSEIF\b.*|WHILE\b.*|FOR\b.*|REPEAT|CASE\b.*|PROCEDURE\b.*|FUNCTION\b.*|SUBROUTINE\b.*)$/.test(u)) d++; return r; }).join('\n'); }
