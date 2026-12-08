// סגנונות אלגברה למנוע של רוני: משוואה בשלבים (eq), ויכוח בין שני תלמידים (debate), מלבן שטח לחוק הפילוג (area).
// נטען אחרי styles.js ומשתמש בכלים שלו: txt, prog, easeOut, easeBack, rrect, stick, header, clamp.

const BOARD = ['#16263f', '#0a1322'];
const COL = { x: '#5aa9ff', n: '#ffb347', red: '#ff5d6c', green: '#3ddc84', yellow: '#ffd166', op: '#c79bff', dim: 'rgba(255,255,255,.55)' };

// כותרת וכיתוב שמתכווצים אוטומטית כדי לא לגעת בשוליים (90 פיקסלים בכל צד, גם אחרי זום המצלמה)
const SAFE = W - 180;
function fit(s, size, max) { const w = mw(s, size); return w > (max || SAFE) ? size * (max || SAFE) / w : size; }
header = function (p, t, dark) {
  const a = easeOut(prog(t, 0, 0.5));
  txt(p.title || '', W / 2, 430 - 30 * (1 - a), fit(p.title || '', 92), dark ? '#fff' : '#111', { alpha: a });
  if (p.subtitle) txt(p.subtitle, W / 2, 535, fit(p.subtitle, 54), dark ? 'rgba(255,255,255,.85)' : 'rgba(0,0,0,.7)', { alpha: a, weight: 700 });
};
caption = function (word, t) {
  if (!word) return;
  const a = easeBack(prog(t, 0.15, 0.45)), size = fit(word, 130);
  ctx.save(); ctx.translate(W / 2, 1720); ctx.scale(0.6 + 0.4 * a, 0.6 + 0.4 * a);
  txt(word, 0, 0, size, '#fff', { alpha: clamp(a), stroke: '#111', strokeW: 14, shadow: 'rgba(0,0,0,.5)' });
  ctx.restore();
};
// שורה מתמטית צבועה בחלקים: segs = [[טקסט, צבע], ...] — כחול לחלק של x, כתום לחלק המספרי
function segLine(segs, cx, y, size, alpha, shadow) {
  const full = segs.map(q => q[0]).join('');
  let x = cx - mw(full, size) / 2;
  segs.forEach(([s0, c]) => { txt(s0, x, y, size, c, { ltr: true, align: 'left', alpha, shadow }); x += mw(s0, size); });
}


