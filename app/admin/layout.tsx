import Link from 'next/link';
import { redirect } from 'next/navigation';
import AdminNav from '@/components/admin/admin-nav';
import LogoutButton from '@/components/logout-button';
import { getCurrentUser } from '@/lib/auth';
import { getPublicSettings } from '@/lib/store';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/admin');
  if (user.role !== 'admin') redirect('/cuenta');

  const settings = await getPublicSettings();

  return (
    <div className="admin-shell">
      <aside className="admin-side">
        <Link href="/" className="brand">
          {settings.logoUrl ? (
            <img src={settings.logoUrl} alt={settings.storeName} />
          ) : (
            <span className="brand-word">{settings.logoText || settings.storeName}</span>
          )}
        </Link>
        <p className="admin-user">
          <strong>{user.name}</strong>
          <span>{user.email}</span>
        </p>
        <AdminNav />
        <div className="admin-side-foot">
          <Link href="/" className="btn btn-ghost btn-sm">Ver tienda</Link>
          <LogoutButton />
        </div>
      </aside>
      <main className="admin-main">{children}</main>
    </div>
  );
}
