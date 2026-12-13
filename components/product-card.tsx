'use client';

import Link from 'next/link';
import type { Product } from '@/lib/types';
import { formatPrice } from '@/lib/format';
import { useCart } from './cart-provider';

export default function ProductCard({
  product,
  categoryName,
  symbol,
}: {
  product: Product;
  categoryName?: string;
  symbol: string;
}) {
  const { add } = useCart();
  const hasOffer = Boolean(product.compareAtPrice && product.compareAtPrice > product.price);
  const outOfStock = product.stock <= 0;

  return (
    <article className="product-card">
      <Link href={`/producto/${product.slug}`} className="product-media" aria-label={product.name}>
        {hasOffer ? <span className="badge badge-offer">Oferta</span> : null}
        {product.featured && !hasOffer ? <span className="badge">Destacado</span> : null}
        {outOfStock ? <span className="badge badge-out" style={{ left: 'auto', right: 10 }}>Agotado</span> : null}
        {product.imageUrl ? (
          <img src={product.imageUrl} alt={product.name} loading="lazy" />
        ) : (
          <div style={{ width: '100%', height: '100%', display: 'grid', placeItems: 'center', color: '#4a463f' }}>
            MICH LUXE
          </div>
        )}
      </Link>
      <div className="product-body">
        {categoryName ? <span className="product-cat">{categoryName}</span> : null}
        <Link href={`/producto/${product.slug}`} className="product-name">
          {product.name}
        </Link>
        <div className="price-row">
          <span className="price">{formatPrice(product.price, symbol)}</span>
          {hasOffer ? <span className="price-old">{formatPrice(product.compareAtPrice, symbol)}</span> : null}
        </div>
        <div className="product-actions">
          <button
            type="button"
            className="btn btn-gold"
            disabled={outOfStock}
            onClick={() =>
              add({
                productId: product.id,
                slug: product.slug,
                name: product.name,
                price: product.price,
                imageUrl: product.imageUrl,
              })
            }
          >
            {outOfStock ? 'Agotado' : 'Comprar'}
          </button>
          <Link href={`/producto/${product.slug}`} className="btn btn-ghost">
            Ver
          </Link>
        </div>
      </div>
    </article>
  );
}