function boardBg() {
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, BOARD[0]); g.addColorStop(1, BOARD[1]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
function mw(s, size) { ctx.save(); ctx.font = `900 ${size}px R`; const w = ctx.measureText(s).width; ctx.restore(); return w; }

// מיקומים בתוך שורה מתמטית שנכתבת משמאל לימין וממורכזת ב-cx
function lineGeo(s, cx, size) {
  const x0 = cx - mw(s, size) / 2;
  return {
    x0,
    charC: k => x0 + mw(s.slice(0, k), size) + mw(s[k], size) / 2,
    sides: () => {
      const i = s.indexOf(' = ');
      if (i < 0) return null;
      const j = s.lastIndexOf(' ', i - 1) + 1;            // האיבר האחרון לפני "=" (למשל 12 ב-3x + 12)
      return [x0 + mw(s.slice(0, j), size) + mw(s.slice(j, i), size) / 2, x0 + mw(s.slice(0, i + 3), size) + mw(s.slice(i + 3), size) / 2];
    },
  };
}

// חץ קשת מתו לתו מעל השורה (חצי הפילוג)
function arcArrow(x1, x2, y, h, a, color) {
  if (a <= 0) return;
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 9; ctx.lineCap = 'round';
  const N = 40, pts = [];
  for (let i = 0; i <= N * a; i++) { const u = i / N; pts.push([x1 + (x2 - x1) * u, y - 4 * h * u * (1 - u)]); }
  ctx.beginPath(); pts.forEach((q, i) => i ? ctx.lineTo(...q) : ctx.moveTo(...q)); ctx.stroke();
  if (a >= 0.98) {
    const [ex, ey] = pts[pts.length - 1], [px, py] = pts[pts.length - 3], ang = Math.atan2(ey - py, ex - px);
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(ex + 6 * Math.cos(ang), ey + 6 * Math.sin(ang));
    ctx.lineTo(ex - 30 * Math.cos(ang - 0.5), ey - 30 * Math.sin(ang - 0.5));
    ctx.lineTo(ex - 30 * Math.cos(ang + 0.5), ey - 30 * Math.sin(ang + 0.5)); ctx.fill();
  }
  ctx.restore();
}
function checkMark(x, y, s, a, color) {
  if (a <= 0) return;
  const P = [[x - 0.6 * s, y], [x - 0.15 * s, y + 0.45 * s], [x + 0.7 * s, y - 0.6 * s]];
  const L1 = Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]), L2 = Math.hypot(P[2][0] - P[1][0], P[2][1] - P[1][1]);
  let rem = a * (L1 + L2);
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = s * 0.2; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(...P[0]);
  const f1 = Math.min(1, rem / L1); ctx.lineTo(P[0][0] + (P[1][0] - P[0][0]) * f1, P[0][1] + (P[1][1] - P[0][1]) * f1); rem -= L1;
  if (rem > 0) { const f2 = rem / L2; ctx.lineTo(P[1][0] + (P[2][0] - P[1][0]) * f2, P[1][1] + (P[2][1] - P[1][1]) * f2); }
  ctx.stroke(); ctx.restore();
}
function crossMark(x, y, s, a, color) {
  if (a <= 0) return;
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = s * 0.2; ctx.lineCap = 'round'; ctx.globalAlpha = clamp(a * 2);
  const k = s * 0.5 * easeBack(clamp(a));
  ctx.beginPath(); ctx.moveTo(x - k, y - k); ctx.lineTo(x + k, y + k); ctx.moveTo(x + k, y - k); ctx.lineTo(x - k, y + k); ctx.stroke(); ctx.restore();
}

// ---------- משוואה בשלבים ----------
// params: title, subtitle, lines:[{t, at, size, color, y, op, opAt, peak, arcs:[[i,j]], arcsAt}], check:{at, label}, note:{t, at}
function eq(t, p) {
  boardBg(); header(p, t, true);
  let y = p.y0 || 820;
  (p.lines || []).forEach((L, idx) => {
    const size = L.size || 110, at = L.at ?? 0.2 + idx * 0.8, ly = L.y ?? y;
    y = ly + size * 1.9;
    const a = prog(t, at, 0.45);
    if (a <= 0) return;
    let sc = 0.7 + 0.3 * easeBack(a);
    if (L.peak) sc *= 1 + 0.12 * Math.sin(Math.PI * prog(t, at + 0.35, 0.5));
    ctx.save(); ctx.translate(W / 2, ly); ctx.scale(sc, sc); ctx.translate(-W / 2, -ly);
    const col = L.color || '#fff';
    const shd = L.peak ? 'rgba(255,209,102,.8)' : null;
    if (L.segs) segLine(L.segs, W / 2, ly, size, clamp(a * 1.5), shd);
    else txt(L.t, W / 2, ly, size, col, { ltr: true, alpha: clamp(a * 1.5), shadow: shd });
    const g = lineGeo(L.t, W / 2, size);
    if (L.op) {
      const sd = g.sides(), b = easeBack(prog(t, L.opAt ?? at + 0.7, 0.4));
      if (sd && b > 0) sd.forEach(cx => {
        ctx.save(); ctx.globalAlpha = clamp(b);
        ctx.fillStyle = 'rgba(199,155,255,.18)'; rrect(cx - size * 0.62, ly + size * 0.62, size * 1.24, size * 0.78, 22); ctx.fill(); ctx.restore();
        txt(L.op, cx, ly + size * 1.0, size * 0.68, COL.op, { ltr: true, alpha: clamp(b) });
      });
    }
    (L.arcs || []).forEach(([i, j], k) => {
      const c = prog(t, (L.arcsAt ?? at + 0.5) + k * 0.35, 0.5);
      arcArrow(g.charC(i), g.charC(j), ly - size * 0.55, size * 0.55 + k * size * 0.25, easeOut(c), (L.arcColors || [])[k] || COL.yellow);
    });
    ctx.restore();
  });
  if (p.check) {
    const c = prog(t, p.check.at, 0.5);
    checkMark(W / 2 - (p.check.label ? 130 : 0), p.check.y || 1330, 110, easeOut(c), COL.green);
    if (p.check.label) txt(p.check.label, W / 2 + 90, p.check.y || 1330, 96, COL.green, { alpha: easeOut(prog(t, p.check.at + 0.3, 0.4)) });
  }
  [p.note, p.note2, ...(p.notes || [])].forEach(n => { if (n) txt(n.t, W / 2, n.y || 1420, fit(n.t, n.size || 58), n.color || COL.yellow, { alpha: easeOut(prog(t, n.at, 0.4)), weight: n.weight || 900 }); });
}

