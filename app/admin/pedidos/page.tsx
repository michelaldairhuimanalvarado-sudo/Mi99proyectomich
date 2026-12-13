import OrdersManager from '@/components/admin/orders-manager';
import { getStore, getPublicSettings } from '@/lib/store';

export const dynamic = 'force-dynamic';

export default async function AdminOrdersPage() {
  const store = await getStore();
  const [orders, settings] = await Promise.all([store.listOrders(), getPublicSettings()]);
  return <OrdersManager orders={orders} symbol={settings.currencySymbol || '$'} />;
}
