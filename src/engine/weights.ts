import { FitType, GenderCategory } from '../types/fitmatch';

export type DimensionKey = 'chest' | 'bust' | 'shoulder' | 'neck' | 'sleeve' | 'shirtLength' | 'waist';

export interface CategoryWeightConfig {
  weights: Partial<Record<DimensionKey, number>>;
  minimumRequiredDimensions: DimensionKey[];
}

/**
 * Configurable category & gender weights for shirt size matching.
 * Higher weight means greater impact on overall size selection.
 */
export const SHIRT_WEIGHT_CONFIG: Record<GenderCategory, CategoryWeightConfig> = {
  men: {
    weights: {
      chest: 0.36,
      shoulder: 0.24,
      neck: 0.16,
      sleeve: 0.12,
      shirtLength: 0.06,
      waist: 0.06,
    },
    minimumRequiredDimensions: ['chest'],
  },
  women: {
    weights: {
      bust: 0.40,
      waist: 0.22,
      shoulder: 0.18,
      sleeve: 0.10,
      shirtLength: 0.10,
    },
    minimumRequiredDimensions: ['bust'],
  },
};

/**
 * Garment ease allowance (in cm) added to raw BODY measurements when comparing against
 * GARMENT-level size charts (actual flat/circumference shirt dimensions).
 * Never treats body circumference as identical to garment circumference.
 */
export const GARMENT_EASE_ALLOWANCE_CM: Record<FitType, Record<DimensionKey, number>> = {
  slim: {
    chest: 7.5,
    bust: 6.5,
    shoulder: 1.5,
    neck: 1.0,
    sleeve: 0.5,
    shirtLength: 0,
    waist: 6.0,
  },
  regular: {
    chest: 11.5,
    bust: 10.0,
    shoulder: 2.2,
    neck: 1.5,
    sleeve: 1.0,
    shirtLength: 0,
    waist: 9.0,
  },
  relaxed: {
    chest: 15.5,
    bust: 14.0,
    shoulder: 3.5,
    neck: 2.0,
    sleeve: 1.5,
    shirtLength: 1.5,
    waist: 13.0,
  },
  oversized: {
    chest: 20.0,
    bust: 18.0,
    shoulder: 5.5,
    neck: 2.5,
    sleeve: 2.0,
    shirtLength: 3.0,
    waist: 17.0,
  },
};

/**
 * Subtle fit-preference shift (in cm) when comparing user BODY measurements against
 * a brand's BODY ("to-fit") size chart. Positive shifts target a slightly roomier size;
 * negative shifts bias toward a closer/tailored fit when between sizes.
 */
export const BODY_CHART_FIT_BIAS_CM: Record<FitType, number> = {
  slim: -1.5,
  regular: 0,
  relaxed: 2.5,
  oversized: 5.0,
};
