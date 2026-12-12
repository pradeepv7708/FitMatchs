import React, { useState } from 'react';
import { CheckCircle2, Mail, ShieldCheck } from 'lucide-react';
import { PageRoute } from '../types/fitmatch';

interface LegalPageProps {
  page: Extract<PageRoute, 'privacy' | 'terms' | 'contact'>;
}

export const LegalPages: React.FC<LegalPageProps> = ({ page }) => {
  const [sent, setSent] = useState(false);

  if (page === 'privacy') {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <span className="text-xs font-semibold uppercase tracking-widest text-[#9A6B42]">
          Data Ethics &amp; Privacy
        </span>
        <h1 className="mt-2 font-editorial text-4xl font-semibold text-[#1C1B19]">
          Privacy Policy
        </h1>
        <div className="mt-6 space-y-5 rounded-3xl border border-[#E6DFD5] bg-white p-7 text-sm leading-relaxed text-[#3A3733]">
          <div className="flex items-start gap-3 rounded-2xl bg-[#FAF8F5] p-4">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#1C1B19]" />
            <p>
              <strong>Core Commitment:</strong> FitMatch never sells identifiable body measurements
              and never uses personal measurements for advertising.
            </p>
          </div>
          <section>
            <h2 className="text-base font-semibold text-[#1C1B19]">1. Minimal Data Collection</h2>
            <p className="mt-1 text-[#6E6A63]">
              We collect only your email, display name, and the optional body measurements you choose
              to enter for size calculation.
            </p>
          </section>
          <section>
            <h2 className="text-base font-semibold text-[#1C1B19]">
              2. Explicit Consent &amp; Row Level Security
            </h2>
            <p className="mt-1 text-[#6E6A63]">
              Measurement storage requires explicit user consent at registration. In production,
              Supabase PostgreSQL Row Level Security (RLS) restricts every profile and measurement
              row strictly to the authenticated owner.
            </p>
          </section>
          <section>
            <h2 className="text-base font-semibold text-[#1C1B19]">
              3. Export &amp; Permanent Deletion
            </h2>
            <p className="mt-1 text-[#6E6A63]">
              You can export your complete measurement history in JSON format or delete individual
              measurements and entire profiles anytime from the Measurement Profile page.
            </p>
          </section>
        </div>
      </div>
    );
  }

  if (page === 'terms') {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <span className="text-xs font-semibold uppercase tracking-widest text-[#9A6B42]">
          Legal
        </span>
        <h1 className="mt-2 font-editorial text-4xl font-semibold text-[#1C1B19]">
          Terms of Service
        </h1>
        <div className="mt-6 space-y-5 rounded-3xl border border-[#E6DFD5] bg-white p-7 text-sm leading-relaxed text-[#6E6A63]">
          <section>
            <h2 className="text-base font-semibold text-[#1C1B19]">
              1. Sizing Guidance Disclaimer
            </h2>
            <p className="mt-1">
              FitMatch computes recommendations by comparing user-submitted body measurements against
              published brand size charts. While FitMatch tracks verification dates and source URLs,
              FitMatch never claims 100% fit accuracy across every fabric, wash, or seasonal cut.
            </p>
          </section>
          <section>
            <h2 className="text-base font-semibold text-[#1C1B19]">2. Retailer Independence</h2>
            <p className="mt-1">
              Brand names and trademarks belong to their respective owners. Browser extension
              integrations operate strictly within user-initiated sessions and respect retailer terms.
            </p>
          </section>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <span className="text-xs font-semibold uppercase tracking-widest text-[#9A6B42]">
        Get In Touch
      </span>
      <h1 className="mt-2 font-editorial text-4xl font-semibold text-[#1C1B19]">
        Contact &amp; Brand Partnerships
      </h1>
      <div className="mt-6 rounded-3xl border border-[#E6DFD5] bg-white p-7">
        {sent ? (
          <div className="flex items-center gap-3 text-sm text-emerald-800">
            <CheckCircle2 className="h-5 w-5" />
            <span>Message recorded! Thank you for reaching out to FitMatch.</span>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setSent(true);
            }}
            className="space-y-4 text-sm"
          >
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-[#3A3733]">
                Name / Brand
              </label>
              <input
                type="text"
                required
                placeholder="Your name or retail company"
                className="mt-1 w-full rounded-xl border border-[#D6CFC5] bg-[#FAF8F5] px-3.5 py-2.5"
              />
            </div>
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-[#3A3733]">
                Email
              </label>
              <input
                type="email"
                required
                placeholder="partnerships@fitmatch.in"
                className="mt-1 w-full rounded-xl border border-[#D6CFC5] bg-[#FAF8F5] px-3.5 py-2.5"
              />
            </div>
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-[#3A3733]">
                Message
              </label>
              <textarea
                rows={4}
                required
                placeholder="Share chart verification updates, retailer integration inquiries, or feedback..."
                className="mt-1 w-full rounded-xl border border-[#D6CFC5] bg-[#FAF8F5] p-3.5"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-full bg-[#1C1B19] px-6 py-2.5 text-xs font-semibold text-[#FAF8F5]"
            >
              <Mail className="h-4 w-4" />
              <span>Send Message</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
