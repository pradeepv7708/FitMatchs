import React from 'react';
import {
  ArrowRight,
  Layers,
  Ruler,
  Search,
  Sparkles,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { useFitMatch } from '../context/FitMatchContext';
import { calculateProfileCompleteness, formatMeasurement } from '../lib/units';
import { recommendSize } from '../engine/recommend';

export const DashboardPage: React.FC = () => {
  const {
    currentUser,
    activeProfile,
    latestMeasurement,
    brands,
    categories,
    sizeCharts,
    recommendations,
    allowDemoPreview,
    setRoute,
  } = useFitMatch();

  const completeness = calculateProfileCompleteness(activeProfile, latestMeasurement);
  const shirtsCat = categories[0];

  const featuredBrandRecs =
    activeProfile && latestMeasurement && shirtsCat
      ? brands
          .filter(
            (b) =>
              b.active &&
              b.supportedGenderCategories.includes(activeProfile.genderCategory)
          )
          .slice(0, 6)
          .map((brand) =>
            recommendSize({
              brand,
              category: shirtsCat,
              genderCategory: activeProfile.genderCategory,
              fitPreference: activeProfile.preferredFit,
              measurement: latestMeasurement,
              charts: sizeCharts,
              allowDemoData: allowDemoPreview,
            })
          )
      : [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Welcome Banner */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#E6DFD5] pb-6 md:flex-row md:items-end">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-[#9A6B42]">
            Personal Sizing Hub
          </span>
          <h1 className="mt-1 font-editorial text-4xl font-semibold text-[#1C1B19]">
            Welcome{currentUser ? `, ${currentUser.name}` : ' to FitMatch'}
          </h1>
          <p className="mt-1.5 text-sm text-[#6E6A63]">
            Manage your saved body profile, review recommended shirt sizes, and track comparison
            history.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => setRoute('measurements')}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#D6CFC5] bg-white px-4 py-2 text-xs font-semibold text-[#1C1B19] hover:border-[#1C1B19]"
          >
            <Ruler className="h-3.5 w-3.5" />
            <span>Edit Measurements</span>
          </button>
          <button
            type="button"
            onClick={() => setRoute('compare')}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#1C1B19] px-5 py-2 text-xs font-semibold text-[#FAF8F5] hover:bg-[#3A3733]"
          >
            <Search className="h-3.5 w-3.5" />
            <span>View Brand Charts</span>
          </button>
        </div>
      </div>

      {!activeProfile ? (
        <div className="mt-8 rounded-3xl border border-[#E6DFD5] bg-white p-10 text-center">
          <Sparkles className="mx-auto h-8 w-8 text-[#9A6B42]" />
          <h2 className="mt-3 text-2xl font-semibold text-[#1C1B19]">
            No Measurement Profile Active
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#6E6A63]">
            Sign in with a demo account or create your own body measurement profile to unlock
            personalized recommendations across 15 brands.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => setRoute('measurements')}
              className="rounded-full bg-[#1C1B19] px-6 py-2.5 text-xs font-semibold text-[#FAF8F5]"
            >
              Create Measurement Profile
            </button>
            <button
              type="button"
              onClick={() => setRoute('auth')}
              className="rounded-full border border-[#D6CFC5] bg-white px-6 py-2.5 text-xs font-semibold text-[#1C1B19]"
            >
              Sign In / Demo Profile
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          {/* Left column: Saved Profile & Completeness */}
          <div className="space-y-6 lg:col-span-4">
            <div className="rounded-3xl border border-[#E6DFD5] bg-white p-6">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-widest text-[#9A6B42]">
                  Active Profile
                </span>
                <span className="rounded-full bg-[#F3EFEA] px-3 py-1 text-xs font-medium capitalize text-[#3A3733]">
                  {activeProfile.genderCategory} · {activeProfile.preferredFit} fit
                </span>
              </div>
              <h2 className="mt-2 text-xl font-semibold text-[#1C1B19]">
                {activeProfile.profileName}
              </h2>

              {/* Profile Completion Indicator */}
              <div className="mt-5">
                <div className="flex items-center justify-between text-xs font-medium">
                  <span className="text-[#6E6A63]">Profile Completeness</span>
                  <span className="text-[#1C1B19]">{completeness.percentage}%</span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#EFEAE2]">
                  <div
                    className="h-full rounded-full bg-[#1C1B19] transition-all"
                    style={{ width: `${completeness.percentage}%` }}
                  />
                </div>
                {completeness.missingCore.length > 0 && (
                  <p className="mt-2 text-xs text-[#6E6A63]">
                    Add {completeness.missingCore.slice(0, 2).join(', ')} for higher confidence.
                  </p>
                )}
              </div>

              {/* Saved Measurements Summary */}
              {latestMeasurement && (
                <div className="mt-5 grid grid-cols-2 gap-2.5 text-xs">
                  {activeProfile.genderCategory === 'men' ? (
                    <div className="rounded-2xl bg-[#FAF8F5] p-3">
                      <div className="text-[#6E6A63]">Chest</div>
                      <div className="mt-0.5 font-semibold text-[#1C1B19]">
                        {formatMeasurement(latestMeasurement.chest, activeProfile.unit)}
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-2xl bg-[#FAF8F5] p-3">
                      <div className="text-[#6E6A63]">Bust</div>
                      <div className="mt-0.5 font-semibold text-[#1C1B19]">
                        {formatMeasurement(latestMeasurement.bust, activeProfile.unit)}
                      </div>
                    </div>
                  )}
                  <div className="rounded-2xl bg-[#FAF8F5] p-3">
                    <div className="text-[#6E6A63]">Shoulder</div>
                    <div className="mt-0.5 font-semibold text-[#1C1B19]">
                      {formatMeasurement(latestMeasurement.shoulder, activeProfile.unit)}
                    </div>
                  </div>
                  <div className="rounded-2xl bg-[#FAF8F5] p-3">
                    <div className="text-[#6E6A63]">Waist</div>
                    <div className="mt-0.5 font-semibold text-[#1C1B19]">
                      {formatMeasurement(latestMeasurement.waist, activeProfile.unit)}
                    </div>
                  </div>
                  <div className="rounded-2xl bg-[#FAF8F5] p-3">
                    <div className="text-[#6E6A63]">Sleeve</div>
                    <div className="mt-0.5 font-semibold text-[#1C1B19]">
                      {formatMeasurement(latestMeasurement.sleeve, activeProfile.unit)}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Comparison History */}
            <div className="rounded-3xl border border-[#E6DFD5] bg-white p-6">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#1C1B19]">
                <Clock className="h-4 w-4 text-[#9A6B42]" />
                <span>Recently Checked Brands</span>
              </div>
              {recommendations.length === 0 ? (
                <p className="mt-3 text-xs text-[#6E6A63]">
                  Check a brand in Find My Size to save your comparison history here.
                </p>
              ) : (
                <div className="mt-4 space-y-2.5">
                  {recommendations.slice(0, 6).map((rec) => (
                    <div
                      key={rec.id}
                      className="flex items-center justify-between rounded-2xl border border-[#EFEAE2] bg-[#FAF8F5] px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <div className="font-semibold text-[#1C1B19]">{rec.brandName}</div>
                        <div className="text-[#6E6A63]">
                          {rec.categoryName} · {rec.fitPreference}
                        </div>
                      </div>
                      <span className="rounded-full bg-[#1C1B19] px-3 py-1 font-semibold text-[#FAF8F5]">
                        {rec.recommendedSize}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right column: Recommended Sizes Snapshot */}
          <div className="rounded-3xl border border-[#E6DFD5] bg-white p-6 sm:p-7 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6DFD5] pb-4">
              <div>
                <h2 className="text-xl font-semibold text-[#1C1B19]">
                  Recommended Shirt Sizes For Your Profile
                </h2>
                <p className="text-xs text-[#6E6A63]">
                  Live calculation using verified brand charts ({activeProfile.preferredFit} fit).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRoute('compare')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1C1B19] hover:underline"
              >
                <Layers className="h-3.5 w-3.5" />
                <span>View Full 15-Brand Table</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {featuredBrandRecs.map((rec) => (
                <div
                  key={rec.brandId}
                  className="flex items-center justify-between rounded-2xl border border-[#EFEAE2] bg-[#FAF8F5] p-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-[#1C1B19]">{rec.brandName}</span>
                      {rec.status === 'recommended' && !rec.isDemoData && (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
                      )}
                    </div>
                    <div className="mt-1 text-xs text-[#6E6A63]">
                      {rec.status === 'recommended'
                        ? `${rec.compatibilityScore}% compatibility`
                        : 'Chart pending verification'}
                    </div>
                  </div>
                  {rec.status === 'recommended' ? (
                    <span className="rounded-full bg-[#1C1B19] px-4 py-1.5 text-sm font-semibold text-[#FAF8F5]">
                      {rec.recommendedSize}
                    </span>
                  ) : (
                    <span className="rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-[11px] font-medium text-amber-800">
                      Not enough data
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
