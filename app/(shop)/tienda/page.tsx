import Link from 'next/link';
import ProductCard from '@/components/product-card';
import { getPublicSettings, getStore } from '@/lib/store';
import { DEFAULT_SETTINGS } from '@/lib/defaults';
import type { Category, Product, ProductFilter, Settings } from '@/lib/types';

type SearchParams = {
  q?: string;
  categoria?: string;
  oferta?: string;
  orden?: string;
};

const SORTS: { value: NonNullable<ProductFilter['sort']>; label: string }[] = [
  { value: 'recent', label: 'Más recientes' },
  { value: 'price-asc', label: 'Precio: menor a mayor' },
  { value: 'price-desc', label: 'Precio: mayor a menor' },
  { value: 'name', label: 'Nombre A-Z' },
];

export default async function TiendaPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const q = (params.q || '').trim();
  const categoria = params.categoria || '';
  const soloOfertas = params.oferta === '1';
  const orden = SORTS.find((item) => item.value === params.orden)?.value || 'recent';

  let settings: Settings = DEFAULT_SETTINGS;
  let categories: Category[] = [];
  let products: Product[] = [];
  let failed = false;

  try {
    settings = await getPublicSettings();
    const store = await getStore();
    categories = await store.listCategories();
    const category = categories.find((item) => item.slug === categoria);
    products = await store.listProducts({
      q: q || undefined,
      categoryId: category?.id,
      categorySlug: categoria || undefined,
      offers: soloOfertas || undefined,
      sort: orden,
    });
  } catch {
    failed = true;
  }

  const categoryName = new Map(categories.map((item) => [item.id, item.name]));
  const symbol = settings.currencySymbol || '$';
  const activeCategory = categories.find((item) => item.slug === categoria);

  return (
    <div className="container">
      <section className="section-tight">
        <p className="eyebrow">Catálogo</p>
        <h1 style={{ fontSize: 'clamp(1.7rem, 4vw, 2.4rem)' }}>
          {activeCategory ? activeCategory.name : soloOfertas ? 'Ofertas y promociones' : 'Toda la colección'}
        </h1>
        <p className="muted small" style={{ marginTop: 6 }}>
          {products.length} {products.length === 1 ? 'pieza disponible' : 'piezas disponibles'}
          {q ? ` para “${q}”` : ''}
        </p>
      </section>

      <section className="card" style={{ marginBottom: 22 }}>
        <form action="/tienda" method="get" style={{ display: 'grid', gap: 12 }}>
          <div className="search-bar">
            <input type="search" name="q" defaultValue={q} placeholder="Buscar por nombre o descripción…" aria-label="Buscar productos" />
            <button type="submit" className="btn btn-gold btn-sm">
              Buscar
            </button>
          </div>
          <div className="form-grid">
            <div>
              <label htmlFor="categoria">Categoría</label>
              <select id="categoria" name="categoria" defaultValue={categoria}>
                <option value="">Todas las categorías</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.slug}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="orden">Ordenar por</label>
              <select id="orden" name="orden" defaultValue={orden}>
                {SORTS.map((sort) => (
                  <option key={sort.value} value={sort.value}>
                    {sort.label}
                  </option>
                ))}
              </select>
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-end' }}>
              <label htmlFor="oferta" style={{ display: 'flex', alignItems: 'center', gap: 8, textTransform: 'none', letterSpacing: 0, fontSize: 13, marginBottom: 10 }}>
                <input type="checkbox" id="oferta" name="oferta" value="1" defaultChecked={soloOfertas} style={{ width: 'auto' }} />
                Solo ofertas
              </label>
            </div>
          </div>
        </form>
      </section>

      {categories.length > 0 ? (
        <div className="tabs">
          <Link href="/tienda" className={`tab${!categoria && !soloOfertas ? ' active' : ''}`}>
            Todo
          </Link>
          {categories.map((category) => (
            <Link
              key={category.id}
              href={`/tienda?categoria=${encodeURIComponent(category.slug)}`}
              className={`tab${categoria === category.slug ? ' active' : ''}`}
            >
              {category.name}
            </Link>
          ))}
          <Link href="/tienda?oferta=1" className={`tab${soloOfertas ? ' active' : ''}`}>
            Ofertas
          </Link>
        </div>
      ) : null}

      {failed ? (
        <div className="empty">
          <h3>No pudimos cargar el catálogo</h3>
          <p>Intenta de nuevo en unos instantes.</p>
        </div>
      ) : products.length === 0 ? (
        <div className="empty">
          <h3>Sin resultados</h3>
          <p>Prueba con otra búsqueda o revisa otra categoría.</p>
          <Link href="/tienda" className="btn btn-sm" style={{ marginTop: 14 }}>
            Ver todo el catálogo
          </Link>
        </div>
      ) : (
        <div className="product-grid">
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              symbol={symbol}
              categoryName={product.categoryId ? categoryName.get(product.categoryId) : undefined}
            />
          ))}
        </div>
      )}
    </div>
  );
}
