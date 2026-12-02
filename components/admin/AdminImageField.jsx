"use client";

import { useEffect, useState } from "react";

export default function AdminImageField({ label, value, onChange, onUpload }) {
  const [preview, setPreview] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const shownImage = preview || value;

  useEffect(() => {
    return () => {
      if (preview.startsWith("blob:")) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  async function handleSelect(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Choose an image file.");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError("Images must be 10 MB or smaller.");
      return;
    }

    setError("");
    setPreview(URL.createObjectURL(file));
    setBusy(true);

    try {
      onChange(await onUpload(file));
      setPreview("");
    } catch (uploadError) {
      setPreview("");
      setError(uploadError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="admin-image-field">
      <span className="admin-field-label">{label}</span>
      {shownImage ? (
        <img src={shownImage} alt={`${label} preview`} className="admin-image-preview" />
      ) : (
        <div className="admin-image-empty">No image selected</div>
      )}
      <label className="admin-upload-button">
        <span>{busy ? "Uploading image…" : value ? "Replace image" : "Upload image"}</span>
        <input type="file" accept="image/*" disabled={busy} onChange={handleSelect} />
      </label>
      <p className="admin-help">Image files up to 10 MB. The preview updates as soon as the upload finishes.</p>
      {error && <p className="admin-error" role="alert">{error}</p>}
    </div>
  );
}
