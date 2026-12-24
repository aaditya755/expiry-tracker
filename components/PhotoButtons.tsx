"use client";

import { useRef, useState } from "react";
import CameraDialog from "@/components/CameraDialog";

interface Props {
  label: string;
  hint: string;
  /** Uses the photo and returns the message to show. */
  onPhoto: (file: File) => Promise<string>;
}

const BUTTON =
  "flex-1 bg-white border border-slate-200 rounded-full px-4 py-2 text-xs font-semibold text-slate-600 disabled:opacity-60";

/** Takes a photo with the camera, or picks one that was taken before. */
export default function PhotoButtons({ label, hint, onPhoto }: Props) {
  const cameraRef = useRef<HTMLInputElement | null>(null);
  const galleryRef = useRef<HTMLInputElement | null>(null);
  const [webcamOpen, setWebcamOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  function openCamera() {
    // A phone's own camera app focuses better than a web page can. Computers
    // would only show a file picker for it, so they use the webcam instead.
    if (window.matchMedia("(pointer: coarse)").matches) {
      cameraRef.current?.click();
    } else {
      setWebcamOpen(true);
    }
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    // Lets the same photo be chosen again.
    e.target.value = "";
    if (file) read(file);
  }

  async function read(file: File) {
    setWebcamOpen(false);
    setBusy(true);
    setMessage("Reading the photo...");
    try {
      setMessage(await onPhoto(file));
    } catch (err) {
      console.error("Could not read the photo", err);
      setMessage("Could not read this photo. Please type the details.");
    }
    setBusy(false);
  }

  const input = {
    type: "file",
    accept: "image/*",
    onChange: handleChange,
    hidden: true,
  } as const;

  return (
    <div role="group" aria-label={label}>
      <p className="text-[#1C2B3A] font-semibold text-xs mb-2">{label}</p>
      <div className="flex gap-2">
        <button type="button" disabled={busy} onClick={openCamera} className={BUTTON}>
          📷 Take photo
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => galleryRef.current?.click()}
          className={BUTTON}
        >
          🖼️ From gallery
        </button>
      </div>
      <input {...input} ref={cameraRef} capture="environment" />
      <input {...input} ref={galleryRef} />
      <p role="status" className="text-slate-500 text-xs mt-2">
        {message || hint}
      </p>
      {webcamOpen && (
        <CameraDialog onPhoto={read} onClose={() => setWebcamOpen(false)} />
      )}
    </div>
  );
}
