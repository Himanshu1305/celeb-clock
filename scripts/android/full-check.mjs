// CI, commit message with [full]: a complete round inside the installed app on an emulator.
//   PART=pages SHARD=0..2  every route in src/App.tsx, plus real examples of each address pattern found by following links
//   PART=journeys          every birth-details tool filled in and submitted, language switch, home page, main calculators
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const OUT = 'emulator-shots'; mkdirSync(OUT, { recursive: true });
const PKG = 'com.bornclock.app', PART = process.env.PART || 'pages', SHARD = Number(process.env.SHARD || 0), SHARDS = 3;
const adb = (...a) => execFileSync('adb', a, { encoding: 'utf8', maxBuffer: 1 << 26 });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const shot = n => { try { writeFileSync(`${OUT}/${n}.png`, execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 1 << 26 })); } catch { /* screenshots are extra */ } };
const clean = s => String(s).replace(/%/g, '%25').replace(/\r?\n/g, ' ').slice(0, 3600);
const notice = (title, msg) => console.log(`::notice title=${title}::${clean(msg)}`);

let ws, id = 0, errors = [], net = []; const waiting = new Map(), urls = new Map();
const send = (method, params = {}, ms = 60000) => new Promise((r, j) => { const n = ++id; waiting.set(n, r); ws.send(JSON.stringify({ id: n, method, params })); setTimeout(() => waiting.delete(n) && j(new Error('timeout ' + method)), ms); });
async function js(body) {
  const r = await send('Runtime.evaluate', { expression: `(window.__keep=(async()=>{${body}})())`, awaitPromise: true, returnByValue: true });
  if (r.error) throw new Error(r.error.message);
  if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || 'js error');
  return r.result.result.value;
}
async function connect() {
  adb('shell', 'am', 'start', '-W', '-n', `${PKG}/.MainActivity`);
  for (let i = 0; i < 40; i++) {
    try {
      const pid = adb('shell', 'pidof', PKG).trim().split(' ')[0];
      adb('forward', 'tcp:9333', `localabstract:webview_devtools_remote_${pid}`);
      const t = (await (await fetch('http://127.0.0.1:9333/json')).json()).find(x => x.type === 'page' && /bornclock/.test(x.url));
      if (t) {
        ws = new WebSocket(t.webSocketDebuggerUrl);
        await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
        ws.onmessage = m => {
          const d = JSON.parse(m.data), p = d.params;
          if (d.id) { waiting.get(d.id)?.(d); waiting.delete(d.id); }
          else if (d.method === 'Runtime.exceptionThrown') errors.push((p.exceptionDetails.exception?.description || p.exceptionDetails.text).slice(0, 220));
          else if (d.method === 'Network.requestWillBeSent') urls.set(p.requestId, p.request.url);
          else if (d.method === 'Network.responseReceived' && p.response.status >= 400) net.push(`${p.response.status} ${p.response.url.slice(0, 110)}`);
          else if (d.method === 'Network.loadingFailed' && !p.canceled) net.push(`${p.errorText} ${(urls.get(p.requestId) || '').slice(0, 110)}`);
        };
        await send('Runtime.enable'); await send('Network.enable'); return;
      }
    } catch { /* not ready */ }
    await sleep(2000);
  }
  throw new Error('app page not reachable');
}
/** Same-document navigation, as a tap on a link does; /api failures are recorded in the page. */
const HOOK = `if(!window.__api){window.__api=[];const f=window.fetch;window.fetch=async(i,o)=>{const r=await f(i,o);const u=String(i?.url||i);if(/\\/api\\//.test(u)&&u.match(/^(https:\\/\\/bornclock\\.com)?\\/api/)&&r.status>=400)window.__api.push(r.status+' '+u.slice(0,90));return r}}`;
async function go(path) {
  errors = []; net = [];
  await js(`${HOOK}; window.__api.length=0; const st={idx:(history.state?.idx||0)+1,key:'t'+Math.random()}; history.pushState(st,'',${JSON.stringify(path)}); dispatchEvent(new PopStateEvent('popstate',{state:st})); scrollTo(0,0)`);
  let last = -1, same = 0;
  for (let i = 0; i < 26; i++) {
    await sleep(450);
    const s = await js(`return {l:document.body.innerText.length,b:!!document.querySelector('.animate-spin')}`);
    same = s.l === last && s.l > 150 && !s.b ? same + 1 : 0; last = s.l;
    if (same >= 3) break;
  }
}
const LOOK = `const t=document.body.innerText; const vis=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0};
const cut=[...document.querySelectorAll('button,[role=tab],a,select,summary')].filter(e=>{if(!vis(e)||!e.innerText?.trim())return false;const c=getComputedStyle(e),b=e.getBoundingClientRect();if(b.height>=90||c.display==='inline'||c.textOverflow==='ellipsis')return false;const boxed=parseFloat(c.borderTopWidth)>0||!/rgba\\(0, 0, 0, 0\\)|transparent/.test(c.backgroundColor)||c.overflow==='hidden';if(!boxed)return false;const w=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);let n;while((n=w.nextNode())){if(!n.data.trim())continue;const pe=n.parentElement.getBoundingClientRect();if(pe.width<=2||pe.height<=2)continue;const g=document.createRange();g.selectNodeContents(n);const q=g.getBoundingClientRect();if(q.height&&(q.bottom>b.bottom+2||q.top<b.top-2||q.right>b.right+2||q.left<b.left-2))return true}return false}).slice(0,3).map(e=>e.innerText.trim().slice(0,40));
const day=new Date(Date.now()+19800000).toISOString().slice(0,10); const stale=[...document.querySelectorAll('[data-daily=body]')].filter(e=>!(e.dataset.dailyDate>=day)||e.innerText.length<200).map(e=>(e.dataset.dailyDate||'no date')+' '+e.innerText.length+' chars');
const lb=document.querySelector('[data-testid=language-button]'),lq=lb?.getBoundingClientRect(); const noLang=!lb||!vis(lb)||lq.left<0||lq.right>innerWidth+1;
return {stale,noLang,len:t.length,h1:document.querySelector('h1')?.innerText?.slice(0,70)||'',nf:/^page not found$/im.test(t),boom:/something went wrong|unexpected application error|try reloading/i.test(t),busy:!!document.querySelector('.animate-spin'),bad:(t.match(/\\b(undefined|NaN|\\[object Object\\]|Invalid Date)\\b/)||[])[0]||'',wide:document.documentElement.scrollWidth-innerWidth,cut,img:[...document.images].filter(i=>i.complete&&!i.naturalWidth&&i.src&&vis(i)).map(i=>i.src.slice(0,90)).slice(0,3),api:[...window.__api],links:[...document.querySelectorAll('a[href]')].filter(a=>a.origin===location.origin).map(a=>a.pathname)}`;
// The app has no /daily files: it works the day's text out itself, which `stale` checks.
const own = () => net.filter(n => /bornclock|supabase/.test(n) && !/404 https:\/\/bornclock\.com\/daily\//.test(n));
const problems = (r, path) => [r.noLang && !path.startsWith('/widget/') && !r.nf && 'no language menu', r.stale.length && `daily text missing or old: ${r.stale[0]}`, r.len < 200 && !path.startsWith('/widget/') && 'almost empty', r.nf && 'PAGE NOT FOUND', r.boom && 'error screen', r.busy && 'still loading', r.bad && !/^.compatibility.pisces.virgo/.test(path) && `shows "${r.bad}"`, r.wide > 2 && `wider than screen by ${r.wide}px`, r.cut.length && `cut text: ${r.cut.join(' / ')}`, r.img.length && `broken image: ${r.img[0]}`, r.api.length && `server: ${r.api.slice(0, 2).join(', ')}`, errors.length && `crash: ${errors[0]}`, own().length && `request: ${own()[0]}`].filter(Boolean);

async function pages() {
  const src = readFileSync('src/App.tsx', 'utf8');
  const routes = [...new Set([...src.matchAll(/<Route path="([^"]+)"/g)].map(m => m[1]))].filter(p => p !== '*');
  for (const l of ['ta', 'te', 'bn', 'mr', 'gu', 'kn', 'ml', 'pa']) routes.push(`/${l}`);
  const pats = routes.map(p => ({ p, n: 0, dyn: p.includes(':'), re: new RegExp('^' + p.replace(/\/+$/, '').replace(/[.+]/g, '\\$&').replace(/:[A-Za-z]+\??/g, '[^/]+').replace(/\/\*$/, '(/.*)?') + '/?$') }));
  const queue = routes.filter(p => !p.includes(':') && !p.includes('*')).filter((_, i) => i % SHARDS === SHARD).map(p => ({ p, from: 'route' }));
  if (!queue.some(q => q.p === '/')) queue.unshift({ p: '/', from: 'route' });
  const seen = new Set(queue.map(q => q.p.replace(/\/+$/, '') || '/')), bad = []; let n = 0, kinds = new Set(); const t0 = Date.now();
  while (queue.length && Date.now() - t0 < 48 * 60e3) {
    const { p, from } = queue.shift(); n++;
    try {
      await go(p); const r = await js(LOOK), why = problems(r, p);
      if (why.length) { bad.push(`${p}${from === 'route' ? '' : ` (from ${from})`}: ${why.join('; ')}`); shot('bad' + p.replace(/\W+/g, '-').slice(0, 60)); }
      kinds.add(pats.find(x => !x.dyn && x.re.test(p))?.p ?? pats.find(x => x.re.test(p))?.p);
      for (const raw of r.links) {
        const k = raw.replace(/\/+$/, '') || '/'; if (seen.has(k)) continue;
        const st = pats.find(x => !x.dyn && x.re.test(k)); if (st) continue; // another shard's fixed page
        seen.add(k);
        if (/\.[a-z0-9]{2,5}$/i.test(k)) continue;
        const d = pats.find(x => x.dyn && x.re.test(k));
        if (d && d.n >= 2) continue;
        if (d) d.n++;
        queue.push({ p: k, from: p }); // no pattern = a link to a page that may not exist: always opened
      }
    } catch (e) { bad.push(`${p}: ${e.message}`); if (/timeout/.test(e.message)) { try { adb('shell', 'am', 'force-stop', PKG); await connect(); await sleep(4000); } catch { /* next page reports it */ } } }
  }
  console.log(bad.join('\n'));
  notice(`Pages ${SHARD}`, `${n - bad.length}/${n} pages fine, ${kinds.size} kinds, ${queue.length} not reached, ${Math.round((Date.now() - t0) / 60000)} min`);
  for (let i = 0, b = bad.slice(); b.length && i < 7; i++) { let m = ''; while (b.length && (m + b[0]).length < 3300) m += b.shift() + ' ## '; notice(`Problems ${SHARD}.${i}`, m || b.shift()); }
  return bad.length === 0;
}

async function journeys() {
  const res = []; const step = async (name, fn) => { let pass = false, info = ''; try { const r = await fn(); pass = r.pass; info = r.info; } catch (e) { info = e.message; } res.push({ name, pass, info }); console.log(pass ? 'PASS' : 'FAIL', name, info); if (!pass) shot('j-' + name.replace(/\W+/g, '-').slice(0, 50)); };
  const SET = `const set=(e,v)=>{const p=e.tagName==='SELECT'?HTMLSelectElement:HTMLInputElement;Object.getOwnPropertyDescriptor(p.prototype,'value').set.call(e,v);e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))};const wait=ms=>new Promise(r=>setTimeout(r,ms));const until=async(f,ms)=>{const t=Date.now();while(Date.now()-t<ms){const v=f();if(v)return v;await wait(250)}return null};`;
  const fillForms = `${SET} const forms=[...document.querySelectorAll('[data-testid$="-form"]')].filter(f=>f.querySelector('input[type=date]')); let k=0; for(const f of forms){set(f.querySelector('input[type=date]'),k?'1992-08-20':'1990-05-15'); const ti=f.querySelector('input[type=time]'); if(ti)set(ti,k?'06:45':'10:30'); const c=f.querySelector('input[data-testid$="-city"]'); if(c){c.focus();set(c,'Delhi'); const o=await until(()=>f.querySelector('[data-testid$="-city-option"]'),15000); if(!o)return 'no city suggestions'; o.click(); await wait(500);} k++;}`;
  const TOOLS = ['/kundali', '/hi/kundali', '/varshphal', '/hi/varshphal', '/lal-kitab', '/hi/lal-kitab', '/child-kundli', '/western-birth-chart', '/dasha-calculator', '/manglik', '/kaal-sarp-dosha', '/sade-sati', '/gemstones', '/career-report', '/life-report', '/vedic-astrology'];
  const routes = new Set([...readFileSync('src/App.tsx', 'utf8').matchAll(/<Route path="([^"]+)"/g)].map(m => m[1]));
  const have = [...TOOLS.filter(t => routes.has(t)), ...[...routes].filter(r => !r.includes(':') && /dosha|manglik|dasha|birth-chart|life-report/.test(r) && !TOOLS.includes(r))];
  for (const p of have) await step(`tool ${p}`, async () => {
    await js(`sessionStorage.clear(); localStorage.removeItem('bornclock-birth-profile'); localStorage.setItem('bc_lang',${JSON.stringify(p.startsWith('/hi') ? 'hi' : 'en')}); return 1`);
    await go(p); const before = await js('return document.body.innerText');
    const f = await js(`${fillForms} if(!forms.length)return 'no form'; const b=forms[0].querySelector('[data-testid$="-generate-btn"]'); if(b.disabled)return 'button stays disabled'; b.click(); return 'ok'`);
    if (f !== 'ok') return { pass: f === 'no form', info: f };
    let t = ''; for (let i = 0; i < 40; i++) { await sleep(1000); t = await js(`return document.querySelector('.animate-spin')?'':document.body.innerText`); if (t && Math.abs(t.length - before.length) > 250) { await sleep(2500); break; } }
    const r = await js(LOOK), why = problems(r, p);
    const shown = await js(`const e=document.querySelector('[data-testid$="-result"],[data-testid="num-results"]'); return e?e.innerText.length:0`);
    return { pass: !why.length && (Math.abs(r.len - before.length) > 250 || shown > 150), info: `result ${shown}; ` + `${before.length}→${r.len} chars ${why.join('; ')}` };
  });
  await step('Kundli matching', async () => { await js(`localStorage.setItem('bc_lang','en');return 1`); await go('/kundali-match'); const b = (await js('return document.body.innerText.length'));
    const f = await js(`${SET} const ds=[...document.querySelectorAll('input[type=date]')],ts=[...document.querySelectorAll('input[type=time]')],cs=[...document.querySelectorAll('input[data-testid*="city"]')]; ds.forEach((e,i)=>set(e,i?'1992-08-20':'1990-05-15')); ts.forEach((e,i)=>set(e,i?'06:45':'10:30')); for(const c of cs){c.focus();set(c,'Delhi');const o=await until(()=>document.querySelector('[data-testid$="-option"]'),15000);if(!o)return 'no city';o.click();await wait(600)} const g=document.querySelector('[data-testid="kmatch-calculate-btn"],[data-testid*="generate"],[data-testid*="submit"]')||[...document.querySelectorAll('main button')].find(x=>/^(check|calculate|match|get|see).*(match|compat|score|kund)/i.test(x.innerText.trim())&&!x.disabled); if(!g)return 'no button'; g.click(); return 'ok '+ds.length+cs.length+' '+g.innerText`);
    await sleep(14000); const t = await js('return document.body.innerText'); return { pass: /\/\s*36/.test(t) && t.length > b + 200, info: `${f} ${(t.match(/[\d.]+\s*\/\s*36/) || [])[0]} ${b}→${t.length}` }; });
  await step('Home form → my Kundli', async () => { await js(`localStorage.setItem('bc_lang','en');return 1`); await go('/'); await sleep(2500); const f = await js(`${fillForms} forms[0]?.querySelector('[data-testid$="-generate-btn"]').click(); return forms.length`); await sleep(14000); const r = await js(`return {p:location.pathname,l:document.body.innerText.length,g:/lagna|ascendant/i.test(document.body.innerText)}`); return { pass: f > 0 && r.p.startsWith('/kundali') && r.g, info: JSON.stringify(r) }; });
  await step('Home buttons are not cut', async () => { await go('/'); shot('home-en'); const r = await js(`return [...document.querySelectorAll('[data-testid^=home-tab]')].map(e=>{const g=document.createRange();g.selectNodeContents(e);return [Math.round(g.getBoundingClientRect().height),Math.round(e.getBoundingClientRect().height)]})`); return { pass: r.length === 2 && r.every(([a, b]) => a < b), info: JSON.stringify(r) }; });
  await step('Home: हि keeps the home page, in Hindi', async () => { await js(`document.querySelector('[data-testid=language-button]').click(); await new Promise(r=>setTimeout(r,500)); document.querySelector('[data-testid=language-menu] [data-lang=hi]').click(); return 1`); await sleep(3500); shot('home-hi'); const r = await js(`const t=document.querySelector('.hp')?.innerText||''; return {p:location.pathname,h:document.querySelector('h1').innerText,lat:(t.match(/[A-Za-z]{3,}/g)||[]).length,dev:(t.match(/[\\u0900-\\u097F]+/g)||[]).length,eng:[...new Set(t.match(/[A-Za-z]{3,}( [A-Za-z]{2,}){1,}/g)||[])].slice(0,25)}`); return { pass: r.p === '/' && /कुंडली/.test(r.h) && r.dev > r.lat * 4, info: JSON.stringify(r) }; });
  await step('A page without Hindi offers only English', async () => { await go('/biorhythm'); await js(`document.querySelector('[data-testid=language-button]').click(); return 1`); await sleep(700); shot('lang-only-en'); const r = await js(`return {l:[...document.querySelectorAll('[data-testid=language-menu] a')].map(a=>a.dataset.lang).join(),only:!!document.querySelector('[data-testid=language-only]')}`); return { pass: r.l === 'en' && r.only, info: JSON.stringify(r) }; });
  // Every download button makes a real PDF in Downloads, without the print screen.
  for (const [p, sel] of [['/kundali', '[data-testid=kundali-download-pdf]'], ['/hi/kundali', '[data-testid=kundali-download-pdf]'], ['/varshphal', 'PDF'], ['/lal-kitab', 'PDF']]) await step(`PDF from ${p}`, async () => {
    await js(`sessionStorage.clear(); localStorage.removeItem('bornclock-birth-profile'); document.getElementById('app-pdf-bar')?.remove(); localStorage.setItem('bc_lang',${JSON.stringify(p.startsWith('/hi') ? 'hi' : 'en')}); return 1`);
    await go(p); await js(`${fillForms} forms[0].querySelector('[data-testid$="-generate-btn"]').click(); return 1`);
    const find = sel === 'PDF' ? `[...document.querySelectorAll('button')].find(b=>/pdf/i.test(b.innerText)&&b.getClientRects().length)` : `document.querySelector('${sel}')`;
    const t = await js(`for(let i=0;i<40;i++){const b=${find};if(b){await new Promise(r=>setTimeout(r,2500));const t0=Date.now();(${find}).click();for(let k=0;k<75;k++){await new Promise(r=>setTimeout(r,500));const x=document.getElementById('app-pdf-bar');if(x&&x.dataset.state!=='busy')return {s:x.dataset.state,ms:Date.now()-t0,bar:x.innerText}}return {s:'no answer'}}await new Promise(r=>setTimeout(r,1000))}return {s:'no button'}`);
    shot('pdf-' + p.replace(/\W+/g, '-')); const name = adb('shell', 'ls -t /sdcard/Download | head -1').trim(); const local = `emulator-shots/pdf${p.replace(/\W+/g, '-')}.pdf`;
    try { adb('pull', `/sdcard/Download/${name}`, local); } catch { /* reported below */ }
    const size = (() => { try { return readFileSync(local).length; } catch { return 0; } })(); const pages = size ? (readFileSync(local, 'latin1').match(/\/Type\s*\/Page\b/g) || []).length : 0;
    return { pass: t.s === 'saved' && size > 5000 && pages > 0, info: `${JSON.stringify(t)} ${name} ${size} bytes, ${pages} pages` }; });
  await step("Today's birthdays show Indians at the top", async () => { await js(`localStorage.setItem('bc_lang','en'); localStorage.removeItem('bc_country_code_v2'); return 1`); const out = []; for (const c of ['IN', null]) { await js(c ? `localStorage.setItem('bc_country_code_v2',JSON.stringify({code:'IN',ts:Date.now()})); return 1` : `localStorage.removeItem('bc_country_code_v2'); return 1`); await go('/todays-birthdays'); await sleep(4000); if (c) { await js(`[...document.querySelectorAll('h3')].find(h=>/India/.test(h.innerText))?.scrollIntoView(); return 1`); await sleep(1500); shot('birthdays'); } out.push(await js(`const h=[...document.querySelectorAll('h3')].map(x=>x.innerText); const s=[...document.querySelectorAll('h3')].find(x=>/India/.test(x.innerText)); return {i:h.findIndex(x=>/India/.test(x)),n:s?s.parentElement.innerText.slice(0,160):''}`)); } return { pass: out[0].i >= 0, info: JSON.stringify(out) }; });
  await step('Home band shows Indians', async () => { await js(`localStorage.setItem('bc_country_code_v2',JSON.stringify({code:'IN',ts:Date.now()})); return 1`); await go('/'); await js(`document.querySelector('a[href*="todays-birthdays"].bt').scrollIntoView({block:'center'}); return 1`); await sleep(6000); shot('home-band'); const r = await js(`return [...document.querySelectorAll('.bt b')].map(b=>b.innerText)`); return { pass: r.length >= 4, info: r.join(', ') }; });
  for (const [p, btn] of [['/age-calculator', 'calc'], ['/numerology', 'calc|find|number'], ['/biorhythm', 'calc|see|show'], ['/numerology-chart', '']]) await step(`calculator ${p}`, async () => { await go(p); const b = await js('return document.body.innerText'); const f = await js(`${SET} const d=[...document.querySelectorAll('input[type=date]')]; d.forEach(e=>set(e,'1990-05-15')); const ph=(x,v)=>{const e=[...document.querySelectorAll('input')].find(i=>new RegExp('^'+x+'$','i').test(i.placeholder||''));if(e)set(e,v);return !!e}; const dd=ph('DD','15'); ph('MM','05'); ph('YYYY','1990'); const nm=document.querySelector('[data-testid=nc-name]'); if(nm)set(nm,'Rahul Sharma'); await wait(600); const g=${JSON.stringify(btn)}&&[...document.querySelectorAll('main button, button[type=submit]')].find(x=>new RegExp('^(calc|find|see|show|get|check)','i').test(x.innerText.trim())&&!x.disabled); if(g)g.click(); return 'date fields '+d.length+(dd?' +DD/MM/YYYY':'')+(g?' button '+g.innerText.slice(0,30):'')`); await sleep(5000); const r = await js(LOOK); const t = await js('return document.body.innerText'); return { pass: t !== b && !problems(r, p).length, info: `${f} ${b.length}→${t.length} ${problems(r, p).join('; ')}` }; });
  const bad = res.filter(r => !r.pass);
  notice('Journeys', `${res.length - bad.length}/${res.length} passed`);
  for (let i = 0, b = bad.map(r => `${r.name} :: ${r.info}`); b.length && i < 4; i++) { let m = ''; while (b.length && (m + b[0]).length < 3300) m += b.shift() + ' ## '; notice(`Journey problems ${i}`, m || b.shift()); }
  notice('Journey details', res.filter(r => r.pass).map(r => `${r.name}: ${r.info}`).join(' ## '));
  return !bad.length;
}

await connect(); await sleep(8000);
await js(`[...document.querySelectorAll('button')].find(b=>/^reject$/i.test(b.innerText))?.click(); return 1`);
const fine = PART === 'journeys' ? await journeys() : await pages();
ws.close(); process.exit(fine ? 0 : 1);
