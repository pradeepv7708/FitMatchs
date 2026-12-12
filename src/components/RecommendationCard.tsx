import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  HelpCircle,
  Info,
  MessageSquarePlus,
} from 'lucide-react';
import { ActualFitFeedback, MeasurementUnit, RecommendationResult } from '../types/fitmatch';
import { formatMeasurement } from '../lib/units';

interface RecommendationCardProps {
  result: RecommendationResult;
  unit?: MeasurementUnit;
  onSaveAndFeedback?: (actualFit: ActualFitFeedback, notes: string) => void;
}

export const RecommendationCard: React.FC<RecommendationCardProps> = ({
  result,
  unit = 'cm',
  onSaveAndFeedback,
}) => {
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [selectedFit, setSelectedFit] = useState<ActualFitFeedback>('perfect_fit');
  const [feedbackNotes, setFeedbackNotes] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleFeedbackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSaveAndFeedback) return;
    onSaveAndFeedback(selectedFit, feedbackNotes);
    setSubmitted(true);
    setFeedbackOpen(false);
  };

  if (result.status === 'insufficient_data') {
    return (
      <div className="rounded-3xl border border-[#E6DFD5] bg-white p-6 shadow-xs sm:p-8">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#F3EFEA] text-[#6E6A63]">
            <HelpCircle className="h-6 w-6" />
          </div>
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#F3EFEA] px-3 py-1 text-xs font-semibold text-[#6E6A63]">
                {result.brandName} · {result.genderCategory === 'men' ? 'Men' : 'Women'} ·{' '}
                {result.categoryName}
              </span>
              <span className="rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800">
                Data Unavailable / Unverified
              </span>
            </div>
            <h3 className="mt-3 text-xl font-semibold text-[#1C1B19]">
              Not enough data to recommend a size
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#6E6A63]">{result.explanation}</p>
            {result.warnings.length > 0 && (
              <ul className="mt-3 space-y-1 text-xs text-[#6E6A63]">
                {result.warnings.map((w) => (
                  <li key={w} className="flex items-center gap-1.5">
                    <Info className="h-3.5 w-3.5 shrink-0" />
                    <span>{w}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-3xl border border-[#E6DFD5] bg-white p-6 shadow-sm sm:p-8">
      {/* Top Banner */}
      <div className="flex flex-col justify-between gap-6 border-b border-[#E6DFD5] pb-6 md:flex-row md:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-[#1C1B19] px-3 py-1 text-xs font-medium text-[#FAF8F5]">
              {result.brandName}
            </span>
            <span className="rounded-full bg-[#F3EFEA] px-3 py-1 text-xs font-medium capitalize text-[#3A3733]">
              {result.genderCategory}&apos;s {result.categoryName} · {result.fitPreference} fit
            </span>
            {result.isDemoData ? (
              <span className="rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
                Demo Preview (Unverified Chart)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Verified Size Chart
              </span>
            )}
          </div>

          <h3 className="mt-4 text-sm font-medium uppercase tracking-widest text-[#6E6A63]">
            Recommended Size
          </h3>
          <div className="mt-1 flex items-baseline gap-4">
            <span className="font-editorial text-6xl font-bold text-[#1C1B19]">
              {result.recommendedSize}
            </span>
            {result.alternativeSizes.length > 0 && (
              <span className="text-sm text-[#6E6A63]">
                Close alternatives:{' '}
                <strong className="text-[#1C1B19]">{result.alternativeSizes.join(', ')}</strong>
              </span>
            )}
          </div>
        </div>

        {/* Compatibility & Completeness Metrics */}
        <div className="grid grid-cols-2 gap-3 sm:w-72">
          <div className="rounded-2xl border border-[#E6DFD5] bg-[#FAF8F5] p-3.5">
            <div className="text-xs font-medium text-[#6E6A63]">Fit Compatibility</div>
            <div className="mt-1 text-2xl font-semibold text-[#1C1B19]">
              {result.compatibilityScore}%
            </div>
            <div className="mt-1 text-[11px] text-[#6E6A63]">Estimated match</div>
          </div>
          <div className="rounded-2xl border border-[#E6DFD5] bg-[#FAF8F5] p-3.5">
            <div className="text-xs font-medium text-[#6E6A63]">Data Completeness</div>
            <div className="mt-1 text-2xl font-semibold text-[#1C1B19]">
              {result.dataCompleteness}%
            </div>
            <div className="mt-1 text-[11px] text-[#6E6A63]">Measured dims</div>
          </div>
        </div>
      </div>

      {/* Plain-English Explanation */}
      <div className="mt-5">
        <p className="text-sm leading-relaxed text-[#1C1B19]">{result.explanation}</p>
        <p className="mt-1 text-xs text-[#6E6A63]">
          Note: Sizing algorithms provide data-backed guidance, never a 100% guarantee across
          individual fabric cuts or wash shrinkage.
        </p>
      </div>

      {/* Conflict / Fit Warnings */}
      {result.warnings.length > 0 && (
        <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-900">
            <AlertTriangle className="h-4 w-4" />
            <span>Fit & Measurement Notes</span>
          </div>
          <ul className="mt-2 space-y-1.5 text-sm text-amber-950">
            {result.warnings.map((warn) => (
              <li key={warn}>• {warn}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Dimension-by-Dimension Breakdown */}
      <div className="mt-6">
        <h4 className="text-xs font-semibold uppercase tracking-widest text-[#6E6A63]">
          Matching Measurement Details
        </h4>
        <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {result.dimensionEvaluations.map((ev) => {
            const badgeColor =
              ev.status === 'good_match'
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : ev.status === 'not_measured'
                  ? 'bg-[#F3EFEA] text-[#6E6A63] border-[#E6DFD5]'
                  : ev.status === 'too_tight' || ev.status === 'too_loose'
                    ? 'bg-rose-50 text-rose-800 border-rose-200'
                    : 'bg-amber-50 text-amber-800 border-amber-200';

            return (
              <div
                key={ev.dimension}
                className="flex flex-col justify-between rounded-2xl border border-[#E6DFD5] bg-[#FAF8F5] p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#1C1B19]">{ev.label}</span>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${badgeColor}`}
                  >
                    {ev.statusLabel}
                  </span>
                </div>
                <div className="mt-2.5 flex items-center justify-between text-xs text-[#6E6A63]">
                  <span>You: {formatMeasurement(ev.userBodyCm, unit)}</span>
                  <span>Brand spec: {ev.chartRangeLabel ?? '—'}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Source & Verification Metadata + Fit Feedback */}
      <div className="mt-6 flex flex-col justify-between gap-4 border-t border-[#E6DFD5] pt-5 text-xs text-[#6E6A63] sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span>
            Verification Date:{' '}
            <strong className="text-[#1C1B19]">{result.verificationDate ?? 'Pending'}</strong>
          </span>
          {result.sourceUrl && (
            <a
              href={result.sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-medium text-[#1C1B19] underline decoration-[#D6CFC5] underline-offset-4 hover:decoration-[#1C1B19]"
            >
              <span>Official Chart Source</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>

        {onSaveAndFeedback && (
          <div>
            {submitted ? (
              <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                Fit feedback recorded — thank you!
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setFeedbackOpen(!feedbackOpen)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#D6CFC5] bg-white px-3.5 py-1.5 font-medium text-[#1C1B19] transition hover:border-[#1C1B19]"
              >
                <MessageSquarePlus className="h-3.5 w-3.5" />
                Report Actual Fit
              </button>
            )}
          </div>
        )}
      </div>

      {feedbackOpen && (
        <form
          onSubmit={handleFeedbackSubmit}
          className="mt-4 rounded-2xl border border-[#D6CFC5] bg-[#FAF8F5] p-4"
        >
          <div className="text-xs font-semibold uppercase tracking-wider text-[#1C1B19]">
            How did size {result.recommendedSize} from {result.brandName} actually fit?
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {(
              [
                ['too_tight', 'Too Tight'],
                ['slightly_tight', 'Slightly Tight'],
                ['perfect_fit', 'Perfect Fit'],
                ['slightly_loose', 'Slightly Loose'],
                ['too_loose', 'Too Loose'],
              ] as Array<[ActualFitFeedback, string]>
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setSelectedFit(val)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                  selectedFit === val
                    ? 'bg-[#1C1B19] text-[#FAF8F5]'
                    : 'border border-[#D6CFC5] bg-white text-[#3A3733]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <textarea
            value={feedbackNotes}
            onChange={(e) => setFeedbackNotes(e.target.value)}
            placeholder="Optional notes (e.g., shoulder was snug, sleeves fit well)..."
            rows={2}
            className="mt-3 w-full rounded-xl border border-[#D6CFC5] bg-white p-2.5 text-sm text-[#1C1B19] focus:border-[#1C1B19] focus:outline-none"
          />
          <div className="mt-3 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setFeedbackOpen(false)}
              className="rounded-full px-3.5 py-1.5 text-xs font-medium text-[#6E6A63]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-[#1C1B19] px-4 py-1.5 text-xs font-medium text-[#FAF8F5]"
            >
              Submit Feedback
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
