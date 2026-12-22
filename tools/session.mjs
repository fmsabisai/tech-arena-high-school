// Opens the site against the Firebase emulators with an invented Google account. Used by the tests and the guide pictures.
import fs from 'node:fs'; import { launch, wait } from './browser.mjs'; import { serve } from './serve.mjs';
export async function studio() {
  const site = await serve(), b = await launch(), errors = [], pages = [], cfg = fs.readFileSync('public/js/config.js', 'utf8') && 'window.TAHS={firebase:{apiKey:"demo",projectId:"demo-tahs",appId:"1:1:web:1",authDomain:"localhost",emulator:true}}';
  const device = async (who, w = 1280, h = 850, mobile = false, look = 'light') => {
    const ctx = await b.createBrowserContext(), p = await ctx.newPage(); p.who = who; pages.push(p); await p.setViewport({ width: w, height: h, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1.5 });
    p.on('pageerror', e => errors.push(who + ': ' + e.message)); p.on('console', m => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errors.push(who + ': ' + m.text()));
    await p.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: look }]); await p.setBypassServiceWorker(true); await p.setRequestInterception(true);
    // the test copy of the store signs in with an invented Google account in place of the Google window
    p.on('request', r => r.url().endsWith('/js/config.js') ? r.respond({ contentType: 'text/javascript', body: cfg }) : r.url().endsWith('/js/store.js') ? r.respond({ contentType: 'text/javascript', body: fs.readFileSync('public/js/store.js', 'utf8').replace('await au.signInWithPopup(p);', `await au.signInWithCredential(firebase.auth.GoogleAuthProvider.credential(JSON.stringify({sub:'${who}',email:'${who}@example.com',email_verified:true,name:'${who[0].toUpperCase() + who.slice(1)} Example'})));`) }) : r.continue());
    await p.goto(site.url, { waitUntil: 'networkidle0' });
    p.go = async h => { await p.evaluate(h => { location.hash = h; }, h); await wait(250); };
    p.tap = async (sel, text) => { await p.waitForFunction((s, t) => { const e = [...document.querySelectorAll(s)].find(x => x.offsetParent !== null && !x.disabled && (!t || x.textContent.includes(t))); if (!e) return false; e.click(); return true; }, { timeout: 12000 }, sel, text || '').catch(e => { throw Error(`tap ${sel} ${text || ''}: ${e.message}`); }); await wait(120); };
    p.fill = async (sel, v) => { await p.waitForSelector(sel, { timeout: 12000 }); await p.$eval(sel, (e, v) => { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }, v); };
    p.see = t => p.waitForFunction(t => document.body.innerText.toLowerCase().includes(t.toLowerCase()), { timeout: 12000 }, t).catch(() => { throw Error(`${who} does not see "${t}"`); });
    p.enter = async (grade = 'Grades 10') => { await p.tap('[data-in]'); await p.see('Which grade'); await p.tap('.tile', grade); await p.see('Get ready'); };
    return p;
  };
  return { device, errors, pages, url: site.url, close: async () => { await b.close(); site.close(); } };
}
