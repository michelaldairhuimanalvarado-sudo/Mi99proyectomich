'use client';

import { useRef, useState } from 'react';

type Props = {
  label?: string;
  value: string;
  onChange: (url: string) => void;
  hint?: string;
};

export default function ImageField({ label = 'Imagen', value, onChange, hint }: Props) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  async function handleFile(file: File) {
    setError('');
    setUploading(true);
    try {
      const data = new FormData();
      data.append('file', file);
      const res = await fetch('/api/upload', { method: 'POST', body: data });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || 'No pudimos subir la imagen.');
      onChange(String(json.url || ''));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al subir la imagen.');
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="field">
      <label>{label}</label>
      <div className="image-field">
        <div className="image-preview">
          {value ? <img src={value} alt="Vista previa" /> : <span>Sin imagen</span>}
        </div>
        <div className="image-actions">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
          >
            {uploading ? 'Subiendo…' : 'Subir desde el dispositivo'}
          </button>
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            hidden
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void handleFile(file);
              event.target.value = '';
            }}
          />
          <input
            className="input"
            placeholder="o pega una URL de imagen"
            value={value}
            onChange={(event) => onChange(event.target.value)}
          />
        </div>
      </div>
      {hint && <small className="hint">{hint}</small>}
      {error && <small className="error">{error}</small>}
    </div>
  );
}
