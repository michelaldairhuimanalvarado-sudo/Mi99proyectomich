'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import ImageField from './image-field';
import type { Category, Product } from '@/lib/types';

export default function CategoriesManager({
  categories,
  products,
}: {
  categories: Category[];
  products: Product[];
}) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [sortOrder, setSortOrder] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  function reset() {
    setName('');
    setImageUrl('');
    setSortOrder('');
    setEditingId(null);
  }

  function startEdit(category: Category) {
    setName(category.name);
    setImageUrl(category.imageUrl);
    setSortOrder(String(category.sortOrder));
    setEditingId(category.id);
    setError('');
    setNotice('');
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const res = await fetch(
        editingId ? `/api/admin/categories/${editingId}` : '/api/admin/categories',
        {
          method: editingId ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name,
            imageUrl,
            sortOrder: sortOrder === '' ? undefined : Number(sortOrder),
          }),
        },
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || 'No pudimos guardar la categoría.');
      setNotice(editingId ? 'Categoría actualizada.' : 'Categoría creada.');
      reset();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar.');
    } finally {
      setSaving(false);
    }
  }

  async function remove(category: Category) {
    if (!window.confirm(`¿Eliminar la categoría "${category.name}"? Los productos quedarán sin categoría.`)) {
      return;
    }
    setError('');
    try {
      const res = await fetch(`/api/admin/categories/${category.id}`, { method: 'DELETE' });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json?.error || 'No pudimos eliminar la categoría.');
      }
      setNotice('Categoría eliminada.');
      if (editingId === category.id) reset();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al eliminar.');
    }
  }

  return (
    <>
      <header className="admin-head">
        <div>
          <h1>Categorías</h1>
          <p className="muted">{categories.length} categorías visibles en la tienda</p>
        </div>
      </header>

      {notice && <div className="notice notice-ok">{notice}</div>}
      {error && <div className="notice notice-error">{error}</div>}

      <div className="admin-split">
        <section className="admin-block">
          <div className="admin-block-head">
            <h2>{editingId ? 'Editar categoría' : 'Nueva categoría'}</h2>
            {editingId && (
              <button type="button" className="btn btn-ghost btn-xs" onClick={reset}>
                Cancelar edición
              </button>
            )}
          </div>
          <form onSubmit={submit} className="form-grid">
            <div className="field">
              <label htmlFor="c-name">Nombre</label>
              <input
                id="c-name"
                className="input"
                required
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </div>
            <ImageField
              label="Imagen de la categoría"
              value={imageUrl}
              onChange={setImageUrl}
              hint="Se muestra en la sección de categorías del inicio."
            />
            <div className="field">
              <label htmlFor="c-order">Orden</label>
              <input
                id="c-order"
                className="input"
                type="number"
                step="1"
                value={sortOrder}
                onChange={(event) => setSortOrder(event.target.value)}
                placeholder="0"
              />
            </div>
            <button type="submit" className="btn btn-gold" disabled={saving}>
              {saving ? 'Guardando…' : editingId ? 'Guardar cambios' : 'Crear categoría'}
            </button>
          </form>
        </section>

        <section className="admin-block">
          <div className="admin-block-head">
            <h2>Categorías actuales</h2>
          </div>
          {categories.length === 0 ? (
            <p className="muted">Aún no hay categorías.</p>
          ) : (
            <ul className="cat-list">
              {categories.map((category) => {
                const count = products.filter((product) => product.categoryId === category.id).length;
                return (
                  <li key={category.id}>
                    <span className="table-thumb">
                      {category.imageUrl ? <img src={category.imageUrl} alt="" /> : null}
                    </span>
                    <div className="cat-info">
                      <strong>{category.name}</strong>
                      <small>{count} productos</small>
                    </div>
                    <div className="row-actions">
                      <button type="button" className="btn btn-ghost btn-xs" onClick={() => startEdit(category)}>
                        Editar
                      </button>
                      <button type="button" className="btn btn-ghost btn-xs danger" onClick={() => remove(category)}>
                        Eliminar
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
