import { redirect } from 'next/navigation';
import SiteHeader from '@/components/site-header';
import SiteFooter from '@/components/site-footer';
import { getPublicSettings } from '@/lib/store';
import { getCurrentUser } from '@/lib/auth';
import { DEFAULT_SETTINGS } from '@/lib/defaults';

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  let settings = DEFAULT_SETTINGS;
  try {
    settings = await getPublicSettings();
  } catch {
    /* valores por defecto si el almacenamiento no responde */
  }
  const user = await getCurrentUser();

  if (settings.maintenanceMode && user?.role !== 'admin') {
    redirect('/mantenimiento');
  }

  return (
    <div className="page">
      <SiteHeader
        settings={{
          storeName: settings.storeName,
          logoUrl: settings.logoUrl,
          announcement: settings.announcement,
        }}
        user={user ? { name: user.name, role: user.role } : null}
      />
      <main className="main">{children}</main>
      <SiteFooter
        settings={{
          storeName: settings.storeName,
          footerText: settings.footerText,
          contactEmail: settings.contactEmail,
          whatsapp: settings.whatsapp,
          instagram: settings.instagram,
        }}
      />
    </div>
  );
}
