import { prepareZXingModule, readBarcodes, ReaderOptions } from "zxing-wasm/reader";
import { drawView, VIEW_ORDER } from "./barcodeViews";

const OPTIONS: ReaderOptions = {
  // Only the formats printed on shop products. Allowing others lets a part of
  // a barcode be read as a shorter code of another kind.
  formats: ["EAN13", "EAN8", "UPCA", "UPCE"],
  tryHarder: true,
  tryRotate: true,
  maxNumberOfSymbols: 1,
};

const PAUSE_MS = 60;

let modulePromise: Promise<unknown> | undefined;

function loadReader() {
  modulePromise ??= prepareZXingModule({
    overrides: {
      // Served from this app. The library's default is a public CDN.
      locateFile: () =>
        new URL("zxing-wasm/reader/zxing_reader.wasm", import.meta.url).href,
    },
    fireImmediately: true,
  }).catch((err) => {
    modulePromise = undefined;
    throw err;
  });
  return modulePromise;
}

/**
 * Shows the back camera in `video` and calls `onBarcode` once, when two readings
 * in a row give the same barcode. Rejects if the camera cannot be opened.
 */
export async function scanBarcode(
  video: HTMLVideoElement,
  signal: AbortSignal,
  onBarcode: (barcode: string) => void
): Promise<void> {
  const stream = await navigator.mediaDevices.getUserMedia({
    video: {
      facingMode: "environment",
      // The usual default of 640x480 is too coarse for small barcodes.
      width: { ideal: 1920 },
      height: { ideal: 1080 },
    },
  });

  try {
    signal.throwIfAborted();
    video.srcObject = stream;
    await Promise.all([video.play(), loadReader()]);

    const canvas = document.createElement("canvas");
    let previous = "";
    let step = 0;

    while (!signal.aborted) {
      if (video.videoWidth) {
        const view = VIEW_ORDER[step % VIEW_ORDER.length];
        const [result] = await readBarcodes(drawView(view, video, canvas), OPTIONS);
        const barcode = result?.text ?? "";
        if (barcode && barcode === previous) {
          if (!signal.aborted) onBarcode(barcode);
          return;
        }
        if (barcode) {
          // Look the same way again to confirm it.
          previous = barcode;
        } else {
          step++;
        }
      }
      await new Promise((resolve) => setTimeout(resolve, PAUSE_MS));
    }
  } finally {
    stream.getTracks().forEach((track) => track.stop());
  }
}
