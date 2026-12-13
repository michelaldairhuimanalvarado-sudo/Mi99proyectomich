import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  Category,
  CategoryInput,
  DataStore,
  NewOrderInput,
  Order,
  OrderStatus,
  Product,
  ProductFilter,
  ProductInput,
  Role,
  Settings,
  User,
  UserRecord,
} from '@/lib/types';
import { DEFAULT_SETTINGS } from '@/lib/defaults';
import { makeOrderCode, slugify } from '@/lib/format';

const BUCKET = 'mich-luxe-media';

let cachedClient: SupabaseClient | null = null;

function db(): SupabaseClient {
  if (cachedClient) return cachedClient;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error('Supabase no está configurado');
  cachedClient = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return cachedClient;
}

function fail(error: { message: string } | null, context: string): never {
  throw new Error(`${context}: ${error?.message || 'error desconocido'}`);
}

/* ------------------------------- mappers -------------------------------- */

function toProduct(row: Record<string, any>): Product {
  return {
    id: String(row.id),
    slug: String(row.slug || ''),
    name: String(row.name || ''),
    description: String(row.description || ''),
    price: Number(row.price) || 0,
    compareAtPrice:
      row.compare_at_price === null || row.compare_at_price === undefined
        ? null
        : Number(row.compare_at_price),
    imageUrl: String(row.image_url || ''),
    images: Array.isArray(row.images) ? (row.images as string[]) : [],
    categoryId: row.category_id ? String(row.category_id) : null,
    stock: Number(row.stock) || 0,
    featured: Boolean(row.featured),
    active: row.active === undefined ? true : Boolean(row.active),
    createdAt: String(row.created_at || new Date().toISOString()),
  };
}

function toCategory(row: Record<string, any>): Category {
  return {
    id: String(row.id),
    name: String(row.name || ''),
    slug: String(row.slug || ''),
    imageUrl: String(row.image_url || ''),
    sortOrder: Number(row.sort_order) || 0,
    createdAt: String(row.created_at || new Date().toISOString()),
  };
}

function toUser(row: Record<string, any>): UserRecord {
  return {
    id: String(row.id),
    email: String(row.email || ''),
    name: String(row.name || ''),
    phone: String(row.phone || ''),
    address: String(row.address || ''),
    city: String(row.city || ''),
    role: (row.role === 'admin' ? 'admin' : 'customer') as Role,
    createdAt: String(row.created_at || new Date().toISOString()),
    passwordHash: String(row.password_hash || ''),
  };
}

function toOrder(row: Record<string, any>): Order {
  return {
    id: String(row.id),
    code: String(row.code || ''),
    userId: row.user_id ? String(row.user_id) : null,
    customerName: String(row.customer_name || ''),
    customerEmail: String(row.customer_email || ''),
    customerPhone: String(row.customer_phone || ''),
    address: String(row.address || ''),
    city: String(row.city || ''),
    notes: String(row.notes || ''),
    paymentMethod: String(row.payment_method || ''),
    status: (row.status || 'pendiente') as OrderStatus,
    subtotal: Number(row.subtotal) || 0,
    shipping: Number(row.shipping) || 0,
    total: Number(row.total) || 0,
    items: Array.isArray(row.items) ? row.items : [],
    createdAt: String(row.created_at || new Date().toISOString()),
  };
}

function stripHash(user: UserRecord): User {
  const { passwordHash, ...rest } = user;
  void passwordHash;
  return rest;
}

function sortList(list: Product[], sort: ProductFilter['sort']): Product[] {
  const copy = [...list];
  switch (sort) {
    case 'price-asc':
      return copy.sort((a, b) => a.price - b.price);
    case 'price-desc':
      return copy.sort((a, b) => b.price - a.price);
    case 'name':
      return copy.sort((a, b) => a.name.localeCompare(b.name, 'es'));
    default:
      return copy.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  }
}

/* -------------------------------- store --------------------------------- */

