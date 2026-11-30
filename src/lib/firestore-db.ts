import { getAdminFirestore } from './firebase/admin';
import type {
  BusinessSettings,
  Coupon,
  CouponRedemption,
  GiftCard,
  GiftCardTransaction,
  NewsPost,
  PointTransaction,
  Profile,
} from '@/types/database';

export const COLLECTIONS = {
  SETTINGS: 'business_settings',
  CUSTOMERS: 'customers',
  ADMINS: 'admins',
  POINT_TX: 'point_transactions',
  VOUCHERS: 'discount_vouchers',
  REDEMPTIONS: 'coupon_redemptions',
  GIFT_CARDS: 'gift_cards',
  GIFT_CARD_TX: 'gift_card_transactions',
  NEWS: 'news_and_pushes',
  PUSH_SUBS: 'push_subscriptions',
} as const;

export const DEFAULT_BUSINESS_SETTINGS: BusinessSettings = {
  id: 1,
  business_name: 'Dimensione Sport Asti',
  logo_url: '',
  primary_color: '#2563eb',
  secondary_color: '#0f172a',
  currency: 'EUR',
  contact_email: 'info@dimensionesport.it',
  contact_phone: '',
  address: '',
  privacy_policy_text:
    'Acconsento al trattamento dei dati personali ai sensi del GDPR (Reg. UE 2016/679) per la gestione della tessera fedeltà.',
  points_mode: 'per_euro',
  euros_per_point: 1,
  points_per_visit: 10,
  welcome_bonus_points: 20,
  registration_fields: {
    phone: { enabled: true, required: false },
    birth_date: { enabled: true, required: false },
    city: { enabled: true, required: false },
    custom_fields: [],
  },
  updated_at: new Date().toISOString(),
};

function requireFirestore() {
  const db = getAdminFirestore();
  if (!db) {
    throw new Error(
      'Cloud Firestore non configurato. Verifica FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL e FIREBASE_PRIVATE_KEY in .env.local.'
    );
  }
  return db;
}

export async function getOrInitBusinessSettings(): Promise<BusinessSettings> {
  const db = requireFirestore();
  const ref = db.collection(COLLECTIONS.SETTINGS).doc('default');
  const snap = await ref.get();
  if (!snap.exists) {
    await ref.set(DEFAULT_BUSINESS_SETTINGS);
    return DEFAULT_BUSINESS_SETTINGS;
  }
  return snap.data() as BusinessSettings;
}

export async function updateBusinessSettings(
  updates: Partial<BusinessSettings>
): Promise<BusinessSettings> {
  const db = requireFirestore();
  const ref = db.collection(COLLECTIONS.SETTINGS).doc('default');
  const current = await getOrInitBusinessSettings();
  const next: BusinessSettings = {
    ...current,
    ...updates,
    id: 1,
    updated_at: new Date().toISOString(),
  };
  await ref.set(next);
  return next;
}

export async function registerCustomerInFirestore(input: {
  email: string;
  first_name: string;
  last_name: string;
  phone?: string;
  birth_date?: string | null;
  city?: string;
  custom_data?: Record<string, string>;
  privacy_accepted: boolean;
  marketing_accepted?: boolean;
}): Promise<{ profile: Profile; alreadyRegistered: boolean }> {
  const db = requireFirestore();
  const emailLower = input.email.trim().toLowerCase();

  const existingSnap = await db
    .collection(COLLECTIONS.CUSTOMERS)
    .where('email', '==', emailLower)
    .limit(1)
    .get();

  if (!existingSnap.empty) {
    const doc = existingSnap.docs[0];
    return {
      profile: { ...(doc.data() as Profile), id: doc.id },
      alreadyRegistered: true,
    };
  }

  const settings = await getOrInitBusinessSettings();
  const welcomePoints = settings.welcome_bonus_points || 0;
  const now = new Date().toISOString();
  const cardCode = `CARD-${Math.floor(100000 + Math.random() * 900000)}`;
  const custRef = db.collection(COLLECTIONS.CUSTOMERS).doc();

  const newProfile: Profile = {
    id: custRef.id,
    email: emailLower,
    first_name: input.first_name.trim(),
    last_name: input.last_name.trim(),
    phone: (input.phone || '').trim(),
    birth_date: input.birth_date || null,
    city: (input.city || '').trim(),
    custom_data: input.custom_data || {},
    role: 'customer',
    card_code: cardCode,
    points_balance: welcomePoints,
    privacy_accepted: Boolean(input.privacy_accepted),
    marketing_accepted: Boolean(input.marketing_accepted),
    created_at: now,
    updated_at: now,
  };

  await db.runTransaction(async (t) => {
    t.set(custRef, newProfile);
    if (welcomePoints > 0) {
      const txRef = db.collection(COLLECTIONS.POINT_TX).doc();
      const tx: PointTransaction = {
        id: txRef.id,
        user_id: newProfile.id,
        amount: welcomePoints,
        type: 'bonus',
        purchase_amount: null,
        description: 'Bonus di benvenuto alla registrazione',
        created_by: null,
        created_at: now,
      };
      t.set(txRef, tx);
    }
  });

  return { profile: newProfile, alreadyRegistered: false };
}

