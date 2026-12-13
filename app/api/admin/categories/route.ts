import { NextResponse } from 'next/server';
import { getStore } from '@/lib/store';
import { getCurrentAdmin } from '@/lib/auth';

export async function GET() {
  const store = await getStore();
  const categories = await store.listCategories();
  return NextResponse.json({ categories });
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

  const name = String(body?.name || '').trim();
  if (name.length < 2) {
    return NextResponse.json({ error: 'El nombre de la categoría es obligatorio.' }, { status: 400 });
  }

  try {
    const store = await getStore();
    const category = await store.createCategory({
      name,
      slug: body?.slug ? String(body.slug).trim() : undefined,
      imageUrl: String(body?.imageUrl || '').trim(),
      sortOrder: Number.isFinite(Number(body?.sortOrder)) ? Number(body.sortOrder) : undefined,
    });
    return NextResponse.json({ ok: true, category });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Error inesperado';
    return NextResponse.json({ error: `No pudimos crear la categoría: ${message}` }, { status: 500 });
  }
}
