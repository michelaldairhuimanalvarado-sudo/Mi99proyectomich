import { NextResponse } from 'next/server';
import { getStore } from '@/lib/store';
import { getCurrentAdmin } from '@/lib/auth';

export function parseProductBody(body: any) {
  const price = Number(body?.price);
  const compareRaw = body?.compareAtPrice;
  const compare = compareRaw === null || compareRaw === '' || compareRaw === undefined ? null : Number(compareRaw);
  return {
    name: String(body?.name || '').trim(),
    slug: body?.slug ? String(body.slug).trim() : undefined,
    description: String(body?.description || '').trim(),
    price: Number.isFinite(price) ? price : 0,
    compareAtPrice: compare !== null && Number.isFinite(compare) && compare > 0 ? compare : null,
    imageUrl: String(body?.imageUrl || '').trim(),
    images: Array.isArray(body?.images) ? body.images.map((value: any) => String(value)) : [],
    categoryId: body?.categoryId ? String(body.categoryId) : null,
    stock: Number.isFinite(Number(body?.stock)) ? Math.max(0, Math.trunc(Number(body.stock))) : 0,
    featured: Boolean(body?.featured),
    active: body?.active === undefined ? true : Boolean(body.active),
  };
}

export async function GET() {
  const admin = await getCurrentAdmin();
  if (!admin) return NextResponse.json({ error: 'Acceso exclusivo para administradores.' }, { status: 403 });
  const store = await getStore();
  const products = await store.listProducts({ includeInactive: true });
  return NextResponse.json({ products });
}

export async function POST(request: Request) {
  const admin = await getCurrentAdmin();
  if (!admin) return NextResponse.json({ error: 'Acceso exclusivo para administradores.' }, { status: 403 });

  let body: any;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Datos inválidos.' }, { status: 400 });
  }

  const input = parseProductBody(body);
  if (input.name.length < 2) {
    return NextResponse.json({ error: 'El nombre del producto es obligatorio.' }, { status: 400 });
  }
  if (!(input.price > 0)) {
    return NextResponse.json({ error: 'El precio debe ser mayor que cero.' }, { status: 400 });
  }

  try {
    const store = await getStore();
    const product = await store.createProduct(input);
    return NextResponse.json({ ok: true, product });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Error inesperado';
    return NextResponse.json({ error: `No pudimos crear el producto: ${message}` }, { status: 500 });
  }
}