export async function getAdminOverviewData() {
  const db = requireFirestore();
  const [
    settings,
    custSnap,
    txSnap,
    coupSnap,
    redSnap,
    gcSnap,
    gctxSnap,
    newsSnap,
    pushSnap,
  ] = await Promise.all([
    getOrInitBusinessSettings(),
    db.collection(COLLECTIONS.CUSTOMERS).orderBy('created_at', 'desc').get(),
    db.collection(COLLECTIONS.POINT_TX).orderBy('created_at', 'desc').limit(50).get(),
    db.collection(COLLECTIONS.VOUCHERS).orderBy('created_at', 'desc').get(),
    db.collection(COLLECTIONS.REDEMPTIONS).get(),
    db.collection(COLLECTIONS.GIFT_CARDS).orderBy('created_at', 'desc').get(),
    db.collection(COLLECTIONS.GIFT_CARD_TX).orderBy('created_at', 'desc').limit(50).get(),
    db.collection(COLLECTIONS.NEWS).orderBy('published_at', 'desc').get(),
    db.collection(COLLECTIONS.PUSH_SUBS).get(),
  ]);

  return {
    settings,
    customers: custSnap.docs.map((d) => ({ ...(d.data() as Profile), id: d.id })),
    transactions: txSnap.docs.map((d) => ({ ...(d.data() as PointTransaction), id: d.id })),
    coupons: coupSnap.docs.map((d) => ({ ...(d.data() as Coupon), id: d.id })),
    redemptions: redSnap.docs.map((d) => ({ ...(d.data() as CouponRedemption), id: d.id })),
    gift_cards: gcSnap.docs.map((d) => ({ ...(d.data() as GiftCard), id: d.id })),
    gift_card_transactions: gctxSnap.docs.map((d) => ({
      ...(d.data() as GiftCardTransaction),
      id: d.id,
    })),
    news_posts: newsSnap.docs.map((d) => ({ ...(d.data() as NewsPost), id: d.id })),
    push_count: pushSnap.size,
  };
}

export async function getClientAppData(user: Profile) {
  const db = requireFirestore();
  const [settings, txSnap, coupSnap, redSnap, gcSnap, newsSnap] = await Promise.all([
    getOrInitBusinessSettings(),
    db
      .collection(COLLECTIONS.POINT_TX)
      .where('user_id', '==', user.id)
      .get(),
    db.collection(COLLECTIONS.VOUCHERS).orderBy('created_at', 'desc').get(),
    db.collection(COLLECTIONS.REDEMPTIONS).where('user_id', '==', user.id).get(),
    db.collection(COLLECTIONS.GIFT_CARDS).where('user_id', '==', user.id).get(),
    db.collection(COLLECTIONS.NEWS).orderBy('published_at', 'desc').limit(20).get(),
  ]);

  const transactions = txSnap.docs
    .map((d) => ({ ...(d.data() as PointTransaction), id: d.id }))
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, 20);

  const coupons = coupSnap.docs
    .map((d) => ({ ...(d.data() as Coupon), id: d.id }))
    .filter((c) => c.assigned_user_id === null || c.assigned_user_id === user.id);

  return {
    user,
    settings,
    transactions,
    coupons,
    redemptions: redSnap.docs.map((d) => ({ ...(d.data() as CouponRedemption), id: d.id })),
    giftCards: gcSnap.docs.map((d) => ({ ...(d.data() as GiftCard), id: d.id })),
    news: newsSnap.docs.map((d) => ({ ...(d.data() as NewsPost), id: d.id })),
  };
}

