// Dong ho ao: thoi gian cua trang do may quay dieu khien tung khung (khong rot khung, chay lai ra y het).
(() => {
  const DG = Date, rNow = performance.now.bind(performance), rInt = window.setInterval.bind(window);
  const goc = DG.now(); let V = 0, T = [], F = [], n = 1, s = 0, tu = true, truoc = rNow();
  const them = (f, ms, a, lap) => { const id = n++; T.push({ id, f, a, at: V + Math.max(0, +ms || 0), lap: lap ? Math.max(4, +ms || 4) : 0, s: s++ }); return id; };
  window.setTimeout = (f, ms, ...a) => them(f, ms, a, 0);
  window.setInterval = (f, ms, ...a) => them(f, ms, a, 1);
  window.clearTimeout = window.clearInterval = id => { T = T.filter(t => t.id !== id); };
  window.requestAnimationFrame = f => { const id = n++; F.push({ id, f }); return id; };
  window.cancelAnimationFrame = id => { F = F.filter(x => x.id !== id); };
  performance.now = () => V;
  window.Date = class extends DG { constructor(...a) { if (a.length) super(...a); else super(goc + V); } static now() { return Math.round(goc + V); } };
  const loi = e => { (window.__loi = window.__loi || []).push(String(e && e.stack || e).slice(0, 300)); };
  const so = new WeakMap(); let rung = [];
  function gomRung() { rung = [document]; const di = r => r.querySelectorAll("*").forEach(e => { if (e.shadowRoot) { rung.push(e.shadowRoot); di(e.shadowRoot); } }); di(document); }
  function dongBo() {
    for (const r of rung) for (const a of r.getAnimations()) {
      let o = so.get(a);
      if (!o) { o = { t0: V - (Number(a.currentTime) || 0) }; so.set(a, o); try { a.pause(); } catch (e) {} }
      if (o.xong) continue;
      const cuoi = a.effect ? a.effect.getComputedTiming().endTime : 0, t = V - o.t0;
      try { if (t >= cuoi) { o.xong = 1; a.finish(); } else a.currentTime = t; } catch (e) { o.xong = 1; }
    }
  }
  function buoc(ms) {
    const het = V + ms;
    for (let vong = 0; vong < 4000; vong++) {
      let k = null; for (const t of T) if (t.at <= het && (!k || t.at < k.at || (t.at === k.at && t.s < k.s))) k = t;
      if (!k) break;
      V = Math.max(V, k.at);
      if (k.lap) k.at = V + k.lap; else T = T.filter(x => x !== k);
      try { typeof k.f === "function" ? k.f(...k.a) : 0; } catch (e) { loi(e); }
    }
    V = het; const q = F; F = []; for (const x of q) try { x.f(V); } catch (e) { loi(e); }
    if (!tu) dongBo();
  }
  rInt(() => { if (!tu) return; const b = rNow(), d = b - truoc; truoc = b; buoc(Math.min(d, 60)); }, 8);
  window.__dh = { buoc, now: () => V, dung() { gomRung(); tu = false; dongBo(); }, gomRung };
})();
