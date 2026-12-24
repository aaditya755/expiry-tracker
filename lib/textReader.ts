import { env } from "onnxruntime-web";
import { PaddleOcrService } from "ppu-paddle-ocr/web";
import type { TextLine } from "./packName";

// The files come from this app, copied there by scripts/copy-ocr.mjs.
const FILES = `${location.origin}/ocr`;
env.wasm.wasmPaths = `${FILES}/`;
env.wasm.numThreads = 1;
// Reads in the background, so the page stays usable meanwhile.
env.wasm.proxy = true;

let loading: Promise<PaddleOcrService> | null = null;

async function load() {
  const reader = new PaddleOcrService({
    model: {
      detection: `${FILES}/detection.onnx`,
      recognition: `${FILES}/recognition.onnx`,
      charactersDictionary: `${FILES}/characters.txt`,
    },
    processing: { engine: "canvas-native" },
    session: { executionProviders: ["wasm"], graphOptimizationLevel: "all" },
  });
  await reader.initialize();
  return reader;
}

/** Finds the printed text in a picture. The picture stays on the device. */
export async function readLines(canvas: HTMLCanvasElement): Promise<TextLine[]> {
  loading ??= load();
  // A failed download must not stop the next try.
  loading.catch(() => (loading = null));
  const reader = await loading;
  const { results } = await reader.recognize(canvas, { flatten: true, noCache: true });
  return results.map(({ text, confidence, box }) => ({
    text,
    confidence,
    height: box.height,
    top: box.y,
  }));
}
