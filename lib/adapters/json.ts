import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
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
import { DEFAULT_ADMIN, DEFAULT_SETTINGS, SEED_CATEGORIES, SEED_PRODUCTS } from '@/lib/defaults';
import { hashPassword } from '@/lib/password';
import { makeOrderCode, slugify } from '@/lib/format';

const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');

type DB = {
  settings: Settings;
  users: UserRecord[];
  categories: Category[];
  products: Product[];
  orders: Order[];
};

type SharedDbState = { cache: DB | null; lock: Promise<unknown> };

// Anchored on globalThis so every server module instance (pages, route handlers)
// shares one cache and one write lock instead of keeping divergent copies.
const sharedState = ((
  globalThis as typeof globalThis & { __michLuxeDbState?: SharedDbState }
).__michLuxeDbState ??= { cache: null, lock: Promise.resolve() });

function uid(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(6).toString('hex')}`;
}

function nowIso(): string {
  return new Date().toISOString();
}

async function buildInitialDb(): Promise<DB> {
  return {
    settings: { ...DEFAULT_SETTINGS, sessionSecret: crypto.randomBytes(32).toString('hex') },
    users: [
      {
        id: uid('usr'),
        email: DEFAULT_ADMIN.email,
        name: DEFAULT_ADMIN.name,
        phone: '',
        address: '',
        city: '',
        role: 'admin',
        createdAt: nowIso(),
        passwordHash: hashPassword(DEFAULT_ADMIN.password),
      },
    ],
    categories: SEED_CATEGORIES,
    products: SEED_PRODUCTS,
    orders: [],
  };
}

async function writeDb(db: DB): Promise<void> {
  await fs.mkdir(path.dirname(DB_FILE), { recursive: true });
  const tmp = `${DB_FILE}.${process.pid}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(db, null, 2), 'utf8');
  await fs.rename(tmp, DB_FILE);
}

