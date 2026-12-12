import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, ExternalLink, Ruler, Search, ArrowRight } from 'lucide-react';
import { useFitMatch } from '../context/FitMatchContext';
import { BodyMeasurement, FitType, GenderCategory } from '../types/fitmatch';
import { recommendSize } from '../engine/recommend';
import { formatMeasurement } from '../lib/units';
import { RecommendationCard } from '../components/RecommendationCard';

type BrandGenderFilter = 'all' | GenderCategory;

export const BrandComparisonPage: React.FC = () => {
  const {
    activeProfile,
    latestMeasurement,
    brands,
    categories,
    sizeCharts,
    recordRecommendation,
    submitFeedback,
    setRoute,
  } = useFitMatch();

  const [genderFilter, setGenderFilter] = useState<BrandGenderFilter>(
    activeProfile?.genderCategory ?? 'men'
  );
  const [fitFilter, setFitFilter] = useState<FitType>(
    activeProfile?.preferredFit ?? 'regular'
  );
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (activeProfile) {
      setGenderFilter(activeProfile.genderCategory);
      setFitFilter(activeProfile.preferredFit);
    }
  }, [activeProfile?.id, activeProfile?.genderCategory, activeProfile?.preferredFit]);

  const menCount = useMemo(
    () => brands.filter((b) => b.active && b.supportedGenderCategories.includes('men')).length,
    [brands]
  );
  const womenCount = useMemo(
    () => brands.filter((b) => b.active && b.supportedGenderCategories.includes('women')).length,
    [brands]
  );
  const allActiveCount = useMemo(() => brands.filter((b) => b.active).length, [brands]);

  const eligibleBrands = useMemo(
    () =>
      brands.filter(
        (b) =>
          b.active &&
          (genderFilter === 'all' || b.supportedGenderCategories.includes(genderFilter)) &&
          b.brandName.toLowerCase().includes(searchQuery.trim().toLowerCase())
      ),
    [brands, genderFilter, searchQuery]
  );

  const [selectedBrandId, setSelectedBrandId] = useState<string>(
    eligibleBrands[0]?.id ?? 'brand-hm'
  );

  const activeCategory = categories[0];
  const profileGender: GenderCategory = activeProfile?.genderCategory ?? 'men';

  const getChartGenderForBrand = (supported: GenderCategory[]): GenderCategory => {
    if (genderFilter !== 'all') return genderFilter;
    if (supported.includes(profileGender)) return profileGender;
    return supported[0] ?? 'men';
  };

  const fallbackMeasurementFor = (g: GenderCategory): BodyMeasurement => ({
    id: 'chart-viewer-baseline',
    profileId: 'chart-viewer-baseline',
    chest: 99,
    bust: 89,
    shoulder: g === 'men' ? 44.5 : 38,
    neck: g === 'men' ? 39.5 : null,
    sleeve: g === 'men' ? 63 : 58,
    shirtLength: g === 'men' ? 73 : 64,
    waist: g === 'men' ? 84 : 72,
    hip: g === 'women' ? 96 : null,
    recordedAt: new Date().toISOString(),
  });

  const unit = activeProfile?.unit ?? 'cm';

  const brandSummaries = useMemo(() => {
    if (!activeCategory) return [];
    return eligibleBrands.map((brand) => {
      const targetGender = getChartGenderForBrand(brand.supportedGenderCategories);
      const useSaved = Boolean(
        activeProfile && latestMeasurement && activeProfile.genderCategory === targetGender
      );
      const measurementToUse = useSaved
        ? latestMeasurement
        : fallbackMeasurementFor(targetGender);

      const rec = recommendSize({
        brand,
        category: activeCategory,
        genderCategory: targetGender,
        fitPreference: fitFilter,
        measurement: measurementToUse,
        charts: sizeCharts,
      });
      const chart = sizeCharts.find(
        (c) =>
          c.brandId === brand.id &&
          c.genderCategory === targetGender &&
          c.status === 'verified'
      );
      return { brand, rec, chart, targetGender, usedSavedProfile: useSaved };
    });
  }, [
    eligibleBrands,
    activeCategory,
    genderFilter,
    fitFilter,
    activeProfile,
    latestMeasurement,
    sizeCharts,
  ]);

  const activeSelection =
    brandSummaries.find((s) => s.brand.id === selectedBrandId) ?? brandSummaries[0] ?? null;

  const activeSelectionGender = activeSelection?.targetGender ?? profileGender;
  const hasSavedProfile = Boolean(
    activeProfile && latestMeasurement && activeProfile.genderCategory === activeSelectionGender
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#E6DFD5] pb-5 sm:flex-row sm:items-end">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-[#9A6B42]">
            Official Brand Size Charts
          </span>
          <h1 className="mt-1 font-editorial text-4xl font-semibold text-[#1C1B19]">
            Brand Charts &amp; Your Size
          </h1>
          <p className="mt-1 text-sm text-[#6E6A63]">
            Recommendations are calculated automatically from your saved measurements in{' '}
            <button
              type="button"
              onClick={() => setRoute('measurements')}
              className="font-semibold text-[#1C1B19] underline decoration-[#D6CFC5] underline-offset-4 hover:decoration-[#1C1B19]"
            >
              My Profile
            </button>
            .
          </p>
        </div>

        {/* Clean Filter Strip with Explicit Brand Counts */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex rounded-full bg-[#F3EFEA] p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setGenderFilter('men')}
              className={`rounded-full px-3.5 py-1.5 transition ${
                genderFilter === 'men' ? 'bg-[#1C1B19] text-[#FAF8F5]' : 'text-[#6E6A63]'
              }`}
            >
              Men ({menCount})
            </button>
            <button
              type="button"
              onClick={() => setGenderFilter('women')}
              className={`rounded-full px-3.5 py-1.5 transition ${
                genderFilter === 'women' ? 'bg-[#1C1B19] text-[#FAF8F5]' : 'text-[#6E6A63]'
              }`}
            >
              Women ({womenCount})
            </button>
            <button
              type="button"
              onClick={() => setGenderFilter('all')}
              className={`rounded-full px-3.5 py-1.5 transition ${
                genderFilter === 'all' ? 'bg-[#1C1B19] text-[#FAF8F5]' : 'text-[#6E6A63]'
              }`}
            >
              All ({allActiveCount})
            </button>
          </div>

          <select
            value={fitFilter}
            onChange={(e) => setFitFilter(e.target.value as FitType)}
            className="rounded-full border border-[#D6CFC5] bg-white px-4 py-2 text-xs font-semibold capitalize text-[#1C1B19] focus:outline-none"
          >
            <option value="slim">Slim Fit</option>
            <option value="regular">Regular Fit</option>
            <option value="relaxed">Relaxed Fit</option>
          </select>
        </div>
      </div>

      {/* Active Profile Measurements Summary Bar */}
      {activeProfile && latestMeasurement ? (
        <div className="mt-6 flex flex-col justify-between gap-4 rounded-3xl border border-[#E6DFD5] bg-white p-5 shadow-xs sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#9A6B42]">
              <Ruler className="h-3.5 w-3.5" />
              <span>Using Saved Profile: {activeProfile.profileName}</span>
            </div>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#3A3733]">
              {activeProfile.genderCategory === 'men' ? (
                <span>
                  Chest: <strong>{formatMeasurement(latestMeasurement.chest, unit)}</strong>
                </span>
              ) : (
                <span>
                  Bust: <strong>{formatMeasurement(latestMeasurement.bust, unit)}</strong>
                </span>
              )}
              {latestMeasurement.shoulder !== null && (
                <span>
                  Shoulder: <strong>{formatMeasurement(latestMeasurement.shoulder, unit)}</strong>
                </span>
              )}
              {latestMeasurement.neck !== null && (
                <span>
                  Collar: <strong>{formatMeasurement(latestMeasurement.neck, unit)}</strong>
                </span>
              )}
              {latestMeasurement.waist !== null && (
                <span>
                  Waist: <strong>{formatMeasurement(latestMeasurement.waist, unit)}</strong>
                </span>
              )}
              {latestMeasurement.sleeve !== null && (
                <span>
                  Sleeve: <strong>{formatMeasurement(latestMeasurement.sleeve, unit)}</strong>
                </span>
              )}
              {latestMeasurement.shirtLength !== null && (
                <span>
                  Length:{' '}
                  <strong>{formatMeasurement(latestMeasurement.shirtLength, unit)}</strong>
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setRoute('measurements')}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#D6CFC5] bg-[#FAF8F5] px-4 py-2 text-xs font-semibold text-[#1C1B19] transition hover:border-[#1C1B19]"
          >
            <span>Edit in My Profile</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : (
        <div className="mt-6 flex flex-col justify-between gap-3 rounded-3xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-950 sm:flex-row sm:items-center">
          <div>
            <strong>No saved profile yet:</strong> Showing sample baseline measurements. Add your
            measurements in <strong>My Profile</strong> for personalized results.
          </div>
          <button
            type="button"
            onClick={() => setRoute('measurements')}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#1C1B19] px-4 py-2 font-semibold text-[#FAF8F5]"
          >
            <Ruler className="h-3.5 w-3.5" />
            <span>Go to My Profile</span>
          </button>
        </div>
      )}

      {/* ALL BRANDS COMPACT GRID (EVERY MATCHING BRAND VISIBLE AT ONCE) */}
      <div className="mt-7">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="text-xs font-semibold uppercase tracking-widest text-[#6E6A63]">
            Showing {brandSummaries.length}{' '}
            {genderFilter === 'all' ? 'Total' : genderFilter === 'men' ? "Men's" : "Women's"}{' '}
            Brands — Click Any Brand to Inspect Chart
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-[#6E6A63]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search brands..."
              className="w-full rounded-full border border-[#D6CFC5] bg-white py-1.5 pl-10 pr-4 text-sm focus:border-[#1C1B19] focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-5">
          {brandSummaries.map(({ brand, rec, targetGender }) => {
            const active = activeSelection?.brand.id === brand.id;
            return (
              <button
                key={brand.id}
                type="button"
                onClick={() => setSelectedBrandId(brand.id)}
                className={`flex flex-col justify-between rounded-2xl border p-3.5 text-left transition ${
                  active
                    ? 'border-[#1C1B19] bg-[#1C1B19] text-[#FAF8F5] shadow-md'
                    : 'border-[#E6DFD5] bg-white text-[#1C1B19] hover:border-[#1C1B19]'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="truncate text-sm font-semibold">{brand.brandName}</span>
                  <span
                    className={`text-[10px] uppercase ${
                      active ? 'text-[#D6CFC5]' : 'text-[#6E6A63]'
                    }`}
                  >
                    {targetGender}
                  </span>
                </div>
                <div className="mt-2 flex items-baseline justify-between">
                  {rec.status === 'recommended' ? (
                    <span className="font-editorial text-2xl font-bold">
                      {rec.recommendedSize}
                    </span>
                  ) : (
                    <span
                      className={`text-xs ${active ? 'text-[#D6CFC5]' : 'text-[#6E6A63]'}`}
                    >
                      Pending
                    </span>
                  )}
                  {rec.compatibilityScore && (
                    <span
                      className={`text-[11px] font-medium ${
                        active ? 'text-emerald-300' : 'text-emerald-700'
                      }`}
                    >
                      {rec.compatibilityScore}%
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* SELECTED BRAND SIZE CHART TABLE + FIT BREAKDOWN */}
      {activeSelection && (
        <div className="mt-8 space-y-6">
          {!hasSavedProfile && activeProfile && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-950">
              Note: Your saved profile is for{' '}
              <strong className="capitalize">{activeProfile.genderCategory}</strong>, so{' '}
              <strong>{activeSelection.brand.brandName}</strong> ({activeSelectionGender}&apos;s) is
              currently previewed using a standard {activeSelectionGender}&apos;s baseline.
            </div>
          )}

          <div className="rounded-3xl border border-[#E6DFD5] bg-white p-6 shadow-xs sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EFEAE2] pb-5">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-editorial text-3xl font-semibold text-[#1C1B19]">
                    {activeSelection.brand.brandName}
                  </h2>
                  <span className="rounded-full bg-[#F3EFEA] px-2.5 py-0.5 text-[11px] font-semibold capitalize text-[#3A3733]">
                    {activeSelectionGender}&apos;s Shirts
                  </span>
                  {activeSelection.chart && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-800">
                      <CheckCircle2 className="h-3 w-3" />
                      Verified
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-[#6E6A63]">
                  {activeSelection.chart?.notes ??
                    'Official chart is currently pending verification.'}
                </p>
              </div>

              {activeSelection.rec.recommendedSize && (
                <div className="rounded-2xl border border-[#E6DFD5] bg-[#FAF8F5] px-4 py-2.5 text-right">
                  <div className="text-[10px] font-semibold uppercase tracking-widest text-[#9A6B42]">
                    Your Match ({fitFilter})
                  </div>
                  <div className="font-editorial text-2xl font-bold text-[#1C1B19]">
                    Size {activeSelection.rec.recommendedSize}
                  </div>
                </div>
              )}
            </div>

            {activeSelection.chart ? (
              <div className="mt-5 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#E6DFD5] text-xs uppercase tracking-wider text-[#6E6A63]">
                    <tr>
                      <th className="py-3 pr-4">Size</th>
                      {activeSelectionGender === 'men' ? (
                        <th className="px-4 py-3">Chest</th>
                      ) : (
                        <th className="px-4 py-3">Bust</th>
                      )}
                      {activeSelection.chart.entries.some((e) => e.waistMin !== null) && (
                        <th className="px-4 py-3">Waist</th>
                      )}
                      {activeSelection.chart.entries.some((e) => e.hipMin != null) && (
                        <th className="px-4 py-3">Hip</th>
                      )}
                      {activeSelection.chart.entries.some((e) => e.shoulder !== null) && (
                        <th className="px-4 py-3">Shoulder</th>
                      )}
                      {activeSelection.chart.entries.some((e) => e.neck !== null) && (
                        <th className="px-4 py-3">Collar</th>
                      )}
                      {activeSelection.chart.entries.some((e) => e.sleeve !== null) && (
                        <th className="px-4 py-3">Sleeve</th>
                      )}
                      {activeSelection.chart.entries.some((e) => e.shirtLength !== null) && (
                        <th className="px-4 py-3">Length</th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3EFEA]">
                    {activeSelection.chart.entries.map((entry) => {
                      const isMatch = activeSelection.rec.recommendedSize === entry.sizeLabel;
                      const formatBand = (
                        min: number | null | undefined,
                        max: number | null | undefined
                      ) => {
                        if (min == null) return '—';
                        if (max == null || min === max) return formatMeasurement(min, unit);
                        return `${formatMeasurement(min, unit).replace(` ${unit}`, '')}–${formatMeasurement(max, unit)}`;
                      };

                      return (
                        <tr
                          key={entry.id}
                          className={
                            isMatch
                              ? 'bg-[#1C1B19] font-semibold text-[#FAF8F5]'
                              : 'text-[#3A3733] hover:bg-[#FAF8F5]'
                          }
                        >
                          <td className="rounded-l-xl py-3 pl-3 pr-4">
                            {entry.sizeLabel}
                            {isMatch && (
                              <span className="ml-2 rounded-full bg-[#9A6B42] px-2 py-0.5 text-[10px] uppercase text-white">
                                Best Fit
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            {activeSelectionGender === 'men'
                              ? formatBand(entry.chestMin, entry.chestMax)
                              : formatBand(entry.bustMin, entry.bustMax)}
                          </td>
                          {activeSelection.chart!.entries.some((e) => e.waistMin !== null) && (
                            <td className="px-4 py-3">
                              {formatBand(entry.waistMin, entry.waistMax)}
                            </td>
                          )}
                          {activeSelection.chart!.entries.some((e) => e.hipMin != null) && (
                            <td className="px-4 py-3">
                              {formatBand(entry.hipMin, entry.hipMax)}
                            </td>
                          )}
                          {activeSelection.chart!.entries.some((e) => e.shoulder !== null) && (
                            <td className="px-4 py-3">
                              {entry.shoulder !== null
                                ? formatMeasurement(entry.shoulder, unit)
                                : '—'}
                            </td>
                          )}
                          {activeSelection.chart!.entries.some((e) => e.neck !== null) && (
                            <td className="px-4 py-3">
                              {entry.neck !== null ? formatMeasurement(entry.neck, unit) : '—'}
                            </td>
                          )}
                          {activeSelection.chart!.entries.some((e) => e.sleeve !== null) && (
                            <td className="px-4 py-3">
                              {entry.sleeve !== null
                                ? formatMeasurement(entry.sleeve, unit)
                                : '—'}
                            </td>
                          )}
                          {activeSelection.chart!.entries.some((e) => e.shirtLength !== null) && (
                            <td className="rounded-r-xl px-4 py-3">
                              {entry.shirtLength !== null
                                ? formatMeasurement(entry.shirtLength, unit)
                                : '—'}
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="mt-6 rounded-2xl border border-dashed border-[#D6CFC5] bg-[#FAF8F5] p-8 text-center text-sm text-[#6E6A63]">
                Not enough verified data to display a size chart for{' '}
                <strong>{activeSelection.brand.brandName}</strong> ({activeSelectionGender}&apos;s
                shirts) yet.
              </div>
            )}

            {activeSelection.chart?.sourceUrl && (
              <div className="mt-6 flex items-center justify-between border-t border-[#EFEAE2] pt-4 text-xs text-[#6E6A63]">
                <span>Verified on {activeSelection.chart.verificationDate}</span>
                <a
                  href={activeSelection.chart.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[#1C1B19] hover:underline"
                >
                  <span>Official Brand Site</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            )}
          </div>

          <RecommendationCard
            result={activeSelection.rec}
            unit={unit}
            onSaveAndFeedback={(actualFit, notes) => {
              if (activeProfile && activeSelection.rec.recommendedSize) {
                recordRecommendation({
                  profileId: activeProfile.id,
                  brandId: activeSelection.rec.brandId,
                  brandName: activeSelection.rec.brandName,
                  categoryId: activeSelection.rec.categoryId,
                  categoryName: activeSelection.rec.categoryName,
                  recommendedSize: activeSelection.rec.recommendedSize,
                  compatibilityScore: activeSelection.rec.compatibilityScore,
                  explanation: activeSelection.rec.explanation,
                  fitPreference: activeSelection.rec.fitPreference,
                });
              }
              submitFeedback({
                recommendationId: activeSelection.rec.id,
                brandName: activeSelection.rec.brandName,
                recommendedSize: activeSelection.rec.recommendedSize ?? 'N/A',
                actualFit,
                feedback: notes,
              });
            }}
          />
        </div>
      )}
    </div>
  );
};
