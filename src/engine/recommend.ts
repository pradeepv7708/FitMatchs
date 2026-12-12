import {
  BodyMeasurement,
  Brand,
  ClothingCategory,
  DimensionEvaluation,
  DimensionStatus,
  FitType,
  GenderCategory,
  RecommendationResult,
  SizeChart,
  SizeChartEntry,
} from '../types/fitmatch';
import {
  BODY_CHART_FIT_BIAS_CM,
  CategoryWeightConfig,
  DimensionKey,
  GARMENT_EASE_ALLOWANCE_CM,
  SHIRT_WEIGHT_CONFIG,
} from './weights';

export interface RecommendInput {
  brand: Brand;
  category: ClothingCategory;
  genderCategory: GenderCategory;
  fitPreference: FitType;
  measurement: BodyMeasurement | null;
  charts: SizeChart[];
  allowDemoData?: boolean;
  customWeights?: CategoryWeightConfig;
}

const DIMENSION_LABELS: Record<DimensionKey, string> = {
  chest: 'Chest',
  bust: 'Bust',
  shoulder: 'Shoulder',
  neck: 'Neck / Collar',
  sleeve: 'Sleeve length',
  shirtLength: 'Shirt length',
  waist: 'Waist',
};

function getUserDimensionCm(measurement: BodyMeasurement, dim: DimensionKey): number | null {
  switch (dim) {
    case 'chest':
      return measurement.chest;
    case 'bust':
      return measurement.bust;
    case 'shoulder':
      return measurement.shoulder;
    case 'neck':
      return measurement.neck;
    case 'sleeve':
      return measurement.sleeve;
    case 'shirtLength':
      return measurement.shirtLength;
    case 'waist':
      return measurement.waist;
    default:
      return null;
  }
}

function getEntryRange(
  entry: SizeChartEntry,
  dim: DimensionKey
): { min: number; max: number; isRange: boolean } | null {
  if (dim === 'chest' && entry.chestMin !== null) {
    return {
      min: entry.chestMin,
      max: entry.chestMax ?? entry.chestMin,
      isRange: entry.chestMax !== null && entry.chestMax !== entry.chestMin,
    };
  }
  if (dim === 'bust' && entry.bustMin !== null) {
    return {
      min: entry.bustMin,
      max: entry.bustMax ?? entry.bustMin,
      isRange: entry.bustMax !== null && entry.bustMax !== entry.bustMin,
    };
  }
  if (dim === 'waist' && entry.waistMin !== null) {
    return {
      min: entry.waistMin,
      max: entry.waistMax ?? entry.waistMin,
      isRange: entry.waistMax !== null && entry.waistMax !== entry.waistMin,
    };
  }
  if (dim === 'shoulder' && entry.shoulder !== null) {
    return { min: entry.shoulder, max: entry.shoulder, isRange: false };
  }
  if (dim === 'neck' && entry.neck !== null) {
    return { min: entry.neck, max: entry.neck, isRange: false };
  }
  if (dim === 'sleeve' && entry.sleeve !== null) {
    return { min: entry.sleeve, max: entry.sleeve, isRange: false };
  }
  if (dim === 'shirtLength' && entry.shirtLength !== null) {
    return { min: entry.shirtLength, max: entry.shirtLength, isRange: false };
  }
  return null;
}

/**
 * Evaluates a single dimension against a size chart entry.
 * Distinguishes 'body' vs 'garment' chart entries cleanly.
 */
