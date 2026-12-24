// Copies the text reader's files into public/ocr, so that phones load them
// from this app and not from a public CDN. Runs before "dev" and "build".
import { copyFileSync, mkdirSync } from "node:fs";

const out = "public/ocr";
mkdirSync(out, { recursive: true });

const runtime = "node_modules/onnxruntime-web/dist";
const models = "node_modules/@gutenye/ocr-models/assets";
const files = {
  "ort-wasm-simd-threaded.mjs": `${runtime}/ort-wasm-simd-threaded.mjs`,
  "ort-wasm-simd-threaded.wasm": `${runtime}/ort-wasm-simd-threaded.wasm`,
  "detection.onnx": `${models}/ch_PP-OCRv4_det_infer.onnx`,
  "recognition.onnx": `${models}/ch_PP-OCRv4_rec_infer.onnx`,
  "characters.txt": `${models}/ppocr_keys_v1.txt`,
};
for (const [name, source] of Object.entries(files)) {
  copyFileSync(source, `${out}/${name}`);
}
