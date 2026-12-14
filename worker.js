// Texterkennung im Hintergrund: PaddleOCR PP-OCRv5 (ONNX) mit onnxruntime-web, komplett lokal.
//   {id, cmd:'init'} -> {id, ok}
//   {id, cmd:'ocr', rgb, width, height} -> {id, ok, lines, ms}   (zwischendurch {id, step:[i,n]})
import * as ort from './engine/ort.wasm.min.mjs?v=13';
import './engine/ocr-core.js?v=13';

const base = new URL('./', import.meta.url).href;
ort.env.wasm.wasmPaths = base + 'engine/';
ort.env.wasm.numThreads = 1;
ort.env.logLevel = 'error';
let ocr = null;

async function getBytes(name, label) {
  const res = await fetch(base + name);
  if (!res.ok) throw new Error(name + ' konnte nicht geladen werden (' + res.status + ')');
  const total = +res.headers.get('content-length') || 0;
  if (!res.body || !res.body.getReader) return new Uint8Array(await res.arrayBuffer());
  const reader = res.body.getReader(), parts = []; let got = 0;
  for (;;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); got += value.length; postMessage({ progress: { label, got, total } }); }
  const out = new Uint8Array(got); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out;
}
async function init() {
  if (ocr) return ocr.ready;
  const dict = await (await fetch(base + 'models/dict.json')).json();
  const det = await getBytes('models/det.onnx', 'Texterkennung (Finden)');
  const rec = await getBytes('models/rec.onnx', 'Texterkennung (Lesen)');
  ocr = new self.PaddleOCR(ort, det, rec, dict);
  return ocr.ready;
}
onmessage = async e => {
  const { id, cmd } = e.data;
  try {
    if (cmd === 'init') { await init(); postMessage({ id, ok: true }); return; }
    if (cmd === 'ocr') {
      await init(); const t = performance.now();
      const lines = await ocr.recognize({ data: e.data.rgb, width: e.data.width, height: e.data.height },
        { maxSide: 1536, onStep: (i, n) => postMessage({ id, step: [i, n] }) });
      postMessage({ id, ok: true, lines, ms: Math.round(performance.now() - t) });
    }
  } catch (err) { postMessage({ id, ok: false, error: String(err && err.message || err) }); }
};
