// Runs the independent test files side by side. Started by "npm test" inside the Firebase emulators.
import { spawn } from 'node:child_process';
const run = f => new Promise(ok => { let out = ''; const p = spawn(process.execPath, ['tests/' + f], { env: process.env }); p.stdout.on('data', d => out += d); p.stderr.on('data', d => out += d); p.on('close', c => { console.log(`--- ${f}: ${c ? 'FAILED' : 'passed'}\n${out}`); ok(c); }); });
const r = await Promise.all(['content.mjs', 'rules.mjs', 'class.mjs', 'pages.mjs'].map(run)); process.exit(r.some(Boolean) ? 1 : 0);
