import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  FileUp,
  History,
  Pencil,
  Plus,
  Save,
  ShieldCheck,
  Tag,
  Trash2,
} from 'lucide-react';
import { useFitMatch } from '../context/FitMatchContext';
import {
  ChartMeasurementType,
  FitType,
  GenderCategory,
  MeasurementUnit,
  SizeChart,
  SizeChartEntry,
} from '../types/fitmatch';
import { formatFeedbackLabel, isAuthorizedAdmin, parseCsvSizeChart } from '../services/dataService';
import { toCm } from '../lib/units';

type AdminTab = 'brands' | 'charts' | 'categories' | 'analytics';

export const AdminDashboardPage: React.FC = () => {
  const {
    currentUser,
    setRoute,
    brands,
    categories,
    sizeCharts,
    chartVersions,
    recommendations,
    feedbackList,
    upsertBrand,
    toggleBrandActive,
    addCategory,
    toggleCategoryActive,
    upsertSizeChart,
    verifySizeChart,
    addChartEntries,
  } = useFitMatch();

  const [tab, setTab] = useState<AdminTab>('charts');

  // Brand form state
  const [newBrandName, setNewBrandName] = useState('');
  const [newBrandUrl, setNewBrandUrl] = useState('');
  const [newBrandOrigin, setNewBrandOrigin] = useState('India');
  const [newBrandGenders, setNewBrandGenders] = useState<GenderCategory[]>(['men', 'women']);

  // Category form state
  const [newCatName, setNewCatName] = useState('');

  // Chart / CSV upload state
  const [selectedChartId, setSelectedChartId] = useState<string>(sizeCharts[0]?.id ?? '');
  const [csvText, setCsvText] = useState(
    'size_label,chest_min,chest_max,waist_min,waist_max,shoulder,neck\nS,88,94,74,78,43,38.5\nM,95,101,80,84,45,40\nL,102,108,86,90,47,42'
  );
  const [csvMeasurementType, setCsvMeasurementType] = useState<ChartMeasurementType>('body');
  const [csvInputUnit, setCsvInputUnit] = useState<MeasurementUnit>('cm');
  const [csvStatusMsg, setCsvStatusMsg] = useState<string | null>(null);

  // Inline row editor / quick add row state
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [rowFormUnit, setRowFormUnit] = useState<MeasurementUnit>('cm');
  const [rowForm, setRowForm] = useState({
    sizeLabel: '',
    primaryMin: '',
    primaryMax: '',
    waistMin: '',
    waistMax: '',
    shoulder: '',
    neck: '',
    sleeve: '',
    shirtLength: '',
  });

  // Create new chart state
  const [newChartBrandId, setNewChartBrandId] = useState<string>(brands[0]?.id ?? '');
  const [newChartGender, setNewChartGender] = useState<GenderCategory>('men');
  const [newChartFit, setNewChartFit] = useState<FitType>('regular');
  const [newChartSourceUrl, setNewChartSourceUrl] = useState('');

  if (!isAuthorizedAdmin(currentUser)) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <div className="rounded-3xl border border-[#E6DFD5] bg-white p-8 shadow-xs">
          <ShieldCheck className="mx-auto h-10 w-10 text-[#9A6B42]" />
          <h1 className="mt-3 font-editorial text-3xl font-semibold text-[#1C1B19]">
            Admin Access Only
          </h1>
          <p className="mt-2 text-sm text-[#6E6A63]">
            Please sign in with the authorized FitMatch administrator account to access the
            Admin Dashboard.
          </p>
          <button
            type="button"
            onClick={() => setRoute('auth')}
            className="mt-6 rounded-full bg-[#1C1B19] px-6 py-2.5 text-xs font-semibold text-[#FAF8F5]"
          >
            Go to Sign In
          </button>
        </div>
      </div>
    );
  }

  const verifiedChartsCount = sizeCharts.filter((c) => c.status === 'verified').length;
  const pendingChartsCount = sizeCharts.filter((c) => c.status === 'pending_verification').length;
  const completenessRatio = Math.round(
    (verifiedChartsCount / Math.max(sizeCharts.length, 1)) * 100
  );

  const inaccurateFeedback = feedbackList.filter(
    (f) => f.actualFit === 'too_tight' || f.actualFit === 'too_loose'
  );

  const selectedChart = sizeCharts.find((c) => c.id === selectedChartId);

  const handleAddBrand = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBrandName.trim()) return;
    upsertBrand({
      brandName: newBrandName.trim(),
      websiteUrl: newBrandUrl.trim() || 'https://example.com',
      originCountry: newBrandOrigin.trim() || 'India',
      sizingStandard: 'Alpha / cm',
      supportedGenderCategories: newBrandGenders.length > 0 ? newBrandGenders : ['men'],
      active: true,
    });
    setNewBrandName('');
    setNewBrandUrl('');
  };

  const handleCreatePendingChart = (e: React.FormEvent) => {
    e.preventDefault();
    const chart: SizeChart = {
      id: `chart-${Date.now()}`,
      brandId: newChartBrandId,
      categoryId: categories[0]?.id ?? 'cat-shirts',
      genderCategory: newChartGender,
      fitType: newChartFit,
      sourceUrl: newChartSourceUrl.trim(),
      sourceType: 'official_brand_site',
      verificationDate: null,
      status: 'pending_verification',
      versionNumber: 1,
      notes: 'Created in Admin Console — awaiting entry upload and verification.',
      entries: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    upsertSizeChart(chart);
    setSelectedChartId(chart.id);
    setNewChartSourceUrl('');
  };

  const handleCsvImport = () => {
    setCsvStatusMsg(null);
    if (!selectedChartId) return;
    const { entries, errors } = parseCsvSizeChart(
      csvText,
      selectedChartId,
      csvMeasurementType,
      csvInputUnit
    );
    if (errors.length > 0) {
      setCsvStatusMsg(`Import errors: ${errors.join(' ')}`);
      return;
    }
    addChartEntries(selectedChartId, entries);
    setCsvStatusMsg(
      `Imported ${entries.length} size rows (${csvInputUnit} normalized to cm). Chart remains unverified until approved.`
    );
  };

  const startEditRow = (entry: SizeChartEntry) => {
    const isWomen = selectedChart?.genderCategory === 'women';
    setEditingEntryId(entry.id);
    setRowFormUnit('cm');
    setRowForm({
      sizeLabel: entry.sizeLabel,
      primaryMin: String((isWomen ? entry.bustMin : entry.chestMin) ?? ''),
      primaryMax: String((isWomen ? entry.bustMax : entry.chestMax) ?? ''),
      waistMin: String(entry.waistMin ?? ''),
      waistMax: String(entry.waistMax ?? ''),
      shoulder: String(entry.shoulder ?? ''),
      neck: String(entry.neck ?? ''),
      sleeve: String(entry.sleeve ?? ''),
      shirtLength: String(entry.shirtLength ?? ''),
    });
  };

  const parseRowVal = (val: string): number | null => {
    if (!val.trim()) return null;
    const n = Number(val);
    if (Number.isNaN(n)) return null;
    return toCm(n, rowFormUnit);
  };

  const handleSaveRow = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedChart || !rowForm.sizeLabel.trim()) return;
    const isWomen = selectedChart.genderCategory === 'women';
    const pMin = parseRowVal(rowForm.primaryMin);
    const pMax = parseRowVal(rowForm.primaryMax) ?? pMin;
    const wMin = parseRowVal(rowForm.waistMin);
    const wMax = parseRowVal(rowForm.waistMax) ?? wMin;

    const updatedPayload: Omit<SizeChartEntry, 'id' | 'sortOrder'> = {
      sizeChartId: selectedChart.id,
      sizeLabel: rowForm.sizeLabel.trim(),
      chestMin: isWomen ? null : pMin,
      chestMax: isWomen ? null : pMax,
      bustMin: isWomen ? pMin : null,
      bustMax: isWomen ? pMax : null,
      waistMin: wMin,
      waistMax: wMax,
      shoulder: parseRowVal(rowForm.shoulder),
      neck: parseRowVal(rowForm.neck),
      sleeve: parseRowVal(rowForm.sleeve),
      shirtLength: parseRowVal(rowForm.shirtLength),
      measurementType: selectedChart.entries[0]?.measurementType ?? 'body',
    };

    if (editingEntryId) {
      const nextEntries = selectedChart.entries.map((item) =>
        item.id === editingEntryId ? { ...item, ...updatedPayload } : item
      );
      addChartEntries(selectedChart.id, nextEntries);
      setEditingEntryId(null);
    } else {
      const newEntry: SizeChartEntry = {
        ...updatedPayload,
        id: `${selectedChart.id}-row-${Date.now()}`,
        sortOrder: selectedChart.entries.length + 1,
      };
      addChartEntries(selectedChart.id, [...selectedChart.entries, newEntry]);
    }

    setRowForm({
      sizeLabel: '',
      primaryMin: '',
      primaryMax: '',
      waistMin: '',
      waistMax: '',
      shoulder: '',
      neck: '',
      sleeve: '',
      shirtLength: '',
    });
  };

  const handleDeleteRow = (entryId: string) => {
    if (!selectedChart) return;
    addChartEntries(
      selectedChart.id,
      selectedChart.entries.filter((e) => e.id !== entryId)
    );
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#E6DFD5] pb-6 md:flex-row md:items-end">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-[#9A6B42]">
            Sizing Governance &amp; Verification
          </span>
          <h1 className="mt-1 font-editorial text-4xl font-semibold text-[#1C1B19]">
            Admin Dashboard
          </h1>
          <p className="mt-1.5 text-sm text-[#6E6A63]">
            Manage brands, add or edit Waist/Chest/Shoulder measurements, upload CSV charts, and
            approve verified data.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3 text-center text-xs">
          <div className="rounded-2xl border border-[#E6DFD5] bg-white px-4 py-2.5">
            <div className="text-[#6E6A63]">Active Brands</div>
            <div className="mt-0.5 text-lg font-semibold text-[#1C1B19]">
              {brands.filter((b) => b.active).length} / {brands.length}
            </div>
          </div>
          <div className="rounded-2xl border border-[#E6DFD5] bg-white px-4 py-2.5">
            <div className="text-[#6E6A63]">Verified Charts</div>
            <div className="mt-0.5 text-lg font-semibold text-emerald-700">
              {verifiedChartsCount} ({completenessRatio}%)
            </div>
          </div>
          <div className="rounded-2xl border border-[#E6DFD5] bg-white px-4 py-2.5">
            <div className="text-[#6E6A63]">Pending Review</div>
            <div className="mt-0.5 text-lg font-semibold text-amber-700">{pendingChartsCount}</div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-2">
        {(
          [
            ['brands', `Brands (${brands.length})`, <Database className="h-4 w-4" />],
            ['charts', 'Size Charts & CSV', <FileUp className="h-4 w-4" />],
            ['categories', 'Categories', <Tag className="h-4 w-4" />],
            ['analytics', 'Stats & Fit Feedback', <ShieldCheck className="h-4 w-4" />],
          ] as Array<[AdminTab, string, React.ReactNode]>
        ).map(([id, label, icon]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition ${
              tab === id
                ? 'bg-[#1C1B19] text-[#FAF8F5]'
                : 'border border-[#D6CFC5] bg-white text-[#3A3733] hover:border-[#1C1B19]'
            }`}
          >
            {icon}
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: BRANDS */}
      {tab === 'brands' && (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleAddBrand}
            className="h-fit rounded-3xl border border-[#E6DFD5] bg-white p-6 lg:col-span-4"
          >
            <h2 className="text-lg font-semibold text-[#1C1B19]">Add New Brand</h2>
            <div className="mt-4 space-y-3 text-xs">
              <div>
                <label className="font-semibold text-[#3A3733]">Brand Name *</label>
                <input
                  type="text"
                  required
                  value={newBrandName}
                  onChange={(e) => setNewBrandName(e.target.value)}
                  placeholder="e.g., Marks & Spencer"
                  className="mt-1 w-full rounded-xl border border-[#D6CFC5] bg-[#FAF8F5] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="font-semibold text-[#3A3733]">Official Website URL</label>
                <input
                  type="url"
                  value={newBrandUrl}
                  onChange={(e) => setNewBrandUrl(e.target.value)}
                  placeholder="https://..."
                  className="mt-1 w-full rounded-xl border border-[#D6CFC5] bg-[#FAF8F5] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="font-semibold text-[#3A3733]">Origin Country</label>
                <input
                  type="text"
                  value={newBrandOrigin}
                  onChange={(e) => setNewBrandOrigin(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#D6CFC5] bg-[#FAF8F5] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="font-semibold text-[#3A3733]">Supported Genders</label>
                <div className="mt-1.5 flex gap-3">
                  {(['men', 'women'] as GenderCategory[]).map((g) => (
                    <label key={g} className="inline-flex items-center gap-1.5 capitalize">
                      <input
                        type="checkbox"
                        checked={newBrandGenders.includes(g)}
                        onChange={(e) => {
                          if (e.target.checked) setNewBrandGenders([...newBrandGenders, g]);
                          else setNewBrandGenders(newBrandGenders.filter((x) => x !== g));
                        }}
                      />
                      <span>{g}</span>
                    </label>
                  ))}
                </div>
              </div>
              <button
                type="submit"
                className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-full bg-[#1C1B19] py-2.5 text-xs font-semibold text-[#FAF8F5]"
              >
                <Plus className="h-4 w-4" />
                <span>Add Brand</span>
              </button>
            </div>
          </form>

          <div className="overflow-hidden rounded-3xl border border-[#E6DFD5] bg-white lg:col-span-8">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E6DFD5] bg-[#FAF8F5] uppercase text-[#6E6A63]">
                  <tr>
                    <th className="px-5 py-3.5">Brand</th>
                    <th className="px-5 py-3.5">Genders</th>
                    <th className="px-5 py-3.5">Standard</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFEAE2]">
                  {brands.map((b) => (
                    <tr key={b.id}>
                      <td className="px-5 py-3.5 font-semibold text-[#1C1B19]">{b.brandName}</td>
                      <td className="px-5 py-3.5 capitalize text-[#6E6A63]">
                        {b.supportedGenderCategories.join(', ')}
                      </td>
                      <td className="px-5 py-3.5 text-[#6E6A63]">{b.sizingStandard}</td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 font-medium ${
                            b.active
                              ? 'bg-emerald-50 text-emerald-800'
                              : 'bg-zinc-100 text-zinc-600'
                          }`}
                        >
                          {b.active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => toggleBrandActive(b.id)}
                          className="rounded-full border border-[#D6CFC5] px-3 py-1 font-semibold text-[#1C1B19] hover:border-[#1C1B19]"
                        >
                          {b.active ? 'Deactivate' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: SIZE CHARTS & CSV UPLOAD */}
      {tab === 'charts' && (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-5">
            <div className="rounded-3xl border border-[#E6DFD5] bg-white p-6">
              <h2 className="text-lg font-semibold text-[#1C1B19]">Select Size Chart to Audit</h2>
              <select
                value={selectedChartId}
                onChange={(e) => {
                  setSelectedChartId(e.target.value);
                  setEditingEntryId(null);
                }}
                className="mt-3 w-full rounded-xl border border-[#D6CFC5] bg-[#FAF8F5] px-3 py-2.5 text-sm"
              >
                {sizeCharts.map((c) => {
                  const brandName = brands.find((b) => b.id === c.brandId)?.brandName ?? c.brandId;
                  return (
                    <option key={c.id} value={c.id}>
                      {brandName} — {c.genderCategory.toUpperCase()} ({c.status})
                    </option>
                  );
                })}
              </select>

              {selectedChart && (
                <div className="mt-4 rounded-2xl border border-[#EFEAE2] bg-[#FAF8F5] p-4 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#1C1B19]">
                      Version {selectedChart.versionNumber} · {selectedChart.entries.length} sizes
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-semibold ${
                        selectedChart.status === 'verified'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {selectedChart.status}
                    </span>
                  </div>
                  <p className="mt-2 text-[#6E6A63]">{selectedChart.notes}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        verifySizeChart(selectedChart.id, selectedChart.status !== 'verified')
                      }
                      className="rounded-full bg-[#1C1B19] px-4 py-1.5 font-semibold text-[#FAF8F5]"
                    >
                      {selectedChart.status === 'verified'
                        ? 'Revert to Pending'
                        : 'Approve & Mark Verified'}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Direct Row Add / Edit Form (Including Waist!) */}
            {selectedChart && (
              <form
                onSubmit={handleSaveRow}
                className="rounded-3xl border border-[#E6DFD5] bg-white p-6 text-xs"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold uppercase tracking-wider text-[#1C1B19]">
                    {editingEntryId ? 'Edit Size Row' : 'Add Size Row (with Waist)'}
                  </h3>
                  <div className="flex rounded-full border border-[#D6CFC5] bg-[#FAF8F5] p-0.5 font-semibold">
                    {(['cm', 'in'] as MeasurementUnit[]).map((u) => (
                      <button
                        key={u}
                        type="button"
                        onClick={() => setRowFormUnit(u)}
                        className={`rounded-full px-2.5 py-0.5 uppercase ${
                          rowFormUnit === u ? 'bg-[#1C1B19] text-[#FAF8F5]' : 'text-[#6E6A63]'
                        }`}
                      >
                        {u}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2">
                  <div>
                    <label className="font-semibold text-[#3A3733]">Size *</label>
                    <input
                      type="text"
                      required
                      value={rowForm.sizeLabel}
                      onChange={(e) => setRowForm({ ...rowForm, sizeLabel: e.target.value })}
                      placeholder="e.g. M"
                      className="mt-1 w-full rounded-lg border border-[#D6CFC5] bg-[#FAF8F5] px-2.5 py-1.5"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-[#3A3733]">
                      {selectedChart.genderCategory === 'women' ? 'Bust Min' : 'Chest Min'} ({rowFormUnit})
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={rowForm.primaryMin}
                      onChange={(e) => setRowForm({ ...rowForm, primaryMin: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-[#D6CFC5] bg-[#FAF8F5] px-2.5 py-1.5"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-[#3A3733]">
                      {selectedChart.genderCategory === 'women' ? 'Bust Max' : 'Chest Max'} ({rowFormUnit})
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={rowForm.primaryMax}
                      onChange={(e) => setRowForm({ ...rowForm, primaryMax: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-[#D6CFC5] bg-[#FAF8F5] px-2.5 py-1.5"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-[#9A6B42]">Waist Min ({rowFormUnit})</label>
                    <input
                      type="number"
                      step="0.1"
                      value={rowForm.waistMin}
                      onChange={(e) => setRowForm({ ...rowForm, waistMin: e.target.value })}
                      placeholder="e.g. 76"
                      className="mt-1 w-full rounded-lg border border-[#D6CFC5] bg-[#FAF8F5] px-2.5 py-1.5"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-[#9A6B42]">Waist Max ({rowFormUnit})</label>
                    <input
                      type="number"
                      step="0.1"
                      value={rowForm.waistMax}
                      onChange={(e) => setRowForm({ ...rowForm, waistMax: e.target.value })}
                      placeholder="e.g. 80"
                      className="mt-1 w-full rounded-lg border border-[#D6CFC5] bg-[#FAF8F5] px-2.5 py-1.5"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-[#3A3733]">Shoulder ({rowFormUnit})</label>
                    <input
                      type="number"
                      step="0.1"
                      value={rowForm.shoulder}
                      onChange={(e) => setRowForm({ ...rowForm, shoulder: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-[#D6CFC5] bg-[#FAF8F5] px-2.5 py-1.5"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-[#3A3733]">Neck ({rowFormUnit})</label>
                    <input
                      type="number"
                      step="0.1"
                      value={rowForm.neck}
                      onChange={(e) => setRowForm({ ...rowForm, neck: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-[#D6CFC5] bg-[#FAF8F5] px-2.5 py-1.5"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-[#3A3733]">Sleeve ({rowFormUnit})</label>
                    <input
                      type="number"
                      step="0.1"
                      value={rowForm.sleeve}
                      onChange={(e) => setRowForm({ ...rowForm, sleeve: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-[#D6CFC5] bg-[#FAF8F5] px-2.5 py-1.5"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-[#3A3733]">Length ({rowFormUnit})</label>
                    <input
                      type="number"
                      step="0.1"
                      value={rowForm.shirtLength}
                      onChange={(e) => setRowForm({ ...rowForm, shirtLength: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-[#D6CFC5] bg-[#FAF8F5] px-2.5 py-1.5"
                    />
                  </div>
                </div>

                <div className="mt-3 flex gap-2">
                  <button
                    type="submit"
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#1C1B19] py-2 font-semibold text-[#FAF8F5]"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>{editingEntryId ? 'Update Row' : 'Add Size Row'}</span>
                  </button>
                  {editingEntryId && (
                    <button
                      type="button"
                      onClick={() => setEditingEntryId(null)}
                      className="rounded-full border border-[#D6CFC5] px-4 py-2 font-semibold text-[#6E6A63]"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            )}

            {/* CSV Uploader */}
            <div className="rounded-3xl border border-[#E6DFD5] bg-white p-6">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold uppercase tracking-wider text-[#1C1B19]">
                  Upload CSV Size Chart
                </h3>
                <div className="flex rounded-full border border-[#D6CFC5] bg-[#FAF8F5] p-0.5 text-xs font-semibold">
                  {(['cm', 'in'] as MeasurementUnit[]).map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => setCsvInputUnit(u)}
                      className={`rounded-full px-2.5 py-0.5 uppercase ${
                        csvInputUnit === u ? 'bg-[#1C1B19] text-[#FAF8F5]' : 'text-[#6E6A63]'
                      }`}
                    >
                      {u}
                    </button>
                  ))}
                </div>
              </div>
              <p className="mt-1 text-xs text-[#6E6A63]">
                Supported columns: <code className="text-[#1C1B19]">size_label</code>,{' '}
                <code>chest_min</code>, <code>chest_max</code>, <code>bust_min</code>,{' '}
                <code>bust_max</code>, <strong><code>waist_min</code></strong>,{' '}
                <strong><code>waist_max</code></strong>, <code>shoulder</code>, <code>neck</code>,{' '}
                <code>sleeve</code>, <code>shirt_length</code>.
              </p>

              <div className="mt-3 flex flex-wrap gap-2 text-xs">
                {(['body', 'garment'] as ChartMeasurementType[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setCsvMeasurementType(t)}
                    className={`rounded-full px-3 py-1 font-semibold capitalize ${
                      csvMeasurementType === t
                        ? 'bg-[#1C1B19] text-[#FAF8F5]'
                        : 'border border-[#D6CFC5] bg-[#FAF8F5]'
                    }`}
                  >
                    {t} specs
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setCsvInputUnit('cm');
                    setCsvText(
                      'size_label,bust_min,bust_max,waist_min,waist_max,shoulder\nXS,80,83,64,67,35\nS,84,87,68,71,36\nM,88,92,72,76,37.5\nL,93,97,77,81,39'
                    );
                  }}
                  className="rounded-full border border-[#D6CFC5] bg-white px-3 py-1 font-medium text-[#3A3733] hover:border-[#1C1B19]"
                >
                  Women CSV Template
                </button>
              </div>
              <textarea
                rows={5}
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                className="mt-3 w-full rounded-xl border border-[#D6CFC5] bg-[#FAF8F5] p-3 font-mono text-xs"
              />
              {csvStatusMsg && (
                <p className="mt-2 text-xs font-medium text-[#1C1B19]">{csvStatusMsg}</p>
              )}
              <button
                type="button"
                onClick={handleCsvImport}
                className="mt-3 w-full rounded-full bg-[#1C1B19] py-2.5 text-xs font-semibold text-[#FAF8F5]"
              >
                Import CSV Into Selected Chart
              </button>
            </div>

            {/* Create New Draft Chart */}
            <form
              onSubmit={handleCreatePendingChart}
              className="rounded-3xl border border-[#E6DFD5] bg-white p-6 text-xs"
            >
              <h3 className="text-sm font-semibold uppercase tracking-wider text-[#1C1B19]">
                New Draft Size Chart
              </h3>
              <div className="mt-3 grid grid-cols-2 gap-2.5">
                <select
                  value={newChartBrandId}
                  onChange={(e) => setNewChartBrandId(e.target.value)}
                  className="rounded-xl border border-[#D6CFC5] bg-[#FAF8F5] px-2.5 py-2"
                >
                  {brands.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.brandName}
                    </option>
                  ))}
                </select>
                <select
                  value={newChartGender}
                  onChange={(e) => setNewChartGender(e.target.value as GenderCategory)}
                  className="rounded-xl border border-[#D6CFC5] bg-[#FAF8F5] px-2.5 py-2"
                >
                  <option value="men">Men</option>
                  <option value="women">Women</option>
                </select>
                <select
                  value={newChartFit}
                  onChange={(e) => setNewChartFit(e.target.value as FitType)}
                  className="rounded-xl border border-[#D6CFC5] bg-[#FAF8F5] px-2.5 py-2"
                >
                  <option value="regular">Regular</option>
                  <option value="slim">Slim</option>
                  <option value="relaxed">Relaxed</option>
                </select>
                <input
                  type="url"
                  placeholder="Official source URL"
                  value={newChartSourceUrl}
                  onChange={(e) => setNewChartSourceUrl(e.target.value)}
                  className="rounded-xl border border-[#D6CFC5] bg-[#FAF8F5] px-2.5 py-2"
                />
              </div>
              <button
                type="submit"
                className="mt-3 w-full rounded-full border border-[#1C1B19] py-2 font-semibold text-[#1C1B19]"
              >
                Create Pending Chart
              </button>
            </form>
          </div>

          {/* Selected Chart Entries Table + Version History */}
          <div className="space-y-6 lg:col-span-7">
            <div className="overflow-hidden rounded-3xl border border-[#E6DFD5] bg-white">
              <div className="flex items-center justify-between border-b border-[#E6DFD5] px-6 py-4">
                <span className="text-sm font-semibold text-[#1C1B19]">
                  Chart Entries (Normalized cm)
                </span>
                <span className="text-xs text-[#6E6A63]">Click pencil to edit Waist / values</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E6DFD5] bg-[#FAF8F5] uppercase text-[#6E6A63]">
                    <tr>
                      <th className="px-4 py-3">Size</th>
                      <th className="px-4 py-3">Chest / Bust</th>
                      <th className="px-4 py-3">Waist</th>
                      <th className="px-4 py-3">Shoulder</th>
                      <th className="px-4 py-3">Neck</th>
                      <th className="px-4 py-3">Type</th>
                      <th className="px-4 py-3 text-right">Edit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFEAE2]">
                    {(selectedChart?.entries ?? []).map((e) => (
                      <tr key={e.id} className="hover:bg-[#FAF8F5]">
                        <td className="px-4 py-3 font-semibold text-[#1C1B19]">{e.sizeLabel}</td>
                        <td className="px-4 py-3">
                          {e.chestMin !== null
                            ? e.chestMax && e.chestMax !== e.chestMin
                              ? `${e.chestMin}–${e.chestMax}`
                              : `${e.chestMin}`
                            : e.bustMin !== null
                              ? e.bustMax && e.bustMax !== e.bustMin
                                ? `${e.bustMin}–${e.bustMax}`
                                : `${e.bustMin}`
                              : '—'}
                        </td>
                        <td className="px-4 py-3">
                          {e.waistMin !== null
                            ? e.waistMax && e.waistMax !== e.waistMin
                              ? `${e.waistMin}–${e.waistMax}`
                              : `${e.waistMin}`
                            : '—'}
                        </td>
                        <td className="px-4 py-3">{e.shoulder ?? '—'}</td>
                        <td className="px-4 py-3">{e.neck ?? '—'}</td>
                        <td className="px-4 py-3 capitalize">{e.measurementType}</td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => startEditRow(e)}
                              title="Edit row"
                              className="rounded-lg border border-[#D6CFC5] p-1 text-[#1C1B19] hover:bg-[#EFEAE2]"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteRow(e.id)}
                              title="Delete row"
                              className="rounded-lg border border-rose-200 p-1 text-rose-700 hover:bg-rose-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="rounded-3xl border border-[#E6DFD5] bg-white p-6">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#1C1B19]">
                <History className="h-4 w-4 text-[#9A6B42]" />
                <span>Historical Chart Versions ({chartVersions.length})</span>
              </div>
              {chartVersions.length === 0 ? (
                <p className="mt-2 text-xs text-[#6E6A63]">
                  Previous snapshots appear automatically whenever a chart is edited or imported.
                </p>
              ) : (
                <div className="mt-3 space-y-2 text-xs">
                  {chartVersions.slice(0, 5).map((v) => (
                    <div
                      key={v.id}
                      className="flex items-center justify-between rounded-xl bg-[#FAF8F5] px-3.5 py-2"
                    >
                      <span>
                        Chart {v.sizeChartId} · v{v.versionNumber}
                      </span>
                      <span className="text-[#6E6A63]">
                        Archived {new Date(v.archivedAt).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: CATEGORIES */}
      {tab === 'categories' && (
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <div className="rounded-3xl border border-[#E6DFD5] bg-white p-6">
            <h2 className="text-lg font-semibold text-[#1C1B19]">Clothing Categories</h2>
            <div className="mt-4 space-y-2.5">
              {categories.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between rounded-2xl border border-[#EFEAE2] bg-[#FAF8F5] px-4 py-3 text-sm"
                >
                  <span className="font-medium text-[#1C1B19]">{c.categoryName}</span>
                  <button
                    type="button"
                    onClick={() => toggleCategoryActive(c.id)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      c.active ? 'bg-emerald-100 text-emerald-800' : 'bg-zinc-200 text-zinc-700'
                    }`}
                  >
                    {c.active ? 'Enabled' : 'Disabled'}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="h-fit rounded-3xl border border-[#E6DFD5] bg-white p-6">
            <h2 className="text-lg font-semibold text-[#1C1B19]">Add Future Category</h2>
            <p className="mt-1 text-xs text-[#6E6A63]">
              Expand FitMatch beyond shirts to jeans, dresses, jackets, or ethnic wear.
            </p>
            <div className="mt-4 flex gap-2">
              <input
                type="text"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="e.g., Denim & Jeans"
                className="flex-1 rounded-xl border border-[#D6CFC5] bg-[#FAF8F5] px-3.5 py-2 text-sm"
              />
              <button
                type="button"
                onClick={() => {
                  addCategory(newCatName);
                  setNewCatName('');
                }}
                className="rounded-full bg-[#1C1B19] px-5 py-2 text-xs font-semibold text-[#FAF8F5]"
              >
                Add
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: ANALYTICS & FEEDBACK */}
      {tab === 'analytics' && (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <div className="rounded-3xl border border-[#E6DFD5] bg-white p-6">
            <h2 className="text-lg font-semibold text-[#1C1B19]">
              Recommendation &amp; Completeness Overview
            </h2>
            <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-2xl bg-[#FAF8F5] p-4">
                <div className="text-[#6E6A63]">Saved Recommendations</div>
                <div className="mt-1 text-2xl font-semibold text-[#1C1B19]">
                  {recommendations.length}
                </div>
              </div>
              <div className="rounded-2xl bg-[#FAF8F5] p-4">
                <div className="text-[#6E6A63]">User Fit Feedback</div>
                <div className="mt-1 text-2xl font-semibold text-[#1C1B19]">
                  {feedbackList.length}
                </div>
              </div>
              <div className="rounded-2xl bg-[#FAF8F5] p-4">
                <div className="text-[#6E6A63]">Flagged Fit Issues</div>
                <div className="mt-1 text-2xl font-semibold text-amber-700">
                  {inaccurateFeedback.length}
                </div>
              </div>
              <div className="rounded-2xl bg-[#FAF8F5] p-4">
                <div className="text-[#6E6A63]">Chart Coverage</div>
                <div className="mt-1 text-2xl font-semibold text-emerald-700">
                  {completenessRatio}%
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-[#E6DFD5] bg-white p-6">
            <h2 className="text-lg font-semibold text-[#1C1B19]">Recent User Fit Feedback</h2>
            {feedbackList.length === 0 ? (
              <p className="mt-3 text-xs text-[#6E6A63]">
                No fit feedback submitted yet. Users can submit feedback directly on any
                recommendation card.
              </p>
            ) : (
              <div className="mt-4 space-y-2.5 text-xs">
                {feedbackList.map((fb) => {
                  const isMismatch =
                    fb.actualFit === 'too_tight' || fb.actualFit === 'too_loose';
                  return (
                    <div
                      key={fb.id}
                      className="rounded-2xl border border-[#EFEAE2] bg-[#FAF8F5] p-3.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-[#1C1B19]">
                          {fb.brandName} · Size {fb.recommendedSize}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-medium ${
                            isMismatch
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {isMismatch ? (
                            <AlertTriangle className="h-3 w-3" />
                          ) : (
                            <CheckCircle2 className="h-3 w-3" />
                          )}
                          {formatFeedbackLabel(fb.actualFit)}
                        </span>
                      </div>
                      {fb.feedback && <p className="mt-1.5 text-[#6E6A63]">{fb.feedback}</p>}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
