// node quay.mjs <cong web> <so luong song song> <ma video,...|all> [--anh t1,t2,..]   (--anh: chi chup khung tai cac giay, ra out/anh/<ma>_<t>.jpg)
import { spawn } from "node:child_process";
import { readFileSync, writeFileSync, mkdtempSync, mkdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
process.stdout.on("error", () => {});
const DAY = dirname(fileURLToPath(import.meta.url));
const [, , CONG, SL, DS, CO, ANH] = process.argv;
const FPS = 30, W = 360, H = 640, DPR = 3;
const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const dongho = readFileSync(join(DAY, "dongho.js"), "utf8");
const ngu = ms => new Promise(r => setTimeout(r, ms));
mkdirSync(join(DAY, process.env.LUOT || "out/anh"), { recursive: true }); mkdirSync(join(DAY, "out/tho"), { recursive: true });

async function moChrome(so) {
  const port = 9400 + (+(process.env.DOAN || "0").split("/")[0]) * 40 + so * 7 + Math.floor(Math.random() * 6), prof = mkdtempSync(join(tmpdir(), "v20-"));
  const ch = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${prof}`, "--hide-scrollbars", "--no-first-run", "--no-default-browser-check", "--lang=en-US", "--mute-audio",
    "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "--force-color-profile=srgb", "about:blank"], { stdio: "ignore" });
  let url = null;
  for (let i = 0; i < 100 && !url; i++) { await ngu(150); try { const l = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); url = l.find(t => t.type === "page")?.webSocketDebuggerUrl; } catch {} }
  if (!url) throw new Error("khong mo duoc Chrome");
  const ws = new WebSocket(url); await new Promise((a, b) => { ws.onopen = a; ws.onerror = b; });
  let id = 0; const cho = new Map(); ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && cho.has(m.id)) { cho.get(m.id)(m); cho.delete(m.id); } };
  const goi = (method, params = {}) => new Promise(r => { const i = ++id; cho.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const js = async (e, doi = true) => { const r = await goi("Runtime.evaluate", { expression: e, awaitPromise: doi, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text); return r.result?.result?.value; };
  await goi("Page.enable"); await goi("Runtime.enable");
  await goi("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }, { name: "prefers-color-scheme", value: "dark" }] });
  await goi("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: DPR, mobile: false });
  await goi("Page.addScriptToEvaluateOnNewDocument", { source: "try{localStorage.setItem('ss-lang','en');localStorage.setItem('ss-theme','dark')}catch(e){};" + dongho });
  return { goi, js, dong() { try { ws.close(); } catch {} ch.kill(); setTimeout(() => { try { rmSync(prof, { recursive: true, force: true }); } catch {} }, 800); } };
}

async function quay(c, ma) {
  await c.goi("Page.navigate", { url: `http://127.0.0.1:${CONG}/index.html?v=${ma}` });
  for (let i = 0; i < 200; i++) { await ngu(100); try { if (await c.js("!!(window.__san && window.ssRap && document.readyState==='complete')")) break; } catch {} }
  const tin = await c.js(`window.__san(${JSON.stringify(ma)})`);
  const N = Math.round(tin.dai * FPS), t0 = Date.now(), [DI, DN] = (process.env.DOAN || "0/1").split("/").map(Number), DUOI = DN > 1 ? "." + DI : "", K0 = Math.floor(N * DI / DN), K1 = Math.floor(N * (DI + 1) / DN);
  if (CO === "--anh") {
    const q = tin.moc, moc = ANH === "auto" ? [q.hit + .25, q.ho + 1.5, (q.w ?? q.ho + 1) + 1.7, q.d[0] + .12, q.d[1] + .12, q.d[2] + .12, q.minh + .4, q.l + 1.1, q.l + (q.k - q.l) * .55, q.k - .35, q.k + .42].map(x => +x.toFixed(1)) : ANH.split(",").map(Number); let k = 0;
    for (const m of moc) { const den = Math.round(m * FPS); while (k < den) { await c.js(`window.__khung(${1000 / FPS})`, false); k++; }
      const s = await c.goi("Page.captureScreenshot", { format: "jpeg", quality: 90 }); writeFileSync(join(DAY, `${process.env.LUOT || "out/anh"}/${ma}_${m.toFixed(1)}.jpg`), Buffer.from(s.result.data, "base64")); }
    const loi = await c.js("window.__loi||[]"); console.log(ma, "anh", moc.length, "dai", tin.dai, loi.length ? "LOI " + loi.slice(0, 2).join(" | ") : ""); return;
  }
  const ff = spawn("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "mjpeg", "-i", "-", "-vf", "scale=in_range=full:in_color_matrix=bt601:out_range=tv:out_color_matrix=bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", "-c:v", "libx264", "-preset", "veryfast", "-crf", "12", "-pix_fmt", "yuv420p", "-threads", "3", join(DAY, `out/tho/${ma}${DUOI}.mp4`)], { stdio: ["pipe", "ignore", "inherit"] });
  const xong = new Promise(r => ff.on("close", r));
  for (let k = 0; k < K1; k++) {
    await c.js(`window.__khung(${1000 / FPS})`, false); if (k < K0) continue;
    const s = await c.goi("Page.captureScreenshot", { format: "jpeg", quality: 96, optimizeForSpeed: true });
    if (!ff.stdin.write(Buffer.from(s.result.data, "base64"))) await new Promise(r => ff.stdin.once("drain", r));
  }
  ff.stdin.end(); await xong;
  const sk = await c.js("window.__sk||[]"), loi = await c.js("window.__loi||[]");
  writeFileSync(join(DAY, `out/tho/${ma}.json`), JSON.stringify({ ma, dai: tin.dai, moc: tin.moc, giong: tin.giong, lech: tin.lech, hit2: tin.hit2, ban: tin.ban, sk }, null, 1));
  console.log(ma, N, "khung", ((Date.now() - t0) / 1000).toFixed(0) + "s", "su kien", sk.length, loi.length ? "LOI " + loi.slice(0, 2).join(" | ") : "");
}
const ds = DS === "all" ? Array.from({ length: 20 }, (_, i) => String(i + 1).padStart(2, "0")) : DS.split(",");
let i = 0;
await Promise.all(Array.from({ length: Math.min(+SL, ds.length) }, async (_, w) => { const c = await moChrome(w); try { while (i < ds.length) { const m = ds[i++]; try { await quay(c, m); } catch (e) { console.log(m, "HONG", String(e.message).slice(0, 300)); } } } finally { c.dong(); } }));
await ngu(1000); process.exit(0);
