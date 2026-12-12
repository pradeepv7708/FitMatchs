import React, { useState } from 'react';
import { CheckCircle2, Chrome, ExternalLink, Lock, ShieldCheck } from 'lucide-react';
import { useFitMatch } from '../context/FitMatchContext';
import { recommendSize } from '../engine/recommend';

export const ExtensionPage: React.FC = () => {
  const {
    currentUser,
    activeProfile,
    latestMeasurement,
    brands,
    categories,
    sizeCharts,
    setRoute,
  } = useFitMatch();

  const [simulatedUrl, setSimulatedUrl] = useState(
    'https://www2.hm.com/en_in/productpage.oxford-shirt-regular.html'
  );
  const [manualBrandId, setManualBrandId] = useState('brand-hm');

  const detectedBrand =
    brands.find((b) => simulatedUrl.toLowerCase().includes(b.brandName.toLowerCase().replace(/[^a-z]/g, ''))) ??
    brands.find((b) => b.id === manualBrandId) ??
    brands[0];

  const shirtsCategory = categories[0];
  const gender = activeProfile?.genderCategory ?? 'men';

  const result =
    detectedBrand && shirtsCategory
      ? recommendSize({
          brand: detectedBrand,
          category: shirtsCategory,
          genderCategory: gender,
          fitPreference: activeProfile?.preferredFit ?? 'regular',
          measurement: latestMeasurement ?? {
            id: 'ext-sample',
            profileId: 'ext-sample',
            chest: 99,
            bust: 89,
            shoulder: 44.5,
            neck: 39.5,
            sleeve: 63,
            shirtLength: 73,
            waist: 84,
            hip: null,
            recordedAt: new Date().toISOString(),
          },
          charts: sizeCharts,
        })
      : null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-[#E6DFD5] pb-6">
        <span className="text-xs font-semibold uppercase tracking-widest text-[#9A6B42]">
          Manifest V3 Architecture
        </span>
        <h1 className="mt-1 font-editorial text-4xl font-semibold text-[#1C1B19]">
          FitMatch Browser Extension
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-[#6E6A63]">
          Shared backend architecture for Chrome Manifest V3. Detects supported fashion product
          pages, checks verified brand specs, and includes a manual size-check fallback.
        </p>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Interactive Extension Simulator */}
        <div className="space-y-5 lg:col-span-7">
          <div className="rounded-3xl border border-[#E6DFD5] bg-white p-6">
            <h2 className="text-lg font-semibold text-[#1C1B19]">
              Interactive Retailer Detection Simulator
            </h2>
            <p className="mt-1 text-xs text-[#6E6A63]">
              Test how the extension detects a retailer URL or falls back to manual brand selection.
            </p>

            <div className="mt-4 space-y-3 text-xs">
              <div>
                <label className="font-semibold text-[#3A3733]">Sample Product Page URL</label>
                <select
                  value={simulatedUrl}
                  onChange={(e) => setSimulatedUrl(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#D6CFC5] bg-[#FAF8F5] px-3 py-2.5 text-sm"
                >
                  <option value="https://www2.hm.com/en_in/productpage.oxford-shirt-regular.html">
                    H&amp;M — Regular Fit Oxford Shirt
                  </option>
                  <option value="https://www.myraymond.com/formal-cotton-shirt">
                    Raymond — Crisp Formal Cotton Shirt
                  </option>
                  <option value="https://www.uniqlo.com/in/en/products/extra-fine-cotton-shirt">
                    Uniqlo — Extra Fine Cotton Broadcloth Shirt
                  </option>
                  <option value="https://www.zara.com/in/en/poplin-shirt.html">
                    Zara — Poplin Stretch Shirt
                  </option>
                  <option value="https://unknown-boutique.example/shirt">
                    Unrecognized Site (Triggers Manual Fallback)
                  </option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-[#3A3733]">
                  Manual Brand Fallback Selection
                </label>
                <select
                  value={manualBrandId}
                  onChange={(e) => setManualBrandId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#D6CFC5] bg-[#FAF8F5] px-3 py-2.5 text-sm"
                >
                  {brands.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.brandName}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-[#E6DFD5] bg-white p-6">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#1C1B19]">
              <ShieldCheck className="h-4 w-4 text-[#9A6B42]" />
              <span>Extension Privacy &amp; Compliance Principles</span>
            </div>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#6E6A63]">
              <li className="flex items-start gap-2">
                <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1C1B19]" />
                <span>
                  OAuth / Supabase JWT session stays isolated in `chrome.storage.local`—no private
                  keys in extension bundle.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1C1B19]" />
                <span>
                  Reads only public page metadata (brand, category, available size labels); never
                  scrapes personal browsing history.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1C1B19]" />
                <span>
                  Packaged Manifest V3 source included in the project&apos;s `extension/` directory.
                </span>
              </li>
            </ul>
          </div>
        </div>

        {/* Live Chrome Extension Popup UI Preview */}
        <div className="lg:col-span-5">
          <div className="mx-auto max-w-sm rounded-3xl border border-[#D6CFC5] bg-white p-6 shadow-lg">
            <div className="flex items-center justify-between border-b border-[#E6DFD5] pb-3">
              <div className="flex items-center gap-2">
                <Chrome className="h-4 w-4 text-[#1C1B19]" />
                <span className="font-editorial text-xl font-semibold text-[#1C1B19]">
                  FitMatch
                </span>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                  currentUser
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : 'bg-amber-50 text-amber-800 border border-amber-200'
                }`}
              >
                {currentUser ? 'Connected' : 'Sample Mode'}
              </span>
            </div>

            <div className="mt-4 text-xs text-[#6E6A63]">
              <div>
                Detected brand:{' '}
                <strong className="text-[#1C1B19]">{detectedBrand?.brandName}</strong>
              </div>
              <div className="mt-0.5 capitalize">
                Category: <strong className="text-[#1C1B19]">{gender}&apos;s Shirts</strong>
              </div>
            </div>

            {result?.status === 'recommended' ? (
              <div className="mt-4 rounded-2xl bg-[#FAF8F5] p-4">
                <div className="text-xs uppercase tracking-wider text-[#6E6A63]">
                  Your recommended size
                </div>
                <div className="mt-1 flex items-baseline justify-between">
                  <span className="font-editorial text-4xl font-bold text-[#1C1B19]">
                    {result.recommendedSize}
                  </span>
                  <span className="text-xs font-semibold text-emerald-800">
                    {result.compatibilityScore}% compatibility
                  </span>
                </div>

                <div className="mt-3 space-y-1.5 text-xs">
                  {result.dimensionEvaluations
                    .filter((ev) => ev.status !== 'not_measured')
                    .slice(0, 4)
                    .map((ev) => (
                      <div
                        key={ev.dimension}
                        className="flex items-center justify-between rounded-xl bg-white px-3 py-1.5"
                      >
                        <span className="text-[#3A3733]">{ev.label}</span>
                        <span
                          className={`font-medium ${
                            ev.status === 'good_match' ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          {ev.statusLabel}
                        </span>
                      </div>
                    ))}
                </div>

                <p className="mt-3 text-[11px] leading-relaxed text-[#6E6A63]">
                  {result.explanation}
                </p>
              </div>
            ) : (
              <div className="mt-4 rounded-2xl bg-amber-50 p-4 text-xs text-amber-900">
                Not enough data to recommend a size for this brand yet.
              </div>
            )}

            <button
              type="button"
              onClick={() => setRoute('compare')}
              className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-full bg-[#1C1B19] py-2.5 text-xs font-semibold text-[#FAF8F5]"
            >
              <span>Open Brand Charts</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
