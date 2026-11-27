import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getClientAppData } from '@/lib/firestore-db';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
  }

  try {
    const data = await getClientAppData(user);
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Errore Firestore' },
      { status: 500 }
    );
  }
}
