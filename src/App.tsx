import { useEffect, useState } from 'react';
import {
  Building2,
  CalendarDays,
  ClipboardList,
  FileEdit,
  FolderOpen,
  GitBranch,
  Menu,
  Wand2,
  X,
} from 'lucide-react';
import { CpTpAtpView } from './components/CpTpAtpView';
import { EditPreviewView } from './components/EditPreviewView';
import { LibraryView } from './components/LibraryView';
import { LkpdView } from './components/LkpdView';
import { ModulGeneratorView } from './components/ModulGeneratorView';
import { ProtaPromesKaldikView } from './components/ProtaPromesKaldikView';
import { SchoolSetupView } from './components/SchoolSetupView';
import {
  CpTpAtpDocument,
  LibraryDocument,
  LkpdDocument,
  ModulAjarDocument,
  NavSection,
  ProtaPromesDocument,
  SchoolProfile,
} from './types/curriculum';
import { countSchoolCompleteness } from './utils/defaults';
import {
  loadLibrary,
  loadSchoolProfile,
  saveLibrary,
  saveSchoolProfile,
  upsertLibraryDoc,
} from './utils/storage';

const NAV_ITEMS: { id: NavSection; label: string; shortLabel: string; icon: typeof Building2 }[] = [
  { id: 'kop-surat', label: 'Kop Surat Sekolah', shortLabel: 'Kop Surat', icon: Building2 },
  { id: 'buat-modul', label: 'Buat Modul Baru', shortLabel: 'Modul Baru', icon: Wand2 },
  { id: 'edit-pratinjau', label: 'Edit & Pratinjau', shortLabel: 'Pratinjau', icon: FileEdit },
  { id: 'lkpd', label: 'LKPD Terpisah', shortLabel: 'LKPD', icon: ClipboardList },
  { id: 'prota-promes', label: 'Prota, Promes & Kaldik', shortLabel: 'Prota/Promes', icon: CalendarDays },
  { id: 'analisis-cp', label: 'Analisis CP, TP & ATP', shortLabel: 'CP/TP/ATP', icon: GitBranch },
  { id: 'pustaka', label: 'Pustaka Modul', shortLabel: 'Pustaka', icon: FolderOpen },
];