// ---------- ויכוח בין שני תלמידים ----------
// params: title, a:{name, say}, b:{name, say}, verdict:{at, right:'a'|'b'}
function debate(t, p) {
  boardBg();
  ctx.fillStyle = 'rgba(255,255,255,.06)'; ctx.fillRect(0, 1450, W, 300);
  header(p, t, true);
  const who = [{ ...p.a, x: 790, by: 640, at: 0.5 }, { ...p.b, x: 290, by: 810, at: 1.4 }];   // הראשון מימין
  const ver = p.verdict ? prog(t, p.verdict.at, 0.5) : 0;
  who.forEach((s, i) => {
    const good = p.verdict && ver > 0 && ((p.verdict.right === 'a') === (i === 0));
    ctx.save(); ctx.filter = 'invert(1)'; stick(s.x, 1000, good ? 'happy' : 'flat', t, good); ctx.restore();   // דמויות לבנות על הלוח הכהה
    txt(s.name, s.x, 1520, 64, '#fff');
    const a = prog(t, s.at, 0.4);
    if (a > 0) {
      const bw = Math.max(380, mw(s.say, 74) + 90);
      bubble(s.x + (i === 0 ? -40 : 40), s.by, bw, 150, a, () => txt(s.say, 0, 4, 74, '#111', { ltr: true }));
    }
    if (ver > 0) (good ? checkMark : crossMark)(s.x + (i === 0 ? 170 : -170), 1120, 110, easeOut(ver), good ? COL.green : COL.red);
  });
}

