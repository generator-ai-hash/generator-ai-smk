import { useMemo, useRef, useState } from 'react';
import {
  Download,
  FilePlus2,
  FolderOpen,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { LibraryDocument, SchoolProfile } from '../types/curriculum';
import {
  exportCpAtpToDocx,
  exportLkpdToDocx,
  exportModulToDocx,
  exportProtaPromesToDocx,
} from '../utils/docxExport';

interface LibraryViewProps {
  documents: LibraryDocument[];
  school: SchoolProfile;
  onOpen: (doc: LibraryDocument) => void;
  onDelete: (id: string) => void;
  onImport: (docs: LibraryDocument[]) => void;
  onCreateNew: () => void;
}

const TYPE_LABEL: Record<LibraryDocument['type'], string> = {
  modul: 'Modul Ajar',
  lkpd: 'LKPD Terpisah',
  'cp-atp': 'Analisis CP/TP/ATP',
  'prota-promes': 'Prota & Promes',
};

export function LibraryView({
  documents,
  school,
  onOpen,
  onDelete,
  onImport,
  onCreateNew,
}: LibraryViewProps) {
  const [filter, setFilter] = useState<'all' | LibraryDocument['type']>('all');
  const [query, setQuery] = useState('');
  const importRef = useRef<HTMLInputElement | null>(null);

  const filtered = useMemo(() => {
    return documents.filter((d) => {
      if (filter !== 'all' && d.type !== filter) return false;
      if (!query.trim()) return true;
      const hay = `${d.judul} ${d.identitas.mataPelajaran} ${d.identitas.faseKelas}`.toLowerCase();
      return hay.includes(query.toLowerCase());
    });
  }, [documents, filter, query]);

  const handleDownloadDocx = async (doc: LibraryDocument) => {
    if (doc.type === 'modul') await exportModulToDocx(doc, school);
    else if (doc.type === 'lkpd') await exportLkpdToDocx(doc, school);
    else if (doc.type === 'cp-atp') await exportCpAtpToDocx(doc, school);
    else if (doc.type === 'prota-promes') await exportProtaPromesToDocx(doc, school);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(documents, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Pustaka_ModulAjar_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (Array.isArray(parsed)) {
        onImport(parsed as LibraryDocument[]);
      }
    } catch {
      // Ignore malformed JSON
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-medium text-blue-900">Arsip Perangkat Ajar Tersimpan</p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-1">
            Pustaka Modul
          </h1>
          <p className="text-sm text-slate-600 mt-1.5">
            Semua Modul Ajar, LKPD, Analisis CP/TP/ATP, serta Prota & Promes yang disimpan otomatis tersimpan di perangkat ini.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => importRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" />
            Impor Cadangan
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            disabled={documents.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg disabled:opacity-50 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Ekspor Cadangan
          </button>
          <button
            type="button"
            onClick={onCreateNew}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-900 hover:bg-blue-800 rounded-lg whitespace-nowrap"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            Buat Modul Baru
          </button>
          <input
            ref={importRef}
            type="file"
            accept="application/json"
            onChange={handleImportJson}
            className="hidden"
          />
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
          {([
            { id: 'all', label: 'Semua' },
            { id: 'modul', label: 'Modul Ajar' },
            { id: 'lkpd', label: 'LKPD' },
            { id: 'cp-atp', label: 'CP/TP/ATP' },
            { id: 'prota-promes', label: 'Prota/Promes' },
          ] as const).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                filter === item.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari judul, mapel, atau kelas..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 bg-white"
          />
        </div>
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center space-y-3">
          <div className="w-11 h-11 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
            <FolderOpen className="w-5 h-5" />
          </div>
          <p className="text-sm font-semibold text-slate-900">
            {documents.length === 0 ? 'Pustaka masih kosong' : 'Tidak ada dokumen yang cocok'}
          </p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            {documents.length === 0
              ? 'Buat Modul Ajar, LKPD, Analisis CP/TP/ATP, atau Prota/Promes lalu klik Simpan agar muncul di sini.'
              : 'Coba ubah kata kunci pencarian atau pilih kategori filter lain.'}
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden divide-y divide-slate-100">
          {filtered.map((doc) => {
            const dateStr = new Date(doc.updatedAt).toLocaleDateString('id-ID', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            });
            return (
              <div
                key={doc.id}
                className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-xs text-slate-500">
                    <span className="font-medium text-blue-900">{TYPE_LABEL[doc.type]}</span>
                    <span aria-hidden="true"> · </span>
                    <span>{doc.identitas.mataPelajaran}</span>
                    <span aria-hidden="true"> · </span>
                    <span>{doc.identitas.faseKelas}</span>
                    <span aria-hidden="true"> · </span>
                    <span className="font-mono tabular-nums">{dateStr}</span>
                  </p>
                  <button
                    type="button"
                    onClick={() => onOpen(doc)}
                    className="text-sm font-semibold text-slate-900 hover:text-blue-900 text-left truncate block mt-0.5 max-w-full"
                  >
                    {doc.judul}
                  </button>
                  {doc.audit && (
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {doc.audit.issuesFound.length > 0
                        ? `${doc.audit.issuesFound.length} perbaikan otomatis AI`
                        : 'Terverifikasi AI tanpa catatan'}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpen(doc)}
                    className="px-3 py-1.5 text-xs font-medium text-slate-800 bg-white border border-slate-200 hover:bg-slate-100 rounded-md whitespace-nowrap"
                  >
                    Buka
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadDocx(doc)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-800 bg-white border border-slate-200 hover:bg-slate-100 rounded-md whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    .docx
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(doc.id)}
                    aria-label="Hapus dokumen"
                    className="p-1.5 text-slate-500 hover:text-rose-700 hover:bg-rose-50 rounded-md transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