async function readDb(): Promise<DB> {
  if (sharedState.cache) return sharedState.cache;
  try {
    const raw = await fs.readFile(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as DB;
    parsed.settings = { ...DEFAULT_SETTINGS, ...parsed.settings };
    parsed.users = parsed.users || [];
    parsed.categories = parsed.categories || [];
    parsed.products = parsed.products || [];
    parsed.orders = parsed.orders || [];
    sharedState.cache = parsed;
  } catch {
    const initial = await buildInitialDb();
    sharedState.cache = initial;
    try {
      await writeDb(initial);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.warn(`[MICH LUXE] No se pudo escribir ${DB_FILE} (${message}). Los datos quedan en memoria.`);
    }
  }
  return sharedState.cache;
}

function withLock<T>(fn: () => Promise<T>): Promise<T> {
  const next = sharedState.lock.then(fn, fn);
  sharedState.lock = next.catch(() => undefined);
  return next;
}

async function mutate<T>(fn: (db: DB) => Promise<T> | T): Promise<T> {
  return withLock(async () => {
    const db = await readDb();
    const result = await fn(db);
    try {
      await writeDb(db);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.warn(`[MICH LUXE] Cambio guardado solo en memoria (${message}).`);
    }
    return result;
  });
}

function stripHash(user: UserRecord): User {
  const { passwordHash, ...rest } = user;
  void passwordHash;
  return rest;
}

function matchProduct(product: Product, filter: ProductFilter): boolean {
  if (!filter.includeInactive && !product.active) return false;
  if (filter.featured && !product.featured) return false;
  if (filter.offers && !(product.compareAtPrice && product.compareAtPrice > product.price)) {
    return false;
  }
  if (filter.categoryId && product.categoryId !== filter.categoryId) return false;
  if (filter.categorySlug) {
    // resolved by caller through categoryId
  }
  if (filter.q) {
    const needle = filter.q.trim().toLowerCase();
    if (needle) {
      const haystack = `${product.name} ${product.description}`.toLowerCase();
      if (!haystack.includes(needle)) return false;
    }
  }
  return true;
}

function sortProducts(products: Product[], sort: ProductFilter['sort']): Product[] {
  const list = [...products];
  switch (sort) {
    case 'price-asc':
      return list.sort((a, b) => a.price - b.price);
    case 'price-desc':
      return list.sort((a, b) => b.price - a.price);
    case 'name':
      return list.sort((a, b) => a.name.localeCompare(b.name, 'es'));
    default:
      return list.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  }
}

export const jsonStore: DataStore = {
  backend: 'local',

  async getSettings(): Promise<Settings> {
    const db = await readDb();
    return { ...DEFAULT_SETTINGS, ...db.settings };
  },

  async saveSettings(patch: Partial<Settings>): Promise<Settings> {
    return mutate(async (db) => {
      db.settings = { ...DEFAULT_SETTINGS, ...db.settings, ...patch };
      return db.settings;
    });
  },

  async listCategories(): Promise<Category[]> {
    const db = await readDb();
    return [...db.categories].sort((a, b) => a.sortOrder - b.sortOrder);
  },

  async createCategory(input: CategoryInput): Promise<Category> {
    return mutate(async (db) => {
      const category: Category = {
        id: uid('cat'),
        name: input.name.trim(),
        slug: slugify(input.slug || input.name),
        imageUrl: input.imageUrl || '',
        sortOrder: input.sortOrder ?? db.categories.length + 1,
        createdAt: nowIso(),
      };
      db.categories.push(category);
      return category;
    });
  },

  async updateCategory(id: string, patch: Partial<CategoryInput>): Promise<Category> {
    return mutate(async (db) => {
      const category = db.categories.find((c) => c.id === id);
      if (!category) throw new Error('Categoría no encontrada');
      if (patch.name !== undefined) category.name = patch.name.trim();
      if (patch.slug !== undefined) category.slug = slugify(patch.slug || category.name);
      if (patch.imageUrl !== undefined) category.imageUrl = patch.imageUrl;
      if (patch.sortOrder !== undefined) category.sortOrder = patch.sortOrder;
      return category;
    });
  },

  async deleteCategory(id: string): Promise<void> {
    await mutate(async (db) => {
      db.categories = db.categories.filter((c) => c.id !== id);
      db.products = db.products.map((p) =>
        p.categoryId === id ? { ...p, categoryId: null } : p,
      );
    });
  },

  async listProducts(filter: ProductFilter = {}): Promise<Product[]> {
    const db = await readDb();
    let categoryId = filter.categoryId;
    if (!categoryId && filter.categorySlug) {
      categoryId = db.categories.find((c) => c.slug === filter.categorySlug)?.id;
      if (!categoryId) return [];
    }
    const effective: ProductFilter = { ...filter, categoryId };
    const filtered = db.products.filter((p) => matchProduct(p, effective));
    const sorted = sortProducts(filtered, filter.sort);
    return filter.limit ? sorted.slice(0, filter.limit) : sorted;
  },

  async getProductById(id: string): Promise<Product | null> {
    const db = await readDb();
    return db.products.find((p) => p.id === id) || null;
  },

  async getProductBySlug(slug: string): Promise<Product | null> {
    const db = await readDb();
    return db.products.find((p) => p.slug === slug) || null;
  },

  async createProduct(input: ProductInput): Promise<Product> {
    return mutate(async (db) => {
      const baseSlug = slugify(input.slug || input.name);
      let slug = baseSlug || uid('producto');
      let counter = 2;
      while (db.products.some((p) => p.slug === slug)) {
        slug = `${baseSlug}-${counter}`;
        counter += 1;
      }
      const product: Product = {
        id: uid('prd'),
        slug,
        name: input.name.trim(),
        description: input.description || '',
        price: Number(input.price) || 0,
        compareAtPrice:
          input.compareAtPrice === null || input.compareAtPrice === undefined
            ? null
            : Number(input.compareAtPrice) || null,
        imageUrl: input.imageUrl || '',
        images: input.images?.length ? input.images : input.imageUrl ? [input.imageUrl] : [],
        categoryId: input.categoryId || null,
        stock: input.stock ?? 0,
        featured: input.featured ?? false,
        active: input.active ?? true,
        createdAt: nowIso(),
      };
      db.products.push(product);
      return product;
    });
  },

  async updateProduct(id: string, patch: Partial<ProductInput>): Promise<Product> {
    return mutate(async (db) => {
      const product = db.products.find((p) => p.id === id);
      if (!product) throw new Error('Producto no encontrado');
      if (patch.name !== undefined) product.name = patch.name.trim();
      if (patch.slug !== undefined) product.slug = slugify(patch.slug) || product.slug;
      if (patch.description !== undefined) product.description = patch.description;
      if (patch.price !== undefined) product.price = Number(patch.price) || 0;
      if (patch.compareAtPrice !== undefined) {
        product.compareAtPrice =
          patch.compareAtPrice === null ? null : Number(patch.compareAtPrice) || null;
      }
      if (patch.imageUrl !== undefined) product.imageUrl = patch.imageUrl;
      if (patch.images !== undefined) product.images = patch.images;
      if (patch.categoryId !== undefined) product.categoryId = patch.categoryId || null;
      if (patch.stock !== undefined) product.stock = Number(patch.stock) || 0;
      if (patch.featured !== undefined) product.featured = Boolean(patch.featured);
      if (patch.active !== undefined) product.active = Boolean(patch.active);
      if (!product.imageUrl && product.images.length) product.imageUrl = product.images[0];
      return product;
    });
  },

  async deleteProduct(id: string): Promise<void> {
    await mutate(async (db) => {
      db.products = db.products.filter((p) => p.id !== id);
    });
  },

  async listUsers(): Promise<User[]> {
    const db = await readDb();
    return db.users
      .map(stripHash)
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  },

  async findUserByEmail(email: string): Promise<UserRecord | null> {
    const db = await readDb();
    const needle = email.trim().toLowerCase();
    return db.users.find((u) => u.email.toLowerCase() === needle) || null;
  },

  async getUserById(id: string): Promise<UserRecord | null> {
    const db = await readDb();
    return db.users.find((u) => u.id === id) || null;
  },

  async createUser(input): Promise<User> {
    return mutate(async (db) => {
      const email = input.email.trim().toLowerCase();
      if (db.users.some((u) => u.email.toLowerCase() === email)) {
        throw new Error('Ya existe una cuenta con ese correo electrónico');
      }
      const user: UserRecord = {
        id: uid('usr'),
        email,
        name: input.name.trim() || email.split('@')[0],
        phone: input.phone || '',
        address: input.address || '',
        city: input.city || '',
        role: (input.role || 'customer') as Role,
        createdAt: nowIso(),
        passwordHash: input.passwordHash,
      };
      db.users.push(user);
      return stripHash(user);
    });
  },

  async updateUser(id: string, patch): Promise<User> {
    return mutate(async (db) => {
      const user = db.users.find((u) => u.id === id);
      if (!user) throw new Error('Usuario no encontrado');
      if (patch.email !== undefined) user.email = patch.email.trim().toLowerCase();
      if (patch.name !== undefined) user.name = patch.name;
      if (patch.phone !== undefined) user.phone = patch.phone;
      if (patch.address !== undefined) user.address = patch.address;
      if (patch.city !== undefined) user.city = patch.city;
      if (patch.role !== undefined) user.role = patch.role;
      if (patch.passwordHash !== undefined) user.passwordHash = patch.passwordHash;
      return stripHash(user);
    });
  },

  async listOrders(userId?: string): Promise<Order[]> {
    const db = await readDb();
    const list = userId ? db.orders.filter((o) => o.userId === userId) : db.orders;
    return [...list].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  },

  async createOrder(input: NewOrderInput): Promise<Order> {
    return mutate(async (db) => {
      const items = input.items
        .map((entry) => {
          const product = db.products.find((p) => p.id === entry.productId);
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

      const settings = { ...DEFAULT_SETTINGS, ...db.settings };
      const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
      const shipping =
        settings.freeShippingThreshold > 0 && subtotal >= settings.freeShippingThreshold
          ? 0
          : settings.shippingCost;

      const order: Order = {
        id: uid('ord'),
        code: makeOrderCode(),
        userId: input.userId || null,
        customerName: input.customerName.trim(),
        customerEmail: input.customerEmail.trim().toLowerCase(),
        customerPhone: input.customerPhone.trim(),
        address: input.address.trim(),
        city: input.city.trim(),
        notes: (input.notes || '').trim(),
        paymentMethod: input.paymentMethod,
        status: 'pendiente',
        subtotal: Math.round(subtotal * 100) / 100,
        shipping,
        total: Math.round((subtotal + shipping) * 100) / 100,
        items,
        createdAt: nowIso(),
      };

      for (const item of items) {
        const product = db.products.find((p) => p.id === item.productId);
        if (product) product.stock = Math.max(0, product.stock - item.quantity);
      }

      db.orders.push(order);
      return order;
    });
  },

  async updateOrderStatus(id: string, status: OrderStatus): Promise<Order> {
    return mutate(async (db) => {
      const order = db.orders.find((o) => o.id === id);
      if (!order) throw new Error('Pedido no encontrado');
      order.status = status;
      return order;
    });
  },

  async saveImage(file: { name: string; contentType: string; data: Buffer }): Promise<string> {
    await fs.mkdir(UPLOAD_DIR, { recursive: true });
    const extFromType = file.contentType.split('/')[1]?.replace('jpeg', 'jpg') || 'jpg';
    const ext = (file.name.split('.').pop() || extFromType).toLowerCase().replace(/[^a-z0-9]/g, '');
    const filename = `${Date.now()}-${crypto.randomBytes(5).toString('hex')}.${ext || 'jpg'}`;
    await fs.writeFile(path.join(UPLOAD_DIR, filename), file.data);
    return `/api/media/${filename}`;
  },
};

export const LOCAL_UPLOAD_DIR = UPLOAD_DIR;