function evaluateDimension(
  dim: DimensionKey,
  userBodyCm: number | null,
  entry: SizeChartEntry,
  fitPreference: FitType,
  chartFitType: FitType,
  weightUsed: number
): DimensionEvaluation {
  const label = DIMENSION_LABELS[dim];
  const range = getEntryRange(entry, dim);

  if (userBodyCm === null || range === null) {
    return {
      dimension: dim,
      label,
      userBodyCm,
      targetEffectiveCm: null,
      chartRangeLabel: range
        ? range.isRange
          ? `${range.min}–${range.max} cm`
          : `${range.min} cm`
        : null,
      deltaCm: null,
      weightUsed,
      score: null,
      status: 'not_measured',
      statusLabel: userBodyCm === null ? 'Not measured' : 'Not in brand chart',
    };
  }

  // Convert body measurement to comparable target depending on whether chart is body or garment
  let targetCm = userBodyCm;
  if (entry.measurementType === 'garment') {
    const ease = GARMENT_EASE_ALLOWANCE_CM[fitPreference][dim] ?? 0;
    targetCm = Number((userBodyCm + ease).toFixed(1));
  } else {
    // Body chart ("to-fit"): apply subtle fit preference bias only if chart fit differs from desired fit
    const isCircumference = dim === 'chest' || dim === 'bust' || dim === 'waist';
    if (isCircumference) {
      const bias =
        fitPreference === chartFitType
          ? 0
          : BODY_CHART_FIT_BIAS_CM[fitPreference] - BODY_CHART_FIT_BIAS_CM[chartFitType];
      targetCm = Number((userBodyCm + bias).toFixed(1));
    }
  }

  const midpoint = (range.min + range.max) / 2;
  const halfSpan = Math.max((range.max - range.min) / 2, 1.0);

  // Positive delta means user's target exceeds chart max (garment may feel tight);
  // Negative delta means user's target is below chart min (garment may feel loose).
  let deltaFromBand = 0;
  if (targetCm > range.max) {
    deltaFromBand = targetCm - range.max;
  } else if (targetCm < range.min) {
    deltaFromBand = targetCm - range.min;
  }

  const distanceFromCenter = Math.abs(targetCm - midpoint);

  // Compute dimension score (0 - 98, never claiming 100%)
  // Plus rawPenalty (unclamped) so out-of-range measurements still rank closest size accurately.
  let score: number;
  let rawPenalty: number;
  if (deltaFromBand === 0) {
    // Inside the band: 88 to 98 depending on distance from center
    const centerRatio = Math.min(distanceFromCenter / halfSpan, 1);
    score = Math.round(98 - centerRatio * 10);
    rawPenalty = centerRatio * 0.5;
  } else {
    // Outside band: penalize based on cm deviation
    const penaltyFactor = dim === 'chest' || dim === 'bust' || dim === 'waist' ? 7.5 : 10;
    rawPenalty = Math.abs(deltaFromBand) * penaltyFactor;
    score = Math.max(10, Math.round(85 - rawPenalty));
  }

  // Determine human-friendly dimension fit status
  let status: DimensionStatus = 'good_match';
  let statusLabel = 'Good match';

  if (dim === 'sleeve' || dim === 'shirtLength') {
    if (Math.abs(deltaFromBand) > 2.5) {
      status = 'check_length';
      statusLabel = deltaFromBand > 0 ? 'Check length (may run short)' : 'Check length (may run long)';
    }
  } else {
    if (deltaFromBand > 3.5) {
      status = 'too_tight';
      statusLabel = 'Likely too tight';
    } else if (deltaFromBand > 0.8) {
      status = 'slightly_snug';
      statusLabel = 'Slightly snug';
    } else if (deltaFromBand < -4.0) {
      status = 'too_loose';
      statusLabel = 'Likely too loose';
    } else if (deltaFromBand < -1.0) {
      status = 'slightly_loose';
      statusLabel = 'Slightly roomy';
    }
  }

  const chartRangeLabel = range.isRange ? `${range.min}–${range.max} cm` : `${range.min} cm`;

  return {
    dimension: dim,
    label,
    userBodyCm,
    targetEffectiveCm: targetCm,
    chartRangeLabel,
    deltaCm: Number((targetCm - midpoint).toFixed(1)),
    weightUsed,
    score,
    status,
    statusLabel,
    // Internal tie-break metric attached for exact sorting
    _rawPenalty: rawPenalty,
  } as DimensionEvaluation & { _rawPenalty: number };
}

function selectRelevantChart(
  charts: SizeChart[],
  brandId: string,
  categoryId: string,
  genderCategory: GenderCategory,
  fitPreference: FitType,
  allowDemoData: boolean
): { chart: SizeChart | null; isDemo: boolean } {
  const candidates = charts.filter(
    (c) =>
      c.brandId === brandId &&
      c.categoryId === categoryId &&
      c.genderCategory === genderCategory &&
      c.entries.length > 0
  );

  // Prefer verified charts first
  const verified = candidates.filter((c) => c.status === 'verified');
  if (verified.length > 0) {
    const exactFit = verified.find((c) => c.fitType === fitPreference);
    const regularFit = verified.find((c) => c.fitType === 'regular');
    return { chart: exactFit ?? regularFit ?? verified[0], isDemo: false };
  }

  // Only allow unverified/demo fallback when explicitly requested in demo preview mode
  if (allowDemoData) {
    const demoOrPending = candidates.filter((c) => c.status === 'pending_verification');
    if (demoOrPending.length > 0) {
      const exactFit = demoOrPending.find((c) => c.fitType === fitPreference);
      return { chart: exactFit ?? demoOrPending[0], isDemo: true };
    }
  }

  return { chart: null, isDemo: false };
}

