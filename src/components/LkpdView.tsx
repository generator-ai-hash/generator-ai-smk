import { useEffect, useState } from 'react';
import { AlertCircle, Download, Loader2, Printer, Save, Wand2 } from 'lucide-react';
import {
  JenjangPendidikan,
  LkpdDocument,
  ModulAjarDocument,
  SchoolProfile,
} from '../types/curriculum';
import { FASE_KELAS_BY_JENJANG, MAPEL_QUICK_OPTIONS } from '../utils/defaults';
import { exportLkpdToDocx } from '../utils/docxExport';
import { generateId } from '../utils/storage';
import { AuditBanner } from './AuditBanner';
import { KopSuratHeader } from './KopSuratHeader';
import { SignatureBlock } from './SignatureBlock';

interface LkpdViewProps {
  school: SchoolProfile;
  sourceModul: ModulAjarDocument | null;
  activeLkpd: LkpdDocument | null;
  onUpdateLkpd: (doc: LkpdDocument) => void;
  onSaveToLibrary: (doc: LkpdDocument) => void;
}

export function LkpdView({
  school,
  sourceModul,
  activeLkpd,
  onUpdateLkpd,
  onSaveToLibrary,
}: LkpdViewProps) {
  const [jenjang, setJenjang] = useState<JenjangPendidikan>(
    (sourceModul?.identitas.jenjang as JenjangPendidikan) || 'SMK (Sekolah Menengah Kejuruan)'
  );
  const [faseKelas, setFaseKelas] = useState(sourceModul?.identitas.faseKelas || 'Fase E (Kelas 10)');
  const [mapel, setMapel] = useState(sourceModul?.identitas.mataPelajaran || 'Matematika');
  const [topik, setTopik] = useState(sourceModul?.identitas.topik || '');
  const [alokasiWaktu, setAlokasiWaktu] = useState(
    sourceModul?.identitas.alokasiWaktu || '2 JP x 45 Menit'
  );
  const [kelompokMode, setKelompokMode] = useState<'Individu' | 'Kelompok'>('Kelompok');
  const [showAnswerKey, setShowAnswerKey] = useState(false);
  const [loading, setLoading] = useState(false);
  const [auditing, setAuditing] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (sourceModul) {
      setJenjang(sourceModul.identitas.jenjang as JenjangPendidikan);
      setFaseKelas(sourceModul.identitas.faseKelas);
      setMapel(sourceModul.identitas.mataPelajaran);
      setTopik(sourceModul.identitas.topik);
      setAlokasiWaktu(sourceModul.identitas.alokasiWaktu);
    }
  }, [sourceModul]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mapel.trim() || !topik.trim()) {
      setError('Mata Pelajaran dan Topik LKPD wajib diisi.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/generate/lkpd', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          form: { jenjang, faseKelas, mapel, topik, alokasiWaktu, kelompokMode },
          sourceModul: sourceModul || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal membuat LKPD.');
      const now = new Date().toISOString();
      const doc: LkpdDocument = {
        ...data.document,
        id: generateId('lkpd'),
        type: 'lkpd',
        sourceModulId: sourceModul?.id,
        createdAt: now,
        updatedAt: now,
      };
      onUpdateLkpd(doc);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghubungi server AI.');
    } finally {
      setLoading(false);
    }
  };

  const handleReAudit = async () => {
    if (!activeLkpd) return;
    setAuditing(true);
    setError('');
    try {
      const res = await fetch('/api/audit-fix', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ docType: 'lkpd', document: activeLkpd }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal audit ulang LKPD.');
      onUpdateLkpd({
        ...activeLkpd,
        ...(data.fixedFields || {}),
        audit: data.audit,
        updatedAt: new Date().toISOString(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kendala saat audit.');
    } finally {
      setAuditing(false);
    }
  };

  const handleExport = async () => {
    if (!activeLkpd) return;
    setExporting(true);
    try {
      await exportLkpdToDocx(activeLkpd, school);
    } finally {
      setExporting(false);
    }
  };

  const faseOptions = FASE_KELAS_BY_JENJANG[jenjang] || ['Fase E (Kelas 10)'];

  return (
    <div className="space-y-6">
      <div className="no-print border-b border-slate-200 pb-5">
        <p className="text-xs font-medium text-blue-900">Lembar Kerja Peserta Didik Mandiri</p>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-1 text-balance">
          LKPD Terpisah
        </h1>
        <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
          Buat LKPD siap cetak dengan kolom identitas siswa, stimulus kontekstual, ruang jawaban, dan rubrik penilaian — otomatis menggunakan Kop Surat & Tanda Tangan Sekolah.
        </p>
      </div>

      {/* Form Generator */}
      <form
        onSubmit={handleGenerate}
        className="no-print rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4"
      >
        {sourceModul && (
          <p className="text-xs text-blue-900 bg-blue-50 border border-blue-200 rounded-lg px-3.5 py-2">
            Terhubung dengan Modul Ajar: <strong>{sourceModul.judul}</strong>
          </p>
        )}

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Jenjang</label>
            <select
              value={jenjang}
              onChange={(e) => {
                const next = e.target.value as JenjangPendidikan;
                setJenjang(next);
                setFaseKelas((FASE_KELAS_BY_JENJANG[next] || ['Fase E (Kelas 10)'])[0]);
              }}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white"
            >
              <option value="SD / MI">SD / MI</option>
              <option value="SMP / MTs">SMP / MTs</option>
              <option value="SMA / MA">SMA / MA</option>
              <option value="SMK (Sekolah Menengah Kejuruan)">SMK (Sekolah Menengah Kejuruan)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Fase & Kelas</label>
            <select
              value={faseKelas}
              onChange={(e) => setFaseKelas(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white"
            >
              {faseOptions.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Alokasi Waktu</label>
            <input
              type="text"
              value={alokasiWaktu}
              onChange={(e) => setAlokasiWaktu(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Mode Pengerjaan</label>
            <select
              value={kelompokMode}
              onChange={(e) => setKelompokMode(e.target.value as 'Individu' | 'Kelompok')}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white"
            >
              <option value="Kelompok">Kelompok</option>
              <option value="Individu">Individu</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700">Mata Pelajaran</label>
            <input
              type="text"
              value={mapel}
              onChange={(e) => setMapel(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white"
            />
            <div className="flex flex-wrap gap-1.5">
              {MAPEL_QUICK_OPTIONS.slice(0, 5).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMapel(m)}
                  className="px-2.5 py-1 text-[11px] font-medium rounded border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 whitespace-nowrap"
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Topik LKPD</label>
            <input
              type="text"
              value={topik}
              onChange={(e) => setTopik(e.target.value)}
              placeholder="Contoh: Analisis Studi Kasus Jaringan LAN Sederhana"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white"
            />
          </div>
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-900 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
            {loading ? 'Menyusun & Mengoreksi LKPD...' : 'Buat LKPD Terpisah'}
          </button>
        </div>
      </form>

      {/* Active LKPD Preview */}
      {activeLkpd && (
        <div className="space-y-4">
          <div className="no-print flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={showAnswerKey}
                onChange={(e) => setShowAnswerKey(e.target.checked)}
                className="rounded border-slate-300"
              />
              Tampilkan kunci pegangan guru
            </label>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onSaveToLibrary(activeLkpd);
                  setSavedFlag(true);
                  window.setTimeout(() => setSavedFlag(false), 1800);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg whitespace-nowrap"
              >
                <Save className="w-3.5 h-3.5" />
                {savedFlag ? 'Tersimpan' : 'Simpan'}
              </button>
              <button
                type="button"
                onClick={handleExport}
                disabled={exporting}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Word (.docx)
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-900 hover:bg-blue-800 rounded-lg whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5" />
                Cetak / PDF
              </button>
            </div>
          </div>

          <AuditBanner audit={activeLkpd.audit} onReAudit={handleReAudit} auditing={auditing} />

          <div className="print-sheet rounded-xl border border-slate-200 bg-white shadow-sm p-6 sm:p-10 font-doc text-slate-900 max-w-[210mm] mx-auto w-full">
            <KopSuratHeader school={school} />

            <div className="text-center mt-6 mb-5">
              <p className="text-xs font-sans font-semibold tracking-wider uppercase text-slate-600">
                Lembar Kerja Peserta Didik (LKPD)
              </p>
              <h2 className="text-xl font-bold mt-1">{activeLkpd.judul}</h2>
            </div>

            <table className="w-full border-collapse text-[12.5px] mb-6 font-sans">
              <tbody>
                <tr>
                  <td className="border border-slate-300 bg-slate-50 px-3 py-2 w-1/2">
                    <strong>Mata Pelajaran:</strong> {activeLkpd.identitas.mataPelajaran}
                  </td>
                  <td className="border border-slate-300 px-3 py-2 w-1/2">
                    <strong>{activeLkpd.identitas.kelompokMode === 'Kelompok' ? 'Kelompok / Anggota:' : 'Nama Siswa:'}</strong>{' '}
                    ...................................
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-300 bg-slate-50 px-3 py-2">
                    <strong>Fase / Kelas:</strong> {activeLkpd.identitas.faseKelas}
                  </td>
                  <td className="border border-slate-300 px-3 py-2">
                    <strong>Hari / Tanggal:</strong> ......................................
                  </td>
                </tr>
              </tbody>
            </table>

            <section className="mb-5 text-[13px] space-y-1.5 print-break-inside-avoid">
              <h3 className="text-xs font-sans font-bold uppercase text-blue-900 tracking-wide">
                A. Tujuan Pembelajaran
              </h3>
              <ul className="list-disc pl-5 space-y-1">
                {activeLkpd.tujuanPembelajaran.map((t, i) => (
                  <li key={i}>{t}</li>
                ))}
              </ul>
            </section>

            <section className="mb-5 text-[13px] space-y-1.5 print-break-inside-avoid">
              <h3 className="text-xs font-sans font-bold uppercase text-blue-900 tracking-wide">
                B. Petunjuk Kerja & Alat/Bahan
              </h3>
              <ol className="list-decimal pl-5 space-y-1">
                {activeLkpd.petunjukKerja.map((p, i) => (
                  <li key={i}>{p}</li>
                ))}
              </ol>
              <p className="pt-1">
                <strong className="font-sans">Alat & Bahan:</strong> {activeLkpd.alatDanBahan.join(', ')}
              </p>
            </section>

            <section className="mb-5 text-[13px] print-break-inside-avoid">
              <h3 className="text-xs font-sans font-bold uppercase text-blue-900 tracking-wide mb-1.5">
                C. Stimulus Kontekstual
              </h3>
              <div className="rounded-lg border border-slate-300 bg-slate-50/60 p-4 leading-relaxed">
                {activeLkpd.stimulusKontekstual}
              </div>
            </section>

            <section className="mb-6 text-[13px] space-y-4">
              <h3 className="text-xs font-sans font-bold uppercase text-blue-900 tracking-wide">
                D. Langkah Kegiatan & Tugas
              </h3>
              {activeLkpd.tugasDanLangkah.map((q) => (
                <div key={q.nomor} className="print-break-inside-avoid space-y-2">
                  <p className="leading-relaxed">
                    <strong className="font-sans">
                      {q.nomor}. [{q.jenis}]
                    </strong>{' '}
                    {q.instruksi}
                  </p>
                  <div className="space-y-4 pt-1">
                    {Array.from({ length: Math.min(6, Math.max(2, q.ruangJawabanBaris)) }).map((_, li) => (
                      <div key={li} className="border-b border-dotted border-slate-400 h-4" />
                    ))}
                  </div>
                  {showAnswerKey && q.kunciSingkat && (
                    <p className="text-xs font-sans text-emerald-800 bg-emerald-50 border border-emerald-200 rounded px-3 py-1.5">
                      <strong>Kunci Singkat:</strong> {q.kunciSingkat}
                    </p>
                  )}
                </div>
              ))}
            </section>

            <section className="mb-6 print-break-inside-avoid">
              <h3 className="text-xs font-sans font-bold uppercase text-blue-900 tracking-wide mb-2">
                E. Rubrik Penilaian
              </h3>
              <table className="w-full border-collapse text-[11.5px]">
                <thead>
                  <tr className="bg-slate-100 font-sans">
                    <th className="border border-slate-300 px-2 py-1.5 text-left">Aspek</th>
                    <th className="border border-slate-300 px-2 py-1.5 text-left">Sangat Baik</th>
                    <th className="border border-slate-300 px-2 py-1.5 text-left">Baik</th>
                    <th className="border border-slate-300 px-2 py-1.5 text-left">Cukup</th>
                    <th className="border border-slate-300 px-2 py-1.5 text-left">Perlu Bimbingan</th>
                  </tr>
                </thead>
                <tbody>
                  {activeLkpd.rubrikPenilaian.map((r, i) => (
                    <tr key={i}>
                      <td className="border border-slate-300 px-2 py-1.5 font-sans font-semibold">{r.aspek}</td>
                      <td className="border border-slate-300 px-2 py-1.5">{r.sangatBaik}</td>
                      <td className="border border-slate-300 px-2 py-1.5">{r.baik}</td>
                      <td className="border border-slate-300 px-2 py-1.5">{r.cukup}</td>
                      <td className="border border-slate-300 px-2 py-1.5">{r.perluBimbingan}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            <SignatureBlock school={school} />
          </div>
        </div>
      )}
    </div>
  );
}
