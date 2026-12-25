import { SchoolProfile } from '../types/curriculum';

interface SignatureBlockProps {
  school: SchoolProfile;
  roleRight?: string;
}

export function SignatureBlock({ school, roleRight = 'Guru Mata Pelajaran' }: SignatureBlockProps) {
  return (
    <div className="print-break-inside-avoid mt-10 pt-2 grid grid-cols-2 gap-8 font-doc text-[13px] text-slate-900">
      <div>
        <p>Mengetahui,</p>
        <p>{school.jabatanKepsek || 'Kepala Sekolah'}</p>
        <div className="h-20 flex items-center my-1">
          {school.ttdKepsek ? (
            <img
              src={school.ttdKepsek}
              alt="Tanda tangan Kepala Sekolah"
              className="max-h-20 max-w-[180px] object-contain"
              referrerPolicy="no-referrer"
            />
          ) : (
            <span className="text-[11px] text-slate-400 italic no-print">(Belum ada tanda tangan)</span>
          )}
        </div>
        <p className="font-bold underline underline-offset-4">
          {school.namaKepsek || '........................................'}
        </p>
        <p className="font-mono text-[11.5px] tabular-nums mt-0.5">
          NIP. {school.nipKepsek || '............................'}
        </p>
      </div>

      <div>
        <p>
          {school.kotaPenetapan || school.kota || '................'}, {school.tanggalPenetapan}
        </p>
        <p>{roleRight},</p>
        <div className="h-20 flex items-center my-1">
          {school.ttdGuru ? (
            <img
              src={school.ttdGuru}
              alt="Tanda tangan Guru"
              className="max-h-20 max-w-[180px] object-contain"
              referrerPolicy="no-referrer"
            />
          ) : (
            <span className="text-[11px] text-slate-400 italic no-print">(Belum ada tanda tangan)</span>
          )}
        </div>
        <p className="font-bold underline underline-offset-4">
          {school.namaGuru || '........................................'}
        </p>
        <p className="font-mono text-[11.5px] tabular-nums mt-0.5">
          NIP. {school.nipGuru || '............................'}
        </p>
      </div>
    </div>
  );
}
