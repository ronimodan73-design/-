// מנוע 6 הסגנונות של רוני — כל סגנון הוא פונקציה draw(ctx, t, p) שמציירת פריים אחד בזמן t (שניות).
const W = 1080, H = 1920;
const cv = document.getElementById('c');
const ctx = cv.getContext('2d');

// ---------- כלי עזר ----------
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const prog = (t, s, d) => clamp((t - s) / d);               // התקדמות 0..1 בין s ל-s+d
const easeOut = x => 1 - Math.pow(1 - x, 3);
const easeBack = x => { const c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };

// עברית + מתמטיקה באותה שורה: פורסים בעצמנו (Canvas לא מכבד סימני כיווניות).
// מילים עבריות ו"=" נקראות מימין לשמאל; רצף של ביטוי מתמטי (בלי עברית ובלי "=") נכתב משמאל לימין כיחידה אחת.
const HEB = /[\u0590-\u05FF]/;
function pieces(s) {
  const out = [];
  for (const w of String(s).split(' ')) {
    const math = !HEB.test(w) && w !== '=' && /[0-9a-zA-Z×÷+\-−%()·]/.test(w);
    const last = out[out.length - 1];
    const pm = math && w.match(/^(.*?)([?!.,:]+)$/);
    if (pm) { if (last && last.ltr) last.t += ' ' + pm[1]; else out.push({ t: pm[1], ltr: true }); out.push({ t: pm[2], ltr: false, glue: true }); continue; }
    if (math && last && last.ltr) last.t += ' ' + w; else out.push({ t: w, ltr: math });
  }
  return out;
}
function txt(s, x, y, size, color, o = {}) {
  ctx.save();
  ctx.globalAlpha *= (o.alpha ?? 1);
  ctx.font = `${o.weight || 900} ${size}px R`;
  ctx.fillStyle = color;
  ctx.textBaseline = 'middle';
  if (o.shadow) { ctx.shadowColor = o.shadow; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6; }
  const paint = (str, xx, al, dir) => {
    ctx.textAlign = al; ctx.direction = dir;
    if (o.stroke) { ctx.lineWidth = o.strokeW || 10; ctx.strokeStyle = o.stroke; ctx.lineJoin = 'round'; ctx.strokeText(str, xx, y); }
    ctx.fillText(str, xx, y);
  };
  const ps = (o.ltr || !HEB.test(s)) ? null : pieces(s);
  if (!ps || ps.length < 2 || !ps.some(q => q.ltr)) { paint(s, x, o.align || 'center', (o.ltr || !HEB.test(s)) ? 'ltr' : 'rtl'); ctx.restore(); return; }
  ctx.direction = 'ltr';
  const sp = ctx.measureText(' ').width, ws = ps.map(q => ctx.measureText(q.t).width);
  const total = ws.reduce((a, b) => a + b, 0) + sp * (ps.length - 1 - ps.filter(q => q.glue).length);
  const al = o.align || 'center';
  let right = al === 'right' ? x : al === 'left' ? x + total : x + total / 2;
  ps.forEach((q, i) => { paint(q.t, right, 'right', q.ltr ? 'ltr' : 'rtl'); right -= ws[i] + (ps[i + 1] && ps[i + 1].glue ? 0 : sp); });
  ctx.restore();
}
// שבר מאונך (לפי תקן הכתיב המתמטי — לא קו נטוי)
function frac(n, d, x, y, size, color) {
  txt(String(n), x, y - size * 0.62, size, color, { ltr: true });
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = size * 0.09; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - size * 0.45, y); ctx.lineTo(x + size * 0.45, y); ctx.stroke(); ctx.restore();
  txt(String(d), x, y + size * 0.62, size, color, { ltr: true });
}
function rrect(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function header(p, t, dark) {
  const a = easeOut(prog(t, 0, 0.5));
  txt(p.title || '', W / 2, 430 - 30 * (1 - a), 92, dark ? '#fff' : '#111', { alpha: a });
  if (p.subtitle) txt(p.subtitle, W / 2, 530, 44, dark ? 'rgba(255,255,255,.6)' : 'rgba(0,0,0,.55)', { alpha: a, weight: 700 });
}
// מילת הכותרת הגדולה למטה (כמו בסרטון המקורי)
function caption(word, t, dur) {
  if (!word) return;
  const a = easeBack(prog(t, 0.15, 0.45));
  ctx.save(); ctx.translate(W / 2, 1720); ctx.scale(0.6 + 0.4 * a, 0.6 + 0.4 * a);
  txt(word, 0, 0, 130, '#fff', { alpha: clamp(a), stroke: '#111', strokeW: 14, shadow: 'rgba(0,0,0,.5)' });
  ctx.restore();
}

// ---------- 1. צורות ----------
function shapes(t, p) {
  ctx.fillStyle = '#f4f4f2'; ctx.fillRect(0, 0, W, H);
  header(p, t, false);
  const cols = p.cols || 5, total = p.total || 20, rows = Math.ceil(total / cols);
  const gap = 150, r = 56, x0 = W / 2 + (cols - 1) * gap / 2, y0 = 780;
  const fillStart = 0.8, fillDur = 1.4;
  for (let i = 0; i < total; i++) {
    const cx = x0 - (i % cols) * gap, cy = y0 + Math.floor(i / cols) * gap;   // ממלאים מימין לשמאל
    const appear = easeBack(prog(t, 0.2 + i * 0.02, 0.35));
    ctx.save(); ctx.translate(cx, cy); ctx.scale(appear, appear);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.lineWidth = 5; ctx.strokeStyle = '#c9c9c9'; ctx.stroke();
    const on = i < p.fill ? easeBack(prog(t, fillStart + i * fillDur / p.fill, 0.3)) : 0;
    if (on > 0) { ctx.beginPath(); ctx.arc(0, 0, r * clamp(on, 0, 1.1), 0, Math.PI * 2); ctx.fillStyle = p.color || '#e0457b'; ctx.fill(); }
    ctx.restore();
  }
  if (p.legend) txt(p.legend, W / 2, y0 + rows * gap + 20, 42, 'rgba(0,0,0,.55)', { weight: 700, alpha: prog(t, 0.6, 0.4) });
  if (p.result) txt(p.result, W / 2, y0 + rows * gap + 130, 70, '#111', { alpha: easeOut(prog(t, fillStart + fillDur + 0.3, 0.4)) });
}

// ---------- 2. מספרים (גרף עמודות) ----------
function chart(t, p) {
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1c1426'); g.addColorStop(1, '#0d0a12');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  header(p, t, true);
  const left = 140, right = 960, base = 1420, top = 720, max = p.max || Math.max(...p.values);
  ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = 2;
  for (let k = 0; k <= 4; k++) { const y = base - (base - top) * k / 4; ctx.beginPath(); ctx.moveTo(left, y); ctx.lineTo(right, y); ctx.stroke(); }
  const n = p.values.length, slot = (right - left) / n, bw = slot * 0.55;
  p.values.forEach((v, i) => {
    const x = left + slot * i + (slot - bw) / 2;                    // ציר x עולה משמאל לימין — כמו במתמטיקה
    const a = easeOut(prog(t, 0.6 + i * 0.35, 0.7));
    const h = (base - top) * v / max * a;
    const gr = ctx.createLinearGradient(0, base - h, 0, base); gr.addColorStop(0, '#ff8a5c'); gr.addColorStop(1, '#e0457b');
    ctx.fillStyle = gr; rrect(x, base - h, bw, h, 14); ctx.fill();
    if (a > 0.2) txt(String(Math.round(v * a)), x + bw / 2, base - h - 45, 56, '#fff', { ltr: true, alpha: a });
    txt(p.labels[i], x + bw / 2, base + 55, 44, 'rgba(255,255,255,.75)', { ltr: true, weight: 700 });
  });
  if (p.note) txt(p.note, W / 2, 1560, 56, '#ffd166', { alpha: easeOut(prog(t, 0.6 + n * 0.35 + 0.5, 0.4)) });
}

// ---------- 3. דמויות (איש מקלות) ----------
function stick(x, y, mood, t, arms) {
  ctx.save(); ctx.strokeStyle = '#111'; ctx.lineWidth = 12; ctx.lineCap = 'round';
  const bob = Math.sin(t * 6 + x) * 6;
  ctx.beginPath(); ctx.arc(x, y + bob, 70, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#111';
  ctx.beginPath(); ctx.arc(x - 24, y - 10 + bob, 8, 0, 7); ctx.arc(x + 24, y - 10 + bob, 8, 0, 7); ctx.fill();
  ctx.beginPath();
  if (mood === 'happy') ctx.arc(x, y + 15 + bob, 30, 0.15 * Math.PI, 0.85 * Math.PI); else { ctx.moveTo(x - 20, y + 30 + bob); ctx.lineTo(x + 20, y + 30 + bob); }
  ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, y + 70 + bob); ctx.lineTo(x, y + 300);
  ctx.moveTo(x, y + 300); ctx.lineTo(x - 60, y + 450); ctx.moveTo(x, y + 300); ctx.lineTo(x + 60, y + 450);
  const up = arms ? -1 : 1;
  ctx.moveTo(x, y + 140 + bob); ctx.lineTo(x - 90, y + 140 + up * 110 + bob); ctx.moveTo(x, y + 140 + bob); ctx.lineTo(x + 90, y + 140 + up * 110 + bob);
  ctx.stroke(); ctx.restore();
}
function bubble(x, y, w, h, a, drawIn) {
  if (a <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(easeBack(a), easeBack(a));
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#111'; ctx.lineWidth = 8;
  rrect(-w / 2, -h / 2, w, h, 50); ctx.fill(); ctx.stroke();
  drawIn(); ctx.restore();
}
function stickmen(t, p) {
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#8fd0f5'); g.addColorStop(1, '#cfeafb');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#5b5f66'; ctx.fillRect(0, 1450, W, 220);
  ctx.fillStyle = '#fff'; for (let k = 0; k < 6; k++) ctx.fillRect(40 + k * 200 - (t * 120) % 200, 1550, 100, 16);
  header(p, t, false);
  const happy = t > 2.2;
  stick(760, 880, happy ? 'happy' : 'flat', t, happy);
  stick(320, 880, happy ? 'happy' : 'flat', t, happy);
  bubble(760, 670, 230, 260, prog(t, 0.6, 0.4), () => frac(p.a[0], p.a[1], 0, 0, 80, '#111'));
  bubble(320, 670, 230, 260, prog(t, 1.2, 0.4), () => frac(p.b[0], p.b[1], 0, 0, 80, '#111'));
  if (happy) txt('=', 540, 670, 120, '#111', { alpha: easeBack(prog(t, 2.2, 0.4)), ltr: true });
  if (p.result) txt(p.result, W / 2, 1395, 64, '#111', { alpha: easeOut(prog(t, 2.4, 0.4)) });
}

// ---------- 4. בפנים (תלת־ממד בשכבות) ----------
function iso(x, y, z, s) { return [W / 2 - 110 + (x - y) * Math.cos(Math.PI / 6) * s, 1050 + (x + y) * Math.sin(Math.PI / 6) * s - z * s]; }
function poly(pts, fill, stroke) { ctx.beginPath(); pts.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = stroke; ctx.lineWidth = 3; ctx.stroke(); }
function slab(a, b, z, s, col) {
  const P = (x, y, zz) => iso(x - a / 2, y - b / 2, zz, s);
  poly([P(a, 0, z), P(a, b, z), P(a, b, z + 1), P(a, 0, z + 1)], col[2], 'rgba(0,0,0,.35)');
  poly([P(0, b, z), P(a, b, z), P(a, b, z + 1), P(0, b, z + 1)], col[1], 'rgba(0,0,0,.35)');
  poly([P(0, 0, z + 1), P(a, 0, z + 1), P(a, b, z + 1), P(0, b, z + 1)], col[0], 'rgba(0,0,0,.35)');
  ctx.strokeStyle = 'rgba(0,0,0,.3)'; ctx.lineWidth = 2;
  for (let i = 1; i < a; i++) { const p1 = P(i, 0, z + 1), p2 = P(i, b, z + 1); ctx.beginPath(); ctx.moveTo(...p1); ctx.lineTo(...p2); ctx.stroke(); }
  for (let j = 1; j < b; j++) { const p1 = P(0, j, z + 1), p2 = P(a, j, z + 1); ctx.beginPath(); ctx.moveTo(...p1); ctx.lineTo(...p2); ctx.stroke(); }
}
function layers3d(t, p) {
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2b3550'); g.addColorStop(1, '#141a2b');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  header(p, t, true);
  const s = 82, gapMax = 1.6, sep = easeOut(prog(t, 0.7, 1.0)) * gapMax;
  const cols = [['#8fb3ff', '#5f84d6', '#4466b0'], ['#ffc46b', '#e0a040', '#b87e28'], ['#7fdca0', '#4fae72', '#358a55']];
  const n = p.layers.length;
  for (let k = 0; k < n; k++) slab(p.a, p.b, k * (1 + sep), s, cols[k % 3]);
  p.layers.forEach((lab, k) => {
    const a = easeOut(prog(t, 1.4 + k * 0.3, 0.4));
    const yy = iso(p.a / 2, -p.b / 2, k * (1 + sep) + 0.5, s)[1];
    ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(700, yy); ctx.lineTo(745, yy); ctx.stroke(); ctx.restore();
    txt(lab, 1040, yy, 42, '#fff', { align: 'right', alpha: a, weight: 700 });
  });
  if (p.result) txt(p.result, W / 2, 1520, 66, '#ffd166', { alpha: easeOut(prog(t, 1.6 + n * 0.3, 0.4)) });
}

// ---------- 5. מקומות (מפה מצוירת) ----------
function rnd(i) { const x = Math.sin(i * 127.1) * 43758.5453; return x - Math.floor(x); }
function mapStyle(t, p) {
  ctx.fillStyle = '#e9e9e6'; ctx.fillRect(0, 0, W, H);
  const zoom = 1 + 0.08 * prog(t, 0, 3);
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(zoom, zoom); ctx.translate(-W / 2, -H / 2);
  for (let i = 0; i < 9; i++) for (let j = 0; j < 15; j++) {
    const x = i * 130 - 20, y = j * 140 - 20;
    for (let q = 0; q < 4; q++) { const h = 20 + rnd(i * 31 + j * 7 + q) * 50; ctx.fillStyle = `rgb(${200 - h},${200 - h},${198 - h})`;
      ctx.fillRect(x + 12 + (q % 2) * 52, y + 12 + Math.floor(q / 2) * 58, 44, 46); }
  }
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 16;
  for (let i = 0; i <= 9; i++) { ctx.beginPath(); ctx.moveTo(i * 130 - 20, 0); ctx.lineTo(i * 130 - 20, H); ctx.stroke(); }
  for (let j = 0; j <= 15; j++) { ctx.beginPath(); ctx.moveTo(0, j * 140 - 20); ctx.lineTo(W, j * 140 - 20); ctx.stroke(); }
  const route = [[760, 1520], [760, 1150], [370, 1150], [370, 920]];
  let L = 0; const segs = route.slice(1).map((q, i) => { const d = Math.hypot(q[0] - route[i][0], q[1] - route[i][1]); L += d; return d; });
  let rem = easeOut(prog(t, 0.6, 1.6)) * L;
  ctx.strokeStyle = '#2f6fe4'; ctx.lineWidth = 18; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(...route[0]); let tip = route[0];
  for (let i = 0; i < segs.length && rem > 0; i++) { const f = Math.min(1, rem / segs[i]); const a = route[i], b = route[i + 1];
    tip = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; ctx.lineTo(...tip); rem -= segs[i]; }
  ctx.stroke();
  const pin = (x, y, lab) => { ctx.fillStyle = '#fff'; rrect(x - 140, y - 115, 280, 70, 35); ctx.fill(); txt(lab, x, y - 80, 38, '#111');
    ctx.beginPath(); ctx.arc(x, y, 26, 0, 7); ctx.fillStyle = '#fff'; ctx.fill(); ctx.beginPath(); ctx.arc(x, y, 17, 0, 7); ctx.fillStyle = '#2f6fe4'; ctx.fill(); };
  pin(...route[0], p.from); pin(...route[route.length - 1], p.to);
  ctx.beginPath(); ctx.arc(...tip, 22, 0, 7); ctx.fillStyle = '#2f6fe4'; ctx.fill();
  ctx.restore();
  const a = easeOut(prog(t, 0.1, 0.5));
  ctx.save(); ctx.globalAlpha = a; ctx.shadowColor = 'rgba(0,0,0,.18)'; ctx.shadowBlur = 30; ctx.fillStyle = '#fff'; rrect(90, 330, 900, 230, 36); ctx.fill(); ctx.restore();
  txt(`${p.from} ← ${p.to}`, 940, 405, 62, '#111', { align: 'right', alpha: a });
  txt(p.info, 940, 495, 42, 'rgba(0,0,0,.55)', { align: 'right', alpha: a, weight: 700 });
  if (p.result) { const b = easeOut(prog(t, 2.3, 0.4)); ctx.save(); ctx.globalAlpha = b; ctx.fillStyle = '#111'; rrect(90, 600, 900, 120, 30); ctx.fill(); ctx.restore();
    txt(p.result, W / 2, 660, 50, '#fff', { alpha: b }); }
}

// ---------- 6. צילום אמיתי — לא מצויר כאן: תמונה/וידאו מג׳מיני או Veo ----------
function photo(t, p) {
  if (window.__img && window.__img.complete && window.__img.naturalWidth) {
    const im = window.__img, sc = Math.max(W / im.naturalWidth, H / im.naturalHeight) * (1 + 0.06 * prog(t, 0, 4));
    ctx.drawImage(im, W / 2 - im.naturalWidth * sc / 2, H / 2 - im.naturalHeight * sc / 2, im.naturalWidth * sc, im.naturalHeight * sc);
  } else {
    const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#3a2a1a'); g.addColorStop(1, '#1a1410'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.globalAlpha = 0.9; ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.setLineDash([24, 18]); ctx.lineWidth = 6; rrect(140, 700, 800, 600, 40); ctx.stroke(); ctx.restore();
    txt(p.placeholder || 'כאן תיכנס תמונה אמיתית', W / 2, 960, 48, 'rgba(255,255,255,.8)', { weight: 700 });
    txt('מג׳מיני או מ־Veo', W / 2, 1040, 40, 'rgba(255,255,255,.5)', { weight: 700 });
  }
  const a = easeOut(prog(t, 0, 0.5));
  txt(p.title || '', W / 2, 440, 96, '#fff', { alpha: a, shadow: 'rgba(0,0,0,.7)' });
  if (p.subtitle) txt(p.subtitle, W / 2, 545, 46, '#fff', { alpha: a, weight: 700, shadow: 'rgba(0,0,0,.7)' });
}

const STYLES = { shapes, chart, stickmen, layers3d, map: mapStyle, photo };

// ---------- נגן הסצנות ----------
window.SCENES = [];
window.setScenes = (sc) => {
  window.SCENES = sc;
  const ph = sc.find(s => s.style === 'photo' && s.params.image);
  if (ph) { window.__img = new Image(); window.__img.src = ph.params.image; }
  return sc.reduce((a, s) => a + s.duration, 0);
};
window.draw = (T) => {
  let acc = 0;
  for (const s of window.SCENES) {
    if (T < acc + s.duration || s === window.SCENES[window.SCENES.length - 1]) {
      const t = T - acc;
      // המצלמה תמיד זזה: התקרבות איטית + סחיפה קלה, גם כשלא קורה כלום
      const k = t / s.duration, z = 1 + 0.045 * k, dx = (s.drift ?? 1) * 18 * (k - 0.5);
      ctx.save(); ctx.translate(W / 2 + dx, H / 2); ctx.scale(z, z); ctx.translate(-W / 2, -H / 2);
      STYLES[s.style](t, s.params); ctx.restore();
      caption(s.caption, t, s.duration);
      // כניסה: "פאנץ'" קצר של 0.15 שניות במקום דהייה (דהייה = ברירת מחדל זולה של AI)
      const pop = 1 - prog(t, 0, 0.15);
      if (pop > 0) { ctx.fillStyle = `rgba(255,255,255,${0.35 * pop})`; ctx.fillRect(0, 0, W, H); }
      return;
    }
    acc += s.duration;
  }
};