export function recommendSize(input: RecommendInput): RecommendationResult {
  const {
    brand,
    category,
    genderCategory,
    fitPreference,
    measurement,
    charts,
    allowDemoData = false,
    customWeights,
  } = input;

  const baseId = `rec-${brand.id}-${genderCategory}-${Date.now()}`;
  const now = new Date().toISOString();

  // Check brand gender support
  if (!brand.supportedGenderCategories.includes(genderCategory)) {
    return {
      id: baseId,
      status: 'insufficient_data',
      brandId: brand.id,
      brandName: brand.brandName,
      categoryId: category.id,
      categoryName: category.categoryName,
      genderCategory,
      fitPreference,
      recommendedSize: null,
      alternativeSizes: [],
      compatibilityScore: null,
      dataCompleteness: 0,
      explanation: `${brand.brandName} does not currently offer ${genderCategory}'s ${category.categoryName.toLowerCase()} in FitMatch.`,
      warnings: [],
      dimensionEvaluations: [],
      sizeChartId: null,
      sourceUrl: null,
      sourceType: null,
      verificationDate: null,
      chartStatus: 'missing',
      isDemoData: false,
      createdAt: now,
    };
  }

  const { chart, isDemo } = selectRelevantChart(
    charts,
    brand.id,
    category.id,
    genderCategory,
    fitPreference,
    allowDemoData
  );

  if (!chart) {
    return {
      id: baseId,
      status: 'insufficient_data',
      brandId: brand.id,
      brandName: brand.brandName,
      categoryId: category.id,
      categoryName: category.categoryName,
      genderCategory,
      fitPreference,
      recommendedSize: null,
      alternativeSizes: [],
      compatibilityScore: null,
      dataCompleteness: 0,
      explanation: `Not enough data to recommend a size — ${brand.brandName} (${genderCategory}'s ${category.categoryName.toLowerCase()}) does not yet have a verified size chart in the database.`,
      warnings: [
        'FitMatch never guesses sizes without verified brand chart specifications.',
      ],
      dimensionEvaluations: [],
      sizeChartId: null,
      sourceUrl: null,
      sourceType: null,
      verificationDate: null,
      chartStatus: 'missing',
      isDemoData: false,
      createdAt: now,
    };
  }

  const weightConfig = customWeights ?? SHIRT_WEIGHT_CONFIG[genderCategory];
  const primaryDim = genderCategory === 'men' ? 'chest' : 'bust';

  if (!measurement || getUserDimensionCm(measurement, primaryDim) === null) {
    return {
      id: baseId,
      status: 'insufficient_data',
      brandId: brand.id,
      brandName: brand.brandName,
      categoryId: category.id,
      categoryName: category.categoryName,
      genderCategory,
      fitPreference,
      recommendedSize: null,
      alternativeSizes: [],
      compatibilityScore: null,
      dataCompleteness: 0,
      explanation: `Not enough data to recommend a size — please enter at least your ${DIMENSION_LABELS[primaryDim].toLowerCase()} circumference to calculate your ${brand.brandName} size.`,
      warnings: [`Missing required ${DIMENSION_LABELS[primaryDim].toLowerCase()} measurement.`],
      dimensionEvaluations: [],
      sizeChartId: chart.id,
      sourceUrl: chart.sourceUrl,
      sourceType: chart.sourceType,
      verificationDate: chart.verificationDate,
      chartStatus: chart.status,
      isDemoData: isDemo,
      createdAt: now,
    };
  }

  // Score every entry in the chart using active weighted dimensions
  const configuredDims = Object.entries(weightConfig.weights) as Array<[DimensionKey, number]>;
  const scoredEntries = chart.entries.map((entry) => {
    const evaluations = configuredDims.map(([dim, weight]) =>
      evaluateDimension(
        dim,
        getUserDimensionCm(measurement, dim),
        entry,
        fitPreference,
        chart.fitType,
        weight
      )
    );

    const activeEvals = evaluations.filter((ev) => ev.score !== null);
    const totalActiveWeight = activeEvals.reduce((sum, ev) => sum + ev.weightUsed, 0);

    const weightedScore =
      totalActiveWeight > 0
        ? activeEvals.reduce((sum, ev) => sum + (ev.score ?? 0) * ev.weightUsed, 0) / totalActiveWeight
        : 0;

    const totalPenalty =
      totalActiveWeight > 0
        ? activeEvals.reduce(
            (sum, ev) =>
              sum + (((ev as DimensionEvaluation & { _rawPenalty?: number })._rawPenalty ?? 0) * ev.weightUsed),
            0
          ) / totalActiveWeight
        : 9999;

    return {
      entry,
      evaluations,
      weightedScore: Math.min(98, Math.round(weightedScore)),
      totalPenalty,
      activeDimensionsCount: activeEvals.length,
    };
  });

  // Sort by smallest exact penalty first, then highest weightedScore
  const ranked = [...scoredEntries].sort((a, b) => {
    if (Math.abs(a.totalPenalty - b.totalPenalty) > 0.01) {
      return a.totalPenalty - b.totalPenalty;
    }
    return b.weightedScore - a.weightedScore;
  });
  const best = ranked[0];

  if (!best || best.activeDimensionsCount === 0) {
    return {
      id: baseId,
      status: 'insufficient_data',
      brandId: brand.id,
      brandName: brand.brandName,
      categoryId: category.id,
      categoryName: category.categoryName,
      genderCategory,
      fitPreference,
      recommendedSize: null,
      alternativeSizes: [],
      compatibilityScore: null,
      dataCompleteness: 0,
      explanation: 'Not enough data to recommend a size — available measurements could not be matched to chart dimensions.',
      warnings: [],
      dimensionEvaluations: [],
      sizeChartId: chart.id,
      sourceUrl: chart.sourceUrl,
      sourceType: chart.sourceType,
      verificationDate: chart.verificationDate,
      chartStatus: chart.status,
      isDemoData: isDemo,
      createdAt: now,
    };
  }

  // Alternative sizes within 10 points of top score
  const alternativeSizes = ranked
    .slice(1)
    .filter((item) => best.weightedScore - item.weightedScore <= 12)
    .slice(0, 2)
    .map((item) => item.entry.sizeLabel);

  // Compute data completeness based on how many configured dimensions were measured AND present in chart
  const totalConfiguredDims = configuredDims.length;
  const userMeasuredDims = configuredDims.filter(
    ([dim]) => getUserDimensionCm(measurement, dim) !== null
  ).length;
  const dataCompleteness = Math.round((userMeasuredDims / totalConfiguredDims) * 100);

  // Detect conflicts & build warnings
  const warnings: string[] = [];
  for (const ev of best.evaluations) {
    if (ev.status === 'too_tight') {
      warnings.push(
        `${ev.label} (${ev.userBodyCm} cm) exceeds size ${best.entry.sizeLabel}'s ${ev.chartRangeLabel} spec — it may feel tight. Consider trying ${alternativeSizes[0] ?? 'one size up'}.`
      );
    } else if (ev.status === 'too_loose') {
      warnings.push(
        `${ev.label} (${ev.userBodyCm} cm) is below size ${best.entry.sizeLabel}'s ${ev.chartRangeLabel} spec — it may feel roomy.`
      );
    } else if (ev.status === 'check_length') {
      warnings.push(
        `${ev.label}: ${ev.statusLabel.replace('Check length ', '')} relative to your ${ev.userBodyCm} cm measurement.`
      );
    }
  }

  if (dataCompleteness < 60) {
    warnings.push(
      `Only ${userMeasuredDims} of ${totalConfiguredDims} recommended shirt measurements are filled in. Adding shoulder, neck, or sleeve measurements improves accuracy.`
    );
  }

  if (best.weightedScore < 65) {
    warnings.push(
      `Your measurements fall near the boundary or outside ${brand.brandName}'s standard ${best.entry.sizeLabel} range. Review the dimensional breakdown before purchasing.`
    );
  }

  // Generate clear explanation string
  const goodDims = best.evaluations
    .filter((ev) => ev.status === 'good_match')
    .map((ev) => ev.label.toLowerCase());

  const chartNature =
    best.entry.measurementType === 'garment'
      ? `garment specs (with ${fitPreference}-fit ease applied)`
      : `verified ${chart.fitType}-fit body chart`;

  let explanation = '';
  if (goodDims.length >= 2) {
    explanation = `Size ${best.entry.sizeLabel} is recommended because your ${goodDims.slice(0, 2).join(' and ')} measurements provide the closest match to ${brand.brandName}'s ${chartNature}.`;
  } else if (goodDims.length === 1) {
    explanation = `Size ${best.entry.sizeLabel} is recommended based primarily on your ${goodDims[0]} alignment with ${brand.brandName}'s ${chartNature}.`;
  } else {
    explanation = `Size ${best.entry.sizeLabel} is the closest available match in ${brand.brandName}'s ${chartNature}, though some dimensions show fit trade-offs.`;
  }

  return {
    id: baseId,
    status: 'recommended',
    brandId: brand.id,
    brandName: brand.brandName,
    categoryId: category.id,
    categoryName: category.categoryName,
    genderCategory,
    fitPreference,
    recommendedSize: best.entry.sizeLabel,
    alternativeSizes,
    compatibilityScore: best.weightedScore,
    dataCompleteness,
    explanation,
    warnings,
    dimensionEvaluations: best.evaluations,
    sizeChartId: chart.id,
    sourceUrl: chart.sourceUrl,
    sourceType: chart.sourceType,
    verificationDate: chart.verificationDate,
    chartStatus: chart.status,
    isDemoData: isDemo,
    createdAt: now,
  };
}
