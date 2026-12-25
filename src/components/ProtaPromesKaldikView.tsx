import { useMemo, useState } from 'react';
import { AlertCircle, Download, Loader2, Printer, Save, Wand2 } from 'lucide-react';
import {
  JenjangPendidikan,
  KaldikMonth,
  KerangkaKurikulum,
  ProtaPromesDocument,
  SchoolProfile,
} from '../types/curriculum';
import {
  DEFAULT_KALDIK,
  FASE_KELAS_BY_JENJANG,
  MAPEL_QUICK_OPTIONS,
} from '../utils/defaults';
import { exportProtaPromesToDocx } from '../utils/docxExport';
import { generateId } from '../utils/storage';
import { AuditBanner } from './AuditBanner';
import { KopSuratHeader } from './KopSuratHeader';
import { SignatureBlock } from './SignatureBlock';

interface ProtaPromesKaldikViewProps {
  school: SchoolProfile;
  activeDoc: ProtaPromesDocument | null;
  onUpdateDoc: (doc: ProtaPromesDocument) => void;
  onSaveToLibrary: (doc: ProtaPromesDocument) => void;
}

const WEEK_STATUS_CYCLE: ('efektif' | 'ujian' | 'kegiatan' | 'libur')[] = [
  'efektif',
  'ujian',
  'kegiatan',
  'libur',
];

