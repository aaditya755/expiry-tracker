"use client";

import { useState } from "react";

interface Props {
  label: string;
  hint?: string;
  /** Uses the photo and returns the message to show. */
  onPhoto: (file: File) => Promise<string>;
}

export default function PhotoButton({ label, hint, onPhoto }: Props) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    // Lets the same photo be chosen again.
    e.target.value = "";
    if (!file) return;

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

  return (
    <div>
      <label
        className={`inline-block bg-white border border-slate-200 rounded-full px-4 py-2 text-xs font-semibold text-slate-600 ${
          busy ? "opacity-60" : "cursor-pointer"
        }`}
      >
        {label}
        <input
          type="file"
          accept="image/*"
          capture="environment"
          disabled={busy}
          onChange={handleChange}
          className="sr-only"
        />
      </label>
      {(message || hint) && (
        <p role="status" className="text-slate-500 text-xs mt-2">
          {message || hint}
        </p>
      )}
    </div>
  );
}
