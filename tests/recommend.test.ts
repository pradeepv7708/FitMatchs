import { describe, expect, it } from 'vitest';
import { recommendSize } from '../src/engine/recommend';
import { INITIAL_BRANDS, INITIAL_CATEGORIES, INITIAL_SIZE_CHARTS } from '../src/data/brandsSeed';
import { BodyMeasurement } from '../src/types/fitmatch';
import { fromCm, toCm, validateMeasurementField } from '../src/lib/units';
import { parseCsvSizeChart, isAuthorizedAdmin } from '../src/services/dataService';

const shirtsCategory = INITIAL_CATEGORIES[0];

const sampleMenMeasurement: BodyMeasurement = {
  id: 'm1',
  profileId: 'p1',
  chest: 99,
  bust: null,
  shoulder: 44.5,
  neck: 39.5,
  sleeve: 63,
  shirtLength: 73,
  waist: 84,
  hip: null,
  recordedAt: '2026-12-12T00:00:00Z',
};

const sampleWomenMeasurement: BodyMeasurement = {
  id: 'w1',
  profileId: 'p2',
  chest: null,
  bust: 89,
  shoulder: 38,
  neck: null,
  sleeve: 58,
  shirtLength: 64,
  waist: 72,
  hip: 96,
  recordedAt: '2026-12-12T00:00:00Z',
};

describe('Unit conversions & validation', () => {
  it('normalizes inches to centimetres accurately', () => {
    expect(toCm(40, 'in')).toBe(101.6);
    expect(fromCm(101.6, 'in')).toBe(40);
  });

  it('rejects out-of-bounds chest measurements', () => {
    expect(validateMeasurementField('chest', '30', 'cm')).toContain('between');
    expect(validateMeasurementField('chest', '99', 'cm')).toBeNull();
  });
});

