import {
  prepareZXingModule,
  readBarcodes,
  ReaderOptions,
  ReadResult,
} from "zxing-wasm/reader";
import { drawView, openPhoto, Picture, View, VIEW_ORDER } from "./barcodeViews";
import { parsePackCode } from "./packCode";

export interface Scan {
  /** Empty when a medicine code holds a date but no product number. */
  barcode: string;
  /** Known only when the code itself holds it. */
  expiryDate?: string;
}

const OPTIONS: ReaderOptions = {
  // Shop barcodes, and the square codes that can also hold the expiry date.
  // Short UPC-E codes are left out: a slanted part of a longer barcode can look
  // like one, and they are hardly used in India.
  formats: ["EAN13", "EAN8", "UPCA", "QRCode", "DataMatrix"],
  tryHarder: true,
  tryRotate: true,
  // Packs often carry a square code for advertising next to the barcode.
  maxNumberOfSymbols: 4,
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

function pickScan(results: ReadResult[]): Scan | null {
  let barcode: Scan | null = null;
  for (const { format, text } of results) {
    if (format === "QRCode" || format === "DataMatrix") {
      // This also holds the expiry date, so it beats a plain barcode.
      const code = parsePackCode(text);
      if (code) return code;
    } else if (text) {
      barcode ??= { barcode: text };
    }
  }
  return barcode;
}

async function readView(view: View, picture: Picture, canvas: HTMLCanvasElement) {
  return pickScan(await readBarcodes(drawView(view, picture, canvas), OPTIONS));
}

const isSame = (a: Scan | null, b: Scan | null) =>
  a?.barcode === b?.barcode && a?.expiryDate === b?.expiryDate;

interface CameraOptions {
  video: HTMLVideoElement;
  signal: AbortSignal;
  onCamera: (track: MediaStreamTrack) => void;
  onScan: (scan: Scan) => void;
}

/**
 * Shows the back camera in `video` and calls `onScan` once, when two readings
 * in a row agree. Rejects if the camera cannot be opened.
 */
export async function scanWithCamera({
  video,
  signal,
  onCamera,
  onScan,
}: CameraOptions): Promise<void> {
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
    onCamera(stream.getVideoTracks()[0]);
    video.srcObject = stream;
    await Promise.all([video.play(), loadReader()]);

    const canvas = document.createElement("canvas");
    let previous: Scan | null = null;
    let step = 0;

    while (!signal.aborted) {
      if (video.videoWidth) {
        const view = VIEW_ORDER[step % VIEW_ORDER.length];
        const scan = await readView(
          view,
          { image: video, width: video.videoWidth, height: video.videoHeight },
          canvas
        );
        if (scan && isSame(scan, previous)) {
          if (!signal.aborted) onScan(scan);
          return;
        }
        if (scan) {
          // Look the same way again to confirm it.
          previous = scan;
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

/** Reads a photo. Returns null if no view shows a barcode, or if they disagree. */
export async function scanPhoto(file: File): Promise<Scan | null> {
  const [picture] = await Promise.all([openPhoto(file, 2400), loadReader()]);
  const canvas = document.createElement("canvas");
  let first: Scan | null = null;
  for (const view of new Set(VIEW_ORDER)) {
    const scan = await readView(view, picture, canvas);
    if (scan && first) return isSame(scan, first) ? scan : null;
    first ??= scan;
  }
  return first;
}
