import {
  ActualFitFeedback,
  BodyMeasurement,
  Brand,
  ClothingCategory,
  FitFeedbackEntry,
  MeasurementProfile,
  SavedRecommendation,
  SizeChart,
  SizeChartEntry,
  SizeChartVersion,
  UserAccount,
} from '../types/fitmatch';
import { INITIAL_BRANDS, INITIAL_CATEGORIES, INITIAL_SIZE_CHARTS } from '../data/brandsSeed';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

const STORAGE_KEY = 'fitmatch_local_state_v2';

export const ADMIN_EMAIL = 'pradeepspidy7708@gmail.com';

export function isAuthorizedAdmin(user: UserAccount | null): boolean {
  return Boolean(
    user &&
      user.role === 'admin' &&
      user.email.trim().toLowerCase() === ADMIN_EMAIL
  );
}

export interface LocalStoreState {
  currentUser: UserAccount | null;
  users: Array<UserAccount & { passwordHash: string }>;
  profiles: MeasurementProfile[];
  measurements: BodyMeasurement[];
  brands: Brand[];
  categories: ClothingCategory[];
  sizeCharts: SizeChart[];
  chartVersions: SizeChartVersion[];
  recommendations: SavedRecommendation[];
  feedback: FitFeedbackEntry[];
  activeProfileId: string | null;
}

function getDefaultState(): LocalStoreState {
  const demoUserId = 'user-demo-arjun';
  const demoProfileMenId = 'profile-demo-men';
  const demoProfileWomenId = 'profile-demo-women';
  const now = new Date().toISOString();

  return {
    currentUser: null,
    users: [
      {
        id: demoUserId,
        name: 'Arjun Mehta (Demo User)',
        email: 'demo@fitmatch.in',
        role: 'user',
        privacyConsentAt: now,
        createdAt: now,
        passwordHash: 'demo1234',
      },
      {
        id: 'user-admin-pradeep',
        name: 'Pradeep V',
        email: ADMIN_EMAIL,
        role: 'admin',
        privacyConsentAt: now,
        createdAt: now,
        passwordHash: '123456',
      },
    ],
    profiles: [
      {
        id: demoProfileMenId,
        userId: demoUserId,
        profileName: 'Arjun — Everyday Shirts (Demo)',
        genderCategory: 'men',
        height: 176,
        preferredFit: 'regular',
        unit: 'cm',
        notes: 'Demo profile for instant testing. Measured over a thin undershirt.',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: demoProfileWomenId,
        userId: demoUserId,
        profileName: 'Ananya — Office & Casual (Demo)',
        genderCategory: 'women',
        height: 164,
        preferredFit: 'regular',
        unit: 'cm',
        notes: 'Demo women profile for multi-profile testing.',
        createdAt: now,
        updatedAt: now,
      },
    ],
    measurements: [
      {
        id: 'meas-demo-men-1',
        profileId: demoProfileMenId,
        chest: 99,
        bust: null,
        shoulder: 44.5,
        neck: 39.5,
        sleeve: 63,
        shirtLength: 73,
        waist: 84,
        hip: null,
        recordedAt: now,
      },
      {
        id: 'meas-demo-women-1',
        profileId: demoProfileWomenId,
        chest: null,
        bust: 89,
        shoulder: 38,
        neck: null,
        sleeve: 58,
        shirtLength: 64,
        waist: 72,
        hip: 96,
        recordedAt: now,
      },
    ],
    brands: INITIAL_BRANDS,
    categories: INITIAL_CATEGORIES,
    sizeCharts: INITIAL_SIZE_CHARTS,
    chartVersions: [],
    recommendations: [],
    feedback: [],
    activeProfileId: demoProfileMenId,
  };
}

