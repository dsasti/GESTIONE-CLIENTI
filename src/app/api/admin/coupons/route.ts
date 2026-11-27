import { NextResponse, type NextRequest } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { firestoreCreateCoupon, firestoreToggleCoupon } from '@/lib/firestore-db';

export async function POST(request: NextRequest) {
  try {
    await requireAdmin();
    const body = await request.json();
    const coupon = await firestoreCreateCoupon(body);
    return NextResponse.json({ coupon });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Non autorizzato';
    return NextResponse.json({ error: msg }, { status: msg === 'UNAUTHORIZED_ADMIN' ? 401 : 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    await requireAdmin();
    const { action, coupon_id } = await request.json();
    if (action === 'toggle') {
      const coupon = await firestoreToggleCoupon(coupon_id);
      return NextResponse.json({ coupon });
    }
    return NextResponse.json({ error: 'Azione non valida' }, { status: 400 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Errore';
    return NextResponse.json({ error: msg }, { status: msg === 'UNAUTHORIZED_ADMIN' ? 401 : 400 });
  }
}
