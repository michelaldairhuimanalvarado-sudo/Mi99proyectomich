export type Role = 'admin' | 'customer';

export type User = {
  id: string;
  email: string;
  name: string;
  phone: string;
  address: string;
  city: string;
  role: Role;
  createdAt: string;
};

export type UserRecord = User & { passwordHash: string };

export type Category = {
  id: string;
  name: string;
  slug: string;
  imageUrl: string;
  sortOrder: number;
  createdAt: string;
};

export type Product = {
  id: string;
  slug: string;
  name: string;
  description: string;
  price: number;
  compareAtPrice: number | null;
  imageUrl: string;
  images: string[];
  categoryId: string | null;
  stock: number;
  featured: boolean;
  active: boolean;
  createdAt: string;
};

export type ProductInput = {
  name: string;
  slug?: string;
  description?: string;
  price: number;
  compareAtPrice?: number | null;
  imageUrl?: string;
  images?: string[];
  categoryId?: string | null;
  stock?: number;
  featured?: boolean;
  active?: boolean;
};

export type ProductFilter = {
  q?: string;
  categoryId?: string;
  categorySlug?: string;
  featured?: boolean;
  offers?: boolean;
  includeInactive?: boolean;
  limit?: number;
  sort?: 'recent' | 'price-asc' | 'price-desc' | 'name';
};

export type OrderItem = {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  imageUrl: string;
};

export type OrderStatus = 'pendiente' | 'pagado' | 'enviado' | 'entregado' | 'cancelado';

export const ORDER_STATUSES: OrderStatus[] = [
  'pendiente',
  'pagado',
  'enviado',
  'entregado',
  'cancelado',
];

export type Order = {
  id: string;
  code: string;
  userId: string | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  address: string;
  city: string;
  notes: string;
  paymentMethod: string;
  status: OrderStatus;
  subtotal: number;
  shipping: number;
  total: number;
  items: OrderItem[];
  createdAt: string;
};

export type NewOrderInput = {
  userId?: string | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  address: string;
  city: string;
  notes?: string;
  paymentMethod: string;
  items: { productId: string; quantity: number }[];
};

export type PaymentMethod = {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
};

export type Settings = {
  storeName: string;
  logoText: string;
  logoUrl: string;
  bannerImageUrl: string;
  bannerTitle: string;
  bannerSubtitle: string;
  bannerCtaText: string;
  bannerCtaLink: string;
  welcomeTitle: string;
  welcomeMessage: string;
  announcement: string;
  primaryColor: string;
  accentColor: string;
  backgroundColor: string;
  currency: string;
  currencySymbol: string;
  shippingCost: number;
  freeShippingThreshold: number;
  contactEmail: string;
  whatsapp: string;
  instagram: string;
  footerText: string;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  paymentMethods: PaymentMethod[];
  sessionSecret?: string;
};

export type CategoryInput = {
  name: string;
  slug?: string;
  imageUrl?: string;
  sortOrder?: number;
};

export interface DataStore {
  backend: 'supabase' | 'local';
  getSettings(): Promise<Settings>;
  saveSettings(patch: Partial<Settings>): Promise<Settings>;
  listCategories(): Promise<Category[]>;
  createCategory(input: CategoryInput): Promise<Category>;
  updateCategory(id: string, patch: Partial<CategoryInput>): Promise<Category>;
  deleteCategory(id: string): Promise<void>;
  listProducts(filter?: ProductFilter): Promise<Product[]>;
  getProductById(id: string): Promise<Product | null>;
  getProductBySlug(slug: string): Promise<Product | null>;
  createProduct(input: ProductInput): Promise<Product>;
  updateProduct(id: string, patch: Partial<ProductInput>): Promise<Product>;
  deleteProduct(id: string): Promise<void>;
  listUsers(): Promise<User[]>;
  findUserByEmail(email: string): Promise<UserRecord | null>;
  getUserById(id: string): Promise<UserRecord | null>;
  createUser(input: {
    email: string;
    passwordHash: string;
    name: string;
    phone?: string;
    address?: string;
    city?: string;
    role?: Role;
  }): Promise<User>;
  updateUser(
    id: string,
    patch: Partial<Omit<User, 'id' | 'createdAt'>> & { passwordHash?: string },
  ): Promise<User>;
  listOrders(userId?: string): Promise<Order[]>;
  createOrder(input: NewOrderInput): Promise<Order>;
  updateOrderStatus(id: string, status: OrderStatus): Promise<Order>;
  saveImage(file: { name: string; contentType: string; data: Buffer }): Promise<string>;
}
