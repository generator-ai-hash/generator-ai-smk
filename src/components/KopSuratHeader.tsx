import { Building2 } from 'lucide-react';
import { SchoolProfile } from '../types/curriculum';

interface KopSuratHeaderProps {
  school: SchoolProfile;
  compact?: boolean;
}

export function KopSuratHeader({ school, compact = false }: KopSuratHeaderProps) {
  const locationLine = [school.alamat, school.kota, school.provinsi, school.kodePos]
    .filter(Boolean)
    .join(', ');
  const contactLine = [
    school.telepon ? `Telp. ${school.telepon}` : '',
    school.email ? `Email: ${school.email}` : '',
    school.website ? school.website : '',
  ]
    .filter(Boolean)
    .join('  ·  ');
  const metaLine = [
    school.akreditasi ? `Akreditasi ${school.akreditasi}` : '',
    school.npsn ? `NPSN: ${school.npsn}` : '',
  ]
    .filter(Boolean)
    .join('  ·  ');

  return (
    <div className="print-break-inside-avoid">
      <div className={`flex items-center justify-between gap-4 ${compact ? 'pb-2.5' : 'pb-3.5'}`}>
        {/* Logo Kiri */}
        <div className={`flex items-center justify-center shrink-0 ${compact ? 'w-14 h-14' : 'w-20 h-20'}`}>
          {school.logoKiri ? (
            <img
              src={school.logoKiri}
              alt={`Logo ${school.namaSekolah}`}
              className="w-full h-full object-contain"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="w-full h-full rounded border border-dashed border-slate-300 flex flex-col items-center justify-center text-slate-400 no-print">
              <Building2 className="w-5 h-5" />
              <span className="text-[10px] mt-0.5">Logo</span>
            </div>
          )}
        </div>

        {/* Teks Kop */}
        <div className="flex-1 text-center font-doc leading-snug text-slate-900">
          {school.instansiInduk && (
            <p className={`${compact ? 'text-[11px]' : 'text-[13px]'} font-semibold tracking-wide uppercase`}>
              {school.instansiInduk}
            </p>
          )}
          <h2 className={`${compact ? 'text-base' : 'text-[22px]'} font-bold tracking-tight uppercase mt-0.5`}>
            {school.namaSekolah || 'Nama Satuan Pendidikan'}
          </h2>
          {metaLine && (
            <p className={`${compact ? 'text-[10px]' : 'text-[12px]'} font-semibold text-slate-700 mt-0.5`}>
              {metaLine}
            </p>
          )}
          {locationLine && (
            <p className={`${compact ? 'text-[10px]' : 'text-[12px]'} text-slate-700 mt-0.5`}>
              {locationLine}
            </p>
          )}
          {contactLine && (
            <p className={`${compact ? 'text-[9.5px]' : 'text-[11px]'} text-slate-600 mt-0.5`}>
              {contactLine}
            </p>
          )}
        </div>

        {/* Logo Kanan (opsional) */}
        <div className={`flex items-center justify-center shrink-0 ${compact ? 'w-14 h-14' : 'w-20 h-20'}`}>
          {school.logoKanan ? (
            <img
              src={school.logoKanan}
              alt="Logo Kedua"
              className="w-full h-full object-contain"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="w-full h-full" aria-hidden="true" />
          )}
        </div>
      </div>

      {/* Double horizontal official Indonesian letterhead rule */}
      <div className="border-t-[3px] border-slate-900" />
      <div className="border-t border-slate-900 mt-[2px]" />
    </div>
  );
}