export async function firestoreAdjustPoints(params: {
  userId: string;
  action: 'earn' | 'redeem';
  purchaseAmount?: number;
  manualPoints?: number;
  description?: string;
  adminId: string;
}): Promise<{ customer: Profile; transaction: PointTransaction }> {
  const db = requireFirestore();
  const custRef = db.collection(COLLECTIONS.CUSTOMERS).doc(params.userId);
  const settingsRef = db.collection(COLLECTIONS.SETTINGS).doc('default');
  const txRef = db.collection(COLLECTIONS.POINT_TX).doc();

  return db.runTransaction(async (t) => {
    const [custSnap, settingsSnap] = await Promise.all([
      t.get(custRef),
      t.get(settingsRef),
    ]);
    if (!custSnap.exists) throw new Error('CUSTOMER_NOT_FOUND');

    const customer = { ...custSnap.data(), id: custSnap.id } as Profile;
    const settings = settingsSnap.exists
      ? (settingsSnap.data() as BusinessSettings)
      : DEFAULT_BUSINESS_SETTINGS;

    let delta = 0;
    if (params.action === 'earn') {
      if (params.manualPoints && params.manualPoints > 0) {
        delta = Math.floor(params.manualPoints);
      } else if (settings.points_mode === 'per_visit') {
        delta = settings.points_per_visit || 10;
      } else {
        const spent = Number(params.purchaseAmount || 0);
        delta = Math.floor(spent / (settings.euros_per_point || 1));
      }
    } else {
      delta = -Math.abs(Math.floor(params.manualPoints || 0));
      if (customer.points_balance + delta < 0) {
        throw new Error('INSUFFICIENT_POINTS');
      }
    }

    if (delta === 0) throw new Error('INVALID_POINTS');

    const newBalance = customer.points_balance + delta;
    const now = new Date().toISOString();

    const txData: PointTransaction = {
      id: txRef.id,
      user_id: customer.id,
      amount: delta,
      type: params.action === 'redeem' ? 'redeem' : 'earn',
      purchase_amount: params.purchaseAmount ?? null,
      description:
        params.description ||
        (params.action === 'redeem' ? 'Riscatto premio in cassa' : 'Accredito punti in cassa'),
      created_by: params.adminId,
      created_at: now,
    };

    t.update(custRef, { points_balance: newBalance, updated_at: now });
    t.set(txRef, txData);

    return {
      customer: { ...customer, points_balance: newBalance, updated_at: now },
      transaction: txData,
    };
  });
}

export async function firestoreCreateCoupon(body: {
  code?: string;
  title: string;
  description?: string;
  discount_type?: string;
  discount_value?: number;
  min_spend?: number;
  valid_until?: string | null;
  assigned_user_id?: string | null;
}): Promise<Coupon> {
  const db = requireFirestore();
  const ref = db.collection(COLLECTIONS.VOUCHERS).doc();
  const coupon: Coupon = {
    id: ref.id,
    code: String(body.code || `PROMO${Math.floor(100 + Math.random() * 900)}`).toUpperCase(),
    title: String(body.title),
    description: String(body.description || ''),
    discount_type: body.discount_type === 'fixed' ? 'fixed' : 'percentage',
    discount_value: Number(body.discount_value || 10),
    min_spend: Number(body.min_spend || 0),
    valid_from: new Date().toISOString(),
    valid_until: body.valid_until ? new Date(body.valid_until).toISOString() : null,
    is_active: true,
    assigned_user_id: body.assigned_user_id || null,
    created_at: new Date().toISOString(),
  };
  await ref.set(coupon);
  return coupon;
}

export async function firestoreToggleCoupon(couponId: string): Promise<Coupon> {
  const db = requireFirestore();
  const ref = db.collection(COLLECTIONS.VOUCHERS).doc(couponId);
  const snap = await ref.get();
  if (!snap.exists) throw new Error('COUPON_NOT_FOUND');
  const current = snap.data() as Coupon;
  const nextActive = !current.is_active;
  await ref.update({ is_active: nextActive });
  return { ...current, id: snap.id, is_active: nextActive };
}

