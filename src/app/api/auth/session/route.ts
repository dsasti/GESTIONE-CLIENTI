import { NextResponse, type NextRequest } from 'next/server';
import { getAdminAuth, getAdminFirestore } from '@/lib/firebase/admin';
import { COLLECTIONS } from '@/lib/firestore-db';

export const FB_SESSION_COOKIE = 'gc_fb_session';

export async function POST(request: NextRequest) {
  const adminAuth = getAdminAuth();
  if (!adminAuth) {
    return NextResponse.json(
      { error: 'Firebase Admin non configurato.' },
      { status: 500 }
    );
  }

  try {
    const { idToken } = (await request.json()) as { idToken?: string };
    if (!idToken) {
      return NextResponse.json({ error: 'Token mancante.' }, { status: 400 });
    }

    const expiresIn = 60 * 60 * 24 * 5 * 1000; // 5 giorni
    const decoded = await adminAuth.verifyIdToken(idToken);
    const db = getAdminFirestore();
    const adminDoc = db ? await db.collection(COLLECTIONS.ADMINS).doc(decoded.uid).get() : null;
    const isAdmin = decoded.admin === true || Boolean(adminDoc?.exists);

    const sessionCookie = await adminAuth.createSessionCookie(idToken, { expiresIn });

    const res = NextResponse.json({ ok: true, isAdmin });
    res.cookies.set(FB_SESSION_COOKIE, sessionCookie, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 5,
    });
    return res;
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Errore interno sessione';
    console.error('[/api/auth/session] error:', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(FB_SESSION_COOKIE);
  return res;
}
