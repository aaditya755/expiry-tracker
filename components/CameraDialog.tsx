"use client";

import { useEffect, useRef, useState } from "react";

interface Props {
  onPhoto: (file: File) => void;
  onClose: () => void;
}

/** Takes a photo with the webcam, for computers that have no camera app. */
export default function CameraDialog({ onPhoto, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current!;
    let closed = false;
    let stream: MediaStream | null = null;

    async function start() {
      stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "environment",
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
      });
      if (closed) {
        stop();
        return;
      }
      videoRef.current!.srcObject = stream;
    }
    function stop() {
      stream?.getTracks().forEach((track) => track.stop());
    }

    dialog.showModal();
    start().catch((err) => {
      if (closed) return;
      console.error("Camera did not start", err);
      setError("Camera access denied or not available. Use the gallery instead.");
    });

    return () => {
      closed = true;
      stop();
      dialog.close();
    };
  }, []);

  function takePhoto() {
    const video = videoRef.current!;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d")!.drawImage(video, 0, 0);
    canvas.toBlob(
      (blob) => {
        if (blob) onPhoto(new File([blob], "pack.jpg", { type: blob.type }));
      },
      "image/jpeg",
      0.92
    );
  }

  return (
    <dialog
      ref={dialogRef}
      aria-label="Take a photo"
      onCancel={onClose}
      className="m-auto w-full max-w-lg rounded-2xl bg-[#1C2B3A] p-4 text-white backdrop:bg-black/60"
    >
      {error ? (
        <p role="alert" className="text-sm py-6 text-center">
          {error}
        </p>
      ) : (
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          onLoadedData={() => setReady(true)}
          className="w-full aspect-video rounded-lg bg-black"
        />
      )}
      <div className="mt-4 flex gap-2">
        <button
          type="button"
          onClick={onClose}
          className="flex-1 bg-white/10 rounded-2xl py-3 text-sm font-semibold"
        >
          Cancel
        </button>
        {!error && (
          <button
            type="button"
            onClick={takePhoto}
            disabled={!ready}
            className="flex-1 bg-[#F5A623] rounded-2xl py-3 text-sm font-bold disabled:opacity-60"
          >
            {ready ? "Take photo" : "Starting..."}
          </button>
        )}
      </div>
    </dialog>
  );
}
