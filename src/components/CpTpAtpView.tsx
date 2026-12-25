import { useState } from 'react';
import { AlertCircle, Download, Loader2, Printer, Save, Wand2 } from 'lucide-react';
import {
  CpTpAtpDocument,
  JenjangPendidikan,
  KerangkaKurikulum,
  SchoolProfile,
} from '../types/curriculum';
import { FASE_KELAS_BY_JENJANG, MAPEL_QUICK_OPTIONS } from '../utils/defaults';
import { exportCpAtpToDocx } from '../utils/docxExport';
import { generateId } from '../utils/storage';
import { AuditBanner } from './AuditBanner';
import { KopSuratHeader } from './KopSuratHeader';
import { SignatureBlock } from './SignatureBlock';

interface CpTpAtpViewProps {
  school: SchoolProfile;
  activeDoc: CpTpAtpDocument | null;
  onUpdateDoc: (doc: CpTpAtpDocument) => void;
  onSaveToLibrary: (doc: CpTpAtpDocument) => void;
}

export function CpTpAtpView({
  school,
  activeDoc,
  onUpdateDoc,
  onSaveToLibrary,
}: CpTpAtpViewProps) {
  const [kerangkaKurikulum, setKerangkaKurikulum] = useState<KerangkaKurikulum>(
    'Kurikulum Merdeka & Deep Learning (Kemendikdasmen)'
  );
  const [jenjang, setJenjang] = useState<JenjangPendidikan>('SMK (Sekolah Menengah Kejuruan)');
  const [faseKelas, setFaseKelas] = useState('Fase E (Kelas 10)');
  const [mapel, setMapel] = useState('Matematika');
  const [jurusanSmk, setJurusanSmk] = useState('');
  const [topik, setTopik] = useState('');
  const [totalJpTahunan, setTotalJpTahunan] = useState(144);
  const [loading, setLoading] = useState(false);
  const [auditing, setAuditing] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);
  const [error, setError] = useState('');

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mapel.trim()) {
      setError('Mata pelajaran wajib diisi.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/generate/cp-atp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          form: {
            kerangkaKurikulum,
            jenjang,
            faseKelas,
            mapel,
            jurusanSmk,
            topik,
            totalJpTahunan,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyusun analisis CP, TP & ATP.');
      const now = new Date().toISOString();
      const doc: CpTpAtpDocument = {
        ...data.document,
        id: generateId('cpatp'),
        type: 'cp-atp',
        createdAt: now,
        updatedAt: now,
      };
      onUpdateDoc(doc);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghubungi server AI.');
    } finally {
      setLoading(false);
    }
  };

  const handleReAudit = async () => {
    if (!activeDoc) return;
    setAuditing(true);
    setError('');
    try {
      const res = await fetch('/api/audit-fix', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ docType: 'cp-atp', document: activeDoc }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menjalankan audit.');
      const fixed = data.fixedFields || {};
      const rows = Array.isArray(fixed.barisAnalisis) ? fixed.barisAnalisis : activeDoc.barisAnalisis;
      const sumJp = rows.reduce((a: number, r: { alokasiJp?: number }) => a + (Number(r.alokasiJp) || 0), 0);
      onUpdateDoc({
        ...activeDoc,
        ...fixed,
        identitas: { ...activeDoc.identitas, totalJpTahunan: sumJp },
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
    if (!activeDoc) return;
    setExporting(true);
    try {
      await exportCpAtpToDocx(activeDoc, school);
    } finally {
      setExporting(false);
    }
  };

  const faseOptions = FASE_KELAS_BY_JENJANG[jenjang] || ['Fase E (Kelas 10)'];
  const actualSumJp = activeDoc
    ? activeDoc.barisAnalisis.reduce((a, r) => a + (Number(r.alokasiJp) || 0), 0)
    : 0;

  return (
    <div className="space-y-6">
      <div className="no-print border-b border-slate-200 pb-5">
        <p className="text-xs font-medium text-blue-900">Pemetaan Kurikulum & Validasi JP Otomatis</p>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-1 text-balance">
          Analisis CP, TP & ATP
        </h1>
        <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
          AI menurunkan Capaian Pembelajaran menjadi Tujuan Pembelajaran operasional (Taksonomi Bloom)
          dan mengurutkan Alur Tujuan Pembelajaran lengkap dengan koreksi otomatis total JP tahunan.
        </p>
      </div>

      <form
        onSubmit={handleGenerate}
        className="no-print rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">Kerangka Kurikulum</label>
            <select
              value={kerangkaKurikulum}
              onChange={(e) => setKerangkaKurikulum(e.target.value as KerangkaKurikulum)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white"
            >
              <option value="Kurikulum Merdeka & Deep Learning (Kemendikdasmen)">
                Kurikulum Merdeka & Deep Learning (Kemendikdasmen)
              </option>
              <option value="Kurikulum Merdeka Madrasah & KBC (Kemenag)">
                Kurikulum Merdeka Madrasah & KBC (Kemenag)
              </option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Target JP Tahunan</label>
            <input
              type="number"
              min={18}
              max={600}
              value={totalJpTahunan}
              onChange={(e) => setTotalJpTahunan(Number(e.target.value) || 72)}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 bg-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Jurusan SMK (Opsional)
            </label>
            <input
              type="text"
              value={jurusanSmk}
              onChange={(e) => setJurusanSmk(e.target.value)}
              placeholder="Misal: TKJ / Akuntansi"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white"
            />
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
              {MAPEL_QUICK_OPTIONS.map((m) => (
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
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Fokus / Kutipan CP (Opsional)
            </label>
            <textarea
              rows={2}
              value={topik}
              onChange={(e) => setTopik(e.target.value)}
              placeholder="Tempel kutipan CP resmi atau biarkan kosong agar AI menyusun sesuai regulasi terbaru"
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

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-900 hover:bg-blue-800 disabled:opacity-60 rounded-lg whitespace-nowrap"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
            {loading ? 'Menganalisis & Mengoreksi...' : 'Susun Analisis CP, TP & ATP'}
          </button>
        </div>
      </form>

      {activeDoc && (
        <div className="space-y-4">
          <div className="no-print flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-600 font-mono tabular-nums">
              Total JP Terpetakan: <strong className="text-slate-900">{actualSumJp} JP</strong> ·{' '}
              {activeDoc.barisAnalisis.length} butir TP/ATP
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onSaveToLibrary(activeDoc);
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

          <AuditBanner audit={activeDoc.audit} onReAudit={handleReAudit} auditing={auditing} />

          <div className="print-sheet rounded-xl border border-slate-200 bg-white shadow-sm p-6 sm:p-10 font-doc text-slate-900">
            <KopSuratHeader school={school} />

            <div className="text-center mt-6 mb-5">
              <p className="text-xs font-sans font-semibold tracking-wider uppercase text-slate-600">
                Analisis Capaian Pembelajaran (CP), TP & ATP
              </p>
              <h2 className="text-xl font-bold mt-1">{activeDoc.judul}</h2>
              <p className="text-xs font-sans text-slate-600 mt-1">
                {activeDoc.identitas.mataPelajaran} · {activeDoc.identitas.faseKelas} ·{' '}
                Tahun Ajaran {school.tahunAjaran} · Total {actualSumJp} JP
              </p>
            </div>

            <section className="mb-6">
              <h3 className="text-xs font-sans font-bold uppercase text-blue-900 tracking-wide mb-2">
                A. Pemetaan Elemen & Capaian Pembelajaran (CP)
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-[12px]">
                  <thead>
                    <tr className="bg-slate-100 font-sans">
                      <th className="border border-slate-300 px-2.5 py-2 text-left w-[18%]">Elemen</th>
                      <th className="border border-slate-300 px-2.5 py-2 text-left w-[42%]">Capaian Pembelajaran</th>
                      <th className="border border-slate-300 px-2.5 py-2 text-left w-[20%]">Kompetensi</th>
                      <th className="border border-slate-300 px-2.5 py-2 text-left w-[20%]">Konten Inti</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeDoc.elemenUtama.map((el, i) => (
                      <tr key={i}>
                        <td className="border border-slate-300 px-2.5 py-2 font-sans font-semibold align-top">
                          {el.namaElemen}
                        </td>
                        <td className="border border-slate-300 px-2.5 py-2 align-top">
                          {el.capaianPembelajaran}
                        </td>
                        <td className="border border-slate-300 px-2.5 py-2 align-top">
                          {el.kataKunciKompetensi.join(', ')}
                        </td>
                        <td className="border border-slate-300 px-2.5 py-2 align-top">
                          {el.kontenInti.join(', ')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="mb-5">
              <h3 className="text-xs font-sans font-bold uppercase text-blue-900 tracking-wide mb-2">
                B. Tabel Tujuan Pembelajaran (TP) & Alur Tujuan Pembelajaran (ATP)
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-[11.5px]">
                  <thead>
                    <tr className="bg-slate-100 font-sans">
                      <th className="border border-slate-300 px-2 py-2 text-center w-[5%]">Urut</th>
                      <th className="border border-slate-300 px-2 py-2 text-left w-[9%]">Kode</th>
                      <th className="border border-slate-300 px-2 py-2 text-left w-[15%]">Elemen & Materi</th>
                      <th className="border border-slate-300 px-2 py-2 text-left w-[32%]">Rumusan TP & Bloom</th>
                      <th className="border border-slate-300 px-2 py-2 text-left w-[23%]">Indikator Ketercapaian</th>
                      <th className="border border-slate-300 px-2 py-2 text-center w-[8%]">Smt</th>
                      <th className="border border-slate-300 px-2 py-2 text-center w-[8%]">JP</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeDoc.barisAnalisis
                      .slice()
                      .sort((a, b) => a.alurUrutan - b.alurUrutan)
                      .map((row, idx) => (
                        <tr key={idx}>
                          <td className="border border-slate-300 px-2 py-1.5 text-center font-mono tabular-nums align-top">
                            {row.alurUrutan}
                          </td>
                          <td className="border border-slate-300 px-2 py-1.5 font-mono font-semibold align-top">
                            {row.kodeTp}
                          </td>
                          <td className="border border-slate-300 px-2 py-1.5 align-top">
                            <span className="font-sans font-medium block">{row.elemen}</span>
                            <span className="text-slate-600">{row.materiEsensial}</span>
                          </td>
                          <td className="border border-slate-300 px-2 py-1.5 align-top">
                            {row.rumusanTp}{' '}
                            <span className="font-sans text-[10.5px] text-slate-600">
                              ({row.kompetensiBloom})
                            </span>
                          </td>
                          <td className="border border-slate-300 px-2 py-1.5 align-top">
                            {row.indikatorKetercapaian}
                          </td>
                          <td className="border border-slate-300 px-2 py-1.5 text-center font-sans align-top">
                            {row.semester}
                          </td>
                          <td className="border border-slate-300 px-2 py-1.5 text-center font-mono tabular-nums align-top">
                            {row.alokasiJp}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </section>

            <p className="text-[12.5px] leading-relaxed text-slate-700 mb-4 print-break-inside-avoid">
              <strong className="font-sans text-slate-900">Catatan Penyelarasan:</strong>{' '}
              {activeDoc.catatanPenyelarasan}
            </p>

            <SignatureBlock school={school} />
          </div>
        </div>
      )}
    </div>
  );
}
