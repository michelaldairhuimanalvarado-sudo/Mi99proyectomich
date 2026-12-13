'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useCart } from './cart-provider';
import { formatPrice } from '@/lib/format';
import type { PaymentMethod } from '@/lib/types';

type Props = {
  symbol: string;
  shippingCost: number;
  freeShippingThreshold: number;
  paymentMethods: PaymentMethod[];
  user: { name: string; email: string; phone: string; address: string; city: string };
};

export default function CheckoutForm({ symbol, shippingCost, freeShippingThreshold, paymentMethods, user }: Props) {
  const { lines, subtotal, clear, ready } = useCart();
  const [form, setForm] = useState({
    customerName: user.name,
    customerEmail: user.email,
    customerPhone: user.phone,
    address: user.address,
    city: user.city,
    notes: '',
    paymentMethod: paymentMethods[0]?.id || '',
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [orderCode, setOrderCode] = useState<string | null>(null);

  const shipping = freeShippingThreshold > 0 && subtotal >= freeShippingThreshold ? 0 : shippingCost;
  const total = subtotal + shipping;

  function update(field: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    if (lines.length === 0) {
      setError('Tu carrito está vacío.');
      return;
    }
    if (!form.customerName.trim() || !form.customerEmail.trim() || !form.address.trim()) {
      setError('Completa tu nombre, correo y dirección de envío.');
      return;
    }
    if (!form.paymentMethod) {
      setError('Selecciona un método de pago.');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          items: lines.map((line) => ({ productId: line.productId, quantity: line.quantity })),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data?.error || 'No pudimos procesar tu pedido.');
        return;
      }
      clear();
      setOrderCode(data.order?.code || 'OK');
    } catch {
      setError('Error de conexión. Intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  }

  if (orderCode) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: 40 }}>
        <p className="eyebrow">Pedido confirmado</p>
        <h2 style={{ fontSize: '1.8rem', marginBottom: 10 }}>¡Gracias por tu compra!</h2>
        <p className="muted">
          Tu pedido <strong style={{ color: 'var(--gold-soft)' }}>{orderCode}</strong> fue registrado correctamente.
        </p>
        <p className="muted small" style={{ marginTop: 8 }}>
          Te contactaremos para coordinar el pago y el envío.
        </p>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 22, flexWrap: 'wrap' }}>
          <Link href="/cuenta" className="btn btn-gold">
            Ver mis pedidos
          </Link>
          <Link href="/tienda" className="btn">
            Seguir comprando
          </Link>
        </div>
      </div>
    );
  }

  if (!ready) return <p className="muted">Cargando…</p>;

  if (lines.length === 0) {
    return (
      <div className="empty">
        <h3>No hay productos para comprar</h3>
        <p>Añade piezas a tu carrito para continuar.</p>
        <Link href="/tienda" className="btn btn-gold btn-sm" style={{ marginTop: 16 }}>
          Ir a la tienda
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="cart-layout">
      <div style={{ display: 'grid', gap: 16 }}>
        <div className="card">
          <h3 style={{ fontSize: '1.15rem', marginBottom: 14 }}>Datos de envío</h3>
          {error ? <div className="alert alert-error">{error}</div> : null}
          <div className="form-grid">
            <div className="field">
              <label htmlFor="customerName">Nombre completo</label>
              <input id="customerName" value={form.customerName} onChange={(event) => update('customerName', event.target.value)} required />
            </div>
            <div className="field">
              <label htmlFor="customerEmail">Correo</label>
              <input id="customerEmail" type="email" value={form.customerEmail} onChange={(event) => update('customerEmail', event.target.value)} required />
            </div>
            <div className="field">
              <label htmlFor="customerPhone">Teléfono / WhatsApp</label>
              <input id="customerPhone" value={form.customerPhone} onChange={(event) => update('customerPhone', event.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="city">Ciudad</label>
              <input id="city" value={form.city} onChange={(event) => update('city', event.target.value)} />
            </div>
          </div>
          <div className="field">
            <label htmlFor="address">Dirección de envío</label>
            <input id="address" value={form.address} onChange={(event) => update('address', event.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="notes">Notas (opcional)</label>
            <textarea id="notes" rows={2} value={form.notes} onChange={(event) => update('notes', event.target.value)} />
          </div>
        </div>

        <div className="card">
          <h3 style={{ fontSize: '1.15rem', marginBottom: 6 }}>Método de pago</h3>
          <p className="small muted" style={{ marginBottom: 12 }}>
            Elige cómo deseas pagar. Coordinaremos los detalles por correo o WhatsApp.
          </p>
          <div style={{ display: 'grid', gap: 10 }}>
            {paymentMethods.length === 0 ? (
              <p className="small muted">No hay métodos de pago habilitados. Contacta a la tienda.</p>
            ) : null}
            {paymentMethods.map((method) => (
              <label
                key={method.id}
                htmlFor={`pay-${method.id}`}
                style={{
                  display: 'flex',
                  gap: 12,
                  alignItems: 'flex-start',
                  padding: 12,
                  borderRadius: 10,
                  border: `1px solid ${form.paymentMethod === method.id ? 'var(--border)' : 'var(--border-soft)'}`,
                  background: form.paymentMethod === method.id ? 'rgba(212,175,55,0.06)' : 'transparent',
                  textTransform: 'none',
                  letterSpacing: 0,
                  fontSize: 14,
                  color: 'var(--text)',
                  marginBottom: 0,
                  cursor: 'pointer',
                }}
              >
                <input
                  id={`pay-${method.id}`}
                  type="radio"
                  name="paymentMethod"
                  value={method.id}
                  checked={form.paymentMethod === method.id}
                  onChange={() => update('paymentMethod', method.id)}
                  style={{ width: 'auto', marginTop: 3 }}
                />
                <span>
                  <strong style={{ display: 'block', fontWeight: 500 }}>{method.name}</strong>
                  <span className="small muted">{method.description}</span>
                </span>
              </label>
            ))}
          </div>
        </div>
      </div>

      <aside className="card summary">
        <h3 style={{ fontSize: '1.2rem', marginBottom: 12 }}>Tu pedido</h3>
        {lines.map((line) => (
          <div className="summary-row" key={line.productId}>
            <span>
              {line.quantity} × {line.name}
            </span>
            <strong>{formatPrice(line.price * line.quantity, symbol)}</strong>
          </div>
        ))}
        <div className="summary-row" style={{ borderTop: '1px solid var(--border-soft)', paddingTop: 10, marginTop: 6 }}>
          <span>Envío</span>
          <strong>{shipping === 0 ? 'Gratis' : formatPrice(shipping, symbol)}</strong>
        </div>
        <div className="summary-total">
          <span>Total</span>
          <span>{formatPrice(total, symbol)}</span>
        </div>
        <button type="submit" className="btn btn-gold btn-block" style={{ marginTop: 18 }} disabled={loading}>
          {loading ? 'Procesando…' : 'Confirmar pedido'}
        </button>
        <Link href="/carrito" className="btn btn-ghost btn-block btn-sm" style={{ marginTop: 10 }}>
          Volver al carrito
        </Link>
      </aside>
    </form>
  );
}