export const supabaseStore: DataStore & { ping(): Promise<void> } = {
  backend: 'supabase',

  async ping(): Promise<void> {
    const { error } = await db().from('ml_settings').select('id').limit(1);
    if (error) fail(error, 'No se pudo leer la tabla ml_settings');
  },

  async getSettings(): Promise<Settings> {
    const { data, error } = await db()
      .from('ml_settings')
      .select('data')
      .eq('id', 'main')
      .maybeSingle();
    if (error) fail(error, 'No se pudieron leer los ajustes');
    const stored = (data?.data || {}) as Partial<Settings>;
    return { ...DEFAULT_SETTINGS, ...stored };
  },

  async saveSettings(patch: Partial<Settings>): Promise<Settings> {
    const current = await this.getSettings();
    const merged: Settings = { ...current, ...patch };
    const { error } = await db()
      .from('ml_settings')
      .upsert({ id: 'main', data: merged, updated_at: new Date().toISOString() });
    if (error) fail(error, 'No se pudieron guardar los ajustes');
    return merged;
  },

  async listCategories(): Promise<Category[]> {
    const { data, error } = await db()
      .from('ml_categories')
      .select('*')
      .order('sort_order', { ascending: true });
    if (error) fail(error, 'No se pudieron leer las categorías');
    return (data || []).map(toCategory);
  },

  async createCategory(input: CategoryInput): Promise<Category> {
    const { data, error } = await db()
      .from('ml_categories')
      .insert({
        name: input.name.trim(),
        slug: slugify(input.slug || input.name),
        image_url: input.imageUrl || '',
        sort_order: input.sortOrder ?? 0,
      })
      .select('*')
      .single();
    if (error) fail(error, 'No se pudo crear la categoría');
    return toCategory(data as Record<string, any>);
  },

  async updateCategory(id: string, patch: Partial<CategoryInput>): Promise<Category> {
    const row: Record<string, unknown> = {};
    if (patch.name !== undefined) row.name = patch.name.trim();
    if (patch.slug !== undefined) row.slug = slugify(patch.slug);
    if (patch.imageUrl !== undefined) row.image_url = patch.imageUrl;
    if (patch.sortOrder !== undefined) row.sort_order = patch.sortOrder;
    const { data, error } = await db()
      .from('ml_categories')
      .update(row)
      .eq('id', id)
      .select('*')
      .single();
    if (error) fail(error, 'No se pudo actualizar la categoría');
    return toCategory(data as Record<string, any>);
  },

  async deleteCategory(id: string): Promise<void> {
    const { error } = await db().from('ml_categories').delete().eq('id', id);
    if (error) fail(error, 'No se pudo eliminar la categoría');
  },

  async listProducts(filter: ProductFilter = {}): Promise<Product[]> {
    let query = db().from('ml_products').select('*');
    if (!filter.includeInactive) query = query.eq('active', true);
    if (filter.featured) query = query.eq('featured', true);
    if (filter.categoryId) query = query.eq('category_id', filter.categoryId);
    if (filter.categorySlug) {
      const { data: cat } = await db()
        .from('ml_categories')
        .select('id')
        .eq('slug', filter.categorySlug)
        .maybeSingle();
      if (!cat) return [];
      query = query.eq('category_id', (cat as { id: string }).id);
    }
    const { data, error } = await query;
    if (error) fail(error, 'No se pudieron leer los productos');

    let list = (data || []).map(toProduct);
    if (filter.offers) {
      list = list.filter((p) => p.compareAtPrice !== null && p.compareAtPrice > p.price);
    }
    if (filter.q) {
      const needle = filter.q.trim().toLowerCase();
      if (needle) {
        list = list.filter((p) =>
          `${p.name} ${p.description}`.toLowerCase().includes(needle),
        );
      }
    }
    const sorted = sortList(list, filter.sort);
    return filter.limit ? sorted.slice(0, filter.limit) : sorted;
  },

  async getProductById(id: string): Promise<Product | null> {
    const { data, error } = await db().from('ml_products').select('*').eq('id', id).maybeSingle();
    if (error) fail(error, 'No se pudo leer el producto');
    return data ? toProduct(data as Record<string, any>) : null;
  },

  async getProductBySlug(slug: string): Promise<Product | null> {
    const { data, error } = await db()
      .from('ml_products')
      .select('*')
      .eq('slug', slug)
      .maybeSingle();
    if (error) fail(error, 'No se pudo leer el producto');
    return data ? toProduct(data as Record<string, any>) : null;
  },

  async createProduct(input: ProductInput): Promise<Product> {
    const baseSlug = slugify(input.slug || input.name) || `producto-${Date.now()}`;
    const { data, error } = await db()
      .from('ml_products')
      .insert({
        slug: `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`,
        name: input.name.trim(),
        description: input.description || '',
        price: Number(input.price) || 0,
        compare_at_price:
          input.compareAtPrice === null || input.compareAtPrice === undefined
            ? null
            : Number(input.compareAtPrice),
        image_url: input.imageUrl || '',
        images: input.images?.length ? input.images : input.imageUrl ? [input.imageUrl] : [],
        category_id: input.categoryId || null,
        stock: input.stock ?? 0,
        featured: input.featured ?? false,
        active: input.active ?? true,
      })
      .select('*')
      .single();
    if (error) fail(error, 'No se pudo crear el producto');
    return toProduct(data as Record<string, any>);
  },

  async updateProduct(id: string, patch: Partial<ProductInput>): Promise<Product> {
    const row: Record<string, unknown> = {};
    if (patch.name !== undefined) row.name = patch.name.trim();
    if (patch.slug !== undefined) row.slug = slugify(patch.slug);
    if (patch.description !== undefined) row.description = patch.description;
    if (patch.price !== undefined) row.price = Number(patch.price) || 0;
    if (patch.compareAtPrice !== undefined) {
      row.compare_at_price = patch.compareAtPrice === null ? null : Number(patch.compareAtPrice);
    }
    if (patch.imageUrl !== undefined) row.image_url = patch.imageUrl;
    if (patch.images !== undefined) row.images = patch.images;
    if (patch.categoryId !== undefined) row.category_id = patch.categoryId || null;
    if (patch.stock !== undefined) row.stock = Number(patch.stock) || 0;
    if (patch.featured !== undefined) row.featured = Boolean(patch.featured);
    if (patch.active !== undefined) row.active = Boolean(patch.active);

    const { data, error } = await db()
      .from('ml_products')
      .update(row)
      .eq('id', id)
      .select('*')
      .single();
    if (error) fail(error, 'No se pudo actualizar el producto');
    return toProduct(data as Record<string, any>);
  },

  async deleteProduct(id: string): Promise<void> {
    const { error } = await db().from('ml_products').delete().eq('id', id);
    if (error) fail(error, 'No se pudo eliminar el producto');
  },

  async listUsers(): Promise<User[]> {
    const { data, error } = await db()
      .from('ml_users')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) fail(error, 'No se pudieron leer los clientes');
    return (data || []).map((row) => stripHash(toUser(row as Record<string, any>)));
  },

  async findUserByEmail(email: string): Promise<UserRecord | null> {
    const { data, error } = await db()
      .from('ml_users')
      .select('*')
      .ilike('email', email.trim())
      .maybeSingle();
    if (error) fail(error, 'No se pudo consultar el usuario');
    return data ? toUser(data as Record<string, any>) : null;
  },

  async getUserById(id: string): Promise<UserRecord | null> {
    const { data, error } = await db().from('ml_users').select('*').eq('id', id).maybeSingle();
    if (error) fail(error, 'No se pudo consultar el usuario');
    return data ? toUser(data as Record<string, any>) : null;
  },

  async createUser(input): Promise<User> {
    const email = input.email.trim().toLowerCase();
    const { data, error } = await db()
      .from('ml_users')
      .insert({
        email,
        name: input.name.trim() || email.split('@')[0],
        phone: input.phone || '',
        address: input.address || '',
        city: input.city || '',
        role: input.role || 'customer',
        password_hash: input.passwordHash,
      })
      .select('*')
      .single();
    if (error) {
      if (error.code === '23505') throw new Error('Ya existe una cuenta con ese correo electrónico');
      fail(error, 'No se pudo crear el usuario');
    }
    return stripHash(toUser(data as Record<string, any>));
  },

  async updateUser(id: string, patch): Promise<User> {
    const row: Record<string, unknown> = {};
    if (patch.email !== undefined) row.email = patch.email.trim().toLowerCase();
    if (patch.name !== undefined) row.name = patch.name;
    if (patch.phone !== undefined) row.phone = patch.phone;
    if (patch.address !== undefined) row.address = patch.address;
    if (patch.city !== undefined) row.city = patch.city;
    if (patch.role !== undefined) row.role = patch.role;
    if (patch.passwordHash !== undefined) row.password_hash = patch.passwordHash;
    const { data, error } = await db()
      .from('ml_users')
      .update(row)
      .eq('id', id)
      .select('*')
      .single();
    if (error) fail(error, 'No se pudo actualizar el usuario');
    return stripHash(toUser(data as Record<string, any>));
  },

  async listOrders(userId?: string): Promise<Order[]> {
    let query = db().from('ml_orders').select('*');
    if (userId) query = query.eq('user_id', userId);
    const { data, error } = await query.order('created_at', { ascending: false });
    if (error) fail(error, 'No se pudieron leer los pedidos');
    return (data || []).map((row) => toOrder(row as Record<string, any>));
  },

  async createOrder(input: NewOrderInput): Promise<Order> {
    const ids = input.items.map((item) => item.productId);
    const { data: rows, error } = await db().from('ml_products').select('*').in('id', ids);
    if (error) fail(error, 'No se pudieron validar los productos');

    const products = (rows || []).map((row) => toProduct(row as Record<string, any>));
    const items = input.items
      .map((entry) => {
        const product = products.find((p) => p.id === entry.productId);
        if (!product) return null;
        const quantity = Math.max(1, Math.min(99, Number(entry.quantity) || 1));
        return {
          productId: product.id,
          name: product.name,
          price: product.price,
          quantity,
          imageUrl: product.imageUrl,
        };
      })
      .filter((item): item is NonNullable<typeof item> => Boolean(item));

    if (!items.length) throw new Error('El carrito está vacío o los productos ya no existen');

    const settings = await this.getSettings();
    const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const shipping =
      settings.freeShippingThreshold > 0 && subtotal >= settings.freeShippingThreshold
        ? 0
        : settings.shippingCost;

    const { data, error: insertError } = await db()
      .from('ml_orders')
      .insert({
        code: makeOrderCode(),
        user_id: input.userId || null,
        customer_name: input.customerName.trim(),
        customer_email: input.customerEmail.trim().toLowerCase(),
        customer_phone: input.customerPhone.trim(),
        address: input.address.trim(),
        city: input.city.trim(),
        notes: (input.notes || '').trim(),
        payment_method: input.paymentMethod,
        status: 'pendiente',
        subtotal: Math.round(subtotal * 100) / 100,
        shipping,
        total: Math.round((subtotal + shipping) * 100) / 100,
        items,
      })
      .select('*')
      .single();
    if (insertError) fail(insertError, 'No se pudo registrar el pedido');

    for (const item of items) {
      const product = products.find((p) => p.id === item.productId);
      if (product) {
        await db()
          .from('ml_products')
          .update({ stock: Math.max(0, product.stock - item.quantity) })
          .eq('id', product.id);
      }
    }

    return toOrder(data as Record<string, any>);
  },

  async updateOrderStatus(id: string, status: OrderStatus): Promise<Order> {
    const { data, error } = await db()
      .from('ml_orders')
      .update({ status })
      .eq('id', id)
      .select('*')
      .single();
    if (error) fail(error, 'No se pudo actualizar el pedido');
    return toOrder(data as Record<string, any>);
  },

  async saveImage(file: { name: string; contentType: string; data: Buffer }): Promise<string> {
    const storage = db().storage;
    const { data: buckets } = await storage.listBuckets();
    if (!buckets?.some((bucket) => bucket.name === BUCKET)) {
      const { error: bucketError } = await storage.createBucket(BUCKET, { public: true });
      if (bucketError && !/already exists/i.test(bucketError.message)) {
        fail(bucketError, 'No se pudo preparar el almacenamiento de imágenes');
      }
    }
    const extFromType = file.contentType.split('/')[1]?.replace('jpeg', 'jpg') || 'jpg';
    const ext = (file.name.split('.').pop() || extFromType)
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '');
    const objectPath = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext || 'jpg'}`;
    const { error: uploadError } = await storage
      .from(BUCKET)
      .upload(objectPath, file.data, { contentType: file.contentType, upsert: false });
    if (uploadError) fail(uploadError, 'No se pudo subir la imagen');
    const { data } = storage.from(BUCKET).getPublicUrl(objectPath);
    return data.publicUrl;
  },
};
