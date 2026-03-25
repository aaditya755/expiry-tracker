"use client";

import { useEffect, useRef, useState } from "react";
import { BrowserMultiFormatReader, NotFoundException } from "@zxing/library";
import { useRouter } from "next/navigation";
import BottomNav from "@/components/BottomNav";

export default function ScanPage() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [scanned, setScanned] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const codeReader = new BrowserMultiFormatReader();

    async function startScanner() {
      try {
        // Request camera
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" }, // 🔥 best for mobile
        });

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }

        // Start scanning
        codeReader.decodeFromVideoDevice(
          null,
          videoRef.current!,
          async (result, err) => {
            if (result && !scanned) {
              setScanned(true);
              setLoading(true);

              const barcode = result.getText();
              console.log("Scanned:", barcode);

              try {
                const res = await fetch(
                  `https://world.openfoodfacts.org/api/v0/product/${barcode}.json`
                );
                const data = await res.json();
                const product = data.product || {};

                router.push(
                  `/add?name=${encodeURIComponent(
                    product.product_name || ""
                  )}&brand=${encodeURIComponent(
                    product.brands || ""
                  )}&category=${encodeURIComponent(
                    product.categories || ""
                  )}`
                );
              } catch (error) {
                alert("Product not found. Please enter manually.");
                router.push("/add");
              }
            }

            // Ignore normal scan errors
            if (err && !(err instanceof NotFoundException)) {
              console.error(err);
            }
          }
        );
      } catch (error) {
        alert("Camera access denied or not available.");
      }
    }

    startScanner();

    return () => {
      codeReader.reset();
    };
  }, [scanned, router]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center pb-20 px-4 text-white">
      <h1 className="text-xl font-bold mb-4">Scan Product</h1>

      {/* Camera */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        className="w-full max-w-sm rounded-lg border border-white/20"
      />

      {/* Overlay */}
      <div className="absolute border-2 border-green-400 w-64 h-32 rounded-lg pointer-events-none" />

      {/* Status */}
      <p className="mt-4 text-sm opacity-70 text-center">
        {loading
          ? "Fetching product details..."
          : "Align barcode inside the frame"}
      </p>

      <BottomNav active="scan" />
    </div>
  );
}