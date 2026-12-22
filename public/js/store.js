/* Where the work is kept: Firestore, under the learner's own Google account. It also works without internet after the first visit. */
export const U = { user: null, me: null, classes: {}, mine: {}, members: {} };
const subs = new Set(); export const onChange = f => subs.add(f); const emit = w => subs.forEach(f => f(w));
let au, db, cfg, offs = [], memOff = {}, clsOff = {}, mirrorT; const clone = x => JSON.parse(JSON.stringify(x));
const need = src => new Promise((y, n) => { const e = document.createElement('script'); e.src = src; e.onload = y; e.onerror = () => n(Error('Could not load ' + src)); document.head.append(e); });
const nice = e => Error({ 'auth/popup-closed-by-user': 'The Google window was closed before you finished. Try again.', 'auth/cancelled-popup-request': 'The Google window was closed before you finished. Try again.', 'auth/popup-blocked': 'Your browser blocked the Google window. Allow pop-ups for this page, then try again.', 'auth/admin-restricted-operation': 'This Google account may not sign in to other apps. Ask the adult or school that manages it.', 'auth/user-disabled': 'This account has been switched off.', 'auth/network-request-failed': 'Google could not be reached. Check the internet and try again.', 'auth/too-many-requests': 'Too many tries. Wait a few minutes.', unavailable: 'There is no internet. Try again when you are connected.', 'permission-denied': 'That is not allowed with this account.' }[e.code] || e.message);
export const day = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const code6 = () => { const a = new Uint32Array(6), s = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; crypto.getRandomValues(a); return [...a].map(x => s[x % s.length]).join(''); };
const blank = u => ({ name: (u.displayName || '').trim().split(/\s+/)[0].slice(0, 40) || 'Learner', grade: '', done: {}, task: {}, exam: {}, days: {}, hab: {}, plan: [], set: {}, code: {}, classes: [] });
const fill = d => ({ ...blank({}), ...d });
export async function start() {
  cfg = window.TAHS.firebase; if (!window.firebase) { await need('vendor/firebase-app-compat.js'); await need('vendor/firebase-auth-compat.js'); await need('vendor/firebase-firestore-compat.js'); }
  firebase.initializeApp(cfg); au = firebase.auth(); db = firebase.firestore();
  if (cfg.emulator) { au.useEmulator('http://127.0.0.1:9099', { disableWarnings: true }); db.useEmulator('127.0.0.1', 8080); }
  try { await db.enablePersistence({ synchronizeTabs: true }); } catch (e) { }
  await new Promise(r => { const u = au.onAuthStateChanged(() => { u(); r(); }); }); if (au.currentUser) await enter();
}
async function enter() {
  const u = U.user = au.currentUser, ref = db.doc('users/' + u.uid); leave();
  await new Promise((y, n) => offs.push(ref.onSnapshot(async s => { if (s.metadata.hasPendingWrites && U.me) return; if (!s.exists) { if (s.metadata.fromCache && !navigator.onLine) return n(Error('There is no internet. The first visit needs internet once.')); if (s.metadata.fromCache) return; U.me = blank(u); go(ref.set(clone(U.me))); } else U.me = fill(s.data()); watchMine(); emit('me'); y(); }, n)));
  offs.push(db.collection('classes').where('teacher', '==', u.uid).onSnapshot(q => { U.classes = Object.fromEntries(q.docs.map(d => [d.id, d.data()])); emit('classes'); }, () => { }));
}
const leave = () => { offs.forEach(f => f()); offs = []; for (const o of [memOff, clsOff]) for (const k in o) { o[k](); delete o[k]; } U.me = null; U.classes = {}; U.mine = {}; U.members = {}; };
function watchMine() { for (const c of U.me.classes || []) if (!clsOff[c]) clsOff[c] = db.doc('classes/' + c).onSnapshot(s => { if (s.exists) U.mine[c] = s.data(); else delete U.mine[c]; emit('mine'); }, () => { }); for (const c in clsOff) if (!(U.me.classes || []).includes(c)) { clsOff[c](); delete clsOff[c]; delete U.mine[c]; } }
let warn = () => { }; export const onWarn = f => warn = f; const go = p => { p.catch(e => { console.warn(e.code || e.message); warn('That was not saved. Check your internet and try again.'); }); return p; };
export async function signIn() { try { const p = new firebase.auth.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' }); await au.signInWithPopup(p); await enter(); } catch (e) { throw nice(e); } }
export async function signOut() { clearTimeout(mirrorT); leave(); U.user = null; await au.signOut(); emit('out'); }
/* save('done', 'g8-1', {...}) or save('name', null, 'Tuli') */
export function save(part, key, val) { if (!U.me) return; if (key === null) U.me[part] = val; else U.me[part] = { ...U.me[part], [key]: val }; go(db.doc('users/' + U.user.uid).set(key === null ? { [part]: clone(val), at: Date.now() } : { [part]: { [key]: clone(val) }, at: Date.now() }, key === null && typeof val === 'object' && !Array.isArray(val) ? { mergeFields: [part, 'at'] } : { merge: true })); if (['done', 'task', 'exam', 'days', 'name', 'grade'].includes(part)) { clearTimeout(mirrorT); mirrorT = setTimeout(mirror, 1200); } emit('me'); }
const member = () => { const { name, grade, done, task, exam, days } = U.me, from = day(new Date(Date.now() - 28 * 864e5)); return clone({ name, grade, done, task, exam, days: Object.fromEntries(Object.entries(days).filter(([d]) => d >= from)), at: Date.now() }); };
function mirror() { if (U.me) for (const c of U.me.classes) db.doc(`classes/${c}/members/${U.user.uid}`).update(member()).catch(e => { if (['permission-denied', 'not-found'].includes(e.code) && U.me?.classes.includes(c)) { save('classes', null, U.me.classes.filter(x => x !== c)); warn('You are no longer in one of your classes. Your own work is safe.'); } }); }
export async function join(code) { try { const s = await db.doc('classes/' + code).get(); if (!s.exists) throw Error('We cannot find that class code. Check it with your teacher.'); if (U.me.classes.includes(code)) throw Error('You are already in this class.'); if (!s.data().open) throw Error('This class is closed for new learners. Ask your teacher to open it.'); await db.doc(`classes/${code}/members/${U.user.uid}`).set(member()); save('classes', null, [...U.me.classes, code]); watchMine(); return s.data().name; } catch (e) { throw nice(e); } }
export async function quit(code) { try { await db.doc(`classes/${code}/members/${U.user.uid}`).delete(); save('classes', null, U.me.classes.filter(c => c !== code)); watchMine(); } catch (e) { throw nice(e); } }
export async function makeClass(name) { const c = code6(); await db.doc('classes/' + c).set({ teacher: U.user.uid, name, open: true, work: [], at: Date.now() }).catch(e => { throw nice(e); }); return c; }
export const editClass = (c, patch) => go(db.doc('classes/' + c).update(patch));
export const watchMembers = c => { if (memOff[c]) return; memOff[c] = db.collection(`classes/${c}/members`).onSnapshot(q => { U.members[c] = Object.fromEntries(q.docs.map(d => [d.id, d.data()])); emit('members'); }, () => { }); };
export const removeMember = (c, uid) => go(db.doc(`classes/${c}/members/${uid}`).delete());
export async function removeClass(c) { try { if (memOff[c]) { memOff[c](); delete memOff[c]; } await wipe((await db.collection(`classes/${c}/members`).get()).docs.map(d => d.ref)); await db.doc('classes/' + c).delete(); } catch (e) { throw nice(e); } }
const wipe = async refs => { for (let i = 0; i < refs.length; i += 400) { const b = db.batch(); refs.slice(i, i + 400).forEach(r => b.delete(r)); await b.commit(); } };
/* Removes everything this account made, then the account itself */
export async function deleteAccount() { const u = au.currentUser; try { if (Date.now() - Date.parse(u.metadata.lastSignInTime) > 24e4) await u.reauthenticateWithPopup(new firebase.auth.GoogleAuthProvider()); clearTimeout(mirrorT); const mine = [...U.me.classes], own = (await db.collection('classes').where('teacher', '==', u.uid).get()).docs.map(d => d.id); for (const c of mine) await db.doc(`classes/${c}/members/${u.uid}`).delete().catch(() => { }); for (const c of own) await removeClass(c); leave(); await db.doc('users/' + u.uid).delete(); await u.delete(); U.user = null; emit('out'); } catch (e) { throw nice(e); } }
