import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, Wand2 } from 'lucide-react';
import {
  CurriculumFormInput,
  JenjangPendidikan,
  KerangkaKurikulum,
  ModulAjarDocument,
  SchoolProfile,
} from '../types/curriculum';
import {
  ALOKASI_QUICK_OPTIONS,
  FASE_KELAS_BY_JENJANG,
  MAPEL_QUICK_OPTIONS,
  MODEL_PEMBELAJARAN_OPTIONS,
} from '../utils/defaults';
import { generateId } from '../utils/storage';

interface ModulGeneratorViewProps {
  school: SchoolProfile;
  onGenerated: (modul: ModulAjarDocument) => void;
}

const GENERATION_STEPS = [
  'Menyusun draf Modul Ajar, CP, TP & ATP',
  'Memeriksa keselarasan Taksonomi Bloom & durasi JP',
  'Memperbaiki otomatis kesalahan & menyempurnakan EYD',
];

export function ModulGeneratorView({ school, onGenerated }: ModulGeneratorViewProps) {
  const [form, setForm] = useState<CurriculumFormInput>({
    kerangkaKurikulum: 'Kurikulum Merdeka & Deep Learning (Kemendikdasmen)',
    jenjang: 'SMK (Sekolah Menengah Kejuruan)',
    faseKelas: 'Fase E (Kelas 10)',
    mapel: 'Matematika',
    alokasiWaktu: '2 JP x 45 Menit (1 Pertemuan)',
    topik: '',
    jurusanSmk: '',
    modelPembelajaran: 'Problem Based Learning (PBL)',
    catatanTambahan: '',
  });
  const [loading, setLoading] = useState(false);
  const [activeStep, setActiveStep] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    const validOptions = FASE_KELAS_BY_JENJANG[form.jenjang] || [];
    if (!validOptions.includes(form.faseKelas) && validOptions[0]) {
      setForm((prev) => ({ ...prev, faseKelas: validOptions[0] }));
    }
  }, [form.jenjang, form.faseKelas]);

  useEffect(() => {
    if (!loading) return;
    setActiveStep(0);
    const t1 = window.setTimeout(() => setActiveStep(1), 2800);
    const t2 = window.setTimeout(() => setActiveStep(2), 6200);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [loading]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.mapel.trim() || !form.topik.trim()) {
      setError('Mohon isi Mata Pelajaran dan Topik / Materi Pokok terlebih dahulu.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/generate/modul', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ form, schoolName: school.namaSekolah }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal menyusun Modul Ajar.');
      }
      const now = new Date().toISOString();
      const doc: ModulAjarDocument = {
        ...data.document,
        id: generateId('modul'),
        type: 'modul',
        createdAt: now,
        updatedAt: now,
      };
      onGenerated(doc);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan saat menghubungi server AI.');
    } finally {
      setLoading(false);
    }
  };

  const faseOptions = FASE_KELAS_BY_JENJANG[form.jenjang] || ['Fase E (Kelas 10)'];

  return (
    <div className="max-w-4xl space-y-6">
      <div className="border-b border-slate-200 pb-5">
        <p className="text-xs font-medium text-blue-900">Generator AI dengan Koreksi Otomatis</p>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-1 text-balance">
          Buat Modul Ajar Baru
        </h1>
        <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
          Setiap dokumen yang dihasilkan otomatis diaudit ulang oleh AI untuk memastikan kecocokan total JP,
          keselarasan CP–TP–ATP, serta ejaan baku sebelum ditampilkan di Edit & Pratinjau.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="rounded-xl border border-slate-200 bg-white p-5 sm:p-7 space-y-6">
        {/* Kerangka Kurikulum */}
        <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 space-y-2.5">
          <div>
            <label className="block text-sm font-semibold text-slate-900">Kerangka Kurikulum</label>
            <p className="text-xs text-slate-600 mt-0.5">
              Pilih standar sekolah umum (Kemendikdasmen) atau madrasah (Kemenag)
            </p>
          </div>
          <select
            value={form.kerangkaKurikulum}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                kerangkaKurikulum: e.target.value as KerangkaKurikulum,
              }))
            }
            className="w-full px-3.5 py-2.5 text-sm font-medium rounded-lg border border-slate-200 bg-white text-slate-900"
          >
            <option value="Kurikulum Merdeka & Deep Learning (Kemendikdasmen)">
              Kurikulum Merdeka & Deep Learning (Kemendikdasmen)
            </option>
            <option value="Kurikulum Merdeka Madrasah & KBC (Kemenag)">
              Kurikulum Merdeka Madrasah & KBC (Kemenag)
            </option>
          </select>
        </div>

        {/* Jenjang & Fase */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-sm font-medium text-slate-800 mb-1.5">Jenjang Pendidikan</label>
            <select
              value={form.jenjang}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  jenjang: e.target.value as JenjangPendidikan,
                }))
              }
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 bg-white text-slate-900"
            >
              <option value="SD / MI">SD / MI</option>
              <option value="SMP / MTs">SMP / MTs</option>
              <option value="SMA / MA">SMA / MA</option>
              <option value="SMK (Sekolah Menengah Kejuruan)">SMK (Sekolah Menengah Kejuruan)</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-800 mb-1.5">Fase & Kelas</label>
            <select
              value={form.faseKelas}
              onChange={(e) => setForm((prev) => ({ ...prev, faseKelas: e.target.value }))}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 bg-white text-slate-900"
            >
              {faseOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Konsentrasi SMK conditional field */}
        {form.jenjang.startsWith('SMK') && (
          <div>
            <label className="block text-sm font-medium text-slate-800 mb-1.5">
              Konsentrasi Keahlian / Jurusan SMK (Opsional)
            </label>
            <input
              type="text"
              value={form.jurusanSmk}
              onChange={(e) => setForm((prev) => ({ ...prev, jurusanSmk: e.target.value }))}
              placeholder="Contoh: Teknik Komputer dan Jaringan, Akuntansi, Otomotif"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400"
            />
          </div>
        )}

        {/* Mata Pelajaran + Quick buttons */}
        <div className="space-y-2.5">
          <label className="block text-sm font-medium text-slate-800">Mata Pelajaran</label>
          <input
            type="text"
            value={form.mapel}
            onChange={(e) => setForm((prev) => ({ ...prev, mapel: e.target.value }))}
            placeholder="Ketik atau pilih mata pelajaran"
            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400"
          />
          <div className="flex flex-wrap gap-2">
            {MAPEL_QUICK_OPTIONS.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, mapel: m }))}
                className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                  form.mapel === m
                    ? 'border-blue-900 bg-blue-50 text-blue-900'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        {/* Alokasi Waktu + Quick buttons */}
        <div className="space-y-2.5">
          <label className="block text-sm font-medium text-slate-800">Alokasi Waktu</label>
          <input
            type="text"
            value={form.alokasiWaktu}
            onChange={(e) => setForm((prev) => ({ ...prev, alokasiWaktu: e.target.value }))}
            placeholder="Contoh: 2 JP x 45 Menit (1 Pertemuan)"
            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400"
          />
          <div className="flex flex-wrap gap-2">
            {ALOKASI_QUICK_OPTIONS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  const mapped =
                    preset === '2 Pertemuan'
                      ? '2 JP x 45 Menit (2 Pertemuan)'
                      : `${preset.replace('m', ' Menit')} (1 Pertemuan)`;
                  setForm((prev) => ({ ...prev, alokasiWaktu: mapped }));
                }}
                className="px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        {/* Topik / Materi Pokok */}
        <div>
          <label className="block text-sm font-medium text-slate-800 mb-1.5">
            Topik / Materi Pokok
          </label>
          <input
            type="text"
            value={form.topik}
            onChange={(e) => setForm((prev) => ({ ...prev, topik: e.target.value }))}
            placeholder="Contoh: Pecahan Senilai dan Perbandingan Pecahan"
            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400"
          />
        </div>

        {/* Model Pembelajaran & Catatan */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-sm font-medium text-slate-800 mb-1.5">Model Pembelajaran</label>
            <select
              value={form.modelPembelajaran}
              onChange={(e) => setForm((prev) => ({ ...prev, modelPembelajaran: e.target.value }))}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 bg-white text-slate-900"
            >
              {MODEL_PEMBELAJARAN_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-800 mb-1.5">
              Catatan Tambahan (Opsional)
            </label>
            <input
              type="text"
              value={form.catatanTambahan}
              onChange={(e) => setForm((prev) => ({ ...prev, catatanTambahan: e.target.value }))}
              placeholder="Misal: fokus studi kasus lokal / praktik bengkel"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400"
            />
          </div>
        </div>

        {error && (
          <div className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {loading && (
          <div className="rounded-lg border border-blue-200 bg-blue-50/70 p-4 space-y-2">
            {GENERATION_STEPS.map((label, idx) => {
              const done = idx < activeStep;
              const current = idx === activeStep;
              return (
                <div key={label} className="flex items-center gap-2.5 text-xs">
                  {done ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  ) : current ? (
                    <Loader2 className="w-4 h-4 text-blue-900 animate-spin shrink-0" />
                  ) : (
                    <span className="w-4 h-4 rounded-full border border-slate-300 shrink-0" />
                  )}
                  <span className={done || current ? 'font-medium text-slate-900' : 'text-slate-500'}>
                    {label}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-100">
          <p className="text-xs text-slate-500">
            Kop Surat terhubung: <span className="font-medium text-slate-800">{school.namaSekolah || 'Belum diatur'}</span>
          </p>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-blue-900 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
            {loading ? 'Menyusun & Mengoreksi...' : 'Buat Modul dengan AI'}
          </button>
        </div>
      </form>
    </div>
  );
}
