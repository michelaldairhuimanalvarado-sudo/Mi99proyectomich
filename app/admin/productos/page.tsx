import ProductsManager from '@/components/admin/products-manager';
import { getStore, getPublicSettings } from '@/lib/store';

export const dynamic = 'force-dynamic';

export default async function AdminProductsPage() {
  const store = await getStore();
  const [products, categories, settings] = await Promise.all([
    store.listProducts({ includeInactive: true }),
    store.listCategories(),
    getPublicSettings(),
  ]);

  return (
    <ProductsManager
      products={products}
      categories={categories}
      symbol={settings.currencySymbol || '$'}
    />
  );
}
