import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  ActualFitFeedback,
  BodyMeasurement,
  Brand,
  ClothingCategory,
  FitFeedbackEntry,
  FitType,
  GenderCategory,
  MeasurementProfile,
  MeasurementUnit,
  PageRoute,
  SavedRecommendation,
  SizeChart,
  SizeChartEntry,
  SizeChartVersion,
  UserAccount,
} from '../types/fitmatch';
import {
  loadLocalState,
  LocalStoreState,
  saveLocalState,
  signOutUser,
} from '../services/dataService';
import { isSupabaseConfigured } from '../lib/supabase';

interface FitMatchContextValue {
  route: PageRoute;
  setRoute: (route: PageRoute) => void;
  currentUser: UserAccount | null;
  setCurrentUser: (user: UserAccount | null) => void;
  logout: () => Promise<void>;
  profiles: MeasurementProfile[];
  activeProfile: MeasurementProfile | null;
  setActiveProfileId: (id: string) => void;
  latestMeasurement: BodyMeasurement | null;
  profileHistory: BodyMeasurement[];
  brands: Brand[];
  categories: ClothingCategory[];
  sizeCharts: SizeChart[];
  chartVersions: SizeChartVersion[];
  recommendations: SavedRecommendation[];
  feedbackList: FitFeedbackEntry[];
  allowDemoPreview: boolean;
  setAllowDemoPreview: (val: boolean) => void;
  supabaseEnabled: boolean;
  // Mutations
  saveProfileAndMeasurement: (payload: {
    profileId?: string;
    profileName: string;
    genderCategory: GenderCategory;
    height: number | null;
    preferredFit: FitType;
    unit: MeasurementUnit;
    notes: string;
    measurement: Omit<BodyMeasurement, 'id' | 'profileId' | 'recordedAt'>;
  }) => MeasurementProfile;
  deleteProfile: (profileId: string) => void;
  deleteMeasurementEntry: (measurementId: string) => void;
  recordRecommendation: (rec: Omit<SavedRecommendation, 'id' | 'createdAt'>) => SavedRecommendation | null;
  submitFeedback: (payload: {
    recommendationId: string;
    brandName: string;
    recommendedSize: string;
    actualFit: ActualFitFeedback;
    feedback: string;
  }) => void;
  // Admin mutations
  upsertBrand: (brand: Omit<Brand, 'id' | 'createdAt'> & { id?: string }) => void;
  toggleBrandActive: (brandId: string) => void;
  addCategory: (name: string) => void;
  toggleCategoryActive: (categoryId: string) => void;
  upsertSizeChart: (chart: SizeChart) => void;
  verifySizeChart: (chartId: string, verified: boolean) => void;
  addChartEntries: (chartId: string, entries: SizeChartEntry[]) => void;
  loadDemoUserSession: (asAdmin?: boolean) => void;
}

const FitMatchContext = createContext<FitMatchContextValue | null>(null);

