import { BodyMeasurement, GenderCategory, MeasurementProfile, MeasurementUnit } from '../types/fitmatch';

const CM_PER_INCH = 2.54;

export function toCm(value: number, unit: MeasurementUnit): number {
  if (Number.isNaN(value)) return value;
  return unit === 'in' ? Number((value * CM_PER_INCH).toFixed(1)) : Number(value.toFixed(1));
}

export function fromCm(valueCm: number | null, unit: MeasurementUnit): number | null {
  if (valueCm === null || valueCm === undefined || Number.isNaN(valueCm)) return null;
  return unit === 'in' ? Number((valueCm / CM_PER_INCH).toFixed(1)) : Number(valueCm.toFixed(1));
}

export function formatMeasurement(valueCm: number | null, unit: MeasurementUnit): string {
  if (valueCm === null || valueCm === undefined) return '—';
  const converted = fromCm(valueCm, unit);
  return `${converted} ${unit}`;
}

export interface ValidationBounds {
  minCm: number;
  maxCm: number;
  label: string;
  requiredForGender?: GenderCategory;
}

export const MEASUREMENT_BOUNDS: Record<
  keyof Pick<
    BodyMeasurement,
    'chest' | 'bust' | 'shoulder' | 'neck' | 'sleeve' | 'shirtLength' | 'waist' | 'hip'
  > | 'height',
  ValidationBounds
> = {
  chest: { minCm: 65, maxCm: 165, label: 'Chest circumference', requiredForGender: 'men' },
  bust: { minCm: 65, maxCm: 165, label: 'Bust circumference', requiredForGender: 'women' },
  shoulder: { minCm: 30, maxCm: 68, label: 'Shoulder width' },
  neck: { minCm: 28, maxCm: 58, label: 'Neck circumference' },
  sleeve: { minCm: 40, maxCm: 88, label: 'Sleeve length' },
  shirtLength: { minCm: 42, maxCm: 105, label: 'Shirt length' },
  waist: { minCm: 50, maxCm: 155, label: 'Waist circumference' },
  hip: { minCm: 65, maxCm: 170, label: 'Hip circumference' },
  height: { minCm: 120, maxCm: 230, label: 'Height' },
};

export function validateMeasurementField(
  field: keyof typeof MEASUREMENT_BOUNDS,
  valueInCurrentUnit: string,
  unit: MeasurementUnit
): string | null {
  if (!valueInCurrentUnit.trim()) return null;
  const num = Number(valueInCurrentUnit);
  if (Number.isNaN(num) || num <= 0) {
    return `${MEASUREMENT_BOUNDS[field].label} must be a positive number.`;
  }
  const cm = toCm(num, unit);
  const { minCm, maxCm, label } = MEASUREMENT_BOUNDS[field];
  if (cm < minCm || cm > maxCm) {
    const minDisplay = fromCm(minCm, unit);
    const maxDisplay = fromCm(maxCm, unit);
    return `${label} must be between ${minDisplay} and ${maxDisplay} ${unit}.`;
  }
  return null;
}

export function calculateProfileCompleteness(
  profile: MeasurementProfile | null,
  measurement: BodyMeasurement | null
): { percentage: number; missingCore: string[]; filledCount: number; totalCount: number } {
  if (!profile || !measurement) {
    return { percentage: 0, missingCore: ['Primary body measurements'], filledCount: 0, totalCount: 6 };
  }

  const fields: Array<{ key: keyof BodyMeasurement; label: string }> =
    profile.genderCategory === 'men'
      ? [
          { key: 'chest', label: 'Chest circumference' },
          { key: 'shoulder', label: 'Shoulder width' },
          { key: 'neck', label: 'Neck circumference' },
          { key: 'sleeve', label: 'Sleeve length' },
          { key: 'shirtLength', label: 'Shirt length' },
          { key: 'waist', label: 'Waist circumference' },
        ]
      : [
          { key: 'bust', label: 'Bust circumference' },
          { key: 'shoulder', label: 'Shoulder width' },
          { key: 'waist', label: 'Waist circumference' },
          { key: 'sleeve', label: 'Sleeve length' },
          { key: 'shirtLength', label: 'Shirt length' },
          { key: 'hip', label: 'Hip circumference' },
        ];

  const missingCore: string[] = [];
  let filledCount = 0;

  for (const field of fields) {
    const val = measurement[field.key];
    if (typeof val === 'number' && val > 0) {
      filledCount += 1;
    } else {
      missingCore.push(field.label);
    }
  }

  const percentage = Math.round((filledCount / fields.length) * 100);
  return { percentage, missingCore, filledCount, totalCount: fields.length };
}