// ---------- מלבן שטח לחוק הפילוג ----------
// params: title, subtitle, phase:'build'|'split', h (=3), n (=4), expr ("3(x + 4)"), noa, result, win
function area(t, p) {
  boardBg(); header(p, t, true);
  const u = 80, h = p.h || 3, n = p.n || 4, xw = 440;
  const H0 = h * u, NW = n * u;
  const split = p.phase === 'split';
  const gap = split ? 90 * easeOut(prog(t, 0.3, 0.7)) : 0;
  const total = xw + NW + gap, left = W / 2 - total / 2, top = split ? 820 : 900;
  const grow = split ? 1 : easeOut(prog(t, 0.9, 0.9));
  const divA = split ? 1 : prog(t, 2.1, 0.6);

  // ביטוי למעלה, ובשלב החיתוך — חצי הפילוג
  const ex = p.expr || '3(x + 4)', es = 100, ey = split ? 650 : 700;
  txt(ex, W / 2, ey, es, '#fff', { ltr: true, alpha: split ? 1 : easeOut(prog(t, 0.1, 0.4)) });
  if (split) {
    const g = lineGeo(ex, W / 2, es);
    arcArrow(g.charC(0), g.charC(2), ey - es * 0.55, 60, easeOut(prog(t, 0.3, 0.5)), COL.x);
    arcArrow(g.charC(0), g.charC(6), ey - es * 0.55, 95, easeOut(prog(t, 0.65, 0.5)), COL.n);
  }

  // חלק x
  const wx = xw * grow, wn = NW * grow;
  const xL = left, nL = left + xw * grow + gap;
  ctx.save(); ctx.lineWidth = 8; ctx.strokeStyle = '#fff';
  const fillX = split ? easeOut(prog(t, 0.8, 0.5)) : 0, fillN = split ? easeOut(prog(t, 1.0, 0.5)) : 0;
  if (fillX > 0) { ctx.fillStyle = `rgba(90,169,255,${0.55 * fillX})`; ctx.fillRect(xL, top, wx, H0); }
  if (fillN > 0) { ctx.fillStyle = `rgba(255,179,71,${0.30 * fillN})`; ctx.fillRect(nL, top, wn, H0); }
  if (split) { ctx.strokeRect(xL, top, wx, H0); ctx.strokeRect(nL, top, wn, H0); }
  else if (grow > 0) ctx.strokeRect(xL, top, wx + wn, H0);
  ctx.restore();

  // קו החיתוך (רק בשלב הבנייה)
  if (!split && divA > 0) {
    ctx.save(); ctx.setLineDash([22, 16]); ctx.strokeStyle = COL.yellow; ctx.lineWidth = 7;
    const dx = left + xw;
    ctx.beginPath(); ctx.moveTo(dx, top - 30); ctx.lineTo(dx, top - 30 + (H0 + 60) * easeOut(divA)); ctx.stroke(); ctx.restore();
  }

  // תוויות מידה
  const la = split ? 1 : easeOut(prog(t, 1.5, 0.4));
  if (!split && divA < 0.5) txt('x + 4', left + total / 2, top - 60, 72, '#fff', { ltr: true, alpha: la * (1 - divA * 2) });
  if (divA >= 0.5) {
    const b = split ? 1 : (divA - 0.5) * 2;
    txt('x', xL + wx / 2, top - 60, 76, COL.x, { ltr: true, alpha: b });
    txt(String(n), nL + wn / 2, top - 60, 76, COL.n, { ltr: true, alpha: b });
  }
  txt(String(h), xL - 55, top + H0 / 2, 76, '#fff', { ltr: true, alpha: la });
  if (split) txt(String(h), nL - 45, top + H0 / 2, 60, '#fff', { ltr: true, alpha: easeOut(prog(t, 0.6, 0.4)) });

  if (!split) {
    if (p.result) txt(p.result, W / 2, 1330, 70, COL.yellow, { alpha: easeOut(prog(t, 3.1, 0.4)) });
    return;
  }

  // תוכן החלקים: 3x, ורשת של 12 משבצות שנספרות
  ctx.save(); ctx.setLineDash([10, 12]); ctx.strokeStyle = `rgba(255,255,255,${0.35 * fillX})`; ctx.lineWidth = 4;   // 3 פסים של x
  for (let r = 1; r < h; r++) { ctx.beginPath(); ctx.moveTo(xL, top + r * u); ctx.lineTo(xL + wx, top + r * u); ctx.stroke(); }
  ctx.restore();
  txt(`${h}x`, xL + wx / 2, top + H0 / 2, 110, '#fff', { ltr: true, alpha: fillX, stroke: 'rgba(20,50,90,.8)', strokeW: 10 });
  const cnt = n * h;
  for (let k = 0; k < cnt; k++) {
    const r = Math.floor(k / n), c = k % n, a = easeBack(prog(t, 1.2 + k * 0.08, 0.25));
    if (a <= 0) continue;
    const cx = nL + c * u + u / 2, cy = top + r * u + u / 2;
    ctx.save(); ctx.translate(cx, cy); ctx.scale(a, a);
    ctx.fillStyle = COL.n; rrect(-u / 2 + 7, -u / 2 + 7, u - 14, u - 14, 12); ctx.fill();
    ctx.restore();
    txt(String(k + 1), cx, cy + 3, 36, '#3a2300', { ltr: true, alpha: clamp(a) });
  }
  txt(`${h}x`, xL + wx / 2, top + H0 + 60, 56, COL.x, { ltr: true, alpha: fillX });
  txt(`${h} · ${n} = ${h * n}`, nL + wn / 2, top + H0 + 60, 56, COL.n, { ltr: true, alpha: easeOut(prog(t, 2.2, 0.4)) });

  // הטעות של נועה: לקחה רק שורה אחת (4), והשורות האחרות מהבהבות באדום
  const noa = prog(t, 2.6, 0.3);
  if (noa > 0 && t < 4.0) {
    const blink = 0.45 * easeOut(prog(t, 2.6, 0.6));   // גוון קבוע שנכנס לאט — בלי הבהוב
    ctx.save(); ctx.globalAlpha = noa; ctx.lineWidth = 9;
    ctx.strokeStyle = COL.yellow; ctx.strokeRect(nL + 4, top + 4, wn - 8, u - 8);
    ctx.fillStyle = `rgba(255,93,108,${blink})`; ctx.fillRect(nL, top + u, wn, H0 - u);
    ctx.restore();
  }
  if (p.noa) txt(p.noa, W / 2, top + H0 + 170, 64, COL.red, { alpha: easeOut(noa) });
  // השיא: התוצאה
  const r = prog(t, 3.9, 0.45);
  if (r > 0 && p.result) {
    const sc = 0.7 + 0.3 * easeBack(r);
    ctx.save(); ctx.translate(W / 2, top + H0 + 300); ctx.scale(sc, sc);
    ctx.fillStyle = 'rgba(255,209,102,.14)'; rrect(-470, -80, 940, 160, 40); ctx.fill();
    if (p.resultSegs) segLine(p.resultSegs, 0, 0, 92, clamp(r * 2), 'rgba(0,0,0,.6)');
    else txt(p.result, 0, 0, 92, COL.yellow, { ltr: true, alpha: clamp(r * 2), shadow: 'rgba(255,209,102,.6)' });
    ctx.restore();
  }
  if (p.win) txt(p.win, W / 2, top + H0 + 440, 76, COL.green, { alpha: easeOut(prog(t, 4.4, 0.4)) });
}

