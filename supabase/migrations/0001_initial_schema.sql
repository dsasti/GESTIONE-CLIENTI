-- ============================================================================
-- GESTIONE CLIENTI - Schema Database Completo (PostgreSQL / Supabase)
-- Include Row Level Security (RLS) e dati iniziali di configurazione
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Impostazioni Attività (Multi-settore, configurabile da Admin)
CREATE TABLE IF NOT EXISTS public.business_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  business_name TEXT NOT NULL DEFAULT 'La Mia Attività',
  logo_url TEXT DEFAULT '',
  primary_color TEXT NOT NULL DEFAULT '#2563eb',
  secondary_color TEXT NOT NULL DEFAULT '#0f172a',
  currency TEXT NOT NULL DEFAULT 'EUR',
  contact_email TEXT DEFAULT '',
  contact_phone TEXT DEFAULT '',
  address TEXT DEFAULT '',
  privacy_policy_text TEXT NOT NULL DEFAULT 'Acconsento al trattamento dei dati personali ai sensi del GDPR per la gestione della tessera fedeltà.',
  points_mode TEXT NOT NULL DEFAULT 'per_euro' CHECK (points_mode IN ('per_euro', 'per_visit')),
  euros_per_point NUMERIC(10, 2) NOT NULL DEFAULT 1.00,
  points_per_visit INTEGER NOT NULL DEFAULT 10,
  welcome_bonus_points INTEGER NOT NULL DEFAULT 50,
  registration_fields JSONB NOT NULL DEFAULT '{
    "phone": { "enabled": true, "required": false },
    "birth_date": { "enabled": true, "required": false },
    "city": { "enabled": true, "required": false },
    "custom_fields": []
  }'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.business_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

-- 2. Profili Utenti (Clienti e Admin)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email TEXT UNIQUE NOT NULL,
  first_name TEXT NOT NULL DEFAULT '',
  last_name TEXT NOT NULL DEFAULT '',
  phone TEXT DEFAULT '',
  birth_date DATE,
  city TEXT DEFAULT '',
  custom_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
  card_code TEXT UNIQUE NOT NULL,
  points_balance INTEGER NOT NULL DEFAULT 0,
  privacy_accepted BOOLEAN NOT NULL DEFAULT FALSE,
  marketing_accepted BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profiles_card_code ON public.profiles(card_code);
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);

-- 3. Transazioni Punti (Log immutabile)
CREATE TABLE IF NOT EXISTS public.point_transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  amount INTEGER NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('earn', 'redeem', 'bonus', 'adjust')),
  purchase_amount NUMERIC(10, 2),
  description TEXT NOT NULL DEFAULT '',
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_point_tx_user ON public.point_transactions(user_id, created_at DESC);

-- 4. Buoni Sconto
CREATE TABLE IF NOT EXISTS public.coupons (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  discount_type TEXT NOT NULL CHECK (discount_type IN ('percentage', 'fixed')),
  discount_value NUMERIC(10, 2) NOT NULL,
  min_spend NUMERIC(10, 2) NOT NULL DEFAULT 0,
  valid_from TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  valid_until TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  assigned_user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Riscatti Buoni Sconto
CREATE TABLE IF NOT EXISTS public.coupon_redemptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  coupon_id UUID NOT NULL REFERENCES public.coupons(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  redeemed_by UUID REFERENCES public.profiles(id),
  redeemed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(coupon_id, user_id)
);

-- 6. Buoni Regalo (Gift Card a scalare)
CREATE TABLE IF NOT EXISTS public.gift_cards (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code TEXT UNIQUE NOT NULL,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  recipient_name TEXT NOT NULL DEFAULT '',
  recipient_email TEXT DEFAULT '',
  initial_balance NUMERIC(10, 2) NOT NULL CHECK (initial_balance >= 0),
  remaining_balance NUMERIC(10, 2) NOT NULL CHECK (remaining_balance >= 0),
  expires_at TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Storico Utilizzi Gift Card
CREATE TABLE IF NOT EXISTS public.gift_card_transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  gift_card_id UUID NOT NULL REFERENCES public.gift_cards(id) ON DELETE CASCADE,
  amount NUMERIC(10, 2) NOT NULL,
  balance_after NUMERIC(10, 2) NOT NULL,
  description TEXT DEFAULT '',
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. News & Promozioni
CREATE TABLE IF NOT EXISTS public.news_posts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  image_url TEXT DEFAULT '',
  push_sent BOOLEAN NOT NULL DEFAULT FALSE,
  published_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES public.profiles(id)
);

-- 9. Iscrizioni Web Push
CREATE TABLE IF NOT EXISTS public.push_subscriptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  endpoint TEXT UNIQUE NOT NULL,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  user_agent TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================
ALTER TABLE public.business_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.point_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupon_redemptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gift_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gift_card_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.news_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;

-- Helper function per verificare ruolo admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$ LANGUAGE sql SECURITY DEFINER;

-- business_settings: lettura pubblica, scrittura solo admin
CREATE POLICY "Public read business_settings" ON public.business_settings FOR SELECT USING (true);
CREATE POLICY "Admin update business_settings" ON public.business_settings FOR ALL USING (public.is_admin());

-- profiles: utente legge/aggiorna il proprio profilo; admin legge/gestisce tutto
CREATE POLICY "Users read own profile" ON public.profiles FOR SELECT USING (auth.uid() = id OR public.is_admin());
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id OR public.is_admin());
CREATE POLICY "Users insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id OR public.is_admin());

-- point_transactions: utente legge le proprie; admin gestisce tutto
CREATE POLICY "Users read own point_transactions" ON public.point_transactions FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "Admin insert point_transactions" ON public.point_transactions FOR INSERT WITH CHECK (public.is_admin());

-- coupons & redemptions
CREATE POLICY "Users read active or own coupons" ON public.coupons FOR SELECT USING (
  is_active = true AND (assigned_user_id IS NULL OR assigned_user_id = auth.uid()) OR public.is_admin()
);
CREATE POLICY "Admin manage coupons" ON public.coupons FOR ALL USING (public.is_admin());

CREATE POLICY "Users read own redemptions" ON public.coupon_redemptions FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "Admin manage redemptions" ON public.coupon_redemptions FOR ALL USING (public.is_admin());

-- gift_cards & transactions
CREATE POLICY "Users read own gift_cards" ON public.gift_cards FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "Admin manage gift_cards" ON public.gift_cards FOR ALL USING (public.is_admin());

CREATE POLICY "Users read own gift_card_tx" ON public.gift_card_transactions FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.gift_cards gc WHERE gc.id = gift_card_id AND gc.user_id = auth.uid()) OR public.is_admin()
);
CREATE POLICY "Admin manage gift_card_tx" ON public.gift_card_transactions FOR ALL USING (public.is_admin());

-- news_posts: lettura pubblica, scrittura admin
CREATE POLICY "Public read news" ON public.news_posts FOR SELECT USING (true);
CREATE POLICY "Admin manage news" ON public.news_posts FOR ALL USING (public.is_admin());

-- push_subscriptions: utente gestisce le proprie, admin legge per invio
CREATE POLICY "Users manage own push" ON public.push_subscriptions FOR ALL USING (auth.uid() = user_id OR public.is_admin());
