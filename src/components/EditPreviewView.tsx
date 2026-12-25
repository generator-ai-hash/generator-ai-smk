import { useState } from 'react';
import {
  AlertCircle,
  ClipboardList,
  Download,
  Eye,
  FilePlus2,
  PenLine,
  Printer,
  Save,
} from 'lucide-react';
import { ModulAjarDocument, SchoolProfile } from '../types/curriculum';
import { exportModulToDocx } from '../utils/docxExport';
import { AuditBanner } from './AuditBanner';
import { KopSuratHeader } from './KopSuratHeader';
import { SignatureBlock } from './SignatureBlock';

interface EditPreviewViewProps {
  modul: ModulAjarDocument | null;
  school: SchoolProfile;
  onUpdate: (next: ModulAjarDocument) => void;
  onSaveToLibrary: (doc: ModulAjarDocument) => void;
  onCreateNew: () => void;
  onOpenLkpdFromModul: (modul: ModulAjarDocument) => void;
}

export function EditPreviewView({
  modul,
  school,
  onUpdate,
  onSaveToLibrary,
  onCreateNew,
  onOpenLkpdFromModul,
}: EditPreviewViewProps) {
  const [viewMode, setViewMode] = useState<'split' | 'edit' | 'preview'>('split');
  const [auditing, setAuditing] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);
  const [error, setError] = useState('');

  if (!modul) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center max-w-xl mx-auto mt-8 space-y-4">
        <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
          <FilePlus2 className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-semibold text-slate-900">Belum ada Modul Ajar aktif</h2>
        <p className="text-sm text-slate-600">
          Buat modul baru dengan generator AI atau pilih salah satu dokumen dari Pustaka Modul untuk diedit dan dicetak.
        </p>
        <button
          type="button"
          onClick={onCreateNew}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-900 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap"
        >
          <FilePlus2 className="w-4 h-4" />
          Buat Modul Baru
        </button>
      </div>
    );
  }

  const totalDurasi = modul.kegiatanPembelajaran.reduce(
    (acc, step) => acc + (Number(step.durasiMenit) || 0),
    0
  );

  const handleSave = () => {
    onSaveToLibrary(modul);
    setSavedFlag(true);
    window.setTimeout(() => setSavedFlag(false), 1800);
  };

  const handleDocx = async () => {
    setExporting(true);
    setError('');
    try {
      await exportModulToDocx(modul, school);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengekspor file Word.');
    } finally {
      setExporting(false);
    }
  };

  const handleReAudit = async () => {
    setAuditing(true);
    setError('');
    try {
      const res = await fetch('/api/audit-fix', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ docType: 'modul', document: modul }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menjalankan audit AI.');
      const fixed = data.fixedFields || {};
      const nextSteps = Array.isArray(fixed.kegiatanPembelajaran)
        ? fixed.kegiatanPembelajaran
        : modul.kegiatanPembelajaran;
      const sum = nextSteps.reduce((a: number, s: { durasiMenit?: number }) => a + (Number(s.durasiMenit) || 0), 0);
      onUpdate({
        ...modul,
        ...fixed,
        identitas: { ...modul.identitas, totalMenit: sum || modul.identitas.totalMenit },
        audit: data.audit,
        updatedAt: new Date().toISOString(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kendala saat audit AI.');
    } finally {
      setAuditing(false);
    }
  };

  const updateStep = (idx: number, patch: Partial<ModulAjarDocument['kegiatanPembelajaran'][number]>) => {
    const nextSteps = modul.kegiatanPembelajaran.map((s, i) => (i === idx ? { ...s, ...patch } : s));
    onUpdate({
      ...modul,
      kegiatanPembelajaran: nextSteps,
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="no-print flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="min-w-0">
          <p className="text-xs text-slate-500">
            {modul.identitas.mataPelajaran} · {modul.identitas.faseKelas} ·{' '}
            <span className="font-mono tabular-nums">{totalDurasi} menit</span>
          </p>
          <h1 className="text-xl font-bold text-slate-900 truncate mt-0.5">{modul.judul}</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex items-center gap-0.5 p-1 bg-slate-100 rounded-lg mr-1">
            {([
              { id: 'split', label: 'Split' },
              { id: 'edit', label: 'Edit', icon: PenLine },
              { id: 'preview', label: 'Pratinjau', icon: Eye },
            ] as const).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setViewMode(item.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  viewMode === item.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onOpenLkpdFromModul(modul)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg whitespace-nowrap"
          >
            <ClipboardList className="w-3.5 h-3.5" />
            Buat LKPD
          </button>

          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg whitespace-nowrap"
          >
            <Save className="w-3.5 h-3.5" />
            {savedFlag ? 'Tersimpan' : 'Simpan'}
          </button>

          <button
            type="button"
            onClick={handleDocx}
            disabled={exporting}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg disabled:opacity-60 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            {exporting ? 'Menyiapkan...' : 'Word (.docx)'}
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

      {error && (
        <div className="no-print flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <AuditBanner audit={modul.audit} onReAudit={handleReAudit} auditing={auditing} />

      <div
        className={`grid gap-6 items-start ${
          viewMode === 'split' ? 'grid-cols-1 xl:grid-cols-12' : 'grid-cols-1'
        }`}
      >
        {/* Editor Pane */}
        {(viewMode === 'split' || viewMode === 'edit') && (
          <div
            className={`no-print space-y-5 rounded-xl border border-slate-200 bg-white p-5 ${
              viewMode === 'split' ? 'xl:col-span-5' : 'max-w-4xl'
            }`}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-sm font-semibold text-slate-900">Editor Konten Modul</h2>
              <span
                className={`text-xs font-mono tabular-nums ${
                  totalDurasi === modul.identitas.totalMenit ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                {totalDurasi}/{modul.identitas.totalMenit} mnt
              </span>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Judul Modul Ajar</label>
              <input
                type="text"
                value={modul.judul}
                onChange={(e) => onUpdate({ ...modul, judul: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Capaian Pembelajaran (CP)
              </label>
              <textarea
                rows={3}
                value={modul.capaianPembelajaran}
                onChange={(e) => onUpdate({ ...modul, capaianPembelajaran: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Tujuan Pembelajaran (satu per baris)
              </label>
              <textarea
                rows={4}
                value={modul.tujuanPembelajaran.join('\n')}
                onChange={(e) =>
                  onUpdate({
                    ...modul,
                    tujuanPembelajaran: e.target.value.split('\n').filter((l) => l.trim().length > 0),
                  })
                }
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Alur Tujuan Pembelajaran (satu per baris)
              </label>
              <textarea
                rows={3}
                value={modul.alurTujuanPembelajaran.join('\n')}
                onChange={(e) =>
                  onUpdate({
                    ...modul,
                    alurTujuanPembelajaran: e.target.value.split('\n').filter((l) => l.trim().length > 0),
                  })
                }
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Pemahaman Bermakna</label>
              <textarea
                rows={2}
                value={modul.pemahamanBermakna}
                onChange={(e) => onUpdate({ ...modul, pemahamanBermakna: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white"
              />
            </div>

            <div className="space-y-3 pt-2 border-t border-slate-100">
              <p className="text-xs font-semibold text-slate-900">Langkah Pembelajaran & Durasi</p>
              {modul.kegiatanPembelajaran.map((step, idx) => (
                <div key={idx} className="space-y-2 pb-3 border-b border-slate-100 last:border-b-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-blue-900">{step.tahap}</span>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={5}
                        max={300}
                        value={step.durasiMenit}
                        onChange={(e) =>
                          updateStep(idx, { durasiMenit: Number(e.target.value) || 0 })
                        }
                        className="w-16 px-2 py-1 text-xs font-mono tabular-nums rounded border border-slate-200 text-right"
                      />
                      <span className="text-xs text-slate-500">menit</span>
                    </div>
                  </div>
                  <textarea
                    rows={2}
                    value={step.aktivitasGuru}
                    onChange={(e) => updateStep(idx, { aktivitasGuru: e.target.value })}
                    placeholder="Aktivitas guru"
                    className="w-full px-3 py-1.5 text-xs rounded border border-slate-200 bg-white"
                  />
                  <textarea
                    rows={2}
                    value={step.aktivitasSiswa}
                    onChange={(e) => updateStep(idx, { aktivitasSiswa: e.target.value })}
                    placeholder="Aktivitas siswa"
                    className="w-full px-3 py-1.5 text-xs rounded border border-slate-200 bg-white"
                  />
                </div>
              ))}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Ringkasan Materi</label>
              <textarea
                rows={4}
                value={modul.ringkasanMateri}
                onChange={(e) => onUpdate({ ...modul, ringkasanMateri: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white"
              />
            </div>
          </div>
        )}

        {/* Official Printable A4 Preview */}
        {(viewMode === 'split' || viewMode === 'preview') && (
          <div
            className={`print-sheet rounded-xl border border-slate-200 bg-white shadow-sm p-6 sm:p-10 font-doc text-slate-900 ${
              viewMode === 'split' ? 'xl:col-span-7' : 'max-w-[210mm] mx-auto w-full'
            }`}
          >
            <KopSuratHeader school={school} />

            <div className="text-center mt-6 mb-6">
              <p className="text-xs font-sans font-semibold tracking-wider uppercase text-slate-600">
                Modul Ajar · {modul.identitas.kerangkaKurikulum}
              </p>
              <h2 className="text-xl font-bold mt-1 text-slate-900">{modul.judul}</h2>
            </div>

            {/* A. Informasi Umum */}
            <section className="mb-6 print-break-inside-avoid">
              <h3 className="text-[13px] font-sans font-bold text-blue-900 uppercase tracking-wide mb-2">
                A. Informasi Umum
              </h3>
              <table className="w-full border-collapse text-[12.5px]">
                <tbody>
                  {[
                    ['Satuan Pendidikan', school.namaSekolah || '-'],
                    ['Jenjang / Fase & Kelas', `${modul.identitas.jenjang} — ${modul.identitas.faseKelas}`],
                    ['Mata Pelajaran', modul.identitas.mataPelajaran],
                    ...(modul.identitas.jurusan ? [['Konsentrasi Keahlian', modul.identitas.jurusan]] : []),
                    ['Topik / Materi Pokok', modul.identitas.topik],
                    ['Alokasi Waktu', `${modul.identitas.alokasiWaktu} (Total ${totalDurasi} menit)`],
                    ['Model Pembelajaran', modul.identitas.modelPembelajaran],
                    ['Target Peserta Didik', modul.identitas.targetPesertaDidik],
                    ['Sarana & Prasarana', modul.identitas.saranaPrasarana],
                    ['Tahun Ajaran / Semester', `${school.tahunAjaran} / ${school.semester}`],
                  ].map(([k, v]) => (
                    <tr key={k}>
                      <td className="border border-slate-300 bg-slate-50 px-3 py-1.5 font-sans font-medium w-[34%]">
                        {k}
                      </td>
                      <td className="border border-slate-300 px-3 py-1.5">{v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            {/* B. Kompetensi Awal & Dimensi Profil */}
            <section className="mb-6 text-[13px] leading-relaxed space-y-2.5 print-break-inside-avoid">
              <h3 className="text-[13px] font-sans font-bold text-blue-900 uppercase tracking-wide">
                B. Kompetensi Awal & Dimensi Profil Lulusan
              </h3>
              <p>
                <strong className="font-sans">Kompetensi Awal:</strong> {modul.kompetensiAwal}
              </p>
              <p>
                <strong className="font-sans">Dimensi Profil Lulusan:</strong>{' '}
                {modul.dimensiProfilLulusan.join(' · ')}
              </p>
            </section>

            {/* C. CP, TP, ATP */}
            <section className="mb-6 text-[13px] leading-relaxed space-y-3 print-break-inside-avoid">
              <h3 className="text-[13px] font-sans font-bold text-blue-900 uppercase tracking-wide">
                C. Capaian, Tujuan & Alur Tujuan Pembelajaran
              </h3>
              <div>
                <p className="font-sans font-semibold text-xs text-slate-700 mb-0.5">
                  Capaian Pembelajaran (CP)
                </p>
                <p>{modul.capaianPembelajaran}</p>
              </div>
              <div>
                <p className="font-sans font-semibold text-xs text-slate-700 mb-1">
                  Tujuan Pembelajaran (TP)
                </p>
                <ul className="list-disc pl-5 space-y-1">
                  {modul.tujuanPembelajaran.map((tp, i) => (
                    <li key={i}>{tp}</li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="font-sans font-semibold text-xs text-slate-700 mb-1">
                  Alur Tujuan Pembelajaran (ATP)
                </p>
                <ol className="list-decimal pl-5 space-y-1">
                  {modul.alurTujuanPembelajaran.map((atp, i) => (
                    <li key={i}>{atp}</li>
                  ))}
                </ol>
              </div>
            </section>

            {/* D. Pemahaman Bermakna & Pemantik */}
            <section className="mb-6 text-[13px] leading-relaxed space-y-2.5 print-break-inside-avoid">
              <h3 className="text-[13px] font-sans font-bold text-blue-900 uppercase tracking-wide">
                D. Pemahaman Bermakna & Pertanyaan Pemantik
              </h3>
              <p>{modul.pemahamanBermakna}</p>
              <ul className="list-disc pl-5 space-y-1">
                {modul.pertanyaanPemantik.map((q, i) => (
                  <li key={i}>{q}</li>
                ))}
              </ul>
            </section>

            {/* E. Kegiatan Pembelajaran */}
            <section className="mb-6">
              <h3 className="text-[13px] font-sans font-bold text-blue-900 uppercase tracking-wide mb-2">
                E. Langkah-Langkah Kegiatan Pembelajaran
              </h3>
              <table className="w-full border-collapse text-[12px] leading-snug">
                <thead>
                  <tr className="bg-slate-100 font-sans">
                    <th className="border border-slate-300 px-2.5 py-2 text-left w-[15%]">Tahap</th>
                    <th className="border border-slate-300 px-2 py-2 text-center w-[10%]">Durasi</th>
                    <th className="border border-slate-300 px-2.5 py-2 text-left w-[27%]">Aktivitas Guru</th>
                    <th className="border border-slate-300 px-2.5 py-2 text-left w-[27%]">Aktivitas Siswa</th>
                    <th className="border border-slate-300 px-2.5 py-2 text-left w-[21%]">Deep Learning</th>
                  </tr>
                </thead>
                <tbody>
                  {modul.kegiatanPembelajaran.map((step, idx) => (
                    <tr key={idx}>
                      <td className="border border-slate-300 px-2.5 py-2 font-sans font-semibold align-top">
                        {step.tahap}
                      </td>
                      <td className="border border-slate-300 px-2 py-2 text-center font-mono tabular-nums align-top">
                        {step.durasiMenit} mnt
                      </td>
                      <td className="border border-slate-300 px-2.5 py-2 align-top">{step.aktivitasGuru}</td>
                      <td className="border border-slate-300 px-2.5 py-2 align-top">{step.aktivitasSiswa}</td>
                      <td className="border border-slate-300 px-2.5 py-2 align-top text-slate-700">
                        {step.catatanDeepLearning}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            {/* F. Asesmen */}
            <section className="mb-6 text-[12.5px] leading-relaxed space-y-1.5 print-break-inside-avoid">
              <h3 className="text-[13px] font-sans font-bold text-blue-900 uppercase tracking-wide mb-2">
                F. Asesmen, Pengayaan & Remedial
              </h3>
              <p><strong className="font-sans">Diagnostik:</strong> {modul.asesmen.diagnostik}</p>
              <p><strong className="font-sans">Formatif:</strong> {modul.asesmen.formatif}</p>
              <p><strong className="font-sans">Sumatif:</strong> {modul.asesmen.sumatif}</p>
              <p><strong className="font-sans">Teknik & Instrumen:</strong> {modul.asesmen.teknikDanInstrumen}</p>
              <p><strong className="font-sans">Pengayaan:</strong> {modul.pengayaanDanRemedial.pengayaan}</p>
              <p><strong className="font-sans">Remedial:</strong> {modul.pengayaanDanRemedial.remedial}</p>
            </section>

            {/* G. Refleksi & Ringkasan Materi */}
            <section className="mb-6 text-[12.5px] leading-relaxed space-y-2 print-break-inside-avoid">
              <h3 className="text-[13px] font-sans font-bold text-blue-900 uppercase tracking-wide">
                G. Refleksi & Ringkasan Materi
              </h3>
              <p><strong className="font-sans">Refleksi Guru:</strong> {modul.refleksi.refleksiGuru}</p>
              <p><strong className="font-sans">Refleksi Peserta Didik:</strong> {modul.refleksi.refleksiSiswa}</p>
              <div className="mt-2 pt-2 border-t border-slate-200">
                <p className="font-sans font-semibold text-xs text-slate-700 mb-1">Ringkasan Materi</p>
                <p className="whitespace-pre-line">{modul.ringkasanMateri}</p>
              </div>
            </section>

            {/* H. Glosarium & Daftar Pustaka */}
            <section className="mb-6 text-[12.5px] leading-relaxed space-y-2 print-break-inside-avoid">
              <h3 className="text-[13px] font-sans font-bold text-blue-900 uppercase tracking-wide">
                H. Glosarium & Daftar Pustaka
              </h3>
              <ul className="list-disc pl-5 space-y-0.5">
                {modul.glosarium.map((g, i) => (
                  <li key={i}>
                    <strong className="font-sans">{g.istilah}:</strong> {g.definisi}
                  </li>
                ))}
              </ul>
              <ul className="list-disc pl-5 space-y-0.5 pt-1 text-slate-700">
                {modul.daftarPustaka.map((d, i) => (
                  <li key={i}>{d}</li>
                ))}
              </ul>
            </section>

            <SignatureBlock school={school} />
          </div>
        )}
      </div>
    </div>
  );
}
