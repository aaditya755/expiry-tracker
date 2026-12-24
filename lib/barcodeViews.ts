/**
 * Different ways of looking at one camera frame. The reader handles most
 * barcodes as they are, and the other views recover the ones it misses.
 */
export type View = "plain" | "sharpened" | "flattened" | "joined" | "rotated" | "rotatedBack";

/** "plain" comes up every other time because it is the most likely to work. */
export const VIEW_ORDER: View[] = [
  "plain",
  "sharpened",
  "plain",
  "flattened",
  "plain",
  "rotated",
  "plain",
  "rotatedBack",
];

export interface Picture {
  image: CanvasImageSource;
  width: number;
  height: number;
}

/** Opens a photo, made smaller if it is larger than `maxSize` on a side. */
export async function openPhoto(file: File, maxSize: number): Promise<Picture> {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, maxSize / Math.max(image.width, image.height));
  return {
    image,
    width: Math.round(image.width * scale),
    height: Math.round(image.height * scale),
  };
}

export function drawView(
  view: View,
  { image, width, height }: Picture,
  canvas: HTMLCanvasElement
): ImageData {
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true })!;

  if (view === "rotated" || view === "rotatedBack") {
    // The reader looks along rows and columns, so it misses diagonal bars.
    const angle = ((view === "rotated" ? 35 : -35) * Math.PI) / 180;
    context.translate(width / 2, height / 2);
    context.rotate(angle);
    context.drawImage(image, -width / 2, -height / 2, width, height);
    context.resetTransform();
  } else {
    context.drawImage(image, 0, 0, width, height);
  }

  const frame = context.getImageData(0, 0, width, height);
  if (view === "sharpened") sharpen(frame);
  if (view === "flattened") flatten(frame);
  if (view === "joined") joinDots(frame);
  return frame;
}

/** Undoes slight blur by exaggerating the difference from nearby pixels. */
function sharpen(frame: ImageData) {
  const gray = toGray(frame);
  const near = boxBlur(gray, frame.width, frame.height, Math.round(frame.width / 320));
  writeGray(frame, (i) => gray[i] + 2 * (gray[i] - near[i]));
}

/** Removes shadows by comparing each pixel with the brightness around it. */
function flatten(frame: ImageData) {
  const gray = toGray(frame);
  const area = boxBlur(gray, frame.width, frame.height, Math.round(frame.width / 24));
  writeGray(frame, (i) => (gray[i] > area[i] ? 255 : 0));
}

/** Merges the separate dots of dot-printed dates into solid letters. */
function joinDots(frame: ImageData) {
  const gray = toGray(frame);
  const soft = boxBlur(gray, frame.width, frame.height, Math.max(1, Math.round(frame.width / 500)));
  const area = boxBlur(gray, frame.width, frame.height, Math.round(frame.width / 24));
  writeGray(frame, (i) => 200 + 4 * (soft[i] - area[i]));
}

function toGray({ data }: ImageData): Float32Array {
  const gray = new Float32Array(data.length / 4);
  for (let i = 0; i < gray.length; i++) {
    gray[i] = 0.3 * data[i * 4] + 0.59 * data[i * 4 + 1] + 0.11 * data[i * 4 + 2];
  }
  return gray;
}

function writeGray({ data }: ImageData, value: (index: number) => number) {
  for (let i = 0; i < data.length / 4; i++) {
    // ImageData clamps to 0-255 by itself.
    data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = value(i);
  }
}

function boxBlur(source: Float32Array, width: number, height: number, radius: number) {
  const rows = new Float32Array(source.length);
  for (let y = 0; y < height; y++) blurLine(source, rows, y * width, 1, width, radius);
  const result = new Float32Array(source.length);
  for (let x = 0; x < width; x++) blurLine(rows, result, x, width, height, radius);
  return result;
}

/** Averages each pixel with `radius` neighbours on both sides along one line. */
function blurLine(
  source: Float32Array,
  target: Float32Array,
  start: number,
  step: number,
  length: number,
  radius: number
) {
  let sum = 0;
  let count = 0;
  for (let i = 0; i < Math.min(radius, length); i++) {
    sum += source[start + i * step];
    count++;
  }
  for (let i = 0; i < length; i++) {
    if (i + radius < length) {
      sum += source[start + (i + radius) * step];
      count++;
    }
    if (i - radius - 1 >= 0) {
      sum -= source[start + (i - radius - 1) * step];
      count--;
    }
    target[start + i * step] = sum / count;
  }
}
