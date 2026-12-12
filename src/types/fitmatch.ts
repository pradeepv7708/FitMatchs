export type GenderCategory = 'men' | 'women';
export type FitType = 'slim' | 'regular' | 'relaxed' | 'oversized';
export type MeasurementUnit = 'cm' | 'in';
export type ChartMeasurementType = 'body' | 'garment';
export type ChartStatus = 'verified' | 'pending_verification' | 'archived' | 'rejected';
export type SourceType =
  | 'official_brand_site'
  | 'retailer_listing'
  | 'brand_catalog_pdf'
  | 'manual_audit'
  | 'demo_sample';

export type ActualFitFeedback =
  | 'too_tight'
  | 'slightly_tight'
  | 'perfect_fit'
  | 'slightly_loose'
  | 'too_loose';

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
  privacyConsentAt: string | null;
  createdAt: string;
}

export interface MeasurementProfile {
  id: string;
  userId: string;
  profileName: string;
  genderCategory: GenderCategory;
  height: number | null; // always stored in cm
  preferredFit: FitType;
  unit: MeasurementUnit; // display preference
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface BodyMeasurement {
  id: string;
  profileId: string;
  chest: number | null; // cm (men primary)
  bust: number | null; // cm (women primary)
  shoulder: number | null; // cm
  neck: number | null; // cm
  sleeve: number | null; // cm
  shirtLength: number | null; // cm
  waist: number | null; // cm
  hip: number | null; // cm
  recordedAt: string;
}

export interface Brand {
  id: string;
  brandName: string;
  supportedGenderCategories: GenderCategory[];
  websiteUrl: string;
  originCountry: string;
  sizingStandard: string;
  active: boolean;
  createdAt: string;
}

export interface ClothingCategory {
  id: string;
  categoryName: string;
  slug: string;
  active: boolean;
}

export interface SizeChartEntry {
  id: string;
  sizeChartId: string;
  sizeLabel: string;
  chestMin: number | null;
  chestMax: number | null;
  bustMin: number | null;
  bustMax: number | null;
  shoulder: number | null;
  neck: number | null;
  sleeve: number | null;
  shirtLength: number | null;
  waistMin: number | null;
  waistMax: number | null;
  hipMin?: number | null;
  hipMax?: number | null;
  measurementType: ChartMeasurementType;
  sortOrder: number;
}

export interface SizeChart {
  id: string;
  brandId: string;
  categoryId: string;
  genderCategory: GenderCategory;
  fitType: FitType;
  sourceUrl: string;
  sourceType: SourceType;
  verificationDate: string | null;
  status: ChartStatus;
  versionNumber: number;
  notes: string;
  entries: SizeChartEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface SizeChartVersion {
  id: string;
  sizeChartId: string;
  versionNumber: number;
  snapshot: SizeChart;
  changedBy: string;
  archivedAt: string;
}

export type DimensionStatus = 'good_match' | 'slightly_snug' | 'slightly_loose' | 'too_tight' | 'too_loose' | 'check_length' | 'not_measured';

export interface DimensionEvaluation {
  dimension: 'chest' | 'bust' | 'shoulder' | 'neck' | 'sleeve' | 'shirtLength' | 'waist';
  label: string;
  userBodyCm: number | null;
  targetEffectiveCm: number | null;
  chartRangeLabel: string | null;
  deltaCm: number | null;
  weightUsed: number;
  score: number | null; // 0-100
  status: DimensionStatus;
  statusLabel: string;
}

export interface RecommendationResult {
  id: string;
  status: 'recommended' | 'insufficient_data';
  brandId: string;
  brandName: string;
  categoryId: string;
  categoryName: string;
  genderCategory: GenderCategory;
  fitPreference: FitType;
  recommendedSize: string | null;
  alternativeSizes: string[];
  compatibilityScore: number | null; // max 98, never claims 100%
  dataCompleteness: number; // 0-100%
  explanation: string;
  warnings: string[];
  dimensionEvaluations: DimensionEvaluation[];
  sizeChartId: string | null;
  sourceUrl: string | null;
  sourceType: SourceType | null;
  verificationDate: string | null;
  chartStatus: ChartStatus | 'missing';
  isDemoData: boolean;
  createdAt: string;
}

export interface SavedRecommendation {
  id: string;
  profileId: string;
  brandId: string;
  brandName: string;
  categoryId: string;
  categoryName: string;
  recommendedSize: string;
  compatibilityScore: number | null;
  explanation: string;
  fitPreference: FitType;
  createdAt: string;
}

export interface FitFeedbackEntry {
  id: string;
  userId: string;
  recommendationId: string;
  brandName: string;
  recommendedSize: string;
  actualFit: ActualFitFeedback;
  feedback: string;
  createdAt: string;
}

export type PageRoute =
  | 'landing'
  | 'auth'
  | 'measurements'
  | 'dashboard'
  | 'compare'
  | 'admin'
  | 'extension'
  | 'privacy'
  | 'terms'
  | 'contact';