export function loadLocalState(): LocalStoreState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = getDefaultState();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw) as LocalStoreState;
    if (!parsed.brands || parsed.brands.length === 0) {
      parsed.brands = INITIAL_BRANDS;
    } else {
      const missingBrands = INITIAL_BRANDS.filter(
        (seed) => !parsed.brands.some((b) => b.id === seed.id)
      );
      if (missingBrands.length > 0) {
        parsed.brands = [...parsed.brands, ...missingBrands];
      }
    }
    if (!parsed.categories || parsed.categories.length === 0) {
      parsed.categories = INITIAL_CATEGORIES;
    }
    // Merge any new/updated built-in seed charts without overwriting admin edits of equal/higher version
    const existingCharts = parsed.sizeCharts ?? [];
    const mergedCharts = [...existingCharts];
    for (const seedChart of INITIAL_SIZE_CHARTS) {
      const idx = mergedCharts.findIndex((c) => c.id === seedChart.id);
      if (idx === -1) {
        mergedCharts.push(seedChart);
      } else if (seedChart.versionNumber > mergedCharts[idx].versionNumber) {
        mergedCharts[idx] = seedChart;
      }
    }
    parsed.sizeCharts = mergedCharts;

    // Enforce exclusive admin account: only pradeepspidy7708@gmail.com has admin role
    const now = new Date().toISOString();
    const cleanedUsers = (parsed.users ?? [])
      .filter((u) => u.email.toLowerCase() !== 'admin@fitmatch.in')
      .map((u) =>
        u.email.toLowerCase() === ADMIN_EMAIL
          ? { ...u, name: 'Pradeep V', role: 'admin' as const, passwordHash: '123456' }
          : { ...u, role: 'user' as const }
      );
    if (!cleanedUsers.some((u) => u.email.toLowerCase() === ADMIN_EMAIL)) {
      cleanedUsers.push({
        id: 'user-admin-pradeep',
        name: 'Pradeep V',
        email: ADMIN_EMAIL,
        role: 'admin',
        privacyConsentAt: now,
        createdAt: now,
        passwordHash: '123456',
      });
    }
    parsed.users = cleanedUsers;
    if (parsed.currentUser) {
      if (parsed.currentUser.email.toLowerCase() === ADMIN_EMAIL) {
        parsed.currentUser = { ...parsed.currentUser, name: 'Pradeep V', role: 'admin' };
      } else if (parsed.currentUser.email.toLowerCase() === 'admin@fitmatch.in') {
        parsed.currentUser = null;
      } else {
        parsed.currentUser = { ...parsed.currentUser, role: 'user' };
      }
    }

    return parsed;
  } catch {
    return getDefaultState();
  }
}

export function saveLocalState(state: LocalStoreState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

// =========================================================================
// UNIFIED AUTH & DATA SERVICE (Supabase when configured, Local Fallback otherwise)
// =========================================================================

export async function signInWithEmail(
  email: string,
  password: string
): Promise<{ user: UserAccount | null; error: string | null }> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error || !data.user) {
      return { user: null, error: error?.message ?? 'Invalid credentials' };
    }
    const { data: profileRow } = await supabase
      .from('users')
      .select('*')
      .eq('id', data.user.id)
      .single();

    const account: UserAccount = {
      id: data.user.id,
      name: profileRow?.name || data.user.user_metadata?.name || email.split('@')[0],
      email: data.user.email || email,
      role: (profileRow?.role as 'user' | 'admin') || 'user',
      privacyConsentAt: profileRow?.privacy_consent_at ?? null,
      createdAt: data.user.created_at,
    };
    return { user: account, error: null };
  }

  const state = loadLocalState();
  const identifier = email.trim().toLowerCase();
  const found = state.users.find(
    (u) =>
      (u.email.toLowerCase() === identifier || u.name.toLowerCase() === identifier) &&
      u.passwordHash === password
  );
  if (!found) {
    return { user: null, error: 'Invalid email/username or password.' };
  }
  const { passwordHash: _ignored, ...safeUser } = found;
  state.currentUser = safeUser;
  const userProfiles = state.profiles.filter((p) => p.userId === safeUser.id);
  state.activeProfileId = userProfiles[0]?.id ?? null;
  saveLocalState(state);
  return { user: safeUser, error: null };
}

export async function registerWithEmail(
  name: string,
  email: string,
  password: string,
  privacyConsent: boolean
): Promise<{ user: UserAccount | null; error: string | null }> {
  if (!privacyConsent) {
    return {
      user: null,
      error: 'Explicit consent is required to store your personal body measurements.',
    };
  }
  if (password.length < 6) {
    return { user: null, error: 'Password must be at least 6 characters.' };
  }

  const now = new Date().toISOString();

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { name } },
    });
    if (error || !data.user) {
      return { user: null, error: error?.message ?? 'Registration failed' };
    }
    await supabase.from('users').upsert({
      id: data.user.id,
      name,
      email,
      role: 'user',
      privacy_consent_at: now,
    });
    return {
      user: {
        id: data.user.id,
        name,
        email,
        role: 'user',
        privacyConsentAt: now,
        createdAt: now,
      },
      error: null,
    };
  }

  const state = loadLocalState();
  const exists = state.users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase());
  if (exists) {
    return { user: null, error: 'An account with this email already exists.' };
  }
  const newUser: UserAccount = {
    id: `user-${Date.now()}`,
    name: name.trim(),
    email: email.trim().toLowerCase(),
    role: 'user',
    privacyConsentAt: now,
    createdAt: now,
  };
  state.users.push({ ...newUser, passwordHash: password });
  state.currentUser = newUser;
  state.activeProfileId = null;
  saveLocalState(state);
  return { user: newUser, error: null };
}

