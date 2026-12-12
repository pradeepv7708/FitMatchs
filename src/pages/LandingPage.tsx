import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Ruler,
  Sparkles,
  Table2,
} from 'lucide-react';
import { useFitMatch } from '../context/FitMatchContext';
import { GenderCategory } from '../types/fitmatch';
import { recommendSize } from '../engine/recommend';

const FAQS = [
  {
    q: 'Why does my shirt size change from brand to brand?',
    a: 'Brands follow different regional standards (Indian collar sizes, EU slim blocks, or UK/US alpha sizing) and build in different amounts of garment ease. FitMatch compares your actual body measurements against each brand’s real chart.',
  },
  {
    q: 'What measurements do I need to get started?',
    a: 'Only your chest (for men) or bust (for women) is needed to get instant recommendations. Adding shoulder, collar, or waist makes the match even more accurate.',
  },
  {
    q: 'How does FitMatch handle garment-only charts like Raymond or Van Heusen?',
    a: 'Brands like Raymond, Peter England, Van Heusen, and Louis Philippe list finished shirt dimensions rather than body dimensions. FitMatch automatically adds calibrated fit ease (slim, regular, or relaxed) so you never get a too-tight shirt.',
  },
  {
    q: 'Is my body measurement data private?',
    a: 'Yes. Your measurements are stored strictly for your size recommendations, never sold, and never used for advertising. You can export or delete your profile anytime.',
  },
];

