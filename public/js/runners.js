/* Python (Skulpt) and SQL (sql.js) run inside the page. Both are loaded the first time they are needed. */
const got = {}, script = src => got[src] ||= new Promise((ok, no) => { const e = document.createElement('script'); e.src = src; e.onload = ok; e.onerror = () => { delete got[src]; no(Error('This part could not be loaded. Check the internet and try again.')); }; document.head.append(e); });
export const loadPython = async () => { await script('vendor/skulpt.min.js'); await script('vendor/skulpt-stdlib.js'); };
const HINTS = [[/bad input|invalid syntax/i, 'Python cannot read this line. Look for a missing colon, bracket or quote, here or on the line above.'], [/unindent|indent/i, 'The spaces at the start of the line are wrong. Lines inside IF, a loop or a function need four spaces.'], [/name '(\w+)' is not defined/, m => `Python does not know the name ${m[1]}. Check the spelling and give it a value first.`], [/unsupported operand|can only concatenate|cannot concatenate|must be str|not supported between/i, 'Text and numbers are mixed here. Use int(input()) for whole numbers, or str() to make text.'], [/invalid literal for int/i, 'int() was given something that is not a whole number.'], [/index out of range/i, 'That position is not in the list. The first position is 0 and the last is len(list) - 1.'], [/No such file/i, 'That file does not exist yet. Write it first with open(name, "w").'], [/division by zero/i, 'A number cannot be divided by zero.'], [/EOL while scanning|unterminated/i, 'A text in quotes is not closed.']];
export let files = {};
export async function runPython(code, { input, output, stopped = () => false, ms = 15000 } = {}) {
  await loadPython(); const Sk = window.Sk; let out = ''; const t0 = { v: Date.now() };
  Sk.configure({ __future__: Sk.python3, inputfunTakesPrompt: true, yieldLimit: 80, execLimit: Infinity, nonreadopen: true,
    output: t => { out += t; output && output(t); }, read: f => { if (Sk.builtinFiles.files[f] !== undefined) return Sk.builtinFiles.files[f]; if (/\.(js|py)$/.test(f) && f.includes('/')) throw new Error(`File not found: '${f}'`); return files[f] ?? ''; },
    fileopen: f => { const m = Sk.ffi.remapToJs(f.mode) || 'r'; if (m[0] === 'r' && files[f.name] === undefined) throw new Sk.builtin.IOError(`No such file: '${f.name}'`); if (m[0] === 'w' || files[f.name] === undefined) files[f.name] = ''; },
    filewrite: (f, s) => { files[f.name] += s.v; }, inputfun: async p => { const a = Date.now(), v = await input(p); if (v === null || v === undefined) throw 'no-input'; t0.v += Date.now() - a; return String(v); } });
  Sk.builtins.FileNotFoundError = Sk.builtin.IOError; /* the name that Python 3 uses */
  Sk.inBrowser = false; /* files live in this page, not in the document */
  const guard = () => { if (stopped()) throw 'stop'; if (Date.now() - t0.v > ms) throw 'slow'; };
  try { await Sk.misceval.asyncToPromise(() => Sk.importMainWithBody('<stdin>', false, code, true), { '*': guard }); return { ok: true, out }; }
  catch (e) {
    if (e === 'stop') return { ok: false, out, stop: true, error: 'Stopped.' }; const s = e === 'slow' || /slow/.test(String(e)) ? 'slow' : e === 'no-input' || /no-input/.test(String(e)) ? 'no-input' : '';
    if (s === 'slow') return { ok: false, out, error: 'This has run for a very long time. Is there a loop that never ends?' }; if (s) return { ok: false, out, error: 'The program asked for more input than there is.' };
    let raw = String(e.toString ? e.toString() : e); const ln = e.traceback && e.traceback.length ? e.traceback[0].lineno : +(/on line (\d+)/.exec(raw) || [])[1] || null; raw = raw.replace(/ on line \d+$/, '').replace(/^SystemExit.*/, ''); if (!raw) return { ok: true, out };
    let hint = ''; for (const [r, h] of HINTS) { const m = r.exec(raw); if (m) { hint = typeof h === 'string' ? h : h(m); break; } } return { ok: false, out, error: raw, line: ln, hint };
  }
}
let SQL; export async function sql(setup, query) { await script('vendor/sql-wasm.js'); SQL ||= await window.initSqlJs({ locateFile: f => 'vendor/' + f }); const db = new SQL.Database(); try { db.run(setup); const r = db.exec(query); return { ok: true, tables: r, all: t => (db.exec('SELECT * FROM ' + t)[0] || { columns: [], values: [] }) }; } catch (e) { return { ok: false, error: e.message }; } }
export const sqlTables = async setup => { const r = await sql(setup, "SELECT name FROM sqlite_master WHERE type='table'"); return r.tables[0].values.map(([n]) => [n, r.all(n)]); };
