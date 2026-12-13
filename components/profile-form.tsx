'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function ProfileForm({
  user,
}: {
  user: { name: string; email: string; phone: string; address: string; city: string };
}) {
  const router = useRouter();
  const [form, setForm] = useState(user);
  const [status, setStatus] = useState<{ type: 'ok' | 'error'; message: string } | null>(null);
  const [loading, setLoading] = useState(false);

  function update(field: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setStatus(null);
    try {
      const response = await fetch('/api/auth/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await response.json();
      if (!response.ok) {
        setStatus({ type: 'error', message: data?.error || 'No pudimos guardar los cambios.' });
        return;
      }
      setStatus({ type: 'ok', message: 'Datos actualizados correctamente.' });
      router.refresh();
    } catch {
      setStatus({ type: 'error', message: 'Error de conexión.' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="card">
      <h3 style={{ fontSize: '1.2rem', marginBottom: 14 }}>Mis datos</h3>
      {status ? <div className={`alert ${status.type === 'ok' ? 'alert-success' : 'alert-error'}`}>{status.message}</div> : null}
      <div className="form-grid">
        <div className="field">
          <label htmlFor="name">Nombre</label>
          <input id="name" value={form.name} onChange={(event) => update('name', event.target.value)} required />
        </div>
        <div className="field">
          <label htmlFor="email">Correo</label>
          <input id="email" value={form.email} disabled />
        </div>
        <div className="field">
          <label htmlFor="phone">Teléfono</label>
          <input id="phone" value={form.phone} onChange={(event) => update('phone', event.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="city">Ciudad</label>
          <input id="city" value={form.city} onChange={(event) => update('city', event.target.value)} />
        </div>
      </div>
      <div className="field">
        <label htmlFor="address">Dirección</label>
        <input id="address" value={form.address} onChange={(event) => update('address', event.target.value)} />
      </div>
      <button type="submit" className="btn btn-gold" disabled={loading}>
        {loading ? 'Guardando…' : 'Guardar cambios'}
      </button>
    </form>
  );
}
