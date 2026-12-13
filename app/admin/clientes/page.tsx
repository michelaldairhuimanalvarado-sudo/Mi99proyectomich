import CustomersManager from '@/components/admin/customers-manager';
import { getCurrentUser } from '@/lib/auth';
import { getStore } from '@/lib/store';

export const dynamic = 'force-dynamic';

export default async function AdminCustomersPage() {
  const [user, store] = await Promise.all([getCurrentUser(), getStore()]);
  const [users, orders] = await Promise.all([store.listUsers(), store.listOrders()]);

  const orderCounts: Record<string, number> = {};
  for (const order of orders) {
    if (!order.userId) continue;
    orderCounts[order.userId] = (orderCounts[order.userId] || 0) + 1;
  }

  return (
    <CustomersManager
      users={users}
      currentUserId={user?.id || ''}
      orderCounts={orderCounts}
    />
  );
}
