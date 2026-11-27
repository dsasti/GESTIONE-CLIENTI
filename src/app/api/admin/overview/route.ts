import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { getAdminOverviewData } from '@/lib/firestore-db';

export async function GET() {
  try {
    await requireAdmin();
    const data = await getAdminOverviewData();
    return NextResponse.json(data);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Non autorizzato';
    return NextResponse.json({ error: msg }, { status: msg === 'UNAUTHORIZED_ADMIN' ? 401 : 500 });
  }
}