export async function requestPasswordReset(email: string): Promise<{ message: string; error: string | null }> {
  if (!email.trim()) {
    return { message: '', error: 'Please enter your email address.' };
  }
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    if (error) return { message: '', error: error.message };
    return { message: 'Password reset link sent to your inbox.', error: null };
  }
  return {
    message: `Local preview mode: If ${email} is registered, a password reset flow would be triggered via Supabase Auth.`,
    error: null,
  };
}

export async function signOutUser(): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    await supabase.auth.signOut();
  }
  const state = loadLocalState();
  state.currentUser = null;
  saveLocalState(state);
}

export function exportUserDataJson(userId: string): string {
  const state = loadLocalState();
  const user = state.users.find((u) => u.id === userId);
  const profiles = state.profiles.filter((p) => p.userId === userId);
  const profileIds = new Set(profiles.map((p) => p.id));
  const measurements = state.measurements.filter((m) => profileIds.has(m.profileId));
  const recommendations = state.recommendations.filter((r) => profileIds.has(r.profileId));
  const feedback = state.feedback.filter((f) => f.userId === userId);

  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      platform: 'FitMatch',
      account: user
        ? { id: user.id, name: user.name, email: user.email, privacyConsentAt: user.privacyConsentAt }
        : null,
      measurementProfiles: profiles,
      bodyMeasurementsCm: measurements,
      recommendations,
      fitFeedback: feedback,
    },
    null,
    2
  );
}

export function parseCsvSizeChart(
  csvText: string,
  sizeChartId: string,
  measurementType: 'body' | 'garment',
  inputUnit: 'cm' | 'in' = 'cm'
): { entries: SizeChartEntry[]; errors: string[] } {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    return { entries: [], errors: ['CSV must contain a header row and at least one size row.'] };
  }

  const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
  const sizeIdx = headers.findIndex((h) => h === 'size' || h === 'size_label');
  if (sizeIdx === -1) {
    return { entries: [], errors: ['CSV header must include a "size_label" or "size" column.'] };
  }

  const numCol = (cols: string[], name: string): number | null => {
    const idx = headers.indexOf(name);
    if (idx === -1 || !cols[idx]?.trim()) return null;
    const val = Number(cols[idx].trim());
    if (Number.isNaN(val)) return null;
    return inputUnit === 'in' ? Number((val * 2.54).toFixed(1)) : Number(val.toFixed(1));
  };

  const entries: SizeChartEntry[] = [];
  const errors: string[] = [];

  for (let i = 1; i < lines.length; i += 1) {
    const cols = lines[i].split(',').map((c) => c.trim());
    const sizeLabel = cols[sizeIdx];
    if (!sizeLabel) {
      errors.push(`Row ${i + 1}: Missing size label.`);
      continue;
    }

    const waistSingle = numCol(cols, 'waist');
    const chestSingle = numCol(cols, 'chest');
    const bustSingle = numCol(cols, 'bust');

    entries.push({
      id: `${sizeChartId}-csv-${i}-${Date.now()}`,
      sizeChartId,
      sizeLabel,
      chestMin: numCol(cols, 'chest_min') ?? chestSingle,
      chestMax: numCol(cols, 'chest_max') ?? chestSingle,
      bustMin: numCol(cols, 'bust_min') ?? bustSingle,
      bustMax: numCol(cols, 'bust_max') ?? bustSingle,
      shoulder: numCol(cols, 'shoulder'),
      neck: numCol(cols, 'neck'),
      sleeve: numCol(cols, 'sleeve'),
      shirtLength: numCol(cols, 'shirt_length') ?? numCol(cols, 'length'),
      waistMin: numCol(cols, 'waist_min') ?? waistSingle,
      waistMax: numCol(cols, 'waist_max') ?? waistSingle,
      measurementType,
      sortOrder: i,
    });
  }

  return { entries, errors };
}

export function formatFeedbackLabel(fit: ActualFitFeedback): string {
  switch (fit) {
    case 'too_tight':
      return 'Too Tight';
    case 'slightly_tight':
      return 'Slightly Tight';
    case 'perfect_fit':
      return 'Perfect Fit';
    case 'slightly_loose':
      return 'Slightly Loose';
    case 'too_loose':
      return 'Too Loose';
  }
}