export default function App() {
  // Start on Kop Surat Sekolah so user sets school identity, logo, and signature once for the entire app
  const [activeNav, setActiveNav] = useState<NavSection>('kop-surat');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [school, setSchool] = useState<SchoolProfile>(() => loadSchoolProfile());
  const [library, setLibrary] = useState<LibraryDocument[]>(() => loadLibrary());

  const [activeModul, setActiveModul] = useState<ModulAjarDocument | null>(null);
  const [activeLkpd, setActiveLkpd] = useState<LkpdDocument | null>(null);
  const [activeCpAtp, setActiveCpAtp] = useState<CpTpAtpDocument | null>(null);
  const [activeProta, setActiveProta] = useState<ProtaPromesDocument | null>(null);

  useEffect(() => {
    saveSchoolProfile(school);
  }, [school]);

  const handleSaveToLibrary = (doc: LibraryDocument) => {
    setLibrary((prev) => upsertLibraryDoc(prev, doc));
  };

  const handleDeleteFromLibrary = (id: string) => {
    setLibrary((prev) => {
      const next = prev.filter((d) => d.id !== id);
      saveLibrary(next);
      return next;
    });
  };

  const handleImportLibrary = (incoming: LibraryDocument[]) => {
    setLibrary((prev) => {
      const existingIds = new Set(prev.map((d) => d.id));
      const merged = [...incoming.filter((d) => d?.id && !existingIds.has(d.id)), ...prev];
      saveLibrary(merged);
      return merged;
    });
  };

  const handleOpenFromLibrary = (doc: LibraryDocument) => {
    if (doc.type === 'modul') {
      setActiveModul(doc);
      setActiveNav('edit-pratinjau');
    } else if (doc.type === 'lkpd') {
      setActiveLkpd(doc);
      setActiveNav('lkpd');
    } else if (doc.type === 'cp-atp') {
      setActiveCpAtp(doc);
      setActiveNav('analisis-cp');
    } else if (doc.type === 'prota-promes') {
      setActiveProta(doc);
      setActiveNav('prota-promes');
    }
  };

  const handleNavigate = (next: NavSection) => {
    setActiveNav(next);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const completeness = countSchoolCompleteness(school);
  const activeItem = NAV_ITEMS.find((i) => i.id === activeNav);

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:flex-col w-64 shrink-0 bg-white border-r border-slate-200 sticky top-0 h-screen">
        <div className="h-16 px-6 flex items-center border-b border-slate-200">
          <button
            type="button"
            onClick={() => handleNavigate('kop-surat')}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            ModulAjar
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="Menu utama">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-blue-50 text-blue-900'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-1">
          <p className="text-xs font-semibold text-slate-900 truncate">
            {school.namaSekolah || 'Sekolah belum diisi'}
          </p>
          <p className="text-[11px] text-slate-500 tabular-nums">
            Kop surat: {completeness.done}/{completeness.total} lengkap · {library.length} arsip
          </p>
        </div>
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-white h-full flex flex-col border-r border-slate-200">
            <div className="h-14 px-5 flex items-center justify-between border-b border-slate-200">
              <span className="text-base font-bold text-slate-900">ModulAjar</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Tutup menu"
                className="p-1.5 text-slate-600 hover:text-slate-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigate(item.id)}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-blue-50 text-blue-900'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar (Single Row, Clean) */}
        <header className="no-print h-14 lg:h-16 px-4 sm:px-6 lg:px-8 bg-white border-b border-slate-200 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka menu"
              className="lg:hidden inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-800 border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <Menu className="w-4 h-4" />
              Menu
            </button>
            <p className="text-sm font-semibold text-slate-900 truncate">
              {activeItem?.label}
            </p>
          </div>

          <button
            type="button"
            onClick={() => handleNavigate('buat-modul')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-900 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Wand2 className="w-3.5 h-3.5" />
            Buat Modul Baru
          </button>
        </header>

        {/* Workspace Viewport */}
        <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10">
          {activeNav === 'kop-surat' && (
            <SchoolSetupView
              school={school}
              onChange={setSchool}
              onNavigate={handleNavigate}
            />
          )}

          {activeNav === 'buat-modul' && (
            <ModulGeneratorView
              school={school}
              onGenerated={(doc) => {
                setActiveModul(doc);
                handleSaveToLibrary(doc);
                handleNavigate('edit-pratinjau');
              }}
            />
          )}

          {activeNav === 'edit-pratinjau' && (
            <EditPreviewView
              modul={activeModul}
              school={school}
              onUpdate={(next) => {
                setActiveModul(next);
                handleSaveToLibrary(next);
              }}
              onSaveToLibrary={handleSaveToLibrary}
              onCreateNew={() => handleNavigate('buat-modul')}
              onOpenLkpdFromModul={(m) => {
                setActiveModul(m);
                handleNavigate('lkpd');
              }}
            />
          )}

          {activeNav === 'lkpd' && (
            <LkpdView
              school={school}
              sourceModul={activeModul}
              activeLkpd={activeLkpd}
              onUpdateLkpd={(doc) => {
                setActiveLkpd(doc);
                handleSaveToLibrary(doc);
              }}
              onSaveToLibrary={handleSaveToLibrary}
            />
          )}

          {activeNav === 'prota-promes' && (
            <ProtaPromesKaldikView
              school={school}
              activeDoc={activeProta}
              onUpdateDoc={(doc) => {
                setActiveProta(doc);
                handleSaveToLibrary(doc);
              }}
              onSaveToLibrary={handleSaveToLibrary}
            />
          )}

          {activeNav === 'analisis-cp' && (
            <CpTpAtpView
              school={school}
              activeDoc={activeCpAtp}
              onUpdateDoc={(doc) => {
                setActiveCpAtp(doc);
                handleSaveToLibrary(doc);
              }}
              onSaveToLibrary={handleSaveToLibrary}
            />
          )}

          {activeNav === 'pustaka' && (
            <LibraryView
              documents={library}
              school={school}
              onOpen={handleOpenFromLibrary}
              onDelete={handleDeleteFromLibrary}
              onImport={handleImportLibrary}
              onCreateNew={() => handleNavigate('buat-modul')}
            />
          )}
        </main>

        {/* Compact Mobile Bottom Bar (keeps total sticky height <= 15% viewport) */}
        <nav
          aria-label="Navigasi cepat"
          className="no-print lg:hidden fixed bottom-0 inset-x-0 h-14 bg-white border-t border-slate-200 grid grid-cols-4 z-30"
        >
          {([
            { id: 'kop-surat', label: 'Kop Surat', icon: Building2 },
            { id: 'buat-modul', label: 'Modul', icon: Wand2 },
            { id: 'analisis-cp', label: 'CP/ATP', icon: GitBranch },
            { id: 'pustaka', label: 'Pustaka', icon: FolderOpen },
          ] as const).map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                  active ? 'text-blue-900 bg-blue-50/70' : 'text-slate-600'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
