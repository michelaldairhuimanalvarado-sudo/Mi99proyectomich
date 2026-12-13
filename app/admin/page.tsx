import Link from 'next/link';
import { getStore, getPublicSettings } from '@/lib/store';
import { formatDate, formatPrice } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default async function AdminHomePage() {
  const store = await getStore();
  const [products, categories, orders, users, settings] = await Promise.all([
    store.listProducts({ includeInactive: true }),
    store.listCategories(),
    store.listOrders(),
    store.listUsers(),
    getPublicSettings(),
  ]);

  const symbol = settings.currencySymbol || '$';
  const revenue = orders
    .filter((order) => order.status !== 'cancelado')
    .reduce((sum, order) => sum + order.total, 0);
  const pending = orders.filter((order) => order.status === 'pendiente').length;
  const customers = users.filter((user) => user.role === 'customer').length;
  const admins = users.filter((user) => user.role === 'admin').length;
  const lowStock = products.filter((product) => product.active && product.stock <= 3).length;
  const recent = orders.slice(0, 6);

  return (
    <>
      <header className="admin-head">
        <div>
          <h1>Resumen de la tienda</h1>
          <p className="muted">
            {settings.storeName} · {store.backend === 'supabase' ? 'Datos en Supabase' : 'Datos locales (temporal)'}
          </p>
        </div>
        <Link href="/admin/productos" className="btn btn-gold btn-sm">Añadir producto</Link>
      </header>

      {settings.maintenanceMode && (
        <div className="notice notice-warn">
          <strong>Modo mantenimiento activo.</strong> Los clientes ven la página de mantenimiento.{' '}
          <Link href="/admin/ajustes">Desactivar</Link>
        </div>
      )}

      {store.backend === 'local' && (
        <div className="notice">
          Supabase no está conectado, así que los cambios se guardan en un archivo local del servidor.
          Conecta Supabase en <strong>Settings → Supabase</strong> y ejecuta <code>supabase/schema.sql</code> para
          conservar los datos de forma permanente.
        </div>
      )}

      <section className="stat-grid">
        <div className="stat"><span>Ingresos</span><strong>{formatPrice(revenue, symbol)}</strong></div>
        <div className="stat"><span>Pedidos</span><strong>{orders.length}</strong></div>
        <div className="stat"><span>Pendientes</span><strong>{pending}</strong></div>
        <div className="stat"><span>Productos</span><strong>{products.length}</strong></div>
        <div className="stat"><span>Categorías</span><strong>{categories.length}</strong></div>
        <div className="stat"><span>Clientes</span><strong>{customers}</strong></div>
        <div className="stat"><span>Administradores</span><strong>{admins}</strong></div>
        <div className="stat"><span>Stock bajo</span><strong>{lowStock}</strong></div>
      </section>

      <section className="admin-block">
        <div className="admin-block-head">
          <h2>Últimos pedidos</h2>
          <Link href="/admin/pedidos" className="link-gold">Ver todos</Link>
        </div>
        {recent.length === 0 ? (
          <p className="muted">Todavía no hay pedidos registrados.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Cliente</th>
                  <th>Fecha</th>
                  <th>Estado</th>
                  <th className="ta-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((order) => (
                  <tr key={order.id}>
                    <td>{order.code}</td>
                    <td>{order.customerName}</td>
                    <td>{formatDate(order.createdAt)}</td>
                    <td><span className={`badge status-${order.status}`}>{order.status}</span></td>
                    <td className="ta-right">{formatPrice(order.total, symbol)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="admin-block">
        <div className="admin-block-head">
          <h2>Accesos rápidos</h2>
        </div>
        <div className="quick-grid">
          <Link href="/admin/productos" className="quick-card">
            <strong>Productos</strong>
            <span>Crear, editar, precios y stock</span>
          </Link>
          <Link href="/admin/categorias" className="quick-card">
            <strong>Categorías</strong>
            <span>Imágenes y orden de la tienda</span>
          </Link>
          <Link href="/admin/pedidos" className="quick-card">
            <strong>Pedidos</strong>
            <span>Estados, pagos y entregas</span>
          </Link>
          <Link href="/admin/ajustes" className="quick-card">
            <strong>Ajustes</strong>
            <span>Banner, logo, colores y pagos</span>
          </Link>
        </div>
      </section>
    </>
  );
}