export const FitMatchProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [store, setStore] = useState<LocalStoreState>(() => loadLocalState());
  const [route, setRoute] = useState<PageRoute>('landing');
  const [allowDemoPreview, setAllowDemoPreview] = useState<boolean>(false);

  useEffect(() => {
    saveLocalState(store);
  }, [store]);

  const userProfiles = useMemo(() => {
    if (!store.currentUser) return [];
    return store.profiles.filter((p) => p.userId === store.currentUser?.id);
  }, [store.currentUser, store.profiles]);

  const activeProfile = useMemo(() => {
    if (userProfiles.length === 0) return null;
    return userProfiles.find((p) => p.id === store.activeProfileId) ?? userProfiles[0];
  }, [userProfiles, store.activeProfileId]);

  const profileHistory = useMemo(() => {
    if (!activeProfile) return [];
    return store.measurements
      .filter((m) => m.profileId === activeProfile.id)
      .sort((a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime());
  }, [activeProfile, store.measurements]);

  const latestMeasurement = profileHistory[0] ?? null;

  const userRecommendations = useMemo(() => {
    const profileIds = new Set(userProfiles.map((p) => p.id));
    return store.recommendations
      .filter((r) => profileIds.has(r.profileId))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [userProfiles, store.recommendations]);

  const setCurrentUser = (user: UserAccount | null) => {
    setStore((prev) => {
      const nextProfiles = user ? prev.profiles.filter((p) => p.userId === user.id) : [];
      return {
        ...prev,
        currentUser: user,
        activeProfileId: nextProfiles[0]?.id ?? null,
      };
    });
  };

  const logout = async () => {
    await signOutUser();
    setStore((prev) => ({
      ...prev,
      currentUser: null,
      activeProfileId: null,
    }));
    setRoute('landing');
  };

  const setActiveProfileId = (id: string) => {
    setStore((prev) => ({ ...prev, activeProfileId: id }));
  };

  const saveProfileAndMeasurement: FitMatchContextValue['saveProfileAndMeasurement'] = (payload) => {
    const now = new Date().toISOString();
    const userId = store.currentUser?.id ?? 'guest-session';
    let savedProfile: MeasurementProfile;

    if (payload.profileId) {
      const existing = store.profiles.find((p) => p.id === payload.profileId);
      savedProfile = {
        ...(existing ?? {
          id: payload.profileId,
          userId,
          createdAt: now,
        }),
        profileName: payload.profileName,
        genderCategory: payload.genderCategory,
        height: payload.height,
        preferredFit: payload.preferredFit,
        unit: payload.unit,
        notes: payload.notes,
        updatedAt: now,
      };
    } else {
      savedProfile = {
        id: `profile-${Date.now()}`,
        userId,
        profileName: payload.profileName,
        genderCategory: payload.genderCategory,
        height: payload.height,
        preferredFit: payload.preferredFit,
        unit: payload.unit,
        notes: payload.notes,
        createdAt: now,
        updatedAt: now,
      };
    }

    const newMeasurement: BodyMeasurement = {
      id: `meas-${Date.now()}`,
      profileId: savedProfile.id,
      ...payload.measurement,
      recordedAt: now,
    };

    setStore((prev) => {
      const exists = prev.profiles.some((p) => p.id === savedProfile.id);
      const nextProfiles = exists
        ? prev.profiles.map((p) => (p.id === savedProfile.id ? savedProfile : p))
        : [...prev.profiles, savedProfile];

      return {
        ...prev,
        profiles: nextProfiles,
        measurements: [newMeasurement, ...prev.measurements],
        activeProfileId: savedProfile.id,
      };
    });

    return savedProfile;
  };

  const deleteProfile = (profileId: string) => {
    setStore((prev) => {
      const remaining = prev.profiles.filter((p) => p.id !== profileId);
      const nextUserProfiles = remaining.filter((p) => p.userId === prev.currentUser?.id);
      return {
        ...prev,
        profiles: remaining,
        measurements: prev.measurements.filter((m) => m.profileId !== profileId),
        recommendations: prev.recommendations.filter((r) => r.profileId !== profileId),
        activeProfileId:
          prev.activeProfileId === profileId ? nextUserProfiles[0]?.id ?? null : prev.activeProfileId,
      };
    });
  };

  const deleteMeasurementEntry = (measurementId: string) => {
    setStore((prev) => ({
      ...prev,
      measurements: prev.measurements.filter((m) => m.id !== measurementId),
    }));
  };

  const recordRecommendation: FitMatchContextValue['recordRecommendation'] = (rec) => {
    if (!rec.profileId) return null;
    const saved: SavedRecommendation = {
      ...rec,
      id: `rec-saved-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: new Date().toISOString(),
    };
    setStore((prev) => ({
      ...prev,
      recommendations: [saved, ...prev.recommendations.slice(0, 99)],
    }));
    return saved;
  };

  const submitFeedback: FitMatchContextValue['submitFeedback'] = (payload) => {
    const userId = store.currentUser?.id ?? 'guest-session';
    const entry: FitFeedbackEntry = {
      id: `fb-${Date.now()}`,
      userId,
      recommendationId: payload.recommendationId,
      brandName: payload.brandName,
      recommendedSize: payload.recommendedSize,
      actualFit: payload.actualFit,
      feedback: payload.feedback,
      createdAt: new Date().toISOString(),
    };
    setStore((prev) => ({
      ...prev,
      feedback: [entry, ...prev.feedback],
    }));
  };

  const upsertBrand: FitMatchContextValue['upsertBrand'] = (brandInput) => {
    setStore((prev) => {
      if (brandInput.id) {
        return {
          ...prev,
          brands: prev.brands.map((b) =>
            b.id === brandInput.id ? { ...b, ...brandInput, id: b.id } : b
          ),
        };
      }
      const newBrand: Brand = {
        ...brandInput,
        id: `brand-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      return { ...prev, brands: [...prev.brands, newBrand] };
    });
  };

  const toggleBrandActive = (brandId: string) => {
    setStore((prev) => ({
      ...prev,
      brands: prev.brands.map((b) => (b.id === brandId ? { ...b, active: !b.active } : b)),
    }));
  };

  const addCategory = (name: string) => {
    const clean = name.trim();
    if (!clean) return;
    const slug = clean.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    setStore((prev) => ({
      ...prev,
      categories: [
        ...prev.categories,
        { id: `cat-${Date.now()}`, categoryName: clean, slug, active: true },
      ],
    }));
  };

  const toggleCategoryActive = (categoryId: string) => {
    setStore((prev) => ({
      ...prev,
      categories: prev.categories.map((c) =>
        c.id === categoryId ? { ...c, active: !c.active } : c
      ),
    }));
  };

  const upsertSizeChart = (chart: SizeChart) => {
    setStore((prev) => {
      const existing = prev.sizeCharts.find((c) => c.id === chart.id);
      const now = new Date().toISOString();
      if (existing) {
        const versionSnapshot: SizeChartVersion = {
          id: `ver-${Date.now()}`,
          sizeChartId: existing.id,
          versionNumber: existing.versionNumber,
          snapshot: existing,
          changedBy: prev.currentUser?.email ?? 'admin',
          archivedAt: now,
        };
        const updatedChart: SizeChart = {
          ...chart,
          versionNumber: existing.versionNumber + 1,
          updatedAt: now,
        };
        return {
          ...prev,
          sizeCharts: prev.sizeCharts.map((c) => (c.id === chart.id ? updatedChart : c)),
          chartVersions: [versionSnapshot, ...prev.chartVersions],
        };
      }
      return {
        ...prev,
        sizeCharts: [...prev.sizeCharts, { ...chart, createdAt: now, updatedAt: now }],
      };
    });
  };

  const verifySizeChart = (chartId: string, verified: boolean) => {
    setStore((prev) => {
      const now = new Date().toISOString();
      const today = now.slice(0, 10);
      return {
        ...prev,
        sizeCharts: prev.sizeCharts.map((c) => {
          if (c.id !== chartId) return c;
          return {
            ...c,
            status: verified ? 'verified' : 'pending_verification',
            verificationDate: verified ? today : null,
            updatedAt: now,
          };
        }),
      };
    });
  };

  const addChartEntries = (chartId: string, entries: SizeChartEntry[]) => {
    setStore((prev) => {
      const existing = prev.sizeCharts.find((c) => c.id === chartId);
      if (!existing) return prev;
      const now = new Date().toISOString();
      const versionSnapshot: SizeChartVersion = {
        id: `ver-${Date.now()}`,
        sizeChartId: existing.id,
        versionNumber: existing.versionNumber,
        snapshot: existing,
        changedBy: prev.currentUser?.email ?? 'admin',
        archivedAt: now,
      };
      return {
        ...prev,
        chartVersions: [versionSnapshot, ...prev.chartVersions],
        sizeCharts: prev.sizeCharts.map((c) =>
          c.id === chartId
            ? {
                ...c,
                entries,
                versionNumber: c.versionNumber + 1,
                updatedAt: now,
              }
            : c
        ),
      };
    });
  };

  const loadDemoUserSession = (asAdmin = false) => {
    setStore((prev) => {
      const targetEmail = asAdmin ? 'admin@fitmatch.in' : 'demo@fitmatch.in';
      const userFound = prev.users.find((u) => u.email === targetEmail);
      if (!userFound) return prev;
      const { passwordHash: _ignored, ...safeUser } = userFound;
      const firstProfile = prev.profiles.find((p) => p.userId === safeUser.id);
      return {
        ...prev,
        currentUser: safeUser,
        activeProfileId: firstProfile?.id ?? null,
      };
    });
  };

  return (
    <FitMatchContext.Provider
      value={{
        route,
        setRoute,
        currentUser: store.currentUser,
        setCurrentUser,
        logout,
        profiles: userProfiles,
        activeProfile,
        setActiveProfileId,
        latestMeasurement,
        profileHistory,
        brands: store.brands,
        categories: store.categories,
        sizeCharts: store.sizeCharts,
        chartVersions: store.chartVersions,
        recommendations: userRecommendations,
        feedbackList: store.feedback,
        allowDemoPreview,
        setAllowDemoPreview,
        supabaseEnabled: isSupabaseConfigured,
        saveProfileAndMeasurement,
        deleteProfile,
        deleteMeasurementEntry,
        recordRecommendation,
        submitFeedback,
        upsertBrand,
        toggleBrandActive,
        addCategory,
        toggleCategoryActive,
        upsertSizeChart,
        verifySizeChart,
        addChartEntries,
        loadDemoUserSession,
      }}
    >
      {children}
    </FitMatchContext.Provider>
  );
};

export function useFitMatch(): FitMatchContextValue {
  const ctx = useContext(FitMatchContext);
  if (!ctx) throw new Error('useFitMatch must be used inside FitMatchProvider');
  return ctx;
}
