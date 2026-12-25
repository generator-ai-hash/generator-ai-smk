import { KaldikMonth, SchoolProfile } from '../types/curriculum';

export const DEFAULT_SCHOOL_PROFILE: SchoolProfile = {
  instansiInduk: 'PEMERINTAH PROVINSI / DINAS PENDIDIKAN',
  namaSekolah: 'SMK Pelita Bangsa',
  npsn: '',
  akreditasi: 'A',
  alamat: 'Jl. Pendidikan No. 12',
  kodePos: '',
  kota: 'Bandung',
  provinsi: 'Jawa Barat',
  telepon: '',
  email: '',
  website: '',
  logoKiri: '',
  logoKanan: '',
  namaKepsek: '',
  nipKepsek: '',
  jabatanKepsek: 'Kepala Sekolah',
  ttdKepsek: '',
  namaGuru: '',
  nipGuru: '',
  mapelGuru: 'Matematika',
  ttdGuru: '',
  tahunAjaran: '2026/2027',
  semester: 'Ganjil',
  kotaPenetapan: 'Bandung',
  tanggalPenetapan: new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }),
};

export const FASE_KELAS_BY_JENJANG: Record<string, string[]> = {
  'SD / MI': [
    'Fase A (Kelas 1)',
    'Fase A (Kelas 2)',
    'Fase B (Kelas 3)',
    'Fase B (Kelas 4)',
    'Fase C (Kelas 5)',
    'Fase C (Kelas 6)',
  ],
  'SMP / MTs': [
    'Fase D (Kelas 7)',
    'Fase D (Kelas 8)',
    'Fase D (Kelas 9)',
  ],
  'SMA / MA': [
    'Fase E (Kelas 10)',
    'Fase F (Kelas 11)',
    'Fase F (Kelas 12)',
  ],
  'SMK (Sekolah Menengah Kejuruan)': [
    'Fase E (Kelas 10)',
    'Fase F (Kelas 11)',
    'Fase F (Kelas 12)',
  ],
};

export const MAPEL_QUICK_OPTIONS = [
  'Matematika',
  'Bahasa Indonesia',
  'Bahasa Inggris',
  'Informatika',
  'Projek IPAS',
  'Dasar Kejuruan',
  'PKK',
];

export const ALOKASI_QUICK_OPTIONS = [
  '2 JP x 35m',
  '2 JP x 40m',
  '2 JP x 45m',
  '3 JP x 45m',
  '2 Pertemuan',
];

export const MODEL_PEMBELAJARAN_OPTIONS = [
  'Problem Based Learning (PBL)',
  'Project Based Learning (PjBL)',
  'Discovery Learning',
  'Inquiry Learning',
  'Teaching Factory (TEFA)',
  'Cooperative Learning (Jigsaw/TPS)',
];

