import Link from 'next/link';
import { redirect } from 'next/navigation';
import ProfileForm from '@/components/profile-form';
import LogoutButton from '@/components/logout-button';
import { getCurrentUser } from '@/lib/auth';
import { getPublicSettings, getStore } from '@/lib/store';
import { DEFAULT_SETTINGS } from '@/lib/defaults';
import { formatPrice } from '@/lib/format';
import type { Order } from '@/lib/types';

export const dynamic = 'force-dynamic';

function statusLabel(status: string) {
  return status.charAt(0).toUpperCase() + status.slice(1);
}

export default async function CuentaPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/cuenta');

  let settings = DEFAULT_SETTINGS;
  let orders: Order[] = [];
  try {
    settings = await getPublicSettings();
    const store = await getStore();
    orders = await store.listOrders(user.id);
  } catch {
    orders = [];
  }

  const symbol = settings.currencySymbol || '$';
  const totalSpent = orders
    .filter((order) => order.status !== 'cancelado')
    .reduce((sum, order) => sum + order.total, 0);

  return (
    <div className="container">
      <section className="section-tight" style={{ display: 'flex', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap', alignItems: 'flex-end' }}>
        <div>
          <p className="eyebrow">Mi cuenta</p>
          <h1 style={{ fontSize: 'clamp(1.7rem, 4vw, 2.4rem)' }}>Hola, {user.name.split(' ')[0]}</h1>
          <p className="muted small" style={{ marginTop: 6 }}>{user.email}</p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {user.role === 'admin' ? (
            <Link href="/admin" className="btn btn-gold btn-sm">
              Panel de administración
            </Link>
          ) : null}
          <LogoutButton />
        </div>
      </section>

      <div className="stat-grid" style={{ marginBottom: 22 }}>
        <div className="stat">
          <span>Pedidos</span>
          <strong>{orders.length}</strong>
        </div>
        <div className="stat">
          <span>Total comprado</span>
          <strong>{formatPrice(totalSpent, symbol)}</strong>
        </div>
        <div className="stat">
          <span>Miembro desde</span>
          <strong style={{ fontSize: '1.05rem' }}>{new Date(user.createdAt).toLocaleDateString('es-ES')}</strong>
        </div>
      </div>

      <div className="cart-layout">
        <div style={{ display: 'grid', gap: 16 }}>
          <div className="card">
            <h3 style={{ fontSize: '1.2rem', marginBottom: 12 }}>Historial de compras</h3>
            {orders.length === 0 ? (
              <div className="empty" style={{ padding: 30 }}>
                <p>Todavía no tienes pedidos.</p>
                <Link href="/tienda" className="btn btn-gold btn-sm" style={{ marginTop: 14 }}>
                  Descubrir la colección
                </Link>
              </div>
            ) : (
              <div style={{ display: 'grid', gap: 12 }}>
                {orders.map((order) => (
                  <div
                    key={order.id}
                    style={{ border: '1px solid var(--border-soft)', borderRadius: 12, padding: 14, display: 'grid', gap: 8 }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                      <div>
                        <strong style={{ letterSpacing: '0.06em' }}>{order.code}</strong>
                        <p className="small muted">{new Date(order.createdAt).toLocaleString('es-ES')}</p>
                      </div>
                      <span className={`pill pill-${order.status}`}>{statusLabel(order.status)}</span>
                    </div>
                    <div className="small muted">
                      {order.items.map((item) => `${item.quantity} × ${item.name}`).join(' · ')}
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                      <span className="small muted">Pago: {order.paymentMethod}</span>
                      <strong style={{ color: 'var(--gold-soft)' }}>{formatPrice(order.total, symbol)}</strong>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div style={{ display: 'grid', gap: 16 }}>
          <ProfileForm
            user={{ name: user.name, email: user.email, phone: user.phone, address: user.address, city: user.city }}
          />
          <div className="card">
            <h3 style={{ fontSize: '1.05rem', marginBottom: 8 }}>Dirección de envío</h3>
            <p className="small muted">
              {user.address || 'Aún no registras una dirección.'}
              {user.city ? `, ${user.city}` : ''}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