Object.assign(STYLES, { eq, debate, area });

// מעבר בין סצנות: "פאנץ'" עדין (12% במקום 35%) — רגוע יותר לילדי קשב
window.draw = (T) => {
  let acc = 0;
  for (const s of window.SCENES) {
    if (T < acc + s.duration || s === window.SCENES[window.SCENES.length - 1]) {
      const t = T - acc, k = t / s.duration, z = 1 + 0.045 * k, dx = (s.drift ?? 1) * 18 * (k - 0.5);
      ctx.save(); ctx.translate(W / 2 + dx, H / 2); ctx.scale(z, z); ctx.translate(-W / 2, -H / 2);
      STYLES[s.style](t, s.params); ctx.restore();
      caption(s.caption, t, s.duration);
      const pop = 1 - prog(t, 0, 0.2);
      if (pop > 0) { ctx.fillStyle = `rgba(255,255,255,${0.12 * pop})`; ctx.fillRect(0, 0, W, H); }
      return;
    }
    acc += s.duration;
  }
};

// ---------- פתרון כמו במחברת: משוואה, הצהרת כוונות עם "/" בצד, וקו מתחת ----------
// params: title, eqX (מיקום ה"=" — כל השורות מיושרות לפיו), rows:[{t, segs, at, decl, declColor, mark:[from,len], markColor, box}]
function steps(t, p) {
  boardBg(); header(p, t, true);
  const size = p.size || 96, eqX = p.eqX || 485, declX = p.declX || 830, gap = p.gap || 250;
  (p.rows || []).forEach((r, i) => {
    const y = (p.y0 || 760) + i * gap, at = r.at;
    const a = prog(t, at, 0.45);
    if (a <= 0) return;
    if (r.frac) { fracRow(t, r, y, size, eqX, a); return; }
    const ie = r.t.indexOf(' = ');
    const x0 = eqX - mw(r.t.slice(0, ie), size) - mw(' =', size) / 2 - mw(' ', size) / 2;
    const xc = x0 + mw(r.t, size) / 2;
    // סימון: קו צבעוני עבה מתחת לאיבר שמטפלים בו (לא מסגרת — כדי שלא תיגע באותיות שליד)
    if (r.mark) {
      const m = easeOut(prog(t, at + 0.6, 0.45));
      if (m > 0) {
        const mx = x0 + mw(r.t.slice(0, r.mark[0]), size), mwid = mw(r.t.substr(r.mark[0], r.mark[1]), size);
        ctx.save(); ctx.strokeStyle = r.markColor || COL.n; ctx.lineWidth = 14; ctx.lineCap = 'round';
        ctx.shadowColor = r.markColor || COL.n; ctx.shadowBlur = 16;
        ctx.beginPath(); ctx.moveTo(mx + 6, y + size * 0.62); ctx.lineTo(mx + 6 + (mwid - 12) * m, y + size * 0.62); ctx.stroke(); ctx.restore();
      }
    }
    const sc = 0.75 + 0.25 * easeBack(a) * (r.box ? 1 + 0.12 * Math.sin(Math.PI * prog(t, at + 0.35, 0.5)) : 1);
    ctx.save(); ctx.translate(xc, y); ctx.scale(sc, sc); ctx.translate(-xc, -y);
    if (r.box) {
      const bw = mw(r.t, size) + 70;
      ctx.save(); ctx.globalAlpha = clamp(a); ctx.strokeStyle = COL.green; ctx.lineWidth = 10; ctx.fillStyle = 'rgba(61,220,132,.15)';
      rrect(xc - bw / 2, y - size * 0.75, bw, size * 1.5, 30); ctx.fill(); ctx.stroke(); ctx.restore();
    }
    if (r.segs) segLine(r.segs, xc, y, size, clamp(a * 1.5), r.box ? 'rgba(255,209,102,.7)' : null);
    else txt(r.t, xc, y, size, r.box ? COL.green : '#fff', { ltr: true, alpha: clamp(a * 1.5) });
    ctx.restore();
    // מחיקה: קו אלכסוני על איברים שמתבטלים, ומעליו התוצאה (למשל 0)
    (r.strikes || []).forEach(([f, n]) => {
      const sx = x0 + mw(r.t.slice(0, f), size), sw = mw(r.t.substr(f, n), size);
      strike(sx, y, sw, size, easeOut(prog(t, r.strikeAt ?? at + 1.0, 0.5)), r.strikeColor || COL.n);
      if (r.strikeLabel) txt(r.strikeLabel, sx + sw / 2, y - size * 0.95, size * 0.7, r.strikeColor || COL.n, { ltr: true, alpha: easeOut(prog(t, (r.strikeAt ?? at + 1.0) + 0.6, 0.35)) });
    });
    // הצהרת כוונות
    if (r.decl) {
      const d = easeBack(prog(t, at + 1.0, 0.45));
      if (d > 0) {
        const c = r.declColor || COL.n, dw = mw(r.decl, size * 0.8) + 40;
        ctx.save(); ctx.globalAlpha = clamp(d); ctx.translate(declX, y); ctx.scale(d, d);
        ctx.fillStyle = c + '2e'; rrect(-dw / 2, -size * 0.55, dw, size * 1.1, 22); ctx.fill(); ctx.restore();
        ctx.save(); ctx.translate(declX, y); ctx.scale(d, d);
        txt(r.decl, 0, 0, size * 0.8, c, { ltr: true, alpha: clamp(d) }); ctx.restore();
      }
      // קו מתחת לשורה
      const u = easeOut(prog(t, at + 1.7, 0.6));
      if (u > 0) {
        ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(940, y + gap / 2 - 10); ctx.lineTo(940 - 820 * u, y + gap / 2 - 10); ctx.stroke(); ctx.restore();
      }
    }
  });
}

