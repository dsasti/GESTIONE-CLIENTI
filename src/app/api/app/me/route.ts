import { NextResponse, type NextRequest } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getAdminFirestore } from '@/lib/firebase/admin';
import { COLLECTIONS, getClientAppData } from '@/lib/firestore-db';
import type { Profile } from '@/types/database';

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
  }

  try {
    let targetUser = user;
    const previewUserId = request.nextUrl.searchParams.get('previewUserId');
    if (previewUserId && user.role === 'admin') {
      const db = getAdminFirestore();
      if (db) {
        const snap = await db.collection(COLLECTIONS.CUSTOMERS).doc(previewUserId).get();
        if (snap.exists) {
          targetUser = { ...(snap.data() as Profile), id: snap.id };
        }
      }
    }

    const data = await getClientAppData(targetUser);
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Errore Firestore' },
      { status: 500 }
    );
  }
}