export async function firestoreCreateGiftCard(body: {
  code?: string;
  user_id?: string | null;
  recipient_name?: string;
  recipient_email?: string;
  initial_balance?: number;
  expires_at?: string | null;
}): Promise<GiftCard> {
  const db = requireFirestore();
  const ref = db.collection(COLLECTIONS.GIFT_CARDS).doc();
  const initial = Number(body.initial_balance || 0);

  let code = String(body.code || '').trim().toUpperCase();
  if (!code) {
    const allSnap = await db.collection(COLLECTIONS.GIFT_CARDS).get();
    let maxNum = 0;
    allSnap.docs.forEach((d) => {
      const c = String((d.data() as GiftCard).code || '');
      const m = c.match(/(\d+)$/);
      if (m) {
        const n = parseInt(m[1], 10);
        if (n > maxNum && n < 100000) maxNum = n;
      }
    });
    const nextNum = Math.max(maxNum + 1, allSnap.size + 1);
    code = `GIFT-${String(nextNum).padStart(4, '0')}`;
  }

  let matchedUserId = body.user_id || null;
  if (!matchedUserId && body.recipient_email) {
    const custSnap = await db
      .collection(COLLECTIONS.CUSTOMERS)
      .where('email', '==', body.recipient_email.trim().toLowerCase())
      .limit(1)
      .get();
    if (!custSnap.empty) matchedUserId = custSnap.docs[0].id;
  }

  const gc: GiftCard = {
    id: ref.id,
    code,
    user_id: matchedUserId,
    recipient_name: String(body.recipient_name || 'Cliente'),
    recipient_email: String(body.recipient_email || ''),
    initial_balance: initial,
    remaining_balance: initial,
    expires_at: body.expires_at ? new Date(body.expires_at).toISOString() : null,
    is_active: true,
    created_at: new Date().toISOString(),
  };

  await ref.set(gc);
  return gc;
}

export async function firestoreDeductGiftCard(params: {
  giftCardId: string;
  deductAmount: number;
  adminId?: string;
  description?: string;
}): Promise<GiftCard> {
  const db = requireFirestore();
  const gcRef = db.collection(COLLECTIONS.GIFT_CARDS).doc(params.giftCardId);
  const txRef = db.collection(COLLECTIONS.GIFT_CARD_TX).doc();

  return db.runTransaction(async (t) => {
    const snap = await t.get(gcRef);
    if (!snap.exists) throw new Error('GIFT_CARD_NOT_FOUND');

    const gc = { ...snap.data(), id: snap.id } as GiftCard;
    if (params.deductAmount <= 0 || params.deductAmount > gc.remaining_balance) {
      throw new Error('INVALID_DEDUCT_AMOUNT');
    }

    const remaining = Number((gc.remaining_balance - params.deductAmount).toFixed(2));
    t.update(gcRef, { remaining_balance: remaining });
    t.set(txRef, {
      id: txRef.id,
      gift_card_id: gc.id,
      amount: -params.deductAmount,
      balance_after: remaining,
      description: params.description || 'Utilizzo in cassa',
      created_by: params.adminId || null,
      created_at: new Date().toISOString(),
    });

    return { ...gc, remaining_balance: remaining };
  });
}

export async function firestorePublishNews(params: {
  title: string;
  body: string;
  image_url?: string;
  send_push?: boolean;
  adminId: string;
}) {
  const db = requireFirestore();
  const ref = db.collection(COLLECTIONS.NEWS).doc();
  const post: NewsPost = {
    id: ref.id,
    title: params.title,
    body: params.body,
    image_url: params.image_url || '',
    push_sent: Boolean(params.send_push),
    published_at: new Date().toISOString(),
    created_by: params.adminId,
  };
  await ref.set(post);
  const pushSnap = await db.collection(COLLECTIONS.PUSH_SUBS).get();
  const subscriptions = pushSnap.docs.map((d) => d.data());
  return { post, subscriptions };
}

export async function firestoreSavePushSubscription(params: {
  userId: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  userAgent: string;
}) {
  const db = requireFirestore();
  const existing = await db
    .collection(COLLECTIONS.PUSH_SUBS)
    .where('endpoint', '==', params.endpoint)
    .limit(1)
    .get();
  if (!existing.empty) return;

  const ref = db.collection(COLLECTIONS.PUSH_SUBS).doc();
  await ref.set({
    id: ref.id,
    user_id: params.userId,
    endpoint: params.endpoint,
    p256dh: params.p256dh,
    auth: params.auth,
    user_agent: params.userAgent,
    created_at: new Date().toISOString(),
  });
}
