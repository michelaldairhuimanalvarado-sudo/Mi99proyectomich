import Link from 'next/link';
import { notFound } from 'next/navigation';
import AddToCart from '@/components/add-to-cart';
import ProductCard from '@/components/product-card';
import { getPublicSettings, getStore } from '@/lib/store';
import { DEFAULT_SETTINGS } from '@/lib/defaults';
import { formatPrice } from '@/lib/format';
import type { Category, Product, Settings } from '@/lib/types';

export default async function ProductoPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  let settings: Settings = DEFAULT_SETTINGS;
  let product: Product | null = null;
  let categories: Category[] = [];
  let related: Product[] = [];

  try {
    const store = await getStore();
    settings = await getPublicSettings();
    product = await store.getProductBySlug(slug);
    if (product) {
      categories = await store.listCategories();
      const others = await store.listProducts({ categoryId: product.categoryId ?? undefined, limit: 5 });
      related = others.filter((item) => item.id !== product?.id).slice(0, 4);
    }
  } catch {
    product = null;
  }

  if (!product) notFound();

  const symbol = settings.currencySymbol || '$';
  const category = categories.find((item) => item.id === product?.categoryId);
  const hasOffer = Boolean(product.compareAtPrice && product.compareAtPrice > product.price);
  const categoryName = new Map(categories.map((item) => [item.id, item.name]));
  const gallery = [product.imageUrl, ...(product.images || [])].filter(Boolean).slice(0, 4);

  return (
    <div className="container">
      <nav className="small muted" style={{ paddingTop: 20, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <Link href="/">Inicio</Link>
        <span>/</span>
        <Link href="/tienda">Tienda</Link>
        {category ? (
          <>
            <span>/</span>
            <Link href={`/tienda?categoria=${encodeURIComponent(category.slug)}`}>{category.name}</Link>
          </>
        ) : null}
      </nav>

      <section className="product-detail">
        <div style={{ display: 'grid', gap: 12 }}>
          <div className="product-gallery">
            {gallery[0] ? <img src={gallery[0]} alt={product.name} /> : null}
          </div>
          {gallery.length > 1 ? (
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {gallery.slice(1).map((image, index) => (
                <div
                  key={`${image}-${index}`}
                  style={{ width: 74, height: 74, borderRadius: 10, overflow: 'hidden', border: '1px solid var(--border-soft)' }}
                >
                  <img src={image} alt={`${product.name} ${index + 2}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
              ))}
            </div>
          ) : null}
        </div>

        <div className="product-info">
          {category ? <p className="eyebrow">{category.name}</p> : null}
          <h1>{product.name}</h1>
          <div className="product-price">
            <span className="price">{formatPrice(product.price, symbol)}</span>
            {hasOffer ? <span className="price-old">{formatPrice(product.compareAtPrice, symbol)}</span> : null}
            {hasOffer ? (
              <span className="pill pill-pagado">
                -{Math.round(((Number(product.compareAtPrice) - product.price) / Number(product.compareAtPrice)) * 100)}%
              </span>
            ) : null}
          </div>
          <p className="muted" style={{ whiteSpace: 'pre-line' }}>{product.description}</p>

          <div className="divider" />

          <AddToCart product={product} />

          <div className="divider" />

          <div className="meta-list">
            <span>{product.stock > 0 ? `Disponible · ${product.stock} unidades` : 'Temporalmente agotado'}</span>
            <span>Envío gratis {settings.freeShippingThreshold > 0 ? `desde ${formatPrice(settings.freeShippingThreshold, symbol)}` : 'en piezas seleccionadas'}</span>
            <span>Pago seguro · Devoluciones en 30 días</span>
            {settings.whatsapp ? (
              <a href={`https://wa.me/${settings.whatsapp.replace(/[^\d]/g, '')}`} target="_blank" rel="noreferrer" className="link-gold">
                Consultar por WhatsApp
              </a>
            ) : null}
          </div>
        </div>
      </section>

      {related.length > 0 ? (
        <section className="section">
          <div className="section-head">
            <div>
              <p className="eyebrow">Combina con</p>
              <h2>También te puede gustar</h2>
            </div>
          </div>
          <div className="product-grid">
            {related.map((item) => (
              <ProductCard
                key={item.id}
                product={item}
                symbol={symbol}
                categoryName={item.categoryId ? categoryName.get(item.categoryId) : undefined}
              />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