const WEEK_STATUS_STYLE: Record<string, { label: string; short: string; cls: string }> = {
  efektif: { label: 'Efektif', short: 'E', cls: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  ujian: { label: 'STS/SAS/ASAT', short: 'U', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  kegiatan: { label: 'Kegiatan', short: 'K', cls: 'bg-blue-50 text-blue-900 border-blue-200' },
  libur: { label: 'Libur', short: 'L', cls: 'bg-rose-50 text-rose-800 border-rose-200' },
};

export function ProtaPromesKaldikView({
  school,
  activeDoc,
  onUpdateDoc,
  onSaveToLibrary,
}: ProtaPromesKaldikViewProps) {
  const [tab, setTab] = useState<'kaldik' | 'prota' | 'promes'>('kaldik');
  const [kaldik, setKaldik] = useState<KaldikMonth[]>(
    activeDoc?.kaldik || DEFAULT_KALDIK.map((m) => ({ ...m, statusMinggu: [...m.statusMinggu] }))
  );
  const [kerangkaKurikulum, setKerangkaKurikulum] = useState<KerangkaKurikulum>(
    'Kurikulum Merdeka & Deep Learning (Kemendikdasmen)'
  );
  const [jenjang, setJenjang] = useState<JenjangPendidikan>('SMK (Sekolah Menengah Kejuruan)');
  const [faseKelas, setFaseKelas] = useState('Fase E (Kelas 10)');
  const [mapel, setMapel] = useState('Matematika');
  const [jpPerMinggu, setJpPerMinggu] = useState(4);
  const [loading, setLoading] = useState(false);
  const [auditing, setAuditing] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);
  const [error, setError] = useState('');

  const totals = useMemo(() => {
    const ganjil = kaldik.filter((m) => m.semester === 'Ganjil').reduce((a, m) => a + m.mingguEfektif, 0);
    const genap = kaldik.filter((m) => m.semester === 'Genap').reduce((a, m) => a + m.mingguEfektif, 0);
    return {
      effGanjil: ganjil,
      effGenap: genap,
      jpGanjil: ganjil * jpPerMinggu,
      jpGenap: genap * jpPerMinggu,
    };
  }, [kaldik, jpPerMinggu]);

  const toggleWeekStatus = (monthIdx: number, weekIdx: number) => {
    setKaldik((prev) =>
      prev.map((m, mi) => {
        if (mi !== monthIdx) return m;
        const nextStatuses = [...m.statusMinggu];
        const curr = nextStatuses[weekIdx] || 'efektif';
        const next = WEEK_STATUS_CYCLE[(WEEK_STATUS_CYCLE.indexOf(curr) + 1) % WEEK_STATUS_CYCLE.length];
        nextStatuses[weekIdx] = next;
        const eff = nextStatuses.filter((s) => s === 'efektif').length;
        return {
          ...m,
          statusMinggu: nextStatuses,
          mingguEfektif: eff,
          mingguTidakEfektif: m.jumlahMinggu - eff,
        };
      })
    );
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mapel.trim()) {
      setError('Mata pelajaran wajib diisi.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/generate/prota-promes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          form: {
            kerangkaKurikulum,
            jenjang,
            faseKelas,
            mapel,
            tahunAjaran: school.tahunAjaran,
            jpPerMinggu,
          },
          kaldik,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyusun Prota & Promes.');
      const now = new Date().toISOString();
      const doc: ProtaPromesDocument = {
        ...data.document,
        id: generateId('prota'),
        type: 'prota-promes',
        createdAt: now,
        updatedAt: now,
      };
      onUpdateDoc(doc);
      setTab('prota');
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
        body: JSON.stringify({ docType: 'prota-promes', document: activeDoc }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal audit ulang Prota/Promes.');
      onUpdateDoc({
        ...activeDoc,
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
    if (!activeDoc) return;
    setExporting(true);
    try {
      await exportProtaPromesToDocx(activeDoc, school);
    } finally {
      setExporting(false);
    }
  };

  const faseOptions = FASE_KELAS_BY_JENJANG[jenjang] || ['Fase E (Kelas 10)'];

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-medium text-blue-900">Perencanaan Tahunan Tersinkronisasi</p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-1 text-balance">
            Prota, Promes & Kaldik
          </h1>
          <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
            Atur minggu efektif di Kalender Pendidikan terlebih dahulu, lalu AI akan menyusun dan mengoreksi otomatis Program Tahunan & Program Semester agar tepat dengan total JP.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg shrink-0">
          {([
            { id: 'kaldik', label: 'Kaldik' },
            { id: 'prota', label: 'Prota' },
            { id: 'promes', label: 'Promes' },
          ] as const).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                tab === t.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Summary Strip */}
      <div className="no-print grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-lg border border-slate-200 bg-white px-4 py-3">
          <p className="text-xs text-slate-500">Minggu Efektif Ganjil</p>
          <p className="text-lg font-bold font-mono tabular-nums text-slate-900 mt-0.5">
            {totals.effGanjil} mgg
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white px-4 py-3">
          <p className="text-xs text-slate-500">Total JP Ganjil</p>
          <p className="text-lg font-bold font-mono tabular-nums text-blue-900 mt-0.5">
            {totals.jpGanjil} JP
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white px-4 py-3">
          <p className="text-xs text-slate-500">Minggu Efektif Genap</p>
          <p className="text-lg font-bold font-mono tabular-nums text-slate-900 mt-0.5">
            {totals.effGenap} mgg
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white px-4 py-3">
          <p className="text-xs text-slate-500">Total JP Genap</p>
          <p className="text-lg font-bold font-mono tabular-nums text-blue-900 mt-0.5">
            {totals.jpGenap} JP
          </p>
        </div>
      </div>

      {/* Generator Controls */}
      <form
        onSubmit={handleGenerate}
        className="no-print rounded-xl border border-slate-200 bg-white p-5 space-y-4"
      >
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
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
            <label className="block text-xs font-medium text-slate-700 mb-1">JP / Minggu</label>
            <input
              type="number"
              min={1}
              max={16}
              value={jpPerMinggu}
              onChange={(e) => setJpPerMinggu(Math.max(1, Number(e.target.value) || 2))}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 bg-white"
            />
          </div>
        </div>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="flex-1 space-y-1.5">
            <label className="block text-xs font-medium text-slate-700">Mata Pelajaran</label>
            <input
              type="text"
              value={mapel}
              onChange={(e) => setMapel(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white"
            />
            <div className="flex flex-wrap gap-1.5">
              {MAPEL_QUICK_OPTIONS.slice(0, 6).map((m) => (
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

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-900 hover:bg-blue-800 disabled:opacity-60 rounded-lg whitespace-nowrap shrink-0"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
            {loading ? 'Menyinkronkan & Mengoreksi...' : 'Generate Prota & Promes'}
          </button>
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}
      </form>

      {/* Actions for active generated Prota/Promes */}
      {activeDoc && (
        <div className="no-print space-y-3">
          <AuditBanner audit={activeDoc.audit} onReAudit={handleReAudit} auditing={auditing} />
          <div className="flex flex-wrap items-center justify-end gap-2">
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
      )}

      {/* Printable Tab Content */}
      <div className="print-sheet rounded-xl border border-slate-200 bg-white shadow-sm p-6 sm:p-8">
        <KopSuratHeader school={school} compact />

        {tab === 'kaldik' && (
          <div className="mt-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold font-doc text-slate-900">
                  Kalender Pendidikan (Kaldik) · {school.tahunAjaran}
                </h2>
                <p className="text-xs text-slate-600 no-print mt-0.5">
                  Klik kotak minggu (M1–M5) untuk mengubah status: Efektif (E), Ujian (U), Kegiatan (K), atau Libur (L).
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
                {Object.entries(WEEK_STATUS_STYLE).map(([k, v]) => (
                  <span key={k} className="inline-flex items-center gap-1">
                    <span className={`px-1.5 py-0.5 rounded border font-mono font-semibold ${v.cls}`}>
                      {v.short}
                    </span>
                    {v.label}
                  </span>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 text-slate-800">
                    <th className="border border-slate-300 px-3 py-2 text-left">Bulan</th>
                    <th className="border border-slate-300 px-2.5 py-2 text-center">Smt</th>
                    <th className="border border-slate-300 px-2.5 py-2 text-center">M1–M5</th>
                    <th className="border border-slate-300 px-2.5 py-2 text-center">Efektif</th>
                    <th className="border border-slate-300 px-3 py-2 text-left">Keterangan Agenda</th>
                  </tr>
                </thead>
                <tbody>
                  {kaldik.map((m, mi) => (
                    <tr key={m.bulan} className="hover:bg-slate-50/70">
                      <td className="border border-slate-300 px-3 py-2 font-medium text-slate-900">
                        {m.bulan}
                      </td>
                      <td className="border border-slate-300 px-2.5 py-2 text-center text-slate-600">
                        {m.semester}
                      </td>
                      <td className="border border-slate-300 px-2.5 py-2">
                        <div className="flex items-center justify-center gap-1">
                          {m.statusMinggu.map((st, wi) => {
                            const cfg = WEEK_STATUS_STYLE[st] || WEEK_STATUS_STYLE.efektif;
                            return (
                              <button
                                key={wi}
                                type="button"
                                onClick={() => toggleWeekStatus(mi, wi)}
                                title={`Minggu ${wi + 1}: ${cfg.label} (klik untuk ubah)`}
                                className={`w-7 h-7 rounded border font-mono text-[11px] font-semibold transition-colors ${cfg.cls}`}
                              >
                                {cfg.short}
                              </button>
                            );
                          })}
                        </div>
                      </td>
                      <td className="border border-slate-300 px-2.5 py-2 text-center font-mono tabular-nums font-semibold">
                        {m.mingguEfektif} mgg
                      </td>
                      <td className="border border-slate-300 px-3 py-2">
                        <input
                          type="text"
                          value={m.keteranganAgenda}
                          onChange={(e) =>
                            setKaldik((prev) =>
                              prev.map((item, idx) =>
                                idx === mi ? { ...item, keteranganAgenda: e.target.value } : item
                              )
                            )
                          }
                          className="w-full bg-transparent text-xs text-slate-700 focus:outline-none focus:bg-blue-50/40 rounded px-1 py-0.5"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'prota' && (
          <div className="mt-5 space-y-4">
            <h2 className="text-lg font-bold font-doc text-center text-slate-900">
              Program Tahunan (Prota) — {activeDoc?.identitas.mataPelajaran || mapel}
            </h2>
            {!activeDoc ? (
              <p className="text-sm text-slate-500 text-center py-10">
                Belum ada Prota yang dibuat. Klik tombol <strong>Generate Prota & Promes</strong> di atas untuk menyusun otomatis sesuai Kaldik.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-xs font-doc">
                  <thead>
                    <tr className="bg-slate-100 font-sans">
                      <th className="border border-slate-300 px-2.5 py-2 text-center w-[6%]">No</th>
                      <th className="border border-slate-300 px-2.5 py-2 text-center w-[10%]">Smt</th>
                      <th className="border border-slate-300 px-2.5 py-2 text-left w-[12%]">Kode ATP</th>
                      <th className="border border-slate-300 px-3 py-2 text-left w-[60%]">
                        Materi Pokok & Tujuan Pembelajaran
                      </th>
                      <th className="border border-slate-300 px-2.5 py-2 text-center w-[12%]">Alokasi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeDoc.prota.map((r) => (
                      <tr key={r.nomor}>
                        <td className="border border-slate-300 px-2.5 py-2 text-center font-mono tabular-nums">
                          {r.nomor}
                        </td>
                        <td className="border border-slate-300 px-2.5 py-2 text-center font-sans">
                          {r.semester}
                        </td>
                        <td className="border border-slate-300 px-2.5 py-2 font-mono font-semibold">
                          {r.kodeAtp}
                        </td>
                        <td className="border border-slate-300 px-3 py-2">
                          <span className="font-sans font-semibold block">{r.materiPokok}</span>
                          <span>{r.tujuanPembelajaran}</span>
                        </td>
                        <td className="border border-slate-300 px-2.5 py-2 text-center font-mono tabular-nums font-semibold">
                          {r.alokasiJp} JP
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {tab === 'promes' && (
          <div className="mt-5 space-y-4">
            <h2 className="text-lg font-bold font-doc text-center text-slate-900">
              Program Semester (Promes) — {activeDoc?.identitas.mataPelajaran || mapel}
            </h2>
            {!activeDoc ? (
              <p className="text-sm text-slate-500 text-center py-10">
                Belum ada Promes yang dibuat. Klik tombol <strong>Generate Prota & Promes</strong> di atas untuk mengisi distribusi mingguan otomatis.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-xs font-doc">
                  <thead>
                    <tr className="bg-slate-100 font-sans">
                      <th className="border border-slate-300 px-2.5 py-2 text-center w-[6%]">No</th>
                      <th className="border border-slate-300 px-2.5 py-2 text-center w-[10%]">Smt</th>
                      <th className="border border-slate-300 px-3 py-2 text-left w-[30%]">Materi Pokok</th>
                      <th className="border border-slate-300 px-2.5 py-2 text-center w-[10%]">JP</th>
                      <th className="border border-slate-300 px-3 py-2 text-left w-[44%]">
                        Distribusi Minggu Efektif (Sesuai Kaldik)
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeDoc.promes.map((r) => (
                      <tr key={r.nomor}>
                        <td className="border border-slate-300 px-2.5 py-2 text-center font-mono tabular-nums">
                          {r.nomor}
                        </td>
                        <td className="border border-slate-300 px-2.5 py-2 text-center font-sans">
                          {r.semester}
                        </td>
                        <td className="border border-slate-300 px-3 py-2 font-sans font-medium">
                          {r.materiPokok}
                        </td>
                        <td className="border border-slate-300 px-2.5 py-2 text-center font-mono tabular-nums font-semibold">
                          {r.alokasiJp}
                        </td>
                        <td className="border border-slate-300 px-3 py-2 font-sans text-[11.5px] leading-relaxed">
                          {r.distribusiMinggu
                            .map((d) => `${d.bulan} M${d.mingguKe} (${d.jp} JP)`)
                            .join(' · ')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        <SignatureBlock school={school} />
      </div>
    </div>
  );
}
