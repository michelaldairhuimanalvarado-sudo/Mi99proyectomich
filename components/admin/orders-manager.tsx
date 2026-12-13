'use client';

import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { formatDate, formatPrice } from '@/lib/format';
import { ORDER_STATUSES, type Order, type OrderStatus } from '@/lib/types';

export default function OrdersManager({ orders, symbol }: { orders: Order[]; symbol: string }) {
  const router = useRouter();
  const [filter, setFilter] = useState<'todos' | OrderStatus>('todos');
  const [openId, setOpenId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const visible = useMemo(
    () => (filter === 'todos' ? orders : orders.filter((order) => order.status === filter)),
    [orders, filter],
  );

  async function changeStatus(order: Order, status: OrderStatus) {
    setBusyId(order.id);
    setError('');
    setNotice('');
    try {
      const res = await fetch(`/api/admin/orders/${order.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || 'No pudimos actualizar el pedido.');
      setNotice(`Pedido ${order.code} marcado como ${status}.`);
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
          <h1>Pedidos</h1>
          <p className="muted">{orders.length} pedidos registrados</p>
        </div>
        <div className="filter-row">
          <button
            type="button"
            className={`chip${filter === 'todos' ? ' active' : ''}`}
            onClick={() => setFilter('todos')}
          >
            Todos
          </button>
          {ORDER_STATUSES.map((status) => (
            <button
              key={status}
              type="button"
              className={`chip${filter === status ? ' active' : ''}`}
              onClick={() => setFilter(status)}
            >
              {status}
            </button>
          ))}
        </div>
      </header>

      {notice && <div className="notice notice-ok">{notice}</div>}
      {error && <div className="notice notice-error">{error}</div>}

      {visible.length === 0 ? (
        <div className="empty">
          <h3>Sin pedidos en esta vista</h3>
          <p>Cuando un cliente compre, el pedido aparecerá aquí con todos sus datos.</p>
        </div>
      ) : (
        <div className="order-list">
          {visible.map((order) => (
            <article key={order.id} className="order-card">
              <div className="order-top">
                <div>
                  <strong>{order.code}</strong>
                  <small>{formatDate(order.createdAt)} · {order.paymentMethod}</small>
                </div>
                <span className={`badge status-${order.status}`}>{order.status}</span>
                <strong className="order-total">{formatPrice(order.total, symbol)}</strong>
              </div>

              <div className="order-meta">
                <span><strong>Cliente:</strong> {order.customerName}</span>
                <span><strong>Correo:</strong> {order.customerEmail}</span>
                {order.customerPhone && <span><strong>Teléfono:</strong> {order.customerPhone}</span>}
                <span><strong>Dirección:</strong> {order.address}{order.city ? `, ${order.city}` : ''}</span>
              </div>

              <ul className="order-items">
                {order.items.map((item) => (
                  <li key={`${order.id}-${item.productId}`}>
                    <span className="table-thumb">
                      {item.imageUrl ? <img src={item.imageUrl} alt="" /> : null}
                    </span>
                    <span className="oi-name">{item.name}</span>
                    <span className="oi-qty">x{item.quantity}</span>
                    <span className="oi-price">{formatPrice(item.price * item.quantity, symbol)}</span>
                  </li>
                ))}
              </ul>

              <div className="order-foot">
                <div className="order-sums">
                  <span>Subtotal: {formatPrice(order.subtotal, symbol)}</span>
                  <span>Envío: {formatPrice(order.shipping, symbol)}</span>
                  {order.notes && <span className="order-notes">Nota: {order.notes}</span>}
                </div>
                <div className="order-actions">
                  <select
                    className="input input-sm"
                    value={order.status}
                    disabled={busyId === order.id}
                    onChange={(event) => changeStatus(order, event.target.value as OrderStatus)}
                    aria-label={`Estado del pedido ${order.code}`}
                  >
                    {ORDER_STATUSES.map((status) => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="btn btn-ghost btn-xs"
                    onClick={() => setOpenId(openId === order.id ? null : order.id)}
                  >
                    {openId === order.id ? 'Ocultar detalle' : 'Ver detalle'}
                  </button>
                </div>
              </div>

              {openId === order.id && (
                <div className="order-detail">
                  <p><strong>ID interno:</strong> {order.id}</p>
                  <p><strong>Cliente registrado:</strong> {order.userId ? 'Sí' : 'Compra como invitado del sistema'}</p>
                  <p><strong>Ciudad:</strong> {order.city || '—'}</p>
                  <p><strong>Método de pago:</strong> {order.paymentMethod}</p>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </>
  );
}