describe('FitMatch Size Recommendation Engine', () => {
  it('recommends verified H&M men size M for 99 cm chest', () => {
    const hm = INITIAL_BRANDS.find((b) => b.id === 'brand-hm')!;
    const res = recommendSize({
      brand: hm,
      category: shirtsCategory,
      genderCategory: 'men',
      fitPreference: 'regular',
      measurement: sampleMenMeasurement,
      charts: INITIAL_SIZE_CHARTS,
    });

    expect(res.status).toBe('recommended');
    expect(res.recommendedSize).toBe('M');
    expect(res.compatibilityScore).toBeLessThanOrEqual(98);
    expect(res.isDemoData).toBe(false);
    expect(res.verificationDate).toBe('2026-12-12');
  });

  it('recommends Zudio men size M for 99 cm chest using converted inches chart', () => {
    const zudio = INITIAL_BRANDS.find((b) => b.id === 'brand-zudio')!;
    const res = recommendSize({
      brand: zudio,
      category: shirtsCategory,
      genderCategory: 'men',
      fitPreference: 'regular',
      measurement: sampleMenMeasurement,
      charts: INITIAL_SIZE_CHARTS,
    });

    expect(res.status).toBe('recommended');
    expect(res.recommendedSize).toBe('M');
  });

  it('applies garment ease for Raymond, Peter England, and Van Heusen garment charts', () => {
    const raymond = INITIAL_BRANDS.find((b) => b.id === 'brand-raymond')!;
    const res = recommendSize({
      brand: raymond,
      category: shirtsCategory,
      genderCategory: 'men',
      fitPreference: 'regular',
      measurement: sampleMenMeasurement, // 99 cm body chest + 11.5 cm ease = 110.5 cm garment
      charts: INITIAL_SIZE_CHARTS,
    });

    expect(res.status).toBe('recommended');
    expect(res.recommendedSize).toBe('40 (M)');
    const chestEval = res.dimensionEvaluations.find((d) => d.dimension === 'chest');
    expect(chestEval?.targetEffectiveCm).toBe(110.5);
  });

  it('recommends across women brands including ONLY and Vero Moda', () => {
    const only = INITIAL_BRANDS.find((b) => b.id === 'brand-only')!;
    const vero = INITIAL_BRANDS.find((b) => b.id === 'brand-vero-moda')!;

    const resOnly = recommendSize({
      brand: only,
      category: shirtsCategory,
      genderCategory: 'women',
      fitPreference: 'regular',
      measurement: sampleWomenMeasurement,
      charts: INITIAL_SIZE_CHARTS,
    });
    const resVero = recommendSize({
      brand: vero,
      category: shirtsCategory,
      genderCategory: 'women',
      fitPreference: 'regular',
      measurement: sampleWomenMeasurement,
      charts: INITIAL_SIZE_CHARTS,
    });

    expect(resOnly.status).toBe('recommended');
    expect(resOnly.recommendedSize).toBe('M');
    expect(resVero.status).toBe('recommended');
    expect(resVero.recommendedSize).toBe('S');
  });

  it('returns "Not enough data to recommend a size" for unverified Zudio women chart by default', () => {
    const zudio = INITIAL_BRANDS.find((b) => b.id === 'brand-zudio')!;
    const res = recommendSize({
      brand: zudio,
      category: shirtsCategory,
      genderCategory: 'women',
      fitPreference: 'regular',
      measurement: sampleWomenMeasurement,
      charts: INITIAL_SIZE_CHARTS,
      allowDemoData: false,
    });

    expect(res.status).toBe('insufficient_data');
    expect(res.recommendedSize).toBeNull();
    expect(res.explanation).toContain('Not enough data to recommend a size');
  });

  it('returns insufficient_data when primary chest/bust measurement is missing', () => {
    const hm = INITIAL_BRANDS.find((b) => b.id === 'brand-hm')!;
    const incomplete: BodyMeasurement = {
      ...sampleMenMeasurement,
      chest: null,
    };
    const res = recommendSize({
      brand: hm,
      category: shirtsCategory,
      genderCategory: 'men',
      fitPreference: 'regular',
      measurement: incomplete,
      charts: INITIAL_SIZE_CHARTS,
    });

    expect(res.status).toBe('insufficient_data');
    expect(res.explanation).toContain('Not enough data to recommend a size');
  });

  it('flags dimensional conflicts when shoulder/neck conflict with chest', () => {
    const raymond = INITIAL_BRANDS.find((b) => b.id === 'brand-raymond')!;
    const conflicted: BodyMeasurement = {
      ...sampleMenMeasurement,
      chest: 95,
      neck: 45,
    };
    const res = recommendSize({
      brand: raymond,
      category: shirtsCategory,
      genderCategory: 'men',
      fitPreference: 'regular',
      measurement: conflicted,
      charts: INITIAL_SIZE_CHARTS,
    });

    expect(res.status).toBe('recommended');
    expect(res.warnings.length).toBeGreaterThan(0);
  });

  it('ranks largest size (XXL) instead of XS/S when chest exceeds chart max (e.g. 54 in)', () => {
    const westside = INITIAL_BRANDS.find((b) => b.id === 'brand-westside')!;
    const zara = INITIAL_BRANDS.find((b) => b.id === 'brand-zara')!;
    const largeChest: BodyMeasurement = {
      ...sampleMenMeasurement,
      chest: 137.2, // 54 inches
      shoulder: null,
      neck: null,
      sleeve: null,
      shirtLength: null,
      waist: null,
    };

    const resWestside = recommendSize({
      brand: westside,
      category: shirtsCategory,
      genderCategory: 'men',
      fitPreference: 'slim',
      measurement: largeChest,
      charts: INITIAL_SIZE_CHARTS,
    });
    const resZara = recommendSize({
      brand: zara,
      category: shirtsCategory,
      genderCategory: 'men',
      fitPreference: 'slim',
      measurement: largeChest,
      charts: INITIAL_SIZE_CHARTS,
    });

    expect(resWestside.recommendedSize).toBe('XXL');
    expect(resZara.recommendedSize).toBe('XXL');
  });

  it('parses CSV waist_min/waist_max in inches and normalizes to cm', () => {
    const csv = 'size_label,chest_min,chest_max,waist_min,waist_max\nXL,42,44,36,38';
    const { entries, errors } = parseCsvSizeChart(csv, 'chart-test', 'body', 'in');
    expect(errors).toHaveLength(0);
    expect(entries[0].waistMin).toBe(91.4);
    expect(entries[0].waistMax).toBe(96.5);
  });

  it('authorizes only pradeepspidy7708@gmail.com admin account for admin access', () => {
    expect(
      isAuthorizedAdmin({
        id: '1',
        name: 'Pradeep V',
        email: 'pradeepspidy7708@gmail.com',
        role: 'admin',
        privacyConsentAt: null,
        createdAt: '2026-12-12T00:00:00Z',
      })
    ).toBe(true);

    expect(
      isAuthorizedAdmin({
        id: '2',
        name: 'Other User',
        email: 'other@example.com',
        role: 'admin',
        privacyConsentAt: null,
        createdAt: '2026-12-12T00:00:00Z',
      })
    ).toBe(false);

    expect(isAuthorizedAdmin(null)).toBe(false);
  });
});
