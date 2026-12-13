'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function AuthForm({ mode, nextPath }: { mode: 'login' | 'registro'; nextPath: string }) {
  const router = useRouter();
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '' });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function update(field: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          mode === 'login'
            ? { email: form.email, password: form.password }
            : { name: form.name, email: form.email, password: form.password, phone: form.phone },
        ),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data?.error || 'No pudimos completar la operación.');
        return;
      }
      router.push(data?.redirect || nextPath);
      router.refresh();
    } catch {
      setError('Error de conexión. Intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  }

  const isLogin = mode === 'login';

  return (
    <form onSubmit={submit} className="auth-card" noValidate>
      <p className="eyebrow">{isLogin ? 'Bienvenido de nuevo' : 'Únete a MICH LUXE'}</p>
      <h1>{isLogin ? 'Iniciar sesión' : 'Crear cuenta'}</h1>
      <p className="muted small" style={{ marginBottom: 20 }}>
        {isLogin
          ? 'Accede para ver tus pedidos y comprar más rápido.'
          : 'Guarda tus datos, sigue tus pedidos y compra en segundos.'}
      </p>

      {error ? <div className="alert alert-error">{error}</div> : null}

      {!isLogin ? (
        <div className="field">
          <label htmlFor="name">Nombre completo</label>
          <input id="name" value={form.name} onChange={(event) => update('name', event.target.value)} required autoComplete="name" />
        </div>
      ) : null}

      <div className="field">
        <label htmlFor="email">Correo electrónico</label>
        <input
          id="email"
          type="email"
          value={form.email}
          onChange={(event) => update('email', event.target.value)}
          required
          autoComplete="email"
        />
      </div>

      <div className="field">
        <label htmlFor="password">Contraseña</label>
        <input
          id="password"
          type="password"
          value={form.password}
          onChange={(event) => update('password', event.target.value)}
          required
          minLength={6}
          autoComplete={isLogin ? 'current-password' : 'new-password'}
        />
      </div>

      {!isLogin ? (
        <div className="field">
          <label htmlFor="phone">Teléfono / WhatsApp (opcional)</label>
          <input id="phone" value={form.phone} onChange={(event) => update('phone', event.target.value)} autoComplete="tel" />
        </div>
      ) : null}

      <button type="submit" className="btn btn-gold btn-block" style={{ marginTop: 8 }} disabled={loading}>
        {loading ? 'Procesando…' : isLogin ? 'Entrar' : 'Crear mi cuenta'}
      </button>

      <p className="auth-switch">
        {isLogin ? (
          <>
            ¿Aún no tienes cuenta? <Link href={`/registro?next=${encodeURIComponent(nextPath)}`}>Regístrate</Link>
          </>
        ) : (
          <>
            ¿Ya tienes cuenta? <Link href={`/login?next=${encodeURIComponent(nextPath)}`}>Inicia sesión</Link>
          </>
        )}
      </p>
      <p className="auth-switch" style={{ marginTop: 6 }}>
        <Link href="/">← Volver a la tienda</Link>
      </p>
    </form>
  );
}
