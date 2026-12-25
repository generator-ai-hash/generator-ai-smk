export type NavSection =
  | 'kop-surat'
  | 'buat-modul'
  | 'edit-pratinjau'
  | 'lkpd'
  | 'prota-promes'
  | 'analisis-cp'
  | 'pustaka';

export type KerangkaKurikulum =
  | 'Kurikulum Merdeka & Deep Learning (Kemendikdasmen)'
  | 'Kurikulum Merdeka Madrasah & KBC (Kemenag)';

export type JenjangPendidikan =
  | 'SD / MI'
  | 'SMP / MTs'
  | 'SMA / MA'
  | 'SMK (Sekolah Menengah Kejuruan)';

export interface SchoolProfile {
  instansiInduk: string;
  namaSekolah: string;
  npsn: string;
  akreditasi: string;
  alamat: string;
  kodePos: string;
  kota: string;
  provinsi: string;
  telepon: string;
  email: string;
  website: string;
  logoKiri: string; // data URL
  logoKanan: string; // data URL
  namaKepsek: string;
  nipKepsek: string;
  jabatanKepsek: string;
  ttdKepsek: string; // data URL
  namaGuru: string;
  nipGuru: string;
  mapelGuru: string;
  ttdGuru: string; // data URL
  tahunAjaran: string;
  semester: 'Ganjil' | 'Genap';
  kotaPenetapan: string;
  tanggalPenetapan: string;
}

export interface AuditIssue {
  field: string;
  severity: 'perbaikan' | 'peringatan' | 'info';
  issue: string;
  fix: string;
}

export interface SelfCorrectionAudit {
  status: 'terverifikasi' | 'diperbaiki';
  iterations: number;
  issuesFound: AuditIssue[];
  summary: string;
  timestamp: string;
}

export interface CurriculumFormInput {
  kerangkaKurikulum: KerangkaKurikulum;
  jenjang: JenjangPendidikan;
  faseKelas: string;
  mapel: string;
  alokasiWaktu: string;
  topik: string;
  jurusanSmk: string;
  modelPembelajaran: string;
  catatanTambahan: string;
}

export interface LearningStep {
  tahap: 'Pendahuluan' | 'Inti' | 'Penutup';
  durasiMenit: number;
  aktivitasGuru: string;
  aktivitasSiswa: string;
  catatanDeepLearning: string;
}

export interface AsesmenBlock {
  diagnostik: string;
  formatif: string;
  sumatif: string;
  teknikDanInstrumen: string;
}

export interface ModulAjarDocument {
  id: string;
  type: 'modul';
  createdAt: string;
  updatedAt: string;
  judul: string;
  identitas: {
    kerangkaKurikulum: string;
    jenjang: string;
    faseKelas: string;
    mataPelajaran: string;
    jurusan: string;
    alokasiWaktu: string;
    totalMenit: number;
    pertemuan: number;
    topik: string;
    modelPembelajaran: string;
    targetPesertaDidik: string;
    saranaPrasarana: string;
  };
  kompetensiAwal: string;
  dimensiProfilLulusan: string[];
  capaianPembelajaran: string;
  tujuanPembelajaran: string[];
  alurTujuanPembelajaran: string[];
  pemahamanBermakna: string;
  pertanyaanPemantik: string[];
  kegiatanPembelajaran: LearningStep[];
  asesmen: AsesmenBlock;
  pengayaanDanRemedial: {
    pengayaan: string;
    remedial: string;
  };
  refleksi: {
    refleksiGuru: string;
    refleksiSiswa: string;
  };
  ringkasanMateri: string;
  glosarium: { istilah: string; definisi: string }[];
  daftarPustaka: string[];
  audit?: SelfCorrectionAudit;
}

export interface LkpdQuestion {
  nomor: number;
  jenis: 'Observasi' | 'Diskusi Kelompok' | 'Latihan Individu' | 'Refleksi';
  instruksi: string;
  ruangJawabanBaris: number;
  kunciSingkat: string;
}

export interface LkpdDocument {
  id: string;
  type: 'lkpd';
  createdAt: string;
  updatedAt: string;
  sourceModulId?: string;
  judul: string;
  identitas: {
    jenjang: string;
    faseKelas: string;
    mataPelajaran: string;
    topik: string;
    alokasiWaktu: string;
    kelompokMode: 'Individu' | 'Kelompok';
  };
  tujuanPembelajaran: string[];
  petunjukKerja: string[];
  alatDanBahan: string[];
  stimulusKontekstual: string;
  tugasDanLangkah: LkpdQuestion[];
  rubrikPenilaian: {
    aspek: string;
    sangatBaik: string;
    baik: string;
    cukup: string;
    perluBimbingan: string;
  }[];
  audit?: SelfCorrectionAudit;
}

export interface CpTpAtpRow {
  kodeTp: string;
  elemen: string;
  materiEsensial: string;
  kompetensiBloom: string;
  rumusanTp: string;
  indikatorKetercapaian: string;
  alurUrutan: number;
  alokasiJp: number;
  semester: 'Ganjil' | 'Genap';
  dimensiProfil: string;
}

export interface CpTpAtpDocument {
  id: string;
  type: 'cp-atp';
  createdAt: string;
  updatedAt: string;
  judul: string;
  identitas: {
    kerangkaKurikulum: string;
    jenjang: string;
    faseKelas: string;
    mataPelajaran: string;
    jurusan: string;
    totalJpTahunan: number;
  };
  elemenUtama: {
    namaElemen: string;
    capaianPembelajaran: string;
    kataKunciKompetensi: string[];
    kontenInti: string[];
  }[];
  barisAnalisis: CpTpAtpRow[];
  catatanPenyelarasan: string;
  audit?: SelfCorrectionAudit;
}

export interface KaldikMonth {
  bulan: string;
  semester: 'Ganjil' | 'Genap';
  jumlahMinggu: number;
  mingguEfektif: number;
  mingguTidakEfektif: number;
  keteranganAgenda: string;
  statusMinggu: ('efektif' | 'libur' | 'ujian' | 'kegiatan')[];
}

export interface ProtaRow {
  nomor: number;
  semester: 'Ganjil' | 'Genap';
  kodeAtp: string;
  tujuanPembelajaran: string;
  materiPokok: string;
  alokasiJp: number;
}

export interface PromesRow {
  nomor: number;
  semester: 'Ganjil' | 'Genap';
  materiPokok: string;
  alokasiJp: number;
  distribusiMinggu: { bulan: string; mingguKe: number; jp: number }[];
}

export interface ProtaPromesDocument {
  id: string;
  type: 'prota-promes';
  createdAt: string;
  updatedAt: string;
  judul: string;
  identitas: {
    kerangkaKurikulum: string;
    jenjang: string;
    faseKelas: string;
    mataPelajaran: string;
    tahunAjaran: string;
    jpPerMinggu: number;
    totalMingguEfektifGanjil: number;
    totalMingguEfektifGenap: number;
    totalJpGanjil: number;
    totalJpGenap: number;
  };
  kaldik: KaldikMonth[];
  prota: ProtaRow[];
  promes: PromesRow[];
  audit?: SelfCorrectionAudit;
}

export type LibraryDocument =
  | ModulAjarDocument
  | LkpdDocument
  | CpTpAtpDocument
  | ProtaPromesDocument;
