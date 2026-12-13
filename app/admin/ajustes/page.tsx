import SettingsManager from '@/components/admin/settings-manager';
import { getStore, getPublicSettings } from '@/lib/store';

export const dynamic = 'force-dynamic';

export default async function AdminSettingsPage() {
  const [settings, store] = await Promise.all([getPublicSettings(), getStore()]);
  return <SettingsManager settings={settings} backend={store.backend} />;
}
