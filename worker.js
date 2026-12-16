// Texterkennung im Hintergrund: PaddleOCR PP-OCRv5 (ONNX) mit onnxruntime-web, komplett lokal.
//   {id, cmd:'init'} -> {id, ok, backend}
//   {id, cmd:'ocr', rgb, width, height} -> {id, ok, lines, ms, backend}   (zwischendurch {id, step:[i,n]})
// Rechnet auf dem Grafikchip des Geräts (WebGPU), wenn vorhanden, sonst auf dem Prozessor (WebAssembly).
import './engine/ocr-core.js?v=17';

const base = new URL('./', import.meta.url).href;
let ocr = null, backend = null, bytes = null;

async function gpuVorhanden() {
  try { return !!(self.navigator && navigator.gpu && await navigator.gpu.requestAdapter()); } catch { return false; }
}
async function ladeOrt(gpu) {
  const ort = gpu ? await import('./engine/ort.webgpu.min.mjs?v=17') : await import('./engine/ort.wasm.min.mjs?v=17');
  ort.env.wasm.wasmPaths = base + 'engine/';
  ort.env.wasm.numThreads = 1;
  ort.env.logLevel = 'error';
  return ort;
}
async function getBytes(name, label) {
  const res = await fetch(base + name);
  if (!res.ok) throw new Error(name + ' konnte nicht geladen werden (' + res.status + ')');
  const total = +res.headers.get('content-length') || 0;
  if (!res.body || !res.body.getReader) return new Uint8Array(await res.arrayBuffer());
  const reader = res.body.getReader(), parts = []; let got = 0;
  for (;;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); got += value.length; postMessage({ progress: { label, got, total } }); }
  const out = new Uint8Array(got); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out;
}
// Nur ein Start gleichzeitig, auch wenn mehrere Aufträge auf einmal kommen
let initP = null;
function init() { return initP || (initP = starte().catch(e => { initP = null; throw e; })); }
async function starte() {
  if (ocr) return ocr.ready;
  if (!bytes) {
    const dict = await (await fetch(base + 'models/dict.json')).json();
    const det = await getBytes('models/det.onnx', 'Texterkennung (Finden)');
    const rec = await getBytes('models/rec.onnx', 'Texterkennung (Lesen)');
    bytes = { det, rec, dict };
  }
  if (backend !== 'wasm' && await gpuVorhanden()) {
    try {
      const o = new self.PaddleOCR(await ladeOrt(true), bytes.det, bytes.rec, bytes.dict, ['webgpu']);
      await o.ready; ocr = o; backend = 'webgpu'; return;
    } catch (e) { /* Grafikchip nicht nutzbar: weiter mit dem Prozessor */ }
  }
  backend = 'wasm';
  ocr = new self.PaddleOCR(await ladeOrt(false), bytes.det, bytes.rec, bytes.dict, ['wasm']);
  return ocr.ready;
}
// Fehler auf dem Grafikchip: einmal auf den Prozessor wechseln und neu versuchen
async function aufProzessor() { try { await ocr.release(); } catch {} ocr = null; initP = null; backend = 'wasm'; await init(); }
onmessage = async e => {
  const { id, cmd } = e.data;
  try {
    if (cmd === 'init') { if (e.data.rechenweg === 'cpu' && !ocr) backend = 'wasm'; await init(); postMessage({ id, ok: true, backend }); return; }
    if (cmd === 'ocr') {
      await init(); const t = performance.now();
      const img = { data: e.data.rgb, width: e.data.width, height: e.data.height };
      const opt = { maxSide: 1536, onStep: (i, n) => postMessage({ id, step: [i, n] }) };
      let lines;
      try { lines = await ocr.recognize(img, opt); }
      catch (err) { if (backend !== 'webgpu') throw err; await aufProzessor(); lines = await ocr.recognize(img, opt); }
      postMessage({ id, ok: true, lines, ms: Math.round(performance.now() - t), backend });
    }
  } catch (err) { postMessage({ id, ok: false, error: String(err && err.message || err) }); }
};
