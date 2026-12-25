import { useState } from 'react';
import { CheckCircle2, ChevronDown, ChevronUp, Loader2, RefreshCw, Wrench } from 'lucide-react';
import { SelfCorrectionAudit } from '../types/curriculum';

interface AuditBannerProps {
  audit?: SelfCorrectionAudit;
  onReAudit?: () => void;
  auditing?: boolean;
}

export function AuditBanner({ audit, onReAudit, auditing = false }: AuditBannerProps) {
  const [expanded, setExpanded] = useState(false);

  if (!audit) return null;

  const hasFixes = audit.issuesFound.length > 0;

  return (
    <div className="no-print rounded-lg border border-slate-200 bg-white overflow-hidden">
      <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          {hasFixes ? (
            <Wrench className="w-4 h-4 text-amber-700 mt-0.5 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-700 mt-0.5 shrink-0" />
          )}
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900">
              {hasFixes
                ? `AI menemukan & memperbaiki ${audit.issuesFound.length} catatan otomatis`
                : 'Lolos pemeriksaan mandiri AI tanpa kesalahan'}
            </p>
            <p className="text-xs text-slate-600 mt-0.5">{audit.summary}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {hasFixes && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap"
            >
              {expanded ? 'Tutup rincian' : 'Lihat perbaikan'}
              {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          )}
          {onReAudit && (
            <button
              type="button"
              onClick={onReAudit}
              disabled={auditing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-900 bg-blue-50 hover:bg-blue-100 rounded-md transition-colors disabled:opacity-60 whitespace-nowrap"
            >
              {auditing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" />
              )}
              Audit & Perbaiki Ulang
            </button>
          )}
        </div>
      </div>

      {expanded && hasFixes && (
        <div className="border-t border-slate-200 divide-y divide-slate-100 bg-slate-50/70">
          {audit.issuesFound.map((item, idx) => (
            <div key={idx} className="px-4 py-2.5 text-xs grid grid-cols-1 md:grid-cols-12 gap-2">
              <div className="md:col-span-3 font-medium text-slate-800">{item.field}</div>
              <div className="md:col-span-4 text-slate-600">
                <span className="font-medium text-amber-800">Temuan: </span>
                {item.issue}
              </div>
              <div className="md:col-span-5 text-slate-700">
                <span className="font-medium text-emerald-800">Perbaikan: </span>
                {item.fix}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
