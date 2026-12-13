'use client';

import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import ImageField from './image-field';
import { formatPrice } from '@/lib/format';
import type { Category, Product } from '@/lib/types';

type FormState = {
  name: string;
  description: string;
  price: string;
  compareAtPrice: string;
  categoryId: string;
  stock: string;
  imageUrl: string;
  featured: boolean;
  active: boolean;
};

const EMPTY: FormState = {
  name: '',
  description: '',
  price: '',
  compareAtPrice: '',
  categoryId: '',
  stock: '10',
  imageUrl: '',
  featured: false,
  active: true,
};

export default function ProductsManager({
  products,
  categories,
  symbol,
}: {
  products: Product[];
  categories: Category[];
  symbol: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return products;
    return products.filter((product) => product.name.toLowerCase().includes(term));
  }, [products, search]);

  const categoryName = (id: string | null) =>
    categories.find((category) => category.id === id)?.name || 'Sin categoría';

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function startCreate() {
    setEditingId(null);
    setForm(EMPTY);
    setError('');
    setNotice('');
    setOpen(true);
  }

  function startEdit(product: Product) {
    setEditingId(product.id);
    setForm({
      name: product.name,
      description: product.description,
      price: String(product.price),
      compareAtPrice: product.compareAtPrice ? String(product.compareAtPrice) : '',
      categoryId: product.categoryId || '',
      stock: String(product.stock),
      imageUrl: product.imageUrl,
      featured: product.featured,
      active: product.active,
    });
    setError('');
    setNotice('');
    setOpen(true);
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const payload = {
        name: form.name,
        description: form.description,
        price: Number(form.price),
        compareAtPrice: form.compareAtPrice ? Number(form.compareAtPrice) : null,
        categoryId: form.categoryId || null,
        stock: Number(form.stock),
        imageUrl: form.imageUrl,
        featured: form.featured,
        active: form.active,
      };
      const res = await fetch(
        editingId ? `/api/admin/products/${editingId}` : '/api/admin/products',
        {
          method: editingId ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        },
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || 'No pudimos guardar el producto.');
      setNotice(editingId ? 'Producto actualizado.' : 'Producto creado.');
      setOpen(false);
      setForm(EMPTY);
      setEditingId(null);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar.');
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(product: Product) {
    setError('');
    try {
      const res = await fetch(`/api/admin/products/${product.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: !product.active }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json?.error || 'No pudimos actualizar el producto.');
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al actualizar.');
    }
  }

  async function remove(product: Product) {
    if (!window.confirm(`¿Eliminar "${product.name}"? Esta acción no se puede deshacer.`)) return;
    setError('');
    try {
      const res = await fetch(`/api/admin/products/${product.id}`, { method: 'DELETE' });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json?.error || 'No pudimos eliminar el producto.');
      }
      setNotice('Producto eliminado.');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al eliminar.');
    }
  }

  return (
    <>
      <header className="admin-head">
        <div>
          <h1>Productos</h1>
          <p className="muted">{products.length} productos en el catálogo</p>
        </div>
        <button type="button" className="btn btn-gold btn-sm" onClick={startCreate}>
          Nuevo producto
        </button>
      </header>

      {notice && <div className="notice notice-ok">{notice}</div>}
      {error && <div className="notice notice-error">{error}</div>}

      <div className="toolbar">
        <input
          className="input"
          placeholder="Buscar producto…"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Producto</th>
              <th>Categoría</th>
              <th className="ta-right">Precio</th>
              <th className="ta-right">Stock</th>
              <th>Estado</th>
              <th className="ta-right">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((product) => (
              <tr key={product.id}>
                <td>
                  <div className="table-product">
                    <span className="table-thumb">
                      {product.imageUrl ? <img src={product.imageUrl} alt="" /> : null}
                    </span>
                    <div>
                      <strong>{product.name}</strong>
                      <small>{product.featured ? 'Destacado' : 'Catálogo'}</small>
                    </div>
                  </div>
                </td>
                <td>{categoryName(product.categoryId)}</td>
                <td className="ta-right">
                  {formatPrice(product.price, symbol)}
                  {product.compareAtPrice ? (
                    <small className="strike">{formatPrice(product.compareAtPrice, symbol)}</small>
                  ) : null}
                </td>
                <td className="ta-right">{product.stock}</td>
                <td>
                  <span className={`badge ${product.active ? 'badge-ok' : 'badge-out'}`}>
                    {product.active ? 'Publicado' : 'Oculto'}
                  </span>
                </td>
                <td className="ta-right">
                  <div className="row-actions">
                    <button type="button" className="btn btn-ghost btn-xs" onClick={() => startEdit(product)}>
                      Editar
                    </button>
                    <button type="button" className="btn btn-ghost btn-xs" onClick={() => toggleActive(product)}>
                      {product.active ? 'Ocultar' : 'Publicar'}
                    </button>
                    <button type="button" className="btn btn-ghost btn-xs danger" onClick={() => remove(product)}>
                      Eliminar
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6}>
                  <p className="muted ta-center">No hay productos que coincidan.</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {open && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal">
            <h2>{editingId ? 'Editar producto' : 'Nuevo producto'}</h2>
            <form onSubmit={submit} className="form-grid">
              <div className="field">
                <label htmlFor="p-name">Nombre</label>
                <input
                  id="p-name"
                  className="input"
                  required
                  value={form.name}
                  onChange={(event) => update('name', event.target.value)}
                />
              </div>
              <div className="form-row">
                <div className="field">
                  <label htmlFor="p-price">Precio</label>
                  <input
                    id="p-price"
                    className="input"
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={form.price}
                    onChange={(event) => update('price', event.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="p-compare">Precio anterior (oferta)</label>
                  <input
                    id="p-compare"
                    className="input"
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.compareAtPrice}
                    onChange={(event) => update('compareAtPrice', event.target.value)}
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="field">
                  <label htmlFor="p-category">Categoría</label>
                  <select
                    id="p-category"
                    className="input"
                    value={form.categoryId}
                    onChange={(event) => update('categoryId', event.target.value)}
                  >
                    <option value="">Sin categoría</option>
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="p-stock">Stock</label>
                  <input
                    id="p-stock"
                    className="input"
                    type="number"
                    min="0"
                    step="1"
                    value={form.stock}
                    onChange={(event) => update('stock', event.target.value)}
                  />
                </div>
              </div>
              <ImageField
                label="Imagen principal"
                value={form.imageUrl}
                onChange={(url) => update('imageUrl', url)}
                hint="Sube una foto desde tu celular o computadora."
              />
              <div className="field">
                <label htmlFor="p-desc">Descripción</label>
                <textarea
                  id="p-desc"
                  className="input"
                  rows={4}
                  value={form.description}
                  onChange={(event) => update('description', event.target.value)}
                />
              </div>
              <div className="check-row">
                <label className="check">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(event) => update('featured', event.target.checked)}
                  />
                  <span>Destacado en la página principal</span>
                </label>
                <label className="check">
                  <input
                    type="checkbox"
                    checked={form.active}
                    onChange={(event) => update('active', event.target.checked)}
                  />
                  <span>Publicado en la tienda</span>
                </label>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)} disabled={saving}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-gold" disabled={saving}>
                  {saving ? 'Guardando…' : editingId ? 'Guardar cambios' : 'Crear producto'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
