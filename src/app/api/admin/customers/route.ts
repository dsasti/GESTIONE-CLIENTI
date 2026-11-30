import { NextResponse, type NextRequest } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { getAdminFirestore } from '@/lib/firebase/admin';
import { COLLECTIONS } from '@/lib/firestore-db';

export async function PATCH(request: NextRequest) {
  try {
    await requireAdmin();
    const { id, first_name, last_name, email, phone, city, birth_date } =
      await request.json();

    const db = getAdminFirestore();
    if (!db || !id) {
      return NextResponse.json({ error: 'Dati non validi' }, { status: 400 });
    }

    const ref = db.collection(COLLECTIONS.CUSTOMERS).doc(id);
    const snap = await ref.get();
    if (!snap.exists) {
      return NextResponse.json({ error: 'Cliente non trovato' }, { status: 404 });
    }

    const updates = {
      first_name: String(first_name ?? '').trim(),
      last_name: String(last_name ?? '').trim(),
      email: String(email ?? '').trim().toLowerCase(),
      phone: String(phone ?? '').trim(),
      city: String(city ?? '').trim(),
      birth_date: birth_date || null,
      updated_at: new Date().toISOString(),
    };

    await ref.update(updates);
    return NextResponse.json({ customer: { ...snap.data(), ...updates, id } });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Errore';
    return NextResponse.json({ error: msg }, { status: msg === 'UNAUTHORIZED_ADMIN' ? 401 : 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    await requireAdmin();
    const id = request.nextUrl.searchParams.get('id');
    const db = getAdminFirestore();
    if (!db || !id) {
      return NextResponse.json({ error: 'ID mancante' }, { status: 400 });
    }

    await db.collection(COLLECTIONS.CUSTOMERS).doc(id).delete();
    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Errore';
    return NextResponse.json({ error: msg }, { status: msg === 'UNAUTHORIZED_ADMIN' ? 401 : 500 });
  }
}
