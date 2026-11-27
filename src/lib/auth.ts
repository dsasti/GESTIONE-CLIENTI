import { cookies } from 'next/headers';
import { connection } from 'next/server';
import { getAdminAuth, getAdminFirestore, isFirebaseAdminConfigured } from './firebase/admin';
import { COLLECTIONS } from './firestore-db';
import type { Profile } from '@/types/database';

export const DEMO_COOKIE_NAME = 'gc_demo_user_id';
export const FB_SESSION_COOKIE = 'gc_fb_session';

export function isDemoModeEnabled(): boolean {
  return (
    process.env.NODE_ENV === 'development' ||
    process.env.NEXT_PUBLIC_ENABLE_DEMO_LOGIN === 'true'
  );
}

export async function getCurrentUser(): Promise<Profile | null> {
  await connection();
  const cookieStore = await cookies();

  if (isFirebaseAdminConfigured()) {
    const sessionCookie = cookieStore.get(FB_SESSION_COOKIE)?.value;
    const adminAuth = getAdminAuth();
    const db = getAdminFirestore();

    if (sessionCookie && adminAuth && db) {
      try {
        const decoded = await adminAuth.verifySessionCookie(sessionCookie, true);
        const adminDoc = await db.collection(COLLECTIONS.ADMINS).doc(decoded.uid).get();
        const isAdmin = decoded.admin === true || adminDoc.exists;

        const custDoc = await db.collection(COLLECTIONS.CUSTOMERS).doc(decoded.uid).get();
        if (custDoc.exists) {
          const data = custDoc.data() as Profile;
          return { ...data, id: decoded.uid, role: isAdmin ? 'admin' : 'customer' };
        }

        if (isAdmin) {
          return {
            id: decoded.uid,
            email: decoded.email || '',
            first_name: decoded.name?.split(' ')[0] || 'Admin',
            last_name: decoded.name?.split(' ').slice(1).join(' ') || '',
            phone: '',
            birth_date: null,
            city: '',
            custom_data: {},
            role: 'admin',
            card_code: 'ADMIN',
            points_balance: 0,
            privacy_accepted: true,
            marketing_accepted: true,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          };
        }
      } catch {
        // Invalid or expired session cookie
      }
    }

    if (isDemoModeEnabled() && db) {
      const demoId = cookieStore.get(DEMO_COOKIE_NAME)?.value;
      if (demoId === 'demo-admin-001') {
        return {
          id: 'demo-admin-001',
          email: 'admin@demo.it',
          first_name: 'Marco',
          last_name: 'Admin',
          phone: '',
          birth_date: null,
          city: '',
          custom_data: {},
          role: 'admin',
          card_code: 'ADMIN-0001',
          points_balance: 0,
          privacy_accepted: true,
          marketing_accepted: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
      }
      if (demoId) {
        const custDoc = await db.collection(COLLECTIONS.CUSTOMERS).doc(demoId).get();
        if (custDoc.exists) {
          return { ...(custDoc.data() as Profile), id: custDoc.id };
        }
      }
    }
  }

  return null;
}

export async function requireAdmin(): Promise<Profile> {
  const user = await getCurrentUser();
  if (!user || user.role !== 'admin') {
    throw new Error('UNAUTHORIZED_ADMIN');
  }
  return user;
}
