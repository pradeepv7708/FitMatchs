import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  HelpCircle,
  History,
  Plus,
  Ruler,
  Save,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { useFitMatch } from '../context/FitMatchContext';
import {
  FitType,
  GenderCategory,
  MeasurementUnit,
} from '../types/fitmatch';
import {
  formatMeasurement,
  fromCm,
  toCm,
  validateMeasurementField,
} from '../lib/units';
import { MeasurementGuideModal } from '../components/MeasurementGuideModal';
import { exportUserDataJson } from '../services/dataService';

interface FormFields {
  profileName: string;
  genderCategory: GenderCategory;
  preferredFit: FitType;
  unit: MeasurementUnit;
  height: string;
  chest: string;
  bust: string;
  shoulder: string;
  neck: string;
  sleeve: string;
  shirtLength: string;
  waist: string;
  hip: string;
  notes: string;
}

export const MeasurementProfilePage: React.FC = () => {
  const {
    currentUser,
    profiles,
    activeProfile,
    setActiveProfileId,
    latestMeasurement,
    profileHistory,
    saveProfileAndMeasurement,
    deleteProfile,
    deleteMeasurementEntry,
    setRoute,
  } = useFitMatch();

  const [creatingNew, setCreatingNew] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const buildFormFromProfile = (unitOverride?: MeasurementUnit): FormFields => {
    const unit: MeasurementUnit = unitOverride ?? activeProfile?.unit ?? 'cm';
    const conv = (val: number | null | undefined) => {
      const converted = fromCm(val ?? null, unit);
      return converted !== null ? String(converted) : '';
    };

    if (creatingNew || !activeProfile) {
      return {
        profileName: 'My Primary Profile',
        genderCategory: 'men',
        preferredFit: 'regular',
        unit: 'cm',
        height: '',
        chest: '',
        bust: '',
        shoulder: '',
        neck: '',
        sleeve: '',
        shirtLength: '',
        waist: '',
        hip: '',
        notes: '',
      };
    }

    return {
      profileName: activeProfile.profileName,
      genderCategory: activeProfile.genderCategory,
      preferredFit: activeProfile.preferredFit,
      unit,
      height: conv(activeProfile.height),
      chest: conv(latestMeasurement?.chest),
      bust: conv(latestMeasurement?.bust),
      shoulder: conv(latestMeasurement?.shoulder),
      neck: conv(latestMeasurement?.neck),
      sleeve: conv(latestMeasurement?.sleeve),
      shirtLength: conv(latestMeasurement?.shirtLength),
      waist: conv(latestMeasurement?.waist),
      hip: conv(latestMeasurement?.hip),
      notes: activeProfile.notes,
    };
  };

  const [form, setForm] = useState<FormFields>(() => buildFormFromProfile());

  useEffect(() => {
    if (!creatingNew) {
      setForm(buildFormFromProfile());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeProfile?.id, latestMeasurement?.id, creatingNew]);

  const handleUnitToggle = (newUnit: MeasurementUnit) => {
    if (newUnit === form.unit) return;
    const convertInput = (val: string) => {
      if (!val.trim()) return '';
      const num = Number(val);
      if (Number.isNaN(num)) return val;
      const cm = toCm(num, form.unit);
      const out = fromCm(cm, newUnit);
      return out !== null ? String(out) : '';
    };
    setForm((prev) => ({
      ...prev,
      unit: newUnit,
      height: convertInput(prev.height),
      chest: convertInput(prev.chest),
      bust: convertInput(prev.bust),
      shoulder: convertInput(prev.shoulder),
      neck: convertInput(prev.neck),
      sleeve: convertInput(prev.sleeve),
      shirtLength: convertInput(prev.shirtLength),
      waist: convertInput(prev.waist),
      hip: convertInput(prev.hip),
    }));
    setErrors({});
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedNotice(null);

    const newErrors: Record<string, string> = {};
    const fieldsToValidate: Array<keyof FormFields> =
      form.genderCategory === 'men'
        ? ['chest', 'shoulder', 'neck', 'sleeve', 'shirtLength', 'waist', 'height']
        : ['bust', 'shoulder', 'waist', 'sleeve', 'shirtLength', 'hip', 'height'];

    if (!form.profileName.trim()) {
      newErrors.profileName = 'Profile name is required.';
    }

    if (form.genderCategory === 'men' && !form.chest.trim()) {
      newErrors.chest = 'Chest circumference is required for accurate men’s shirt recommendations.';
    }
    if (form.genderCategory === 'women' && !form.bust.trim()) {
      newErrors.bust = 'Bust circumference is required for accurate women’s shirt recommendations.';
    }

    for (const f of fieldsToValidate) {
      const msg = validateMeasurementField(f as never, form[f], form.unit);
      if (msg) newErrors[f] = msg;
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({});
    const parseCm = (val: string): number | null => {
      if (!val.trim()) return null;
      return toCm(Number(val), form.unit);
    };

    saveProfileAndMeasurement({
      profileId: creatingNew ? undefined : activeProfile?.id,
      profileName: form.profileName.trim(),
      genderCategory: form.genderCategory,
      height: parseCm(form.height),
      preferredFit: form.preferredFit,
      unit: form.unit,
      notes: form.notes.trim(),
      measurement: {
        chest: form.genderCategory === 'men' ? parseCm(form.chest) : null,
        bust: form.genderCategory === 'women' ? parseCm(form.bust) : null,
        shoulder: parseCm(form.shoulder),
        neck: form.genderCategory === 'men' ? parseCm(form.neck) : null,
        sleeve: parseCm(form.sleeve),
        shirtLength: parseCm(form.shirtLength),
        waist: parseCm(form.waist),
        hip: form.genderCategory === 'women' ? parseCm(form.hip) : null,
      },
    });

    setCreatingNew(false);
    setSavedNotice('Measurement profile saved and normalized in centimetres.');
  };

  const handleExportData = () => {
    if (!currentUser) return;
    const json = exportUserDataJson(currentUser.id);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fitmatch-data-${currentUser.email}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const renderInput = (
    name: keyof FormFields,
    label: string,
    required = false,
    placeholder = ''
  ) => (
    <div>
      <label className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#3A3733]">
        <span>
          {label} {required && <span className="text-rose-600">*</span>}
        </span>
        <span className="text-[11px] font-normal text-[#6E6A63]">{form.unit}</span>
      </label>
      <input
        type="number"
        step="0.1"
        value={form[name]}
        onChange={(e) => setForm((prev) => ({ ...prev, [name]: e.target.value }))}
        placeholder={placeholder}
        className={`mt-1.5 w-full rounded-xl border bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-[#1C1B19] focus:bg-white focus:outline-none ${
          errors[name] ? 'border-rose-400' : 'border-[#D6CFC5] focus:border-[#1C1B19]'
        }`}
      />
      {errors[name] && <p className="mt-1 text-xs text-rose-600">{errors[name]}</p>}
    </div>
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header & Profile Switcher */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#E6DFD5] pb-6 md:flex-row md:items-end">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-[#9A6B42]">
            Universal Body Profile
          </span>
          <h1 className="mt-1 font-editorial text-4xl font-semibold text-[#1C1B19]">
            Measurement Profile
          </h1>
          <p className="mt-1.5 text-sm text-[#6E6A63]">
            Enter your actual body measurements once. All values are securely stored in cm.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setGuideOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#D6CFC5] bg-white px-4 py-2 text-xs font-semibold text-[#1C1B19] transition hover:border-[#1C1B19]"
          >
            <HelpCircle className="h-4 w-4" />
            <span>How To Measure</span>
          </button>
          {currentUser && (
            <button
              type="button"
              onClick={handleExportData}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#D6CFC5] bg-white px-4 py-2 text-xs font-semibold text-[#1C1B19] transition hover:border-[#1C1B19]"
            >
              <Download className="h-4 w-4" />
              <span>Export My Data</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setCreatingNew(true);
              setForm(buildFormFromProfile());
              setSavedNotice(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#1C1B19] px-4 py-2 text-xs font-semibold text-[#FAF8F5] transition hover:bg-[#3A3733]"
          >
            <UserPlus className="h-4 w-4" />
            <span>New Profile</span>
          </button>
        </div>
      </div>

      {!currentUser && (
        <div className="mt-6 flex flex-col justify-between gap-3 rounded-2xl border border-[#D6CFC5] bg-white p-4 sm:flex-row sm:items-center">
          <div className="text-sm text-[#3A3733]">
            Sign in to sync profiles across sessions or load a demo profile instantly.
          </div>
          <button
            type="button"
            onClick={() => setRoute('auth')}
            className="shrink-0 rounded-full bg-[#1C1B19] px-4 py-2 text-xs font-semibold text-[#FAF8F5]"
          >
            Sign In / Demo Access
          </button>
        </div>
      )}

      {/* Multi-profile tabs */}
      {profiles.length > 0 && (
        <div className="mt-6 flex flex-wrap items-center gap-2">
          {profiles.map((p) => {
            const active = !creatingNew && activeProfile?.id === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setCreatingNew(false);
                  setActiveProfileId(p.id);
                  setSavedNotice(null);
                }}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition ${
                  active
                    ? 'bg-[#1C1B19] text-[#FAF8F5]'
                    : 'border border-[#D6CFC5] bg-white text-[#3A3733] hover:border-[#1C1B19]'
                }`}
              >
                <Ruler className="h-3.5 w-3.5" />
                <span>{p.profileName}</span>
                <span className="uppercase opacity-75">({p.genderCategory})</span>
              </button>
            );
          })}
          {creatingNew && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#9A6B42] bg-[#FAF8F5] px-4 py-2 text-xs font-semibold text-[#9A6B42]">
              <Plus className="h-3.5 w-3.5" />
              Creating New Profile
            </span>
          )}
        </div>
      )}

      {savedNotice && (
        <div className="mt-6 flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-700" />
            <span>{savedNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setRoute('compare')}
            className="rounded-full bg-emerald-800 px-4 py-1.5 text-xs font-semibold text-white"
          >
            View My Brand Sizes
          </button>
        </div>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Measurement Form */}
        <form
          onSubmit={handleSubmit}
          className="rounded-3xl border border-[#E6DFD5] bg-white p-6 shadow-xs sm:p-8 lg:col-span-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E6DFD5] pb-5">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#6E6A63]">
                Category:
              </span>
              {(['men', 'women'] as GenderCategory[]).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, genderCategory: g }))}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold capitalize transition ${
                    form.genderCategory === g
                      ? 'bg-[#1C1B19] text-[#FAF8F5]'
                      : 'border border-[#D6CFC5] bg-[#FAF8F5] text-[#3A3733]'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>

            {/* Unit Toggle (cm initial default) */}
            <div className="flex items-center gap-1 rounded-full border border-[#D6CFC5] bg-[#FAF8F5] p-1 text-xs font-semibold">
              {(['cm', 'in'] as MeasurementUnit[]).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => handleUnitToggle(u)}
                  className={`rounded-full px-3.5 py-1 uppercase transition ${
                    form.unit === u ? 'bg-[#1C1B19] text-[#FAF8F5]' : 'text-[#6E6A63]'
                  }`}
                >
                  {u}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#3A3733]">
                Profile Name <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                value={form.profileName}
                onChange={(e) => setForm((prev) => ({ ...prev, profileName: e.target.value }))}
                placeholder="e.g., Arjun — Shirts"
                className="mt-1.5 w-full rounded-xl border border-[#D6CFC5] bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-[#1C1B19] focus:border-[#1C1B19] focus:bg-white focus:outline-none"
              />
              {errors.profileName && (
                <p className="mt-1 text-xs text-rose-600">{errors.profileName}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#3A3733]">
                Preferred Fit
              </label>
              <select
                value={form.preferredFit}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, preferredFit: e.target.value as FitType }))
                }
                className="mt-1.5 w-full rounded-xl border border-[#D6CFC5] bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-[#1C1B19] focus:border-[#1C1B19] focus:bg-white focus:outline-none"
              >
                <option value="slim">Slim Fit (closer tailored cut)</option>
                <option value="regular">Regular Fit (balanced everyday)</option>
                <option value="relaxed">Relaxed Fit (extra room)</option>
                <option value="oversized">Oversized Fit (loose drape)</option>
              </select>
            </div>
          </div>

          {/* Gender-specific Shirt Fields */}
          <div className="mt-6">
            <h2 className="text-sm font-semibold uppercase tracking-widest text-[#9A6B42]">
              {form.genderCategory === 'men'
                ? "Men's Shirt Body Measurements"
                : "Women's Shirt Body Measurements"}
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {form.genderCategory === 'men' ? (
                <>
                  {renderInput('chest', 'Chest Circumference', true, form.unit === 'cm' ? 'e.g., 99' : 'e.g., 39')}
                  {renderInput('shoulder', 'Shoulder Width', false, form.unit === 'cm' ? 'e.g., 44.5' : 'e.g., 17.5')}
                  {renderInput('neck', 'Neck Circumference', false, form.unit === 'cm' ? 'e.g., 39.5' : 'e.g., 15.5')}
                  {renderInput('sleeve', 'Sleeve Length', false, form.unit === 'cm' ? 'e.g., 63' : 'e.g., 24.8')}
                  {renderInput('shirtLength', 'Shirt Length', false, form.unit === 'cm' ? 'e.g., 73' : 'e.g., 28.7')}
                  {renderInput('waist', 'Waist Circumference (Optional)', false, form.unit === 'cm' ? 'e.g., 84' : 'e.g., 33')}
                </>
              ) : (
                <>
                  {renderInput('bust', 'Bust Circumference', true, form.unit === 'cm' ? 'e.g., 89' : 'e.g., 35')}
                  {renderInput('shoulder', 'Shoulder Width', false, form.unit === 'cm' ? 'e.g., 38' : 'e.g., 15')}
                  {renderInput('waist', 'Waist Circumference', false, form.unit === 'cm' ? 'e.g., 72' : 'e.g., 28.3')}
                  {renderInput('sleeve', 'Sleeve Length', false, form.unit === 'cm' ? 'e.g., 58' : 'e.g., 22.8')}
                  {renderInput('shirtLength', 'Shirt Length', false, form.unit === 'cm' ? 'e.g., 64' : 'e.g., 25.2')}
                  {renderInput('hip', 'Hip Circumference (Optional)', false, form.unit === 'cm' ? 'e.g., 96' : 'e.g., 37.8')}
                </>
              )}
              {renderInput('height', 'Height (Optional)', false, form.unit === 'cm' ? 'e.g., 176' : 'e.g., 69.3')}
            </div>
          </div>

          <div className="mt-5">
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#3A3733]">
              Measurement Notes (Optional)
            </label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))}
              placeholder="e.g., Broad shoulders, prefer extra room around collar..."
              className="mt-1.5 w-full rounded-xl border border-[#D6CFC5] bg-[#FAF8F5] p-3 text-sm text-[#1C1B19] focus:border-[#1C1B19] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#E6DFD5] pt-5">
            {!creatingNew && activeProfile ? (
              <button
                type="button"
                onClick={() => deleteProfile(activeProfile.id)}
                className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 px-4 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete Profile</span>
              </button>
            ) : (
              <div />
            )}

            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-full bg-[#1C1B19] px-7 py-3 text-sm font-semibold text-[#FAF8F5] transition hover:bg-[#3A3733]"
            >
              <Save className="h-4 w-4" />
              <span>{creatingNew ? 'Save New Profile' : 'Save & Update Measurements'}</span>
            </button>
          </div>
        </form>

        {/* Measurement History Sidebar */}
        <aside className="space-y-6 lg:col-span-4">
          <div className="rounded-3xl border border-[#E6DFD5] bg-white p-6">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#1C1B19]">
              <History className="h-4 w-4 text-[#9A6B42]" />
              <span>Measurement History</span>
            </div>
            <p className="mt-1 text-xs text-[#6E6A63]">
              Every update is timestamped so you can track body measurement changes over time.
            </p>

            {profileHistory.length === 0 ? (
              <div className="mt-4 rounded-2xl border border-dashed border-[#D6CFC5] bg-[#FAF8F5] p-4 text-center text-xs text-[#6E6A63]">
                No saved measurement snapshots yet for this profile.
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {profileHistory.map((entry, idx) => (
                  <div
                    key={entry.id}
                    className="rounded-2xl border border-[#EFEAE2] bg-[#FAF8F5] p-3.5 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#1C1B19]">
                        {idx === 0 ? 'Current Snapshot' : `Record #${profileHistory.length - idx}`}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="text-[#6E6A63]">
                          {new Date(entry.recordedAt).toLocaleDateString()}
                        </span>
                        <button
                          type="button"
                          onClick={() => deleteMeasurementEntry(entry.id)}
                          title="Delete measurement record"
                          className="text-[#6E6A63] hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="mt-2 grid grid-cols-2 gap-1.5 text-[#3A3733]">
                      {entry.chest !== null && (
                        <span>Chest: {formatMeasurement(entry.chest, form.unit)}</span>
                      )}
                      {entry.bust !== null && (
                        <span>Bust: {formatMeasurement(entry.bust, form.unit)}</span>
                      )}
                      {entry.shoulder !== null && (
                        <span>Shoulder: {formatMeasurement(entry.shoulder, form.unit)}</span>
                      )}
                      {entry.neck !== null && (
                        <span>Neck: {formatMeasurement(entry.neck, form.unit)}</span>
                      )}
                      {entry.waist !== null && (
                        <span>Waist: {formatMeasurement(entry.waist, form.unit)}</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>

      <MeasurementGuideModal
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
        gender={form.genderCategory}
      />
    </div>
  );
};
