'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { Product } from '@/lib/types';
import { useCart } from './cart-provider';

export default function AddToCart({ product }: { product: Product }) {
  const { add } = useCart();
  const router = useRouter();
  const [qty, setQty] = useState(1);
  const outOfStock = product.stock <= 0;

  const line = {
    productId: product.id,
    slug: product.slug,
    name: product.name,
    price: product.price,
    imageUrl: product.imageUrl,
  };

  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
        <div className="qty-control">
          <button type="button" aria-label="Reducir cantidad" onClick={() => setQty((value) => Math.max(1, value - 1))}>
            −
          </button>
          <span aria-live="polite">{qty}</span>
          <button type="button" aria-label="Aumentar cantidad" onClick={() => setQty((value) => Math.min(99, value + 1))}>
            +
          </button>
        </div>
        <button
          type="button"
          className="btn btn-gold"
          style={{ flex: 1, minWidth: 180 }}
          disabled={outOfStock}
          onClick={() => add(line, qty)}
        >
          {outOfStock ? 'Producto agotado' : 'Añadir al carrito'}
        </button>
      </div>
      <button
        type="button"
        className="btn"
        disabled={outOfStock}
        onClick={() => {
          add(line, qty);
          router.push('/checkout');
        }}
      >
        Comprar ahora
      </button>
    </div>
  );
}
