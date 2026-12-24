"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api, BarcodeResult } from "@/lib/api";
import { Scan, scanPhoto, scanWithCamera } from "@/lib/barcodeScanner";
import BottomNav from "@/components/BottomNav";

export default function ScanPage() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const busyRef = useRef(false);
  const [loading, setLoading] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [typed, setTyped] = useState("");
  const [photoStatus, setPhotoStatus] = useState("");
  const [track, setTrack] = useState<MediaStreamTrack | null>(null);
  const [torchOn, setTorchOn] = useState(false);
  const router = useRouter();

  const openProduct = useCallback(
    async ({ barcode, expiryDate }: Scan) => {
      // The camera and the typed form can both get here, so act only once.
      if (busyRef.current) return;
      busyRef.current = true;
      setLoading(true);

      const query = new URLSearchParams({ barcode });
      if (expiryDate) query.set("expiryDate", expiryDate);
      try {
        const result: BarcodeResult = barcode
          ? await api.lookupBarcode(barcode)
          : { found: false };
        if (result.name) query.set("name", result.name);
        if (result.brand) query.set("brand", result.brand);
        if (result.category) query.set("category", result.category);
      } catch {
        // The add form opens anyway and asks for the details.
        query.set("lookup", "failed");
      }
      router.push(`/add?${query}`);
    },
    [router]
  );

  useEffect(() => {
    const controller = new AbortController();

    scanWithCamera({
      video: videoRef.current!,
      signal: controller.signal,
      onCamera: (camera) => {
        // Only some phones let a website switch the light on.
        const abilities = camera.getCapabilities?.() as
          | { torch?: boolean }
          | undefined;
        if (abilities?.torch) setTrack(camera);
      },
      onScan: openProduct,
    }).catch(
      (err) => {
        if (controller.signal.aborted) return;
        console.error("Scanner stopped", err);
        setCameraError(
          "Camera access denied or not available. Type the barcode instead."
        );
      }
    );

    return () => controller.abort();
  }, [openProduct]);

  async function toggleTorch() {
    try {
      await track?.applyConstraints({
        advanced: [{ torch: !torchOn } as MediaTrackConstraintSet],
      });
      setTorchOn(!torchOn);
    } catch {
      setTrack(null);
    }
  }

  async function handlePhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setPhotoStatus("Reading the photo...");
    const scan = await scanPhoto(file).catch(() => null);
    if (scan) {
      openProduct(scan);
    } else {
      setPhotoStatus("No barcode found in the photo. Try a closer, sharper one.");
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center pt-6 pb-24 px-4 text-white bg-[#1C2B3A]">
      <h1 className="text-xl font-bold mb-4">Scan Product</h1>

      {/* Camera */}
      <div className="relative w-full max-w-sm flex items-center justify-center">
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          className="w-full rounded-lg border border-white/20"
        />

        {/* Overlay */}
        <div className="absolute border-2 border-green-400 w-64 h-32 rounded-lg pointer-events-none" />
      </div>

      {/* Status */}
      <p role="status" className="mt-4 text-sm opacity-70 text-center">
        {loading
          ? "Fetching product details..."
            : photoStatus || cameraError || "Align barcode inside the frame"}
      </p>

      <div className="mt-4 flex gap-2">
        {track && (
          <button
            onClick={toggleTorch}
            aria-pressed={torchOn}
            className="bg-white/10 px-4 py-2 rounded-full text-sm"
          >
            🔦 {torchOn ? "Light off" : "Light on"}
          </button>
        )}
        <label className="bg-white/10 px-4 py-2 rounded-full text-sm cursor-pointer">
          🖼️ Use a photo
          <input
            type="file"
            accept="image/*"
            onChange={handlePhoto}
            className="sr-only"
          />
        </label>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          openProduct({ barcode: typed.trim() });
        }}
        className="mt-4 flex gap-2 w-full max-w-sm"
      >
        <input
          aria-label="Barcode number"
          inputMode="numeric"
          required
          pattern="\s*[0-9]{6,14}\s*"
          title="6 to 14 digits"
          placeholder="Or type the barcode"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          className="flex-1 min-w-0 bg-white/10 border border-white/20 rounded-2xl px-4 py-3 text-sm outline-none focus:border-[#F5A623]"
        />
        <button
          type="submit"
          disabled={loading}
          className="bg-[#F5A623] font-bold text-sm px-5 rounded-2xl disabled:opacity-60"
        >
          Find
        </button>
      </form>

      <BottomNav active="scan" />
    </div>
  );
}
