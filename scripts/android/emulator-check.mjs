// CI: opens the installed app on an emulator, visits real screens, checks them and saves screenshots.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
const OUT = 'emulator-shots'; mkdirSync(OUT, { recursive: true });
const PKG = 'com.bornclock.app';
const adb = (...a) => execFileSync('adb', a, { encoding: 'utf8', maxBuffer: 1 << 26 });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const shot = n => writeFileSync(`${OUT}/${n}.png`, execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 1 << 26 }));
const results = []; const ok = (name, pass, info = '') => { results.push({ name, pass: !!pass, info: String(info).slice(0, 300) }); console.log(pass ? 'PASS' : 'FAIL', name, info); };

let ws, id = 0; const waiting = new Map(); const errors = [];
async function connect() {
  for (let i = 0; i < 40; i++) {
    try {
      const pid = adb('shell', 'pidof', PKG).trim().split(' ')[0];
      adb('forward', 'tcp:9333', `localabstract:webview_devtools_remote_${pid}`);
      const t = (await (await fetch('http://127.0.0.1:9333/json')).json()).find(x => x.type === 'page' && /bornclock/.test(x.url));
      if (t) {
        ws = new WebSocket(t.webSocketDebuggerUrl);
        await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
        ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id) { waiting.get(d.id)?.(d); waiting.delete(d.id); } else if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text); };
        await send('Runtime.enable'); return;
      }
    } catch { /* not ready */ }
    await sleep(2000);
  }
  throw new Error('app page not reachable');
}
const send = (method, params = {}) => new Promise((r, j) => { const n = ++id; waiting.set(n, r); ws.send(JSON.stringify({ id: n, method, params })); setTimeout(() => waiting.delete(n) && j(new Error('timeout ' + method)), 90000); });
const js = async e => { const r = await send('Runtime.evaluate', { expression: `(async()=>{${e}})()`, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || 'js error'); return r.result.result.value; };
const go = async path => { await js(`const st={idx:(history.state?.idx||0)+1,key:'t'+Math.random()}; history.pushState(st,'',${JSON.stringify(path)}); dispatchEvent(new PopStateEvent('popstate',{state:st})); scrollTo(0,0)`); await sleep(6000); };
const step = async (name, fn) => { try { const r = await fn(); ok(name, r === true || r?.pass, r?.info ?? ''); } catch (e) { ok(name, false, e.message); } };

adb('shell', 'am', 'start', '-W', '-n', `${PKG}/.MainActivity`);
await connect(); await sleep(9000); shot('01-home');
await step('home renders', async () => { const t = await js('return document.body.innerText'); return { pass: t.length > 400, info: t.length }; });
await step('address is the real site', async () => ({ pass: (await js('return location.origin')) === 'https://bornclock.com' }));

const PAGES = ['/kundali', '/kundali-match', '/panchang', '/hi/panchang', '/rashifal', '/rashifal/mesh', '/hi/rashifal/mesh', '/astrologer', '/numerology', '/celebrity-birthday', '/life-expectancy', '/age-calculator', '/muhurat', '/baby-names', '/child-kundli', '/blog', '/tarot-reading', '/celebrity', '/celebrity/cricket', '/family', '/profile', '/pricing', '/upgrade', '/auth', '/privacy', '/birthday-report', '/dashboard'];
let n = 2;
for (const p of PAGES) await step(`page ${p}`, async () => {
  await go(p); shot(`${String(n++).padStart(2, '0')}${p.replace(/\W+/g, '-')}`);
  const r = await js(`const t=document.body.innerText; return {len:t.length,h:document.querySelector('h1')?.innerText||'',nf:/page not found|404/i.test(t.slice(0,3000)),wide:document.documentElement.scrollWidth-innerWidth}`);
  return { pass: r.len > 200 && !r.nf && r.wide <= 2, info: JSON.stringify(r) };
});
const K = 'y=1990&m=5&d=15&h=10&min=30&lat=28.61&lon=77.21&tz=5.5&tzid=Asia/Kolkata';
await step('live server answers (GET)', async () => { const r = await js(`const r=await fetch('/api/geo'); return {s:r.status,t:(await r.text()).slice(0,120)}`); return { pass: r.s === 200 && r.t.startsWith('{'), info: JSON.stringify(r) }; });
await step('live server reads posted JSON', async () => { const r = await js(`const r=await fetch('/api/vedic-chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({})}); return {s:r.status,t:(await r.text()).slice(0,160)}`); return { pass: r.s === 400 && r.t.startsWith('{'), info: JSON.stringify(r) }; });
await step('login service reachable', async () => { const r = await js(`const r=await fetch('https://jwrpqiypvystivtqyhro.supabase.co/auth/v1/health'); return r.status`); return { pass: r > 0, info: r }; });
const pdfState = `return (async()=>{for(let i=0;i<70;i++){const b=document.getElementById('app-pdf-bar');if(b&&b.dataset.state!=='busy')return b.dataset.state+' | '+b.innerText.replace(/\\s+/g,' ');await new Promise(r=>setTimeout(r,1000))}return 'no answer'})()`;
await step('print saves a PDF in Downloads', async () => { await go('/privacy'); await js('window.print()'); const s = await js(pdfState); shot('90-pdf'); const ls = adb('shell', 'ls', '-l', '/sdcard/Download'); ok('PDF file', /\d{4,}.*\.pdf/.test(ls), ls); return /^saved/.test(s) && !/printspooler/i.test(adb('shell', 'dumpsys', 'activity', 'activities')); });
// A real Kundli PDF, and a tiny picture of each page in the run's notes (artifacts are not readable everywhere).
await step('Kundli PDF', async () => {
  await js(`document.getElementById('app-pdf-bar')?.remove(); return 1`);
  await go('/kundali/?dob=1990-05-15&time=10:30&place=Delhi&lat=28.61&lon=77.21&tz=5.5');
  const s = await js(`for(let i=0;i<40&&!document.querySelector('[data-testid=kundali-download-pdf]');i++)await new Promise(r=>setTimeout(r,1000)); await new Promise(r=>setTimeout(r,3000)); document.querySelector('[data-testid=kundali-download-pdf]').click(); await new Promise(r=>setTimeout(r,1500)); ${pdfState}`);
  shot('91-kundli-pdf');
  const name = adb('shell', 'ls -t /sdcard/Download | head -1').trim(); adb('pull', `/sdcard/Download/${name}`, `${OUT}/kundli.pdf`);
  try {
    execFileSync('bash', ['-c', `command -v pdftoppm >/dev/null || sudo apt-get install -y -qq poppler-utils >/dev/null; cd ${OUT} && pdftoppm -r 52 -gray -jpeg -jpegopt quality=22 kundli.pdf kp`]);
    let left = 9; for (const f of readdirSync(OUT).filter(x => /^kp.*jpg$/.test(x)).slice(0, 3)) { const b = readFileSync(`${OUT}/${f}`).toString('base64'); for (let k = 0; k * 3900 < b.length && left-- > 0; k++) console.log(`::notice title=IMG ${f} ${String(k).padStart(2, '0')}::${b.slice(k * 3900, (k + 1) * 3900)}`); }
  } catch (e) { console.log('preview failed', e.message); }
  return { pass: /^saved/.test(s), info: `${s} ${name}` };
});
await step('share opens Android share sheet', async () => { await js(`navigator.share({title:'t',text:'hello',url:location.href}).catch(()=>{}); return 1`); await sleep(4000); shot('91-share'); const f = adb('shell', 'dumpsys', 'activity', 'activities'); adb('shell', 'input', 'keyevent', '4'); await sleep(2500); return /chooser|resolver/i.test(f); });
await step('file download opens save/share', async () => { await js(`const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['x'],{type:'text/plain'}));a.download='a b.txt';a.click();URL.revokeObjectURL(a.href); return 1`); await sleep(4000); const f = adb('shell', 'dumpsys', 'activity', 'activities'); adb('shell', 'input', 'keyevent', '4'); await sleep(2500); return /chooser|resolver/i.test(f); });
await step('Back button goes back', async () => { adb('shell', 'am', 'start', '-n', `${PKG}/.MainActivity`); await sleep(1500); await go('/kundali'); await go('/panchang'); adb('shell', 'input', 'keyevent', '4'); await sleep(2500); const p = await js('return location.pathname'); return { pass: p.startsWith('/kundali'), info: p }; });
// Real AI astrologer conversation through the screen, as a user would (commit message with [chat]).
// Dummy birth chart; uses the three free questions of a signed-out visitor, then checks the limit.
if (process.env.CHAT === '1') {
  const P = { dob: '1990-05-15', time: '10:30', name: 'Test User', city: { name: 'Delhi, India', lat: 28.6139, lon: 77.209, tz: 5.5, timezone: 'Asia/Kolkata' } };
  const count = () => js(`return document.querySelectorAll('[data-testid=astrologer-msg-bot]').length`);
  const ask = async q => {
    const before = await count(), t0 = Date.now();
    await js(`document.querySelector('[data-testid=astrologer-input]').focus(); return 1`);
    await send('Input.insertText', { text: q }); await sleep(400);
    await js(`document.querySelector('[data-testid=astrologer-send]').click(); return 1`);
    for (let i = 0; i < 90; i++) { await sleep(1000); if (!(await js(`return !!document.querySelector('[data-testid=astrologer-loading]')`)) && (await count()) > before) break; }
    const text = await js(`const b=[...document.querySelectorAll('[data-testid=astrologer-msg-bot]')]; return b.length>${before} ? b.at(-1).innerText : ''`);
    return { text, secs: Math.round((Date.now() - t0) / 1000) };
  };
  await js(`localStorage.setItem('bornclock-birth-profile', ${JSON.stringify(JSON.stringify(P))}); localStorage.setItem('bc_lang','en'); setTimeout(()=>location.assign('/astrologer'),50); return 1`);
  await sleep(10000);
  // Record what the live server really answered, so a failure can be explained.
  await js(`window.__chat=[]; const f=window.fetch; window.fetch=async(i,o)=>{ const u=String(i?.url||i); if(!u.includes('/api/vedic-chat')) return f(i,o); const t=Date.now(); try{ const r=await f(i,o); const b=await r.clone().text(); window.__chat.push(r.status+' '+(Date.now()-t)+'ms cf-ray='+r.headers.get('cf-ray')+' '+(r.ok&&!/degraded/.test(b)?'ok':b.replace(/<[^>]+>/g,' ').replace(/\\s+/g,' ').slice(0,260))); return r; }catch(e){ window.__chat.push('threw '+e.message); throw e; } }; return 1`);
  const QS = ['Which career suits me, job or my own business? Please give reasons from my chart.', 'And which of the next few years looks strongest for that?', 'मेरी शादी के बारे में मेरी कुंडली क्या कहती है?'];
  for (const [i, q] of QS.entries()) await step(`astrologer question ${i + 1}`, async () => {
    const a = await ask(q); shot(`8${i}-astrologer`);
    console.log(`::notice title=Astrologer Q${i + 1} (${a.secs}s)::Q: ${q}%0AA: ${a.text.replace(/%/g, '%25').replace(/\r?\n/g, '%0A').slice(0, 3500)}`);
    return { pass: a.text.length > 150 && !/unavailable right now/i.test(a.text), info: `${a.text.length} chars in ${a.secs}s` };
  });
  await step('astrologer daily limit message', async () => {
    const a = await ask('What is my lucky colour?').catch(() => ({ text: '' }));
    const t = await js(`return [document.querySelector('[data-testid=astrologer-ratelimit]')?.innerText, document.querySelector('[data-testid=astrologer-remaining]')?.innerText].filter(Boolean).join(' / ')`);
    shot('84-astrologer-limit');
    console.log(`::notice title=Astrologer after 3 questions::${(t + ' | ' + a.text).replace(/[\r\n%]+/g, ' ').slice(0, 900)}`);
    console.log(`::notice title=Astrologer server answers::${(await js('return window.__chat.join(" ## ")')).replace(/[\r\n%]+/g, ' ').slice(0, 3000)}`);
    return { pass: /limit|free questions|tomorrow|0/i.test(t + a.text), info: t };
  });
}
adb('shell', 'svc', 'wifi', 'disable'); adb('shell', 'svc', 'data', 'disable'); await sleep(3000);
await step('offline: Panchang', async () => { await go('/panchang/mumbai'); await sleep(3000); shot('95-offline-panchang'); const l = await js('return document.body.innerText'); return { pass: /tithi/i.test(l) && l.length > 1000, info: l.length }; });
await step('offline: Kundli calculation', async () => { const r = await js(`const r=await fetch('/api/kundali?${K}'); return {s:r.status,on:r.headers.get('X-Computed-On'),t:(await r.text()).slice(0,140)}`); return { pass: r.on === 'device' && r.s === 200, info: JSON.stringify(r) }; });
adb('shell', 'svc', 'wifi', 'enable'); adb('shell', 'svc', 'data', 'enable');
ok('no page crashes', errors.length === 0, [...new Set(errors)].join(' | '));
writeFileSync(`${OUT}/results.json`, JSON.stringify({ results, errors: [...new Set(errors)] }, null, 1));
writeFileSync(`${OUT}/logcat.txt`, adb('logcat', '-d', '-t', '1500'));
// One-line summaries readable from the run page and the GitHub API.
const line = results.filter(r => !r.pass).map(r => `${r.name} :: ${r.info}`).join(' ## ') || 'all passed';
console.log(`::notice title=Emulator check::${results.filter(r => r.pass).length}/${results.length} passed. FAILED: ${line.replace(/[\r\n%]+/g, ' ').slice(0, 3500)}`);
ws.close(); process.exit(results.every(r => r.pass) ? 0 : 1);