export const LandingPage: React.FC = () => {
  const { setRoute, brands, categories, sizeCharts } = useFitMatch();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [previewGender, setPreviewGender] = useState<GenderCategory>('men');
  const [previewChestCm, setPreviewChestCm] = useState<number>(99);
  const [previewBustCm, setPreviewBustCm] = useState<number>(89);

  const shirtsCategory = categories[0];

  const previewBrands = useMemo(() => {
    const spotlightIds =
      previewGender === 'men'
        ? ['brand-hm', 'brand-zudio', 'brand-raymond', 'brand-uniqlo', 'brand-peter-england', 'brand-louis-philippe']
        : ['brand-hm', 'brand-only', 'brand-vero-moda', 'brand-westside', 'brand-zara', 'brand-biba'];

    return spotlightIds
      .map((id) => brands.find((b) => b.id === id))
      .filter((b): b is NonNullable<typeof b> => Boolean(b))
      .map((brand) =>
        recommendSize({
          brand,
          category: shirtsCategory,
          genderCategory: previewGender,
          fitPreference: 'regular',
          measurement: {
            id: 'hero-preview',
            profileId: 'hero-preview',
            chest: previewGender === 'men' ? previewChestCm : null,
            bust: previewGender === 'women' ? previewBustCm : null,
            shoulder: null,
            neck: null,
            sleeve: null,
            shirtLength: null,
            waist: null,
            hip: null,
            recordedAt: new Date().toISOString(),
          },
          charts: sizeCharts,
        })
      );
  }, [brands, shirtsCategory, previewGender, previewChestCm, previewBustCm, sizeCharts]);

  return (
    <div className="bg-[#FAF8F5]">
      {/* HERO SECTION WITH LIVE INTERACTIVE PREVIEW */}
      <section className="border-b border-[#E6DFD5] bg-gradient-to-b from-[#FAF8F5] to-[#F4EFE7]">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#D6CFC5] bg-white px-4 py-1.5 text-[11px] font-semibold uppercase tracking-widest text-[#9A6B42]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>One Body. Every Brand. The Right Fit.</span>
            </div>

            <h1 className="mt-6 font-editorial text-5xl font-semibold leading-[1.06] tracking-tight text-[#1C1B19] sm:text-6xl">
              Stop Guessing Your Clothing Size.
            </h1>

            <p className="mt-5 max-w-lg text-base leading-relaxed text-[#5D5850]">
              Enter your body measurements once and instantly see your verified shirt size across
              15 fashion brands—simple, accurate, and tailored to your preferred fit.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={() => setRoute('measurements')}
                className="inline-flex items-center gap-2 rounded-full bg-[#1C1B19] px-7 py-3.5 text-sm font-semibold text-[#FAF8F5] shadow-sm transition hover:bg-[#3A3733]"
              >
                <Ruler className="h-4 w-4" />
                <span>Enter My Profile</span>
              </button>
              <button
                type="button"
                onClick={() => setRoute('compare')}
                className="inline-flex items-center gap-2 rounded-full border border-[#D6CFC5] bg-white px-6 py-3.5 text-sm font-semibold text-[#1C1B19] transition hover:border-[#1C1B19]"
              >
                <Table2 className="h-4 w-4" />
                <span>View Brand Charts</span>
              </button>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-5 text-xs text-[#6E6A63]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#1C1B19]" />
                15 Leading Brands
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#1C1B19]" />
                Men&apos;s &amp; Women&apos;s Shirts
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#1C1B19]" />
                Free &amp; Private
              </span>
            </div>
          </div>

          {/* Interactive Try-It-Now Card */}
          <div className="lg:col-span-6">
            <div className="rounded-3xl border border-[#E6DFD5] bg-white p-6 shadow-md sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFEAE2] pb-4">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-widest text-[#9A6B42]">
                    Instant Live Preview
                  </span>
                  <h2 className="mt-0.5 text-xl font-semibold text-[#1C1B19]">
                    Slide Your Measurement
                  </h2>
                </div>
                <div className="flex rounded-full bg-[#F3EFEA] p-1 text-xs font-semibold">
                  {(['men', 'women'] as GenderCategory[]).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setPreviewGender(g)}
                      className={`rounded-full px-4 py-1.5 capitalize transition ${
                        previewGender === g
                          ? 'bg-[#1C1B19] text-[#FAF8F5]'
                          : 'text-[#6E6A63]'
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>

              {/* Slider */}
              <div className="mt-5 rounded-2xl bg-[#FAF8F5] p-4">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-[#3A3733]">
                    {previewGender === 'men' ? 'Chest Circumference' : 'Bust Circumference'}
                  </span>
                  <span className="rounded-full bg-white px-3 py-1 text-[#1C1B19] border border-[#E6DFD5]">
                    {previewGender === 'men' ? previewChestCm : previewBustCm} cm (
                    {((previewGender === 'men' ? previewChestCm : previewBustCm) / 2.54).toFixed(1)}
                    &quot;)
                  </span>
                </div>
                <input
                  type="range"
                  min={previewGender === 'men' ? 80 : 75}
                  max={previewGender === 'men' ? 128 : 114}
                  step={1}
                  value={previewGender === 'men' ? previewChestCm : previewBustCm}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    if (previewGender === 'men') setPreviewChestCm(val);
                    else setPreviewBustCm(val);
                  }}
                  className="mt-3 w-full accent-[#1C1B19] cursor-pointer"
                />
              </div>

              {/* Live Brand Results */}
              <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {previewBrands.map((item) => (
                  <div
                    key={item.brandId}
                    className="flex flex-col justify-between rounded-2xl border border-[#EFEAE2] bg-[#FAF8F5] p-3.5 transition hover:border-[#D6CFC5]"
                  >
                    <span className="text-xs font-medium text-[#6E6A63]">{item.brandName}</span>
                    <div className="mt-1.5 flex items-baseline justify-between">
                      <span className="font-editorial text-2xl font-bold text-[#1C1B19]">
                        {item.recommendedSize ?? '—'}
                      </span>
                      {item.compatibilityScore && (
                        <span className="text-[11px] font-medium text-emerald-700">
                          {item.compatibilityScore}%
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setRoute('compare')}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-[#1C1B19] py-3 text-xs font-semibold uppercase tracking-wider text-[#FAF8F5] transition hover:bg-[#3A3733]"
              >
                <span>See All 15 Brand Charts</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* SIMPLE 3-STEP FLOW */}
      <section className="border-b border-[#E6DFD5] bg-white py-14 sm:py-18">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <span className="text-xs font-semibold uppercase tracking-widest text-[#9A6B42]">
              Simple &amp; Effortless
            </span>
            <h2 className="mt-2 text-3xl font-semibold text-[#1C1B19] sm:text-4xl">
              How FitMatch Works
            </h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              {
                step: '01',
                icon: <Ruler className="h-5 w-5" />,
                title: 'Enter Your Chest or Bust',
                desc: 'Add your basic body measurement in cm or inches. Optionally include shoulder, collar, or waist for extra precision.',
              },
              {
                step: '02',
                icon: <Sparkles className="h-5 w-5" />,
                title: 'Choose Your Fit',
                desc: 'Pick Slim, Regular, or Relaxed fit. FitMatch automatically converts body measurements when brands list garment sizes.',
              },
              {
                step: '03',
                icon: <Table2 className="h-5 w-5" />,
                title: 'Compare Every Brand',
                desc: 'Get instant recommendations across H&M, Zudio, Raymond, Uniqlo, Zara, ONLY, Vero Moda, and more in one view.',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-3xl border border-[#E6DFD5] bg-[#FAF8F5] p-6"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1C1B19] text-[#FAF8F5]">
                    {item.icon}
                  </div>
                  <span className="font-editorial text-2xl font-semibold text-[#C2B9AC]">
                    {item.step}
                  </span>
                </div>
                <h3 className="mt-4 text-lg font-semibold text-[#1C1B19]">{item.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#6E6A63]">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 15 SUPPORTED BRANDS */}
      <section className="border-b border-[#E6DFD5] bg-[#FAF8F5] py-14 sm:py-18">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="text-xs font-semibold uppercase tracking-widest text-[#9A6B42]">
                Verified Brand Database
              </span>
              <h2 className="mt-1.5 text-3xl font-semibold text-[#1C1B19]">
                15 Supported Fashion Brands
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setRoute('compare')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1C1B19] hover:underline"
            >
              <span>View All Brand Charts</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
            {brands.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setRoute('compare')}
                className="group flex flex-col items-start justify-between rounded-2xl border border-[#E6DFD5] bg-white p-4 text-left transition hover:border-[#1C1B19] hover:shadow-xs"
              >
                <span className="text-sm font-semibold text-[#1C1B19]">{b.brandName}</span>
                <span className="mt-1 text-xs capitalize text-[#6E6A63]">
                  {b.supportedGenderCategories.join(' & ')}
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* SIMPLE FAQ */}
      <section className="bg-white py-14 sm:py-18">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <span className="text-xs font-semibold uppercase tracking-widest text-[#9A6B42]">
              Quick Answers
            </span>
            <h2 className="mt-2 text-3xl font-semibold text-[#1C1B19]">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="mt-8 space-y-3">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="rounded-2xl border border-[#E6DFD5] bg-[#FAF8F5] transition"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between px-6 py-4 text-left"
                  >
                    <span className="text-sm font-semibold text-[#1C1B19]">{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#6E6A63] transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-[#E6DFD5] px-6 py-4 text-sm leading-relaxed text-[#6E6A63]">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};
