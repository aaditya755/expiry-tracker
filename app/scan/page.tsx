"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BrowserMultiFormatReader } from "@zxing/library";
import { useRouter } from "next/navigation";
import { api, BarcodeResult } from "@/lib/api";
import BottomNav from "@/components/BottomNav";

export default function ScanPage() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const busyRef = useRef(false);
  const [loading, setLoading] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [typed, setTyped] = useState("");
  const router = useRouter();

  const openProduct = useCallback(
    async (barcode: string) => {
      // The scanner keeps reporting the same barcode, so act only once.
      if (busyRef.current) return;
      busyRef.current = true;
      setLoading(true);

      const query = new URLSearchParams({ barcode });
      try {
        const result: BarcodeResult = await api.lookupBarcode(barcode);
        if (result.name) query.set("name", result.name);
        if (result.brand) query.set("brand", result.brand);
        if (result.category) query.set("category", result.category);
      } catch {
        // The add form opens anyway and asks for the details.
      }
      router.push(`/add?${query}`);
    },
    [router]
  );

  useEffect(() => {
    const codeReader = new BrowserMultiFormatReader();
    let stopped = false;

    async function startScanner() {
      try {
        if (!navigator.mediaDevices) throw new Error("No camera support");
        await codeReader.decodeFromConstraints(
          { video: { facingMode: "environment" } }, // 🔥 best for mobile
          videoRef.current!,
          (result) => {
            const text = result?.getText() ?? "";
            // Skips QR codes and other text that is not a product barcode.
            if (!stopped && /^\d{6,14}$/.test(text)) openProduct(text);
          }
        );
        // The page was left while the camera was still starting.
        if (stopped) codeReader.reset();
      } catch {
        if (!stopped) {
          setCameraError(
            "Camera access denied or not available. Type the barcode instead."
          );
        }
      }
    }

    startScanner();

    return () => {
      stopped = true;
      codeReader.reset();
    };
  }, [openProduct]);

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
          : cameraError || "Align barcode inside the frame"}
      </p>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          openProduct(typed.trim());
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
