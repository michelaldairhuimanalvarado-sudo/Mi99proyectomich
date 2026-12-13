import Link from 'next/link';
import ProductCard from '@/components/product-card';
import { getPublicSettings, getStore } from '@/lib/store';
import { DEFAULT_SETTINGS } from '@/lib/defaults';
import type { Category, Product, Settings } from '@/lib/types';
import { formatPrice } from '@/lib/format';

type HomeData = {
  settings: Settings;
  categories: Category[];
  featured: Product[];
  offers: Product[];
  latest: Product[];
};

async function loadHome(): Promise<HomeData> {
  const settings = await getPublicSettings();
  const store = await getStore();
  const [categories, featured, offers, latest] = await Promise.all([
    store.listCategories(),
    store.listProducts({ featured: true, limit: 8 }),
    store.listProducts({ offers: true, limit: 4 }),
    store.listProducts({ limit: 8, sort: 'recent' }),
  ]);
  return { settings, categories, featured, offers, latest };
}

export default async function HomePage() {
  let data: HomeData;
  try {
    data = await loadHome();
  } catch {
    data = { settings: DEFAULT_SETTINGS, categories: [], featured: [], offers: [], latest: [] };
  }

  const { settings, categories, featured, offers, latest } = data;
  const categoryName = new Map(categories.map((category) => [category.id, category.name]));
  const symbol = settings.currencySymbol || '$';
  const freeShipping = settings.freeShippingThreshold > 0;

  return (
    <div className="container">
      <section className="hero">
        <div className="hero-media">
          {settings.bannerImageUrl ? (
            <img src={settings.bannerImageUrl} alt={settings.bannerTitle} />
          ) : null}
        </div>
        <div className="hero-content">
          <p className="eyebrow">{settings.storeName}</p>
          <h1>{settings.bannerTitle}</h1>
          <p>{settings.bannerSubtitle}</p>
          <div className="hero-actions">
            <Link href={settings.bannerCtaLink || '/tienda'} className="btn btn-gold">
              {settings.bannerCtaText || 'Explorar la colección'}
            </Link>
            <Link href="/tienda?oferta=1" className="btn">
              Ver ofertas
            </Link>
          </div>
        </div>
      </section>

      <section className="section-tight">
        <div className="card" style={{ display: 'grid', gap: 14 }}>
          <div>
            <p className="eyebrow">Bienvenido</p>
            <h2 style={{ fontSize: 'clamp(1.3rem, 2.6vw, 1.8rem)', marginBottom: 6 }}>{settings.welcomeTitle}</h2>
            <p className="muted" style={{ maxWidth: 720 }}>
              {settings.welcomeMessage}
            </p>
          </div>
          <form action="/tienda" method="get" role="search" className="search-bar">
            <input type="search" name="q" placeholder="Busca vestidos, perfumes, relojes…" aria-label="Buscar productos" />
            <button type="submit" className="btn btn-gold btn-sm">
              Buscar
            </button>
          </form>
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }} className="small muted">
            <span>✦ Envío gratis {freeShipping ? `desde ${formatPrice(settings.freeShippingThreshold, symbol)}` : 'en compras seleccionadas'}</span>
            <span>✦ Pago seguro</span>
            <span>✦ Devoluciones en 30 días</span>
          </div>
        </div>
      </section>

      {categories.length > 0 ? (
        <section className="section">
          <div className="section-head">
            <div>
              <p className="eyebrow">Colecciones</p>
              <h2>Categorías</h2>
            </div>
            <Link href="/tienda" className="link-gold">
              Ver todo
            </Link>
          </div>
          <div className="category-grid">
            {categories.map((category) => (
              <Link
                key={category.id}
                href={`/tienda?categoria=${encodeURIComponent(category.slug)}`}
                className="category-card"
              >
                {category.imageUrl ? <img src={category.imageUrl} alt={category.name} loading="lazy" /> : null}
                <span>{category.name}</span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {featured.length > 0 ? (
        <section className="section">
          <div className="section-head">
            <div>
              <p className="eyebrow">Selección MICH LUXE</p>
              <h2>Productos destacados</h2>
            </div>
            <Link href="/tienda" className="link-gold">
              Ver catálogo
            </Link>
          </div>
          <div className="product-grid">
            {featured.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                symbol={symbol}
                categoryName={product.categoryId ? categoryName.get(product.categoryId) : undefined}
              />
            ))}
          </div>
        </section>
      ) : null}

      {offers.length > 0 ? (
        <section className="section">
          <div className="section-head">
            <div>
              <p className="eyebrow">Por tiempo limitado</p>
              <h2>Ofertas y promociones</h2>
            </div>
            <Link href="/tienda?oferta=1" className="link-gold">
              Ver ofertas
            </Link>
          </div>
          <div className="product-grid">
            {offers.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                symbol={symbol}
                categoryName={product.categoryId ? categoryName.get(product.categoryId) : undefined}
              />
            ))}
          </div>
        </section>
      ) : null}

      <section className="section">
        <div className="section-head">
          <div>
            <p className="eyebrow">Catálogo</p>
            <h2>Novedades</h2>
          </div>
          <Link href="/tienda" className="link-gold">
            Ver todos los productos
          </Link>
        </div>
        {latest.length > 0 ? (
          <div className="product-grid">
            {latest.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                symbol={symbol}
                categoryName={product.categoryId ? categoryName.get(product.categoryId) : undefined}
              />
            ))}
          </div>
        ) : (
          <div className="empty">
            <h3>Pronto nuevas piezas</h3>
            <p>El catálogo se está preparando. Vuelve en unos minutos.</p>
          </div>
        )}
      </section>
    </div>
  );
}
