// Serial Experiments Lain themed GitHub profile README generator.
// Usage:
//   node gen.mjs                       -> demo data (placeholder numbers!)
//   GITHUB_TOKEN=ghp_xxx node gen.mjs  -> live data from your GitHub account
// Output: ./README.md and ./assets/lain-{hero,signal,end}.svg
// Original artwork (no assets from the series). Fan tribute.

import { mkdirSync, writeFileSync } from 'node:fs';

// ---------- 1. EDIT ME ----------
const cfg = {
  login: '403ArkhamS3c',
  name: '403ArkhamS3c',
  headline: 'Cybersecurity enthusiast · CTF player',
  sub: 'Informatics student @ University of Muhammadiyah Surakarta',
  intro:
    'I poke at the boundary between systems that are supposed to be closed and the people who connect to them: web and API security, CTFs, and a Linux desktop that is mostly dotfiles held together by stubbornness.',
  now: 'Comparing BOLA mitigation on REST APIs: FastAPI middleware vs Kong API Gateway.',
  links: [
    ['GitHub', 'https://github.com/403ArkhamS3c'],
    ['LinkedIn', 'https://www.linkedin.com/in/satria-hidayat-84aa1341b/'],
  ],
  // Replace the URLs with your real repos (or delete entries).
  nodes: [
    ['GrimOS', 'https://github.com/403ArkhamS3c/GrimOS', 'AI-enhanced, local-first Linux environment with its own language.', 'Concept'],
    ['SiInvKampus', 'https://github.com/403ArkhamS3c/SiInvKampus', 'Campus facility inventory web system.', 'Web'],
    ['BOOK-LOOP', 'https://github.com/403ArkhamS3c/BOOK-LOOP', 'Web platform for used book exchange.', 'Web'],
    ['bola-lab', 'https://github.com/403ArkhamS3c/bola-lab', 'BOLA mitigation experiments on REST APIs.', 'Security'],
  ],
};
// --------------------------------

const C = { bg: '#05070b', teal: '#5ef2d6', red: '#ff2a4d', text: '#e6ebf2', dim: '#7d8798', line: '#2a3140', violet: '#9b7bff', amber: '#ffb454' };
const FONT = "'Courier New', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fmt = (n) => Number(n || 0).toLocaleString('en-US');

// ---------- data ----------
function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function demoData() {
  const rnd = mulberry32(403);
  const end = new Date('2026-12-19T00:00:00Z');
  const days = [];
  for (let i = 364; i >= 0; i--) {
    const d = new Date(end.getTime() - i * 864e5);
    const wd = d.getUTCDay();
    let c = rnd() < 0.32 ? 0 : Math.floor(Math.pow(rnd(), 2) * 11);
    if (wd === 0 || wd === 6) c = Math.floor(c * 0.5);
    days.push({ date: d.toISOString().slice(0, 10), count: c, weekday: wd });
  }
  for (const [s, len] of [[60, 8], [170, 6], [290, 10]])
    for (let k = 0; k < len; k++) days[s + k].count = 8 + Math.floor(rnd() * 14);
  return {
    demo: true, days, stars: 0, followers: 0, years: 1,
    languages: [{ name: 'Python', share: 0.38 }, { name: 'TypeScript', share: 0.24 }, { name: 'C', share: 0.16 }, { name: 'Shell', share: 0.12 }, { name: 'Java', share: 0.1 }],
  };
}