export const DEFAULT_KALDIK: KaldikMonth[] = [
  {
    bulan: 'Juli',
    semester: 'Ganjil',
    jumlahMinggu: 4,
    mingguEfektif: 2,
    mingguTidakEfektif: 2,
    keteranganAgenda: 'MPLS & Libur Akhir Tahun Ajaran',
    statusMinggu: ['libur', 'kegiatan', 'efektif', 'efektif'],
  },
  {
    bulan: 'Agustus',
    semester: 'Ganjil',
    jumlahMinggu: 4,
    mingguEfektif: 4,
    mingguTidakEfektif: 0,
    keteranganAgenda: 'Pembelajaran efektif & HUT RI',
    statusMinggu: ['efektif', 'efektif', 'efektif', 'efektif'],
  },
  {
    bulan: 'September',
    semester: 'Ganjil',
    jumlahMinggu: 4,
    mingguEfektif: 3,
    mingguTidakEfektif: 1,
    keteranganAgenda: 'Sumatif Tengah Semester (STS)',
    statusMinggu: ['efektif', 'efektif', 'ujian', 'efektif'],
  },
  {
    bulan: 'Oktober',
    semester: 'Ganjil',
    jumlahMinggu: 5,
    mingguEfektif: 5,
    mingguTidakEfektif: 0,
    keteranganAgenda: 'Pembelajaran efektif & Kokurikuler',
    statusMinggu: ['efektif', 'efektif', 'efektif', 'efektif', 'efektif'],
  },
  {
    bulan: 'November',
    semester: 'Ganjil',
    jumlahMinggu: 4,
    mingguEfektif: 4,
    mingguTidakEfektif: 0,
    keteranganAgenda: 'Pembelajaran efektif & Uji Praktik',
    statusMinggu: ['efektif', 'efektif', 'efektif', 'efektif'],
  },
  {
    bulan: 'Desember',
    semester: 'Ganjil',
    jumlahMinggu: 4,
    mingguEfektif: 1,
    mingguTidakEfektif: 3,
    keteranganAgenda: 'SAS, Pembagian Rapor & Libur Semester',
    statusMinggu: ['efektif', 'ujian', 'kegiatan', 'libur'],
  },
  {
    bulan: 'Januari',
    semester: 'Genap',
    jumlahMinggu: 4,
    mingguEfektif: 4,
    mingguTidakEfektif: 0,
    keteranganAgenda: 'Awal Semester Genap',
    statusMinggu: ['efektif', 'efektif', 'efektif', 'efektif'],
  },
  {
    bulan: 'Februari',
    semester: 'Genap',
    jumlahMinggu: 4,
    mingguEfektif: 4,
    mingguTidakEfektif: 0,
    keteranganAgenda: 'Pembelajaran efektif',
    statusMinggu: ['efektif', 'efektif', 'efektif', 'efektif'],
  },
  {
    bulan: 'Maret',
    semester: 'Genap',
    jumlahMinggu: 4,
    mingguEfektif: 2,
    mingguTidakEfektif: 2,
    keteranganAgenda: 'STS Genap & Libur Hari Raya',
    statusMinggu: ['efektif', 'ujian', 'libur', 'efektif'],
  },
  {
    bulan: 'April',
    semester: 'Genap',
    jumlahMinggu: 5,
    mingguEfektif: 4,
    mingguTidakEfektif: 1,
    keteranganAgenda: 'Kegiatan Sekolah / UKK',
    statusMinggu: ['kegiatan', 'efektif', 'efektif', 'efektif', 'efektif'],
  },
  {
    bulan: 'Mei',
    semester: 'Genap',
    jumlahMinggu: 4,
    mingguEfektif: 4,
    mingguTidakEfektif: 0,
    keteranganAgenda: 'Pembelajaran efektif & Pengayaan',
    statusMinggu: ['efektif', 'efektif', 'efektif', 'efektif'],
  },
  {
    bulan: 'Juni',
    semester: 'Genap',
    jumlahMinggu: 4,
    mingguEfektif: 1,
    mingguTidakEfektif: 3,
    keteranganAgenda: 'ASAT, Pengolahan Nilai & Rapor',
    statusMinggu: ['efektif', 'ujian', 'kegiatan', 'libur'],
  },
];

export function countSchoolCompleteness(profile: SchoolProfile): {
  done: number;
  total: number;
  missing: string[];
} {
  const checks: [boolean, string][] = [
    [Boolean(profile.namaSekolah.trim()), 'Nama Sekolah'],
    [Boolean(profile.alamat.trim()), 'Alamat Sekolah'],
    [Boolean(profile.logoKiri), 'Logo Sekolah'],
    [Boolean(profile.namaKepsek.trim()), 'Nama Kepala Sekolah'],
    [Boolean(profile.namaGuru.trim()), 'Nama Guru'],
    [Boolean(profile.ttdGuru || profile.ttdKepsek), 'Tanda Tangan Digital'],
  ];
  const missing = checks.filter(([ok]) => !ok).map(([, label]) => label);
  return {
    done: checks.length - missing.length,
    total: checks.length,
    missing,
  };
}
