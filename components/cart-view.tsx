'use client';

import Link from 'next/link';
import { useCart } from './cart-provider';
import { formatPrice } from '@/lib/format';

export default function CartView({
  symbol,
  shippingCost,
  freeShippingThreshold,
}: {
  symbol: string;
  shippingCost: number;
  freeShippingThreshold: number;
}) {
  const { lines, subtotal, setQuantity, remove, ready, clear } = useCart();

  if (!ready) {
    return <p className="muted">Cargando carrito…</p>;
  }

  if (lines.length === 0) {
    return (
      <div className="empty">
        <h3>Tu carrito está vacío</h3>
        <p>Descubre nuestras piezas seleccionadas y empieza tu colección.</p>
        <Link href="/tienda" className="btn btn-gold btn-sm" style={{ marginTop: 16 }}>
          Explorar la tienda
        </Link>
      </div>
    );
  }

  const shipping =
    freeShippingThreshold > 0 && subtotal >= freeShippingThreshold ? 0 : shippingCost;
  const total = subtotal + shipping;

  return (
    <div className="cart-layout">
      <div className="card">
        {lines.map((line) => (
          <div className="cart-row" key={line.productId}>
            <Link href={`/producto/${line.slug}`}>
              {line.imageUrl ? (
                <img className="cart-thumb" src={line.imageUrl} alt={line.name} />
              ) : (
                <div className="cart-thumb" />
              )}
            </Link>
            <div style={{ minWidth: 0 }}>
              <Link href={`/producto/${line.slug}`} style={{ fontSize: 14 }}>
                {line.name}
              </Link>
              <p className="muted small" style={{ marginTop: 4 }}>
                {formatPrice(line.price, symbol)} c/u
              </p>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginTop: 8, flexWrap: 'wrap' }}>
                <div className="qty-control">
                  <button type="button" aria-label="Reducir" onClick={() => setQuantity(line.productId, line.quantity - 1)}>
                    −
                  </button>
                  <span>{line.quantity}</span>
                  <button type="button" aria-label="Aumentar" onClick={() => setQuantity(line.productId, line.quantity + 1)}>
                    +
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => remove(line.productId)}
                  className="small"
                  style={{ background: 'none', border: 'none', color: 'var(--muted)', padding: 0 }}
                >
                  Quitar
                </button>
              </div>
            </div>
            <div style={{ textAlign: 'right', color: 'var(--gold-soft)' }}>
              {formatPrice(line.price * line.quantity, symbol)}
            </div>
          </div>
        ))}
        <div style={{ marginTop: 14 }}>
          <button type="button" className="btn btn-ghost btn-sm" onClick={clear}>
            Vaciar carrito
          </button>
        </div>
      </div>

      <aside className="card summary">
        <h3 style={{ fontSize: '1.2rem', marginBottom: 12 }}>Resumen</h3>
        <div className="summary-row">
          <span>Subtotal</span>
          <strong>{formatPrice(subtotal, symbol)}</strong>
        </div>
        <div className="summary-row">
          <span>Envío</span>
          <strong>{shipping === 0 ? 'Gratis' : formatPrice(shipping, symbol)}</strong>
        </div>
        <div className="summary-total">
          <span>Total</span>
          <span>{formatPrice(total, symbol)}</span>
        </div>
        {freeShippingThreshold > 0 && subtotal < freeShippingThreshold ? (
          <p className="small muted" style={{ marginTop: 10 }}>
            Añade {formatPrice(freeShippingThreshold - subtotal, symbol)} más y el envío es gratis.
          </p>
        ) : null}
        <Link href="/checkout" className="btn btn-gold btn-block" style={{ marginTop: 18 }}>
          Finalizar compra
        </Link>
        <Link href="/tienda" className="btn btn-ghost btn-block btn-sm" style={{ marginTop: 10 }}>
          Seguir comprando
        </Link>
      </aside>
    </div>
  );
}
