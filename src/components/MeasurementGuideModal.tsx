import React from 'react';
import { X, Info } from 'lucide-react';
import { GenderCategory } from '../types/fitmatch';

interface MeasurementGuideModalProps {
  open: boolean;
  onClose: () => void;
  gender: GenderCategory;
}

export const MeasurementGuideModal: React.FC<MeasurementGuideModalProps> = ({
  open,
  onClose,
  gender,
}) => {
  if (!open) return null;

  const instructions =
    gender === 'men'
      ? [
          {
            title: 'Chest Circumference',
            desc: 'Stand relaxed with arms down. Wrap a flexible tape horizontally around the fullest part of your chest under your arms. Keep the tape level across your back—snug, not tight.',
          },
          {
            title: 'Shoulder Width',
            desc: 'Measure straight across the upper back from the outer bony edge (acromion) of one shoulder to the outer edge of the other.',
          },
          {
            title: 'Neck Circumference',
            desc: 'Wrap the tape gently around the base of your neck where a collared shirt sits, leaving space for one finger for comfort.',
          },
          {
            title: 'Sleeve Length',
            desc: 'With your arm slightly bent at your side, measure from the top shoulder seam edge down along the outside of the arm to the wrist bone.',
          },
          {
            title: 'Shirt Length',
            desc: 'Measure vertically from the highest point of the shoulder (next to the neck base) straight down to your preferred shirt hem point (mid-fly or hip).',
          },
          {
            title: 'Waist Circumference (Optional)',
            desc: 'Measure horizontally around your natural waist just above the navel without sucking in.',
          },
        ]
      : [
          {
            title: 'Bust Circumference',
            desc: 'Wearing a well-fitting non-padded bra, wrap the tape horizontally around the fullest part of your bust and straight across your back.',
          },
          {
            title: 'Shoulder Width',
            desc: 'Measure across the top of your back from the outer edge of one shoulder bone to the other.',
          },
          {
            title: 'Waist Circumference',
            desc: 'Measure around the narrowest part of your natural torso (typically 2–3 cm above your belly button).',
          },
          {
            title: 'Sleeve Length',
            desc: 'Measure from the outer shoulder point down along a relaxed arm to the wrist bone.',
          },
          {
            title: 'Shirt Length',
            desc: 'Measure vertically from the side of the neck/high shoulder down over the front to your desired shirt hem.',
          },
          {
            title: 'Hip Circumference (Optional)',
            desc: 'Stand with feet together and measure horizontally around the fullest part of your hips.',
          },
        ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Visual Body Measurement Guide"
    >
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-[#E6DFD5] bg-[#FAF8F5] p-6 shadow-2xl sm:p-8">
        <div className="flex items-start justify-between gap-4 border-b border-[#E6DFD5] pb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#6E6A63]">
              How To Measure ({gender === 'men' ? "Men's Shirts" : "Women's Shirts"})
            </p>
            <h2 className="mt-1 text-2xl font-semibold text-[#1C1B19]">
              Body Measurement Visual Guide
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-[#D6CFC5] bg-white p-2 text-[#3A3733] hover:bg-[#EFEAE2]"
            aria-label="Close guide"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 rounded-2xl border border-[#D6CFC5] bg-white p-4 text-sm text-[#3A3733]">
          <div className="flex items-start gap-3">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#1C1B19]" />
            <div>
              <strong className="text-[#1C1B19]">Body vs. Garment Measurements:</strong> Always
              enter your <em>actual body measurements</em> here—not the flat width of an existing
              shirt. When a brand publishes garment dimensions (such as Raymond or Louis Philippe),
              FitMatch automatically adds appropriate garment ease for your preferred fit.
            </div>
          </div>
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-5">
          {/* Clean anatomical measurement diagram */}
          <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E6DFD5] bg-white p-5 md:col-span-2">
            <svg viewBox="0 0 220 300" className="h-64 w-full text-[#1C1B19]" fill="none">
              {/* Head & Neck */}
              <circle cx="110" cy="36" r="20" stroke="#1C1B19" strokeWidth="1.8" />
              <path d="M100 55 L100 72 M120 55 L120 72" stroke="#1C1B19" strokeWidth="1.8" />
              {/* Neck Tape */}
              <ellipse cx="110" cy="68" rx="14" ry="5" stroke="#9A6B42" strokeWidth="2" strokeDasharray="3 2" />
              <text x="132" y="70" fontSize="9" fill="#9A6B42" fontWeight="600">1. Neck</text>

              {/* Torso & Arms silhouette */}
              <path
                d="M100 72 L58 84 L38 175 L54 178 L68 118 L72 225 L148 225 L152 118 L166 178 L182 175 L162 84 L120 72"
                stroke="#1C1B19"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              {/* Shoulder line */}
              <line x1="58" y1="80" x2="162" y2="80" stroke="#9A6B42" strokeWidth="2" />
              <text x="80" y="77" fontSize="9" fill="#9A6B42" fontWeight="600">2. Shoulder</text>

              {/* Chest / Bust line */}
              <ellipse cx="110" cy="118" rx="39" ry="8" stroke="#1C1B19" strokeWidth="2" strokeDasharray="4 2" />
              <text x="72" y="135" fontSize="9" fill="#1C1B19" fontWeight="700">
                3. {gender === 'men' ? 'Chest' : 'Bust'}
              </text>

              {/* Waist line */}
              <ellipse cx="110" cy="166" rx="35" ry="7" stroke="#6E6A63" strokeWidth="1.8" strokeDasharray="3 2" />
              <text x="84" y="182" fontSize="9" fill="#6E6A63" fontWeight="600">4. Waist</text>

              {/* Sleeve line */}
              <line x1="49" y1="88" x2="31" y2="173" stroke="#9A6B42" strokeWidth="1.8" strokeDasharray="3 2" />
              <text x="4" y="140" fontSize="8.5" fill="#9A6B42" fontWeight="600">5. Sleeve</text>

              {/* Shirt Length vertical line */}
              <line x1="128" y1="76" x2="128" y2="225" stroke="#3A3733" strokeWidth="1.5" strokeDasharray="2 2" />
              <text x="132" y="205" fontSize="8.5" fill="#3A3733" fontWeight="600">6. Length</text>
            </svg>
            <p className="mt-2 text-center text-xs text-[#6E6A63]">
              Use a soft tailor&apos;s tape in centimetres (cm) or inches.
            </p>
          </div>

          <div className="space-y-3 md:col-span-3">
            {instructions.map((item, idx) => (
              <div
                key={item.title}
                className="rounded-2xl border border-[#E6DFD5] bg-white p-3.5"
              >
                <div className="text-xs font-semibold uppercase tracking-wider text-[#9A6B42]">
                  Step {idx + 1}
                </div>
                <div className="mt-0.5 text-sm font-semibold text-[#1C1B19]">{item.title}</div>
                <p className="mt-1 text-xs leading-relaxed text-[#6E6A63]">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
