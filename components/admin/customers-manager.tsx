'use client';

import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { formatDate } from '@/lib/format';
import type { User } from '@/lib/types';

export default function CustomersManager({
  users,
  currentUserId,
  orderCounts,
}: {
  users: User[];
  currentUserId: string;
  orderCounts: Record<string, number>;
}) {
  const router = useRouter();
  const [filter, setFilter] = useState<'todos' | 'admin' | 'customer'>('todos');
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    return users.filter((user) => {
      const roleOk = filter === 'todos' || user.role === filter;
      const termOk =
        !term ||
        user.name.toLowerCase().includes(term) ||
        user.email.toLowerCase().includes(term);
      return roleOk && termOk;
    });
  }, [users, filter, search]);

  async function createAdmin(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || 'No pudimos crear el administrador.');
      setNotice('Administrador creado correctamente.');
      setForm({ name: '', email: '', password: '' });
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al crear.');
    } finally {
      setSaving(false);
    }
  }

  async function changeRole(user: User) {
    setBusyId(user.id);
    setError('');
    setNotice('');
    try {
      const nextRole = user.role === 'admin' ? 'customer' : 'admin';
      const res = await fetch(`/api/admin/users/${user.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: nextRole }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || 'No pudimos cambiar el rol.');
      setNotice(`${user.name} ahora es ${nextRole === 'admin' ? 'administrador' : 'cliente'}.`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al actualizar.');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <header className="admin-head">
        <div>
          <h1>Clientes y administradores</h1>
          <p className="muted">{users.length} cuentas registradas</p>
        </div>
        <div className="filter-row">
          <button type="button" className={`chip${filter === 'todos' ? ' active' : ''}`} onClick={() => setFilter('todos')}>
            Todos
          </button>
          <button type="button" className={`chip${filter === 'admin' ? ' active' : ''}`} onClick={() => setFilter('admin')}>
            Administradores
          </button>
          <button type="button" className={`chip${filter === 'customer' ? ' active' : ''}`} onClick={() => setFilter('customer')}>
            Clientes
          </button>
        </div>
      </header>

      {notice && <div className="notice notice-ok">{notice}</div>}
      {error && <div className="notice notice-error">{error}</div>}

      <div className="admin-split">
        <section className="admin-block">
          <div className="admin-block-head">
            <h2>Cuentas</h2>
          </div>
          <div className="toolbar">
            <input
              className="input"
              placeholder="Buscar por nombre o correo…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Nombre</th>
                  <th>Correo</th>
                  <th>Rol</th>
                  <th className="ta-right">Pedidos</th>
                  <th>Registro</th>
                  <th className="ta-right">Acción</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((user) => (
                  <tr key={user.id}>
                    <td>
                      <strong>{user.name}</strong>
                      {user.phone && <small className="block">{user.phone}</small>}
                    </td>
                    <td>{user.email}</td>
                    <td>
                      <span className={`badge ${user.role === 'admin' ? 'badge-gold' : 'badge-ok'}`}>
                        {user.role === 'admin' ? 'Administrador' : 'Cliente'}
                      </span>
                    </td>
                    <td className="ta-right">{orderCounts[user.id] || 0}</td>
                    <td>{formatDate(user.createdAt)}</td>
                    <td className="ta-right">
                      <button
                        type="button"
                        className="btn btn-ghost btn-xs"
                        disabled={busyId === user.id || user.id === currentUserId}
                        onClick={() => changeRole(user)}
                      >
                        {user.role === 'admin' ? 'Hacer cliente' : 'Hacer admin'}
                      </button>
                    </td>
                  </tr>
                ))}
                {visible.length === 0 && (
                  <tr>
                    <td colSpan={6}>
                      <p className="muted ta-center">Sin resultados.</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="admin-block">
          <div className="admin-block-head">
            <h2>Nuevo administrador</h2>
          </div>
          <form onSubmit={createAdmin} className="form-grid">
            <div className="field">
              <label htmlFor="a-name">Nombre</label>
              <input
                id="a-name"
                className="input"
                required
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="a-email">Correo</label>
              <input
                id="a-email"
                className="input"
                type="email"
                required
                value={form.email}
                onChange={(event) => setForm({ ...form, email: event.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="a-pass">Contraseña temporal</label>
              <input
                id="a-pass"
                className="input"
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(event) => setForm({ ...form, password: event.target.value })}
              />
            </div>
            <button type="submit" className="btn btn-gold" disabled={saving}>
              {saving ? 'Creando…' : 'Crear administrador'}
            </button>
            <p className="hint">
              El nuevo administrador puede iniciar sesión de inmediato y cambiar su contraseña desde su perfil.
            </p>
          </form>
        </section>
      </div>
    </>
  );
}
