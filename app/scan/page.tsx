"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import BottomNav from "@/components/BottomNav";

export default function ScanPage() {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [status, setStatus] = useState<"idle" | "scanning" | "found" | "error">("idle");
  const [productName, setProductName] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let codeReader: any;

    async function startScanner() {
      try {
        const { BrowserMultiFormatReader } = await import("@zxing/library");
        codeReader = new BrowserMultiFormatReader();
        setStatus("scanning");

        await codeReader.decodeFromVideoDevice(
          undefined,
          videoRef.current!,
          async (result: any, err: any) => {
            if (result) {
              const barcode = result.getText();
              codeReader.reset();
              await fetchProductInfo(barcode);
            }
          }
        );
      } catch (e) {
        setError("Camera not accessible. Please allow camera permission.");
        setStatus("error");
      }
    }

    startScanner();

    return () => {
      if (codeReader) codeReader.reset();
    };
  }, []);

  async function fetchProductInfo(barcode: string) {
    try {
      setStatus("found");
      const res = await fetch(
        `https://world.openfoodfacts.org/api/v0/product/${barcode}.json`
      );
      const data = await res.json();

      if (data.status === 1) {
        const product = data.product;
        const name =
          product.product_name ||
          product.product_name_en ||
          "Unknown Product";
        const brand = product.brands || "";
        const category = product.categories
          ? product.categories.split(",")[0].trim()
          : "Other";

        setProductName(name);

        setTimeout(() => {
          router.push(
            `/add?name=${encodeURIComponent(name)}&brand=${encodeURIComponent(
              brand
            )}&category=${encodeURIComponent(category)}`
          );
        }, 1500);
      } else {
        setError("Product not found in database. Please add manually.");
        setStatus("error");
      }
    } catch (e) {
      setError("Failed to fetch product info. Please try again.");
      setStatus("error");
    }
  }

  return (
    <div className="min-h-screen bg-[#FDFAF5] pb-24">
      {/* Header */}
      <div className="bg-[#1C2B3A] px-5 pt-12 pb-6">
        <p className="text-[#F5A623] text-xs font-mono tracking-widest uppercase mb-1">
          ExpiryGuard
        </p>
        <h1 className="text-white text-2xl font-bold">Scan Barcode</h1>
        <p className="text-slate-400 text-sm mt-1">
          Point camera at product barcode
        </p>
      </div>

      <div className="px-4 mt-6">
        {/* Camera View */}
        <div className="relative bg-black rounded-3xl overflow-hidden aspect-square mb-6">
          <video
            ref={videoRef}
            className="w-full h-full object-cover"
            autoPlay
            muted
            playsInline
          />

          {/* Scanning Overlay */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-48 h-48 border-2 border-[#F5A623] rounded-2xl relative">
              <div className="absolute top-0 left-0 w-6 h-6 border-t-4 border-l-4 border-[#F5A623] rounded-tl-lg" />
              <div className="absolute top-0 right-0 w-6 h-6 border-t-4 border-r-4 border-[#F5A623] rounded-tr-lg" />
              <div className="absolute bottom-0 left-0 w-6 h-6 border-b-4 border-l-4 border-[#F5A623] rounded-bl-lg" />
              <div className="absolute bottom-0 right-0 w-6 h-6 border-b-4 border-r-4 border-[#F5A623] rounded-br-lg" />
            </div>
          </div>
        </div>

        {/* Status Messages */}
        {status === "scanning" && (
          <div className="bg-white rounded-2xl p-4 text-center shadow-sm border border-slate-100">
            <div className="text-3xl mb-2">📷</div>
            <p className="text-slate-600 font-semibold">Scanning...</p>
            <p className="text-slate-400 text-sm mt-1">
              Hold barcode steady inside the box
            </p>
          </div>
        )}

        {status === "found" && (
          <div className="bg-green-50 rounded-2xl p-4 text-center shadow-sm border border-green-100">
            <div className="text-3xl mb-2">✅</div>
            <p className="text-green-600 font-semibold">Product Found!</p>
            <p className="text-slate-500 text-sm mt-1">{productName}</p>
            <p className="text-slate-400 text-xs mt-1">
              Redirecting to add form...
            </p>
          </div>
        )}

        {status === "error" && (
          <div className="bg-red-50 rounded-2xl p-4 text-center shadow-sm border border-red-100">
            <div className="text-3xl mb-2">❌</div>
            <p className="text-red-500 font-semibold">Oops!</p>
            <p className="text-slate-500 text-sm mt-1">{error}</p>
            <button
              onClick={() => router.push("/add")}
              className="mt-3 bg-[#F5A623] text-white font-semibold px-6 py-2.5 rounded-full text-sm active:scale-95 transition-transform"
            >
              Add Manually Instead
            </button>
          </div>
        )}

        {status === "idle" && (
          <div className="bg-white rounded-2xl p-4 text-center shadow-sm border border-slate-100">
            <p className="text-slate-400 text-sm">Starting camera...</p>
          </div>
        )}
      </div>

      <BottomNav active="scan" />
    </div>
  );
}