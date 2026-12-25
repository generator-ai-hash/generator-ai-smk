import React, { useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, ImagePlus, Trash2 } from 'lucide-react';
import { NavSection, SchoolProfile } from '../types/curriculum';
import { countSchoolCompleteness } from '../utils/defaults';
import { optimizeLogoImage } from '../utils/storage';
import { KopSuratHeader } from './KopSuratHeader';
import { SignatureBlock } from './SignatureBlock';
import { SignaturePad } from './SignaturePad';

interface SchoolSetupViewProps {
  school: SchoolProfile;
  onChange: (next: SchoolProfile) => void;
  onNavigate: (section: NavSection) => void;
}

export function SchoolSetupView({ school, onChange, onNavigate }: SchoolSetupViewProps) {
  const logoLeftRef = useRef<HTMLInputElement | null>(null);
  const logoRightRef = useRef<HTMLInputElement | null>(null);
  const [savedHint, setSavedHint] = useState(false);

  const completeness = countSchoolCompleteness(school);

  const update = <K extends keyof SchoolProfile>(key: K, value: SchoolProfile[K]) => {
    onChange({ ...school, [key]: value });
    setSavedHint(true);
    window.setTimeout(() => setSavedHint(false), 1800);
  };

  const handleLogoUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    key: 'logoKiri' | 'logoKanan'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await optimizeLogoImage(file, 360);
    update(key, dataUrl);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      {/* Opening Guidance Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-blue-900">Langkah 1 · Pengaturan Terpadu</p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-1 text-balance">
            Kop Surat Sekolah & Tanda Tangan
          </h1>
          <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
            Cukup isi identitas sekolah, unggah logo, dan buat atau unggah tanda tangan sekali saja.
            Seluruh data otomatis terhubung ke Modul Ajar, LKPD, Analisis CP/TP/ATP, Prota, Promes, dan Kaldik.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <div className="text-right">
            <p className="text-xs text-slate-500">Kelengkapan Profil</p>
            <p className="text-sm font-semibold text-slate-900 tabular-nums">
              {completeness.done} / {completeness.total} terisi
              {savedHint && <span className="ml-2 text-xs font-medium text-emerald-700">· Tersimpan</span>}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('buat-modul')}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-900 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            Buat Modul Baru
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Sync Overview Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-b border-slate-200 pb-5">
        {[
          'Otomatis masuk ke Modul Ajar, LKPD, CP/TP/ATP, Prota & Promes',
          'Nama sekolah, NIP guru, dan kepala sekolah tersinkron ke seluruh cetak PDF & Word',
          'Tanda tangan bisa digambar langsung di layar atau diunggah dari foto/PNG',
        ].map((line, i) => (
          <div key={i} className="flex items-start gap-2 text-xs text-slate-700 leading-relaxed">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            <span>{line}</span>
          </div>
        ))}
      </div>

      {/* 2-Column Split: Form + Live Official Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Form Column */}
        <div className="xl:col-span-6 space-y-6">
          {/* Identitas Sekolah */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-900">Identitas Satuan Pendidikan</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Instansi Induk / Dinas / Yayasan
                </label>
                <input
                  type="text"
                  value={school.instansiInduk}
                  onChange={(e) => update('instansiInduk', e.target.value)}
                  placeholder="Contoh: PEMERINTAH PROVINSI JAWA BARAT / DINAS PENDIDIKAN"
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Nama Sekolah / Madrasah
                </label>
                <input
                  type="text"
                  value={school.namaSekolah}
                  onChange={(e) => update('namaSekolah', e.target.value)}
                  placeholder="Contoh: SMK Pelita Bangsa"
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">NPSN</label>
                <input
                  type="text"
                  value={school.npsn}
                  onChange={(e) => update('npsn', e.target.value)}
                  placeholder="2020xxxx"
                  className="w-full px-3.5 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Akreditasi</label>
                <select
                  value={school.akreditasi}
                  onChange={(e) => update('akreditasi', e.target.value)}
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 bg-white text-slate-900"
                >
                  <option value="A">A (Unggul)</option>
                  <option value="B">B (Baik)</option>
                  <option value="C">C (Cukup)</option>
                  <option value="">Tidak ditampilkan</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Alamat Lengkap</label>
                <input
                  type="text"
                  value={school.alamat}
                  onChange={(e) => update('alamat', e.target.value)}
                  placeholder="Jl. Raya Pendidikan No. 12"
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Kota / Kabupaten</label>
                <input
                  type="text"
                  value={school.kota}
                  onChange={(e) => update('kota', e.target.value)}
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 bg-white text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Provinsi</label>
                <input
                  type="text"
                  value={school.provinsi}
                  onChange={(e) => update('provinsi', e.target.value)}
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 bg-white text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Telepon</label>
                <input
                  type="text"
                  value={school.telepon}
                  onChange={(e) => update('telepon', e.target.value)}
                  placeholder="(022) 123456"
                  className="w-full px-3.5 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 bg-white text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Email Sekolah</label>
                <input
                  type="email"
                  value={school.email}
                  onChange={(e) => update('email', e.target.value)}
                  placeholder="info@sekolah.sch.id"
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 bg-white text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Tahun Ajaran</label>
                <input
                  type="text"
                  value={school.tahunAjaran}
                  onChange={(e) => update('tahunAjaran', e.target.value)}
                  placeholder="2026/2027"
                  className="w-full px-3.5 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 bg-white text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Semester Aktif</label>
                <select
                  value={school.semester}
                  onChange={(e) => update('semester', e.target.value as 'Ganjil' | 'Genap')}
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 bg-white text-slate-900"
                >
                  <option value="Ganjil">Ganjil</option>
                  <option value="Genap">Genap</option>
                </select>
              </div>
            </div>
          </section>

          {/* Logo Sekolah */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-900">Logo Kop Surat</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {([
                { key: 'logoKiri', title: 'Logo Utama (Kiri)', ref: logoLeftRef },
                { key: 'logoKanan', title: 'Logo Tambahan (Kanan, opsional)', ref: logoRightRef },
              ] as const).map(({ key, title, ref }) => (
                <div key={key} className="space-y-2">
                  <p className="text-xs font-medium text-slate-700">{title}</p>
                  <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4 flex flex-col items-center justify-center gap-2 min-h-[124px]">
                    {school[key] ? (
                      <>
                        <img
                          src={school[key]}
                          alt={title}
                          className="h-14 w-14 object-contain"
                          referrerPolicy="no-referrer"
                        />
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => ref.current?.click()}
                            className="text-xs font-medium text-blue-900 hover:underline whitespace-nowrap"
                          >
                            Ganti
                          </button>
                          <button
                            type="button"
                            onClick={() => update(key, '')}
                            className="inline-flex items-center gap-1 text-xs font-medium text-rose-700 hover:underline whitespace-nowrap"
                          >
                            <Trash2 className="w-3 h-3" />
                            Hapus
                          </button>
                        </div>
                      </>
                    ) : (
                      <>
                        <ImagePlus className="w-5 h-5 text-slate-400" />
                        <button
                          type="button"
                          onClick={() => ref.current?.click()}
                          className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-md text-slate-800 hover:bg-slate-100 whitespace-nowrap"
                        >
                          Unggah Logo
                        </button>
                        <span className="text-[11px] text-slate-500">PNG / JPG</span>
                      </>
                    )}
                    <input
                      ref={ref}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(e) => handleLogoUpload(e, key)}
                      className="hidden"
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Penandatangan & Tanda Tangan Digital */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
            <h2 className="text-base font-semibold text-slate-900">Kepala Sekolah, Guru & Tanda Tangan Digital</h2>

            <div className="space-y-4 pb-5 border-b border-slate-100">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Nama Kepala Sekolah
                  </label>
                  <input
                    type="text"
                    value={school.namaKepsek}
                    onChange={(e) => update('namaKepsek', e.target.value)}
                    placeholder="Drs. H. Ahmad Hidayat, M.Pd."
                    className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 bg-white text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    NIP Kepala Sekolah
                  </label>
                  <input
                    type="text"
                    value={school.nipKepsek}
                    onChange={(e) => update('nipKepsek', e.target.value)}
                    placeholder="19720510 199803 1 004"
                    className="w-full px-3.5 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 bg-white text-slate-900"
                  />
                </div>
              </div>
              <SignaturePad
                label="Tanda Tangan Kepala Sekolah"
                value={school.ttdKepsek}
                onChange={(val) => update('ttdKepsek', val)}
              />
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Nama Guru / Wali Kelas
                  </label>
                  <input
                    type="text"
                    value={school.namaGuru}
                    onChange={(e) => update('namaGuru', e.target.value)}
                    placeholder="Siti Rahmawati, S.Pd."
                    className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 bg-white text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    NIP / NUPTK Guru
                  </label>
                  <input
                    type="text"
                    value={school.nipGuru}
                    onChange={(e) => update('nipGuru', e.target.value)}
                    placeholder="19890314 202012 2 008"
                    className="w-full px-3.5 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 bg-white text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Kota Penetapan Dokumen
                  </label>
                  <input
                    type="text"
                    value={school.kotaPenetapan}
                    onChange={(e) => update('kotaPenetapan', e.target.value)}
                    className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 bg-white text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Tanggal Penetapan
                  </label>
                  <input
                    type="text"
                    value={school.tanggalPenetapan}
                    onChange={(e) => update('tanggalPenetapan', e.target.value)}
                    className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 bg-white text-slate-900"
                  />
                </div>
              </div>
              <SignaturePad
                label="Tanda Tangan Guru"
                value={school.ttdGuru}
                onChange={(val) => update('ttdGuru', val)}
              />
            </div>
          </section>
        </div>

        {/* Sticky Live Official A4 Preview Column */}
        <div className="xl:col-span-6 xl:sticky xl:top-20 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Pratinjau Langsung Kop Surat & Tanda Tangan</h2>
            <span className="text-xs text-slate-500">Format A4 Resmi</span>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
            <KopSuratHeader school={school} />

            <div className="mt-6 space-y-3 font-doc text-center text-slate-800">
              <p className="text-sm font-bold tracking-wide uppercase">
                Contoh Header Perangkat Ajar
              </p>
              <p className="text-xs text-slate-500">
                Modul Ajar · LKPD Terpisah · Analisis CP, TP & ATP · Prota, Promes & Kaldik
              </p>
              <div className="my-5 border-t border-b border-dashed border-slate-200 py-4 text-left text-xs text-slate-600 space-y-1">
                <p>
                  <span className="font-semibold text-slate-800">Satuan Pendidikan:</span>{' '}
                  {school.namaSekolah || '-'}
                </p>
                <p>
                  <span className="font-semibold text-slate-800">Tahun Ajaran / Semester:</span>{' '}
                  {school.tahunAjaran} · {school.semester}
                </p>
                <p>
                  <span className="font-semibold text-slate-800">Lokasi:</span>{' '}
                  {[school.kota, school.provinsi].filter(Boolean).join(', ') || '-'}
                </p>
              </div>
            </div>

            <SignatureBlock school={school} />
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-slate-900">Siap membuat perangkat ajar?</p>
              <p className="text-xs text-slate-600 mt-0.5">
                {completeness.missing.length === 0
                  ? 'Semua identitas dan tanda tangan telah lengkap dan terhubung.'
                  : `Bisa langsung lanjut — belum terisi: ${completeness.missing.join(', ')}.`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('buat-modul')}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-900 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Buka Buat Modul Baru
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