function strike(x, y, w, size, a, color) {
  if (a <= 0) return;
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = Math.max(7, size * 0.09); ctx.lineCap = 'round';
  const x1 = x - 12, y1 = y + size * 0.45, x2 = x + w + 12, y2 = y - size * 0.45;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 + (x2 - x1) * a, y1 + (y2 - y1) * a); ctx.stroke(); ctx.restore();
}
// שורת שברים: frac:[[מונה, מכנה], [מונה, מכנה]] עם "=" באמצע, מיושר ל-eqX. fracStrikes:[[שבר, 'num'|'den', מתו, אורך]]
function fracRow(t, r, y, size, eqX, a) {
  const fs = size * 0.9, eqW = mw(' = ', fs);
  const ws = r.frac.map(([n, d]) => Math.max(mw(n, fs), mw(d, fs)) + 40);
  const cxs = [eqX - eqW / 2 - ws[0] / 2, eqX + eqW / 2 + ws[1] / 2];
  ctx.save(); ctx.globalAlpha = clamp(a * 1.5);
  r.frac.forEach(([n, d], i) => {
    const cx = cxs[i], col = r.colors ? r.colors[i] : '#fff';
    const parts = r.numSegs && r.numSegs[i];
    if (parts) segLine(parts, cx, y - fs * 0.62, fs, 1); else txt(n, cx, y - fs * 0.62, fs, col, { ltr: true });
    ctx.save(); ctx.strokeStyle = '#fff'; ctx.lineWidth = fs * 0.08; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx - ws[i] / 2 + 8, y); ctx.lineTo(cx + ws[i] / 2 - 8, y); ctx.stroke(); ctx.restore();
    txt(d, cx, y + fs * 0.66, fs, (r.denColors && r.denColors[i]) || r.denColor || COL.x, { ltr: true });
  });
  txt('=', eqX, y, fs, '#fff', { ltr: true });
  ctx.restore();
  (r.fracStrikes || []).forEach(([i, where, f, n], k) => {
    const s0 = where === 'num' ? r.frac[i][0] : r.frac[i][1], yy = where === 'num' ? y - fs * 0.62 : y + fs * 0.66;
    const sx = cxs[i] - mw(s0, fs) / 2 + mw(s0.slice(0, f), fs), sw = mw(s0.substr(f, n), fs);
    const at = (r.strikeAt ?? r.at + 1.0) + k * 0.4;
    strike(sx, yy, sw, fs, easeOut(prog(t, at, 0.45)), r.strikeColor || COL.x);
    // ה-1 נכתב מעל הספרה שבמונה ומתחת לספרה שבמכנה — לא בצד, כדי שלא ייראה כמו חזקה
    if (r.strikeLabel) txt(r.strikeLabel, sx + sw / 2, where === 'num' ? yy - fs * 0.78 : yy + fs * 0.8, fs * 0.5, r.strikeColor || COL.x, { ltr: true, alpha: easeOut(prog(t, at + 0.55, 0.3)) });
  });
}
const _steps = steps;
STYLES.steps = (t, p) => {
  _steps(t, p);
  (p.notes || []).forEach(n => txt(n.t, W / 2, n.y, fit(n.t, n.size || 60), n.color || COL.yellow, { ltr: !HEB.test(n.t), alpha: easeOut(prog(t, n.at, 0.4)) }));
};