async function liveData(login, token) {
  const query = `query($login:String!){user(login:$login){createdAt followers{totalCount}
    contributionsCollection{contributionCalendar{weeks{contributionDays{date contributionCount weekday}}}}
    repositories(ownerAffiliations:OWNER,isFork:false,first:100){nodes{stargazerCount languages(first:5,orderBy:{field:SIZE,direction:DESC}){edges{size node{name}}}}}}}`;
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: `bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': 'lain-readme' },
    body: JSON.stringify({ query, variables: { login } }),
  });
  const json = await res.json();
  const u = json?.data?.user;
  if (!u) throw new Error('GitHub API: ' + JSON.stringify(json.errors || json).slice(0, 300));
  const days = u.contributionsCollection.contributionCalendar.weeks
    .flatMap((w) => w.contributionDays)
    .map((d) => ({ date: d.date, count: d.contributionCount, weekday: d.weekday }))
    .slice(-365);
  const bytes = {};
  let stars = 0;
  for (const r of u.repositories.nodes) {
    stars += r.stargazerCount;
    for (const e of r.languages.edges) bytes[e.node.name] = (bytes[e.node.name] || 0) + e.size;
  }
  const tot = Object.values(bytes).reduce((a, b) => a + b, 0) || 1;
  const languages = Object.entries(bytes).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name, b]) => ({ name, share: b / tot }));
  const years = Math.max(1, Math.round((Date.now() - new Date(u.createdAt)) / (365.25 * 864e5)));
  return { demo: false, days, stars, followers: u.followers.totalCount, years, languages };
}

function stats(data) {
  const { days } = data;
  const total = days.reduce((a, d) => a + d.count, 0);
  const active = days.filter((d) => d.count > 0).length;
  let streak = 0, run = 0;
  for (const d of days) { run = d.count > 0 ? run + 1 : 0; streak = Math.max(streak, run); }
  const byWd = Array(7).fill(0);
  days.forEach((d) => (byWd[d.weekday] += d.count));
  const nz = days.map((d) => d.count).filter(Boolean).sort((a, b) => a - b);
  const thr = Math.max(3, nz[Math.floor(nz.length / 2)] || 3);
  const surges = [];
  let start = -1;
  days.forEach((d, i) => {
    if (d.count >= thr && start < 0) start = i;
    if ((d.count < thr || i === days.length - 1) && start >= 0) {
      const end = d.count >= thr ? i : i - 1;
      if (end - start + 1 >= 3) surges.push({ from: start, to: end, len: end - start + 1, sum: days.slice(start, end + 1).reduce((a, x) => a + x.count, 0) });
      start = -1;
    }
  });
  surges.sort((a, b) => b.sum - a.sum);
  const top = surges.slice(0, 3);
  const WD = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  const peak = byWd.indexOf(Math.max(...byWd));
  return { total, active, streak, byWd, WD, peak: WD[peak], surges: top };
}

// ---------- shared SVG bits ----------
const defs = (id) => `
<defs>
  <pattern id="sl${id}" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="1.4" fill="#000" opacity=".55"/></pattern>
  <radialGradient id="vg${id}" cx="50%" cy="50%" r="75%"><stop offset="55%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#000" stop-opacity=".85"/></radialGradient>
  <radialGradient id="gl${id}" cx="50%" cy="45%" r="60%"><stop offset="0%" stop-color="${C.teal}" stop-opacity=".10"/><stop offset="60%" stop-color="${C.red}" stop-opacity=".04"/><stop offset="100%" stop-color="#000" stop-opacity="0"/></radialGradient>
  <linearGradient id="rl${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".05"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
  <filter id="nz${id}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .5 0"/></filter>
  <filter id="gw${id}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
</defs>`;

const css = `
<style>
.m{font-family:${FONT}}
@keyframes jr{0%,88%,100%{transform:translate(-3px,0)}90%{transform:translate(-10px,2px)}93%{transform:translate(6px,-2px)}96%{transform:translate(-7px,1px)}}
@keyframes jc{0%,88%,100%{transform:translate(3px,0)}90%{transform:translate(9px,-2px)}93%{transform:translate(-6px,2px)}96%{transform:translate(7px,-1px)}}
@keyframes bl{50%{opacity:0}}
@keyframes den{0%{opacity:0}4%,9%{opacity:1}13%{opacity:0}18%{opacity:1}22%{opacity:0}28%,40%{opacity:1}100%{opacity:.3}}
@keyframes fin{from{opacity:0}to{opacity:1}}
@keyframes roll{from{transform:translateY(-120px)}to{transform:translateY(520px)}}
@keyframes sweep{from{transform:translateX(0)}to{transform:translateX(1080px)}}
@keyframes draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
@keyframes grow{from{transform:scaleY(0)}to{transform:scaleY(1)}}
@keyframes pulse{0%,100%{opacity:.55}50%{opacity:1}}
.r{animation:jr 3.4s steps(1) infinite}
.c{animation:jc 3.4s steps(1) infinite}
.bl{animation:bl 1s steps(1) infinite}
.den{animation:den 4.5s linear both}
.f1{animation:fin .6s ease 1.4s both}
.f2{animation:fin .6s ease 2.2s both}
.f3{animation:fin .8s ease 3s both}
.roll{animation:roll 7s linear infinite}
.sweep{animation:sweep 6s linear infinite}
.draw{stroke-dasharray:1;animation:draw 3.2s ease-out both}
.bar{transform-box:fill-box;transform-origin:bottom;animation:grow .9s ease-out both}
.pl{animation:pulse 2.4s ease-in-out infinite}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>`;

const overlay = (id, w, h) => `
<rect width="${w}" height="${h}" fill="url(#gl${id})"/>
<rect class="roll" width="${w}" height="120" fill="url(#rl${id})"/>
<rect width="${w}" height="${h}" fill="url(#sl${id})" opacity=".35"/>
<rect width="${w}" height="${h}" filter="url(#nz${id})" opacity=".07"/>
<rect width="${w}" height="${h}" fill="url(#vg${id})"/>`;

const brackets = (w, h, m = 18, l = 26) =>
  `<g stroke="${C.dim}" stroke-width="1.5" fill="none" opacity=".7">
<path d="M${m} ${m + l}V${m}H${m + l}"/><path d="M${w - m - l} ${m}H${w - m}V${m + l}"/>
<path d="M${m} ${h - m - l}V${h - m}H${m + l}"/><path d="M${w - m - l} ${h - m}H${w - m}V${h - m - l}"/></g>`;

const svgOpen = (w, h, title, desc) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-labelledby="t d"><title id="t">${esc(title)}</title><desc id="d">${esc(desc)}</desc>`;

// ---------- hero ----------
function hero() {
  const W = 1200, H = 440, id = 'h';
  const name = esc(cfg.name);
  const nameText = (cls, fill, op) =>
    `<text class="m ${cls}" x="600" y="255" text-anchor="middle" font-size="84" font-weight="700" textLength="680" lengthAdjust="spacingAndGlyphs" fill="${fill}" opacity="${op}">${name}</text>`;
  return `${svgOpen(W, H, `${cfg.name}: ${cfg.headline}`, `Dark CRT title card in the style of Serial Experiments Lain. Power lines cross the frame while a red ERROR 403 message gives way to ACCESS GRANTED and the glitching name ${cfg.name}. Quote: No matter where you go, everyone's connected.`)}
${css}${defs(id)}
<rect width="${W}" height="${H}" fill="${C.bg}"/>
<g fill="none" stroke="${C.line}" opacity=".9">
  <g stroke-width="7"><path d="M150 120V${H}"/><path d="M1050 120V${H}"/></g>
  <g stroke-width="5"><path d="M105 150H195"/><path d="M118 185H182"/><path d="M1005 150H1095"/><path d="M1018 185H1082"/></g>
  <g stroke-width="1.3" stroke="#3b455a">
    <path d="M105 150Q600 300 1095 150"/><path d="M195 150Q600 250 1005 150"/><path d="M118 185Q600 330 1082 185"/><path d="M182 185Q600 275 1018 185"/>
    <path d="M0 168Q60 190 105 150"/><path d="M1200 168Q1140 190 1095 150"/><path d="M0 205Q70 215 118 185"/><path d="M1200 205Q1130 215 1082 185"/>
  </g>
  <g stroke-width="2" opacity=".6"><path d="M300 330V${H}"/><path d="M285 345H315"/><path d="M900 330V${H}"/><path d="M885 345H915"/></g>
</g>
<g fill="#3b4455"><circle cx="105" cy="150" r="4"/><circle cx="195" cy="150" r="4"/><circle cx="118" cy="185" r="3.5"/><circle cx="182" cy="185" r="3.5"/><circle cx="1005" cy="150" r="4"/><circle cx="1095" cy="150" r="4"/><circle cx="1018" cy="185" r="3.5"/><circle cx="1082" cy="185" r="3.5"/></g>
<circle class="pl" cx="150" cy="116" r="4" fill="${C.red}"/><circle class="pl" cx="1050" cy="116" r="4" fill="${C.red}"/>

<text class="m" x="44" y="52" font-size="14" fill="${C.dim}" letter-spacing="3">LAYER 01 : WEIRD</text>
<text class="m" x="${W - 44}" y="52" font-size="14" fill="${C.dim}" letter-spacing="3" text-anchor="end">PRESENT DAY. PRESENT TIME.</text>

<text class="m den" x="600" y="150" text-anchor="middle" font-size="22" font-weight="700" fill="${C.red}" letter-spacing="6" filter="url(#gw${id})">ERROR 403 · FORBIDDEN</text>
${nameText('r', C.red, 0.85)}
${nameText('c', C.teal, 0.85)}
${nameText('', C.text, 1)}
<text class="m f1" x="600" y="295" text-anchor="middle" font-size="20" fill="${C.teal}" letter-spacing="7">ACCESS GRANTED</text>
<text class="m f2" x="600" y="335" text-anchor="middle" font-size="22" fill="${C.text}">${esc(cfg.headline)}</text>
<text class="m f2" x="600" y="364" text-anchor="middle" font-size="16" fill="${C.dim}">${esc(cfg.sub)}</text>
<text class="m f3" x="600" y="410" text-anchor="middle" font-size="15" fill="${C.red}" opacity=".9" font-style="italic">No matter where you go, everyone's connected.</text>
<text class="m" x="44" y="${H - 32}" font-size="13" fill="${C.dim}">wired://${esc(cfg.login.toLowerCase())}<tspan class="bl" fill="${C.teal}"> █</tspan></text>
${brackets(W, H)}
${overlay(id, W, H)}
</svg>
`;
}

// ---------- signal ----------
function signal(data, s) {
  const W = 1200, H = 620, id = 's';
  const x0 = 60, x1 = 1140, mid = 200, amp = 78;
  const days = data.days, n = days.length;
  const max = Math.max(1, ...days.map((d) => d.count));
  const X = (i) => x0 + (i * (x1 - x0)) / (n - 1);
  const pts = days.map((d, i) => {
    const a = d.count === 0 ? 0 : 6 + Math.sqrt(d.count / max) * (amp - 6);
    return `${X(i).toFixed(1)} ${(mid + (i % 2 ? -a : a)).toFixed(1)}`;
  });
  const wave = 'M' + pts.join('L');
  const surges = s.surges.map((g, k) =>
    `<rect x="${(X(g.from) - 2).toFixed(1)}" y="96" width="${(X(g.to) - X(g.from) + 4).toFixed(1)}" height="208" fill="${C.red}" opacity=".16"/>
<text class="m" x="${(X(g.from) - 2).toFixed(1)}" y="90" font-size="12" fill="${C.red}">S-${k + 1}</text>`).join('\n');

  const cells = [
    [fmt(s.total), 'CONTRIBUTIONS / 365D'], [fmt(s.active), 'ACTIVE DAYS'], [`${s.streak}d`, 'LONGEST STREAK'],
    [fmt(data.stars), 'STARS'], [fmt(data.followers), 'FOLLOWERS'], [`${data.years}y`, 'ON GITHUB'],
  ];
  const cellSvg = cells.map(([v, l], i) => {
    const cx = 60 + (i % 3) * 215, cy = 340 + Math.floor(i / 3) * 90;
    return `<rect x="${cx}" y="${cy}" width="205" height="78" fill="none" stroke="${C.line}"/>
<path d="M${cx} ${cy}h12M${cx} ${cy}v12" stroke="${C.teal}" stroke-width="2"/>
<text class="m" x="${cx + 16}" y="${cy + 40}" font-size="30" font-weight="700" fill="${C.text}" filter="url(#gw${id})">${esc(v)}</text>
<text class="m" x="${cx + 16}" y="${cy + 62}" font-size="11" fill="${C.dim}" letter-spacing="2">${l}</text>`;
  }).join('\n');

  const wmax = Math.max(1, ...s.byWd);
  const order = [1, 2, 3, 4, 5, 6, 0];
  const bars = order.map((wd, i) => {
    const h = Math.max(3, (s.byWd[wd] / wmax) * 100);
    const bx = 755 + i * 55;
    const hot = s.WD[wd] === s.peak;
    return `<rect class="bar" style="animation-delay:${(i * 0.1).toFixed(1)}s" x="${bx}" y="${(468 - h).toFixed(1)}" width="38" height="${h.toFixed(1)}" fill="${hot ? C.red : C.teal}" opacity="${hot ? 1 : 0.7}"/>
<text class="m" x="${bx + 19}" y="486" font-size="11" fill="${C.dim}" text-anchor="middle">${s.WD[wd]}</text>`;
  }).join('\n');

  const pal = [C.teal, C.red, C.violet, C.amber, C.dim];
  let lx = 60;
  const total = data.languages.reduce((a, l) => a + l.share, 0) || 1;
  const segs = data.languages.map((l, i) => {
    const w = (l.share / total) * 1080;
    const r = `<rect x="${lx.toFixed(1)}" y="540" width="${Math.max(2, w - 3).toFixed(1)}" height="14" fill="${pal[i % 5]}" opacity=".9"/>`;
    lx += w;
    return r;
  }).join('\n');
  const legend = data.languages.map((l, i) =>
    `<rect x="${60 + i * 215}" y="578" width="10" height="10" fill="${pal[i % 5]}"/><text class="m" x="${78 + i * 215}" y="588" font-size="13" fill="${C.text}">${esc(l.name)} <tspan fill="${C.dim}">${Math.round(l.share * 100)}%</tspan></text>`).join('\n');

  return `${svgOpen(W, H, 'Wired signal', `Oscilloscope view of the last 365 days: ${fmt(s.total)} contributions on ${fmt(s.active)} active days, longest streak ${s.streak} days.`)}
${css}${defs(id)}
<rect width="${W}" height="${H}" fill="${C.bg}"/>
<text class="m" x="60" y="52" font-size="14" fill="${C.teal}" letter-spacing="3">LAYER 05 : DISTORTION</text>
<text class="m" x="${W - 60}" y="52" font-size="12" fill="${C.dim}" letter-spacing="2" text-anchor="end">WIRED SIGNAL · LAST 365 DAYS${data.demo ? ' · DEMO DATA' : ''}</text>
<g stroke="${C.line}" stroke-width="1"><path d="M${x0} 96H${x1}M${x0} 304H${x1}"/><path d="M${x0} ${mid}H${x1}" stroke-dasharray="3 6"/></g>
${surges}
<path class="draw" pathLength="1" d="${wave}" fill="none" stroke="${C.teal}" stroke-width="1.4" stroke-linejoin="round" filter="url(#gw${id})"/>
<rect class="sweep" x="${x0}" y="96" width="2" height="208" fill="${C.teal}" opacity=".5"/>
<text class="m" x="${x0}" y="324" font-size="11" fill="${C.dim}">${esc(days[0].date)}</text>
<text class="m" x="${x1}" y="324" font-size="11" fill="${C.dim}" text-anchor="end">${esc(days[n - 1].date)}</text>
${cellSvg}
<text class="m" x="755" y="352" font-size="11" fill="${C.dim}" letter-spacing="2">LOAD BY WEEKDAY · PEAK ${s.peak}</text>
${bars}
<text class="m" x="60" y="528" font-size="11" fill="${C.dim}" letter-spacing="2">PROTOCOLS · LANGUAGE SHARE BY BYTES</text>
${segs}
${legend}
${brackets(W, H)}
${overlay(id, W, H)}
</svg>
`;
}

// ---------- end ----------
function end() {
  const W = 1200, H = 240, id = 'e';
  return `${svgOpen(W, H, 'See you in the Wired', 'Closing card: See you in the Wired. Thanks for connecting. Connection closed.')}
${css}${defs(id)}
<rect width="${W}" height="${H}" fill="${C.bg}"/>
<text class="m" x="44" y="46" font-size="14" fill="${C.dim}" letter-spacing="3">LAYER 13 : EGO</text>
<text class="m r" x="600" y="125" text-anchor="middle" font-size="52" font-weight="700" fill="${C.red}" opacity=".8" textLength="640" lengthAdjust="spacingAndGlyphs">See you in the Wired.</text>
<text class="m c" x="600" y="125" text-anchor="middle" font-size="52" font-weight="700" fill="${C.teal}" opacity=".8" textLength="640" lengthAdjust="spacingAndGlyphs">See you in the Wired.</text>
<text class="m" x="600" y="125" text-anchor="middle" font-size="52" font-weight="700" fill="${C.text}" textLength="640" lengthAdjust="spacingAndGlyphs">See you in the Wired.</text>
<text class="m" x="600" y="168" text-anchor="middle" font-size="18" fill="${C.dim}">Thanks for connecting.</text>
<text class="m" x="600" y="206" text-anchor="middle" font-size="13" fill="${C.teal}">connection closed<tspan class="bl"> █</tspan></text>
${brackets(W, H, 16, 22)}
${overlay(id, W, H)}
</svg>
`;
}

// ---------- README ----------
function readme(data, s) {
  const a = (f) => `<p align="center"><img alt="%ALT%" src="./assets/${f}" width="100%"></p>`;
  const links = cfg.links.map(([t, u]) => `[\`${t.toLowerCase()}\`](${u})`).join(' · ');
  const L = data.languages.map((l) => `${l.name} ${Math.round(l.share * 100)}%`).join(', ');
  const top = s.surges[0];
  const out = [];
  out.push(a('lain-hero.svg').replace('%ALT%', esc(`${cfg.name}: ${cfg.headline}. Glitching CRT title card in the style of Serial Experiments Lain: power lines, ERROR 403 turning into ACCESS GRANTED.`)));
  out.push('', `<p align="center"><b>${esc(cfg.name)}</b> · ${esc(cfg.headline)}</p>`, `<p align="center">${links}</p>`, '');
  out.push('#### Layer 01 : Weird', '');
  if (cfg.intro) out.push(cfg.intro, '');
  if (cfg.now) out.push(`**Currently on the wire:** ${cfg.now}`, '');
  out.push('#### Layer 05 : Distortion', '');
  out.push(a('lain-signal.svg').replace('%ALT%', esc(`The last 365 days as an oscilloscope trace: ${fmt(s.total)} contributions on ${fmt(s.active)} active days` + (top ? `, biggest surge ${top.len} days and ${fmt(top.sum)} contributions` : '') + `. Longest streak ${s.streak} days, ${fmt(data.stars)} stars, ${fmt(data.followers)} followers, ${data.years} years on GitHub. Languages: ${L}.`)));
  out.push('', '<details>', '<summary><sub>Reading the signal</sub></summary>', '');
  out.push(`- **Trace:** one swing of the line per day of the last 365. Bigger swing, busier day.${top ? ` Red bands (S-1, S-2…) mark surges, the most intense runs of busy days. The biggest ran ${top.len} days and logged ${fmt(top.sum)} contributions.` : ''}`);
  out.push(`- **Counters:** contributions in the last 12 months, active days, longest streak, stars, followers and years on GitHub.`);
  out.push(`- **Weekday load:** contributions by weekday (busiest: ${s.peak.charAt(0)}${s.peak.slice(1).toLowerCase()}).`);
  out.push(`- **Protocols:** language share by bytes across public repositories.`);
  out.push('', '<sub>Fan tribute to Serial Experiments Lain. All artwork is original, generated by <code>gen.mjs</code>; no assets from the series. Motion stops if your system asks for reduced motion.</sub>', '', '</details>', '');
  if (cfg.nodes.length) {
    out.push('#### Layer 09 : Protocol', '');
    cfg.nodes.forEach(([n, u, d, t], i) => {
      out.push(`- \`NODE ${String(i + 1).padStart(2, '0')}\` **[${n}](${u})** · ${d}  `);
      if (t) out.push(`  <sub>${t}</sub>`);
    });
    out.push('');
  }
  out.push(a('lain-end.svg').replace('%ALT%', 'Closing card: See you in the Wired. Thanks for connecting.'));
  return out.join('\n') + '\n';
}

// ---------- run ----------
const token = process.env.GITHUB_TOKEN;
let data;
try {
  data = token ? await liveData(cfg.login, token) : demoData();
} catch (e) {
  console.error(String(e.message || e) + '\nFalling back to demo data.');
  data = demoData();
}
if (data.demo) console.warn('! Using DEMO numbers. Set GITHUB_TOKEN to use your real stats before you publish.');
const s = stats(data);
mkdirSync('assets', { recursive: true });
writeFileSync('assets/lain-hero.svg', hero());
writeFileSync('assets/lain-signal.svg', signal(data, s));
writeFileSync('assets/lain-end.svg', end());
writeFileSync('README.md', readme(data, s));
console.log('Done: README.md + assets/lain-{hero,signal,end}.svg');
