import { NextResponse, type NextRequest } from 'next/server';
import { DEMO_COOKIE_NAME, isDemoModeEnabled } from '@/lib/auth';
import { getAdminFirestore } from '@/lib/firebase/admin';
import { COLLECTIONS, registerCustomerInFirestore } from '@/lib/firestore-db';

export async function POST(request: NextRequest) {
  if (process.env.NODE_ENV === 'production' || !isDemoModeEnabled()) {
    return NextResponse.json(
      { error: 'Demo login disabilitato in produzione.' },
      { status: 403 }
    );
  }

  const { role } = (await request.json()) as { role?: 'admin' | 'customer' };

  let targetId = 'demo-admin-001';
  if (role !== 'admin') {
    const db = getAdminFirestore();
    if (!db) {
      return NextResponse.json({ error: 'Firestore non configurato.' }, { status: 500 });
    }
    const snap = await db.collection(COLLECTIONS.CUSTOMERS).limit(1).get();
    if (!snap.empty) {
      targetId = snap.docs[0].id;
    } else {
      const created = await registerCustomerInFirestore({
        email: 'cliente@demo.it',
        first_name: 'Giulia',
        last_name: 'Rossi',
        privacy_accepted: true,
        marketing_accepted: true,
      });
      targetId = created.profile.id;
    }
  }

  const res = NextResponse.json({ ok: true, id: targetId });
  res.cookies.set(DEMO_COOKIE_NAME, targetId, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(DEMO_COOKIE_NAME);
  return res;
}
