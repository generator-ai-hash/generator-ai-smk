import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_ID = 'gemini-helium';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

function parseAllocation(alokasiWaktu: string): { jp: number; menitPerJp: number; pertemuan: number; totalMenit: number } {
  const s = (alokasiWaktu || '').toLowerCase();
  const jpMatch = s.match(/(\d+)\s*jp/);
  const menitMatch = s.match(/(?:x|×)\s*(\d+)\s*(?:m|menit)?/);
  const pertMatch = s.match(/(\d+)\s*pertemuan/);
  const jp = jpMatch ? parseInt(jpMatch[1], 10) : 2;
  const menitPerJp = menitMatch ? parseInt(menitMatch[1], 10) : 45;
  const pertemuan = pertMatch ? parseInt(pertMatch[1], 10) : 1;
  return { jp, menitPerJp, pertemuan, totalMenit: jp * menitPerJp * pertemuan };
}

function safeJsonParse<T>(raw: string | undefined, label: string): T {
  if (!raw || !raw.trim()) {
    throw new Error(`Model tidak mengembalikan data JSON untuk ${label}.`);
  }
  const cleaned = raw.trim().replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  return JSON.parse(cleaned) as T;
}

function extractGeminiError(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : String(err);
  if (/API_KEY_INVALID|API key not valid|PERMISSION_DENIED/i.test(msg)) {
    return {
      status: 400,
      message: 'Kunci API Gemini belum valid atau belum dikonfigurasi. Periksa panel Settings > Secrets.',
    };
  }
  if (/RESOURCE_EXHAUSTED|429|quota/i.test(msg)) {
    return {
      status: 429,
      message: 'Kuota permintaan AI sedang penuh (429). Silakan tunggu sejenak lalu coba lagi.',
    };
  }
  return {
    status: 500,
    message: msg || 'Terjadi gangguan saat memproses permintaan AI.',
  };
}

async function runSelfAuditAndFix(params: {
  docType: string;
  draft: Record<string, unknown>;
  contextSummary: string;
  deterministicFindings: string[];
  schema: Record<string, unknown>;
}): Promise<{
  fixed: Record<string, unknown>;
  issuesFound: { field: string; severity: 'perbaikan' | 'peringatan' | 'info'; issue: string; fix: string }[];
  summary: string;
}> {
  const auditPrompt = [
    `Anda adalah Auditor Senior Kurikulum Merdeka (Kemendikdasmen Deep Learning & Kemenag) dan Editor Bahasa Indonesia Baku (EYD V).`,
    `Tugas Anda: Periksa draf dokumen "${params.docType}" di bawah ini secara teliti, lalu PERBAIKI LANGSUNG setiap kesalahan atau ketidaksesuaian yang ditemukan.`,
    ``,
    `Konteks & Target Pengguna:`,
    params.contextSummary,
    ``,
    params.deterministicFindings.length > 0
      ? `Temuan Validasi Sistem Otomatis (WAJIB DIPERBAIKI):\n- ${params.deterministicFindings.join('\n- ')}`
      : `Validasi Sistem Otomatis: Tidak ada error struktur dasar, tetapi tetap lakukan audit substansi, keselarasan CP-TP-ATP, taksonomi Bloom, ketepatan durasi menit/JP, dan ejaan.`,
    ``,
    `Draf Dokumen JSON:`,
    JSON.stringify(params.draft, null, 2),
    ``,
    `Instruksi Output:`,
    `1. Kembalikan JSON lengkap dengan dua properti: "issuesFound", "summary", dan "fixedDocument".`,
    `2. Setiap item di "issuesFound" menjelaskan: "field", "severity" ("perbaikan" | "peringatan" | "info"), "issue" (kesalahan yang ditemukan), dan "fix" (perbaikan konkret yang telah diterapkan).`,
    `3. Pastikan "fixedDocument" sudah 100% terperbaiki (total menit/JP cocok persis, bahasa baku, tidak ada bidang kosong, alur CP -> TP -> ATP runtut dan operasional).`,
  ].join('\n');

  const auditInteraction = await ai.interactions.create({
    model: MODEL_ID,
    input: auditPrompt,
    system_instruction:
      'Anda selalu melakukan pemeriksaan kritis terhadap dokumen pendidikan Indonesia dan memperbaiki langsung semua kekeliruan secara jujur dan akurat. Tulis seluruh isi dalam Bahasa Indonesia baku.',
    generation_config: { thinking_level: 'low' },
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          summary: { type: 'string' },
          issuesFound: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                field: { type: 'string' },
                severity: { type: 'string', enum: ['perbaikan', 'peringatan', 'info'] },
                issue: { type: 'string' },
                fix: { type: 'string' },
              },
              required: ['field', 'severity', 'issue', 'fix'],
            },
          },
          fixedDocument: params.schema,
        },
        required: ['summary', 'issuesFound', 'fixedDocument'],
      },
    },
  });

  const parsed = safeJsonParse<{
    summary: string;
    issuesFound: { field: string; severity: 'perbaikan' | 'peringatan' | 'info'; issue: string; fix: string }[];
    fixedDocument: Record<string, unknown>;
  }>(auditInteraction.output_text, 'audit perbaikan AI');

  return {
    fixed: parsed.fixedDocument,
    issuesFound: Array.isArray(parsed.issuesFound) ? parsed.issuesFound : [],
    summary: parsed.summary || 'Dokumen telah diaudit dan diselaraskan otomatis.',
  };
}

const modulSchema = {
  type: 'object',
  properties: {
    judul: { type: 'string' },
    targetPesertaDidik: { type: 'string' },
    saranaPrasarana: { type: 'string' },
    kompetensiAwal: { type: 'string' },
    dimensiProfilLulusan: { type: 'array', items: { type: 'string' } },
    capaianPembelajaran: { type: 'string' },
    tujuanPembelajaran: { type: 'array', items: { type: 'string' } },
    alurTujuanPembelajaran: { type: 'array', items: { type: 'string' } },
    pemahamanBermakna: { type: 'string' },
    pertanyaanPemantik: { type: 'array', items: { type: 'string' } },
    kegiatanPembelajaran: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          tahap: { type: 'string', enum: ['Pendahuluan', 'Inti', 'Penutup'] },
          durasiMenit: { type: 'number' },
          aktivitasGuru: { type: 'string' },
          aktivitasSiswa: { type: 'string' },
          catatanDeepLearning: { type: 'string' },
        },
        required: ['tahap', 'durasiMenit', 'aktivitasGuru', 'aktivitasSiswa', 'catatanDeepLearning'],
      },
    },
    asesmen: {
      type: 'object',
      properties: {
        diagnostik: { type: 'string' },
        formatif: { type: 'string' },
        sumatif: { type: 'string' },
        teknikDanInstrumen: { type: 'string' },
      },
      required: ['diagnostik', 'formatif', 'sumatif', 'teknikDanInstrumen'],
    },
    pengayaanDanRemedial: {
      type: 'object',
      properties: {
        pengayaan: { type: 'string' },
        remedial: { type: 'string' },
      },
      required: ['pengayaan', 'remedial'],
    },
    refleksi: {
      type: 'object',
      properties: {
        refleksiGuru: { type: 'string' },
        refleksiSiswa: { type: 'string' },
      },
      required: ['refleksiGuru', 'refleksiSiswa'],
    },
    ringkasanMateri: { type: 'string' },
    glosarium: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          istilah: { type: 'string' },
          definisi: { type: 'string' },
        },
        required: ['istilah', 'definisi'],
      },
    },
    daftarPustaka: { type: 'array', items: { type: 'string' } },
  },
  required: [
    'judul',
    'targetPesertaDidik',
    'saranaPrasarana',
    'kompetensiAwal',
    'dimensiProfilLulusan',
    'capaianPembelajaran',
    'tujuanPembelajaran',
    'alurTujuanPembelajaran',
    'pemahamanBermakna',
    'pertanyaanPemantik',
    'kegiatanPembelajaran',
    'asesmen',
    'pengayaanDanRemedial',
    'refleksi',
    'ringkasanMateri',
    'glosarium',
    'daftarPustaka',
  ],
};

const lkpdSchema = {
  type: 'object',
  properties: {
    judul: { type: 'string' },
    tujuanPembelajaran: { type: 'array', items: { type: 'string' } },
    petunjukKerja: { type: 'array', items: { type: 'string' } },
    alatDanBahan: { type: 'array', items: { type: 'string' } },
    stimulusKontekstual: { type: 'string' },
    tugasDanLangkah: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          nomor: { type: 'number' },
          jenis: { type: 'string', enum: ['Observasi', 'Diskusi Kelompok', 'Latihan Individu', 'Refleksi'] },
          instruksi: { type: 'string' },
          ruangJawabanBaris: { type: 'number' },
          kunciSingkat: { type: 'string' },
        },
        required: ['nomor', 'jenis', 'instruksi', 'ruangJawabanBaris', 'kunciSingkat'],
      },
    },
    rubrikPenilaian: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          aspek: { type: 'string' },
          sangatBaik: { type: 'string' },
          baik: { type: 'string' },
          cukup: { type: 'string' },
          perluBimbingan: { type: 'string' },
        },
        required: ['aspek', 'sangatBaik', 'baik', 'cukup', 'perluBimbingan'],
      },
    },
  },
  required: [
    'judul',
    'tujuanPembelajaran',
    'petunjukKerja',
    'alatDanBahan',
    'stimulusKontekstual',
    'tugasDanLangkah',
    'rubrikPenilaian',
  ],
};

const cpAtpSchema = {
  type: 'object',
  properties: {
    judul: { type: 'string' },
    elemenUtama: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          namaElemen: { type: 'string' },
          capaianPembelajaran: { type: 'string' },
          kataKunciKompetensi: { type: 'array', items: { type: 'string' } },
          kontenInti: { type: 'array', items: { type: 'string' } },
        },
        required: ['namaElemen', 'capaianPembelajaran', 'kataKunciKompetensi', 'kontenInti'],
      },
    },
    barisAnalisis: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          kodeTp: { type: 'string' },
          elemen: { type: 'string' },
          materiEsensial: { type: 'string' },
          kompetensiBloom: { type: 'string' },
          rumusanTp: { type: 'string' },
          indikatorKetercapaian: { type: 'string' },
          alurUrutan: { type: 'number' },
          alokasiJp: { type: 'number' },
          semester: { type: 'string', enum: ['Ganjil', 'Genap'] },
          dimensiProfil: { type: 'string' },
        },
        required: [
          'kodeTp',
          'elemen',
          'materiEsensial',
          'kompetensiBloom',
          'rumusanTp',
          'indikatorKetercapaian',
          'alurUrutan',
          'alokasiJp',
          'semester',
          'dimensiProfil',
        ],
      },
    },
    catatanPenyelarasan: { type: 'string' },
  },
  required: ['judul', 'elemenUtama', 'barisAnalisis', 'catatanPenyelarasan'],
};

const protaPromesSchema = {
  type: 'object',
  properties: {
    judul: { type: 'string' },
    prota: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          nomor: { type: 'number' },
          semester: { type: 'string', enum: ['Ganjil', 'Genap'] },
          kodeAtp: { type: 'string' },
          tujuanPembelajaran: { type: 'string' },
          materiPokok: { type: 'string' },
          alokasiJp: { type: 'number' },
        },
        required: ['nomor', 'semester', 'kodeAtp', 'tujuanPembelajaran', 'materiPokok', 'alokasiJp'],
      },
    },
    promes: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          nomor: { type: 'number' },
          semester: { type: 'string', enum: ['Ganjil', 'Genap'] },
          materiPokok: { type: 'string' },
          alokasiJp: { type: 'number' },
          distribusiMinggu: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                bulan: { type: 'string' },
                mingguKe: { type: 'number' },
                jp: { type: 'number' },
              },
              required: ['bulan', 'mingguKe', 'jp'],
            },
          },
        },
        required: ['nomor', 'semester', 'materiPokok', 'alokasiJp', 'distribusiMinggu'],
      },
    },
  },
  required: ['judul', 'prota', 'promes'],
};

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  // 1. Generate & Self-Correct Modul Ajar
  app.post('/api/generate/modul', async (req: Request, res: Response) => {
    try {
      const { form, schoolName } = req.body || {};
      if (!form || !form.mapel || !form.topik) {
        res.status(400).json({ error: 'Mata pelajaran dan Topik/Materi Pokok wajib diisi.' });
        return;
      }

      const alloc = parseAllocation(form.alokasiWaktu || '2 JP x 45 Menit (1 Pertemuan)');
      const prompt = [
        `Buat Modul Ajar lengkap dan siap cetak sesuai standar ${form.kerangkaKurikulum}.`,
        `Satuan Pendidikan: ${schoolName || '(belum diisi)'}`,
        `Jenjang: ${form.jenjang}`,
        `Fase & Kelas: ${form.faseKelas}`,
        form.jurusanSmk ? `Konsentrasi/Jurusan SMK: ${form.jurusanSmk}` : '',
        `Mata Pelajaran: ${form.mapel}`,
        `Alokasi Waktu: ${form.alokasiWaktu} (TOTAL WAJIB = ${alloc.totalMenit} menit untuk ${alloc.pertemuan} pertemuan)`,
        `Topik / Materi Pokok: ${form.topik}`,
        `Model Pembelajaran: ${form.modelPembelajaran || 'Problem Based Learning (PBL)'}`,
        form.catatanTambahan ? `Catatan Guru: ${form.catatanTambahan}` : '',
        ``,
        `Syarat penting:`,
        `- Terapkan prinsip Deep Learning (Mindful, Meaningful, Joyful) di kolom catatanDeepLearning setiap tahap.`,
        `- Jumlah durasiMenit di seluruh kegiatanPembelajaran (Pendahuluan + Inti + Penutup) HARUS TEPAT sama dengan ${alloc.totalMenit} menit.`,
        `- Rumusan tujuanPembelajaran wajib memakai kata kerja operasional (KKO) Taksonomi Bloom/Anderson terukur.`,
        `- Gunakan dimensi profil lulusan terbaru (Keimanan & Ketakwaan, Kewargaan, Penalaran Kritis, Kreativitas, Kolaborasi, Kemandirian, Kesehatan, Komunikasi).`,
        `- Bila kerangka Kemenag, integrasikan nilai Rahmatan lil Alamin & Kurikulum Berbasis Cinta (KBC).`,
        `- Berikan ringkasanMateri yang substansial, akurat, dan kontekstual untuk siswa ${form.jenjang}.`,
      ]
        .filter(Boolean)
        .join('\n');

      const draftInteraction = await ai.interactions.create({
        model: MODEL_ID,
        input: prompt,
        system_instruction:
          'Anda adalah pakar perancang perangkat ajar resmi Kemendikdasmen & Kemenag RI. Hasilkan JSON terstruktur yang akurat, praktis, dan siap dicetak langsung oleh guru.',
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: { type: 'text', mime_type: 'application/json', schema: modulSchema },
      });

      const draft = safeJsonParse<Record<string, unknown>>(draftInteraction.output_text, 'Modul Ajar');

      // Deterministic checks
      const findings: string[] = [];
      const steps = Array.isArray(draft.kegiatanPembelajaran)
        ? (draft.kegiatanPembelajaran as { tahap?: string; durasiMenit?: number }[])
        : [];
      const sumMenit = steps.reduce((acc, s) => acc + (Number(s.durasiMenit) || 0), 0);
      if (sumMenit !== alloc.totalMenit) {
        findings.push(
          `Jumlah durasi kegiatan (${sumMenit} menit) tidak sama dengan alokasi waktu yang diminta (${alloc.totalMenit} menit). Sesuaikan durasiMenit agar total persis ${alloc.totalMenit} menit.`
        );
      }
      const stages = new Set(steps.map((s) => s.tahap));
      if (!stages.has('Pendahuluan') || !stages.has('Inti') || !stages.has('Penutup')) {
        findings.push('Tahap kegiatan pembelajaran harus memuat lengkap Pendahuluan, Inti, dan Penutup.');
      }

      const auditResult = await runSelfAuditAndFix({
        docType: 'Modul Ajar',
        draft,
        contextSummary: `${form.kerangkaKurikulum} | ${form.jenjang} | ${form.faseKelas} | ${form.mapel} | Topik: ${form.topik} | Total Menit Wajib: ${alloc.totalMenit} menit (${alloc.pertemuan} pertemuan)`,
        deterministicFindings: findings,
        schema: modulSchema,
      });

      const fixed = auditResult.fixed as Record<string, unknown>;
      const fixedSteps = Array.isArray(fixed.kegiatanPembelajaran)
        ? (fixed.kegiatanPembelajaran as { durasiMenit?: number }[])
        : [];
      const finalSum = fixedSteps.reduce((acc, s) => acc + (Number(s.durasiMenit) || 0), 0);

      res.json({
        document: {
          ...fixed,
          identitas: {
            kerangkaKurikulum: form.kerangkaKurikulum,
            jenjang: form.jenjang,
            faseKelas: form.faseKelas,
            mataPelajaran: form.mapel,
            jurusan: form.jurusanSmk || '',
            alokasiWaktu: form.alokasiWaktu,
            totalMenit: finalSum || alloc.totalMenit,
            pertemuan: alloc.pertemuan,
            topik: form.topik,
            modelPembelajaran: form.modelPembelajaran || 'Problem Based Learning (PBL)',
            targetPesertaDidik: fixed.targetPesertaDidik || 'Peserta didik reguler',
            saranaPrasarana: fixed.saranaPrasarana || 'LCD/Proyektor, Papan Tulis, LKPD',
          },
          audit: {
            status: auditResult.issuesFound.length > 0 ? 'diperbaiki' : 'terverifikasi',
            iterations: 2,
            issuesFound: auditResult.issuesFound,
            summary: auditResult.summary,
            timestamp: new Date().toISOString(),
          },
        },
      });
    } catch (err) {
      const info = extractGeminiError(err);
      res.status(info.status).json({ error: info.message });
    }
  });

  // 2. Generate & Self-Correct LKPD Terpisah
  app.post('/api/generate/lkpd', async (req: Request, res: Response) => {
    try {
      const { form, sourceModul } = req.body || {};
      const mapel = form?.mapel || sourceModul?.identitas?.mataPelajaran;
      const topik = form?.topik || sourceModul?.identitas?.topik;
      if (!mapel || !topik) {
        res.status(400).json({ error: 'Mata pelajaran dan Topik wajib diisi untuk membuat LKPD.' });
        return;
      }

      const kelompokMode = form?.kelompokMode === 'Individu' ? 'Individu' : 'Kelompok';
      const prompt = [
        `Buat LKPD (Lembar Kerja Peserta Didik) Terpisah yang siap dicetak dan dikerjakan langsung oleh siswa.`,
        `Jenjang: ${form?.jenjang || sourceModul?.identitas?.jenjang || 'SMK (Sekolah Menengah Kejuruan)'}`,
        `Fase & Kelas: ${form?.faseKelas || sourceModul?.identitas?.faseKelas || 'Fase E (Kelas 10)'}`,
        `Mata Pelajaran: ${mapel}`,
        `Topik: ${topik}`,
        `Alokasi Waktu: ${form?.alokasiWaktu || sourceModul?.identitas?.alokasiWaktu || '2 JP x 45 Menit'}`,
        `Mode Pengerjaan: ${kelompokMode}`,
        sourceModul?.tujuanPembelajaran
          ? `Referensi Tujuan Pembelajaran dari Modul Ajar:\n- ${sourceModul.tujuanPembelajaran.join('\n- ')}`
          : '',
        ``,
        `Syarat penting:`,
        `- Sertakan stimulusKontekstual nyata dari kehidupan sehari-hari / dunia kerja (jika SMK).`,
        `- Buat 5-7 tugasDanLangkah yang variatif: Observasi, Diskusi Kelompok, Latihan Individu, dan Refleksi.`,
        `- Isi ruangJawabanBaris realistis (3-6 baris per soal) dan kunciSingkat untuk pegangan guru.`,
        `- Buat rubrikPenilaian 3-4 aspek dengan kriteria terukur (Sangat Baik, Baik, Cukup, Perlu Bimbingan).`,
      ]
        .filter(Boolean)
        .join('\n');

      const draftInteraction = await ai.interactions.create({
        model: MODEL_ID,
        input: prompt,
        system_instruction:
          'Anda adalah guru teladan Indonesia penyusun LKPD kontekstual yang ramah siswa, jelas instruksinya, dan terukur rubriknya.',
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: { type: 'text', mime_type: 'application/json', schema: lkpdSchema },
      });

      const draft = safeJsonParse<Record<string, unknown>>(draftInteraction.output_text, 'LKPD');
      const findings: string[] = [];
      const tasks = Array.isArray(draft.tugasDanLangkah) ? draft.tugasDanLangkah : [];
      if (tasks.length < 4) {
        findings.push('LKPD sebaiknya memiliki minimal 4-6 butir tugas/aktivitas yang berjenjang.');
      }

      const auditResult = await runSelfAuditAndFix({
        docType: 'LKPD Terpisah',
        draft,
        contextSummary: `${mapel} | ${form?.faseKelas || ''} | Topik: ${topik} | Mode: ${kelompokMode}`,
        deterministicFindings: findings,
        schema: lkpdSchema,
      });

      res.json({
        document: {
          ...auditResult.fixed,
          identitas: {
            jenjang: form?.jenjang || sourceModul?.identitas?.jenjang || 'SMK (Sekolah Menengah Kejuruan)',
            faseKelas: form?.faseKelas || sourceModul?.identitas?.faseKelas || 'Fase E (Kelas 10)',
            mataPelajaran: mapel,
            topik,
            alokasiWaktu: form?.alokasiWaktu || sourceModul?.identitas?.alokasiWaktu || '2 JP x 45 Menit',
            kelompokMode,
          },
          audit: {
            status: auditResult.issuesFound.length > 0 ? 'diperbaiki' : 'terverifikasi',
            iterations: 2,
            issuesFound: auditResult.issuesFound,
            summary: auditResult.summary,
            timestamp: new Date().toISOString(),
          },
        },
      });
    } catch (err) {
      const info = extractGeminiError(err);
      res.status(info.status).json({ error: info.message });
    }
  });

  // 3. Generate & Self-Correct Analisis CP, TP & ATP
  app.post('/api/generate/cp-atp', async (req: Request, res: Response) => {
    try {
      const { form } = req.body || {};
      if (!form || !form.mapel || !form.faseKelas) {
        res.status(400).json({ error: 'Mata pelajaran dan Fase/Kelas wajib diisi.' });
        return;
      }

      const targetJp = Number(form.totalJpTahunan) || 72;
      const prompt = [
        `Susun dokumen resmi Analisis CP (Capaian Pembelajaran), TP (Tujuan Pembelajaran), dan ATP (Alur Tujuan Pembelajaran) selama 1 tahun ajaran.`,
        `Kerangka Kurikulum: ${form.kerangkaKurikulum}`,
        `Jenjang: ${form.jenjang}`,
        `Fase & Kelas: ${form.faseKelas}`,
        form.jurusanSmk ? `Jurusan SMK: ${form.jurusanSmk}` : '',
        `Mata Pelajaran: ${form.mapel}`,
        form.topik ? `Fokus Materi / Catatan CP: ${form.topik}` : '',
        `Target Total JP Tahunan: ${targetJp} JP (Semester Ganjil + Semester Genap HARUS tepat ${targetJp} JP)`,
        ``,
        `Syarat penting:`,
        `- Buat 2-4 elemenUtama sesuai struktur resmi CP Kemendikdasmen/Kemenag.`,
        `- Buat 8-12 barisAnalisis dengan kodeTp berurutan (TP-1.1, TP-1.2, dst.), alurUrutan (1..N dari konkret/mudah ke kompleks), kompetensiBloom jelas (C2-C6), indikatorKetercapaian terukur.`,
        `- Total alokasiJp di seluruh barisAnalisis HARUS TEPAT sama dengan ${targetJp} JP.`,
      ]
        .filter(Boolean)
        .join('\n');

      const draftInteraction = await ai.interactions.create({
        model: MODEL_ID,
        input: prompt,
        system_instruction:
          'Anda adalah konsultan kurikulum nasional ahli pemetaan CP, perumusan TP operasional, dan pengurutan ATP Kurikulum Merdeka & Kemenag.',
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: { type: 'text', mime_type: 'application/json', schema: cpAtpSchema },
      });

      const draft = safeJsonParse<Record<string, unknown>>(draftInteraction.output_text, 'Analisis CP/TP/ATP');
      const rows = Array.isArray(draft.barisAnalisis)
        ? (draft.barisAnalisis as { alokasiJp?: number; kodeTp?: string }[])
        : [];
      const sumJp = rows.reduce((acc, r) => acc + (Number(r.alokasiJp) || 0), 0);
      const findings: string[] = [];
      if (sumJp !== targetJp) {
        findings.push(
          `Total JP pada seluruh baris ATP (${sumJp} JP) tidak sama dengan target tahunan (${targetJp} JP). Sesuaikan alokasiJp agar tepat ${targetJp} JP.`
        );
      }

      const auditResult = await runSelfAuditAndFix({
        docType: 'Analisis CP, TP & ATP',
        draft,
        contextSummary: `${form.kerangkaKurikulum} | ${form.jenjang} | ${form.faseKelas} | ${form.mapel} | Target Total JP Tahunan: ${targetJp} JP`,
        deterministicFindings: findings,
        schema: cpAtpSchema,
      });

      const fixed = auditResult.fixed as Record<string, unknown>;
      const fixedRows = Array.isArray(fixed.barisAnalisis)
        ? (fixed.barisAnalisis as { alokasiJp?: number }[])
        : [];
      const finalJp = fixedRows.reduce((acc, r) => acc + (Number(r.alokasiJp) || 0), 0);

      res.json({
        document: {
          ...fixed,
          identitas: {
            kerangkaKurikulum: form.kerangkaKurikulum,
            jenjang: form.jenjang,
            faseKelas: form.faseKelas,
            mataPelajaran: form.mapel,
            jurusan: form.jurusanSmk || '',
            totalJpTahunan: finalJp || targetJp,
          },
          audit: {
            status: auditResult.issuesFound.length > 0 ? 'diperbaiki' : 'terverifikasi',
            iterations: 2,
            issuesFound: auditResult.issuesFound,
            summary: auditResult.summary,
            timestamp: new Date().toISOString(),
          },
        },
      });
    } catch (err) {
      const info = extractGeminiError(err);
      res.status(info.status).json({ error: info.message });
    }
  });

  // 4. Generate & Self-Correct Prota & Promes synced to Kaldik
  app.post('/api/generate/prota-promes', async (req: Request, res: Response) => {
    try {
      const { form, kaldik } = req.body || {};
      if (!form || !form.mapel || !Array.isArray(kaldik)) {
        res.status(400).json({ error: 'Data mata pelajaran dan Kaldik wajib diisi.' });
        return;
      }

      const jpPerMinggu = Math.max(1, Number(form.jpPerMinggu) || 4);
      const effGanjil = kaldik
        .filter((m: { semester: string }) => m.semester === 'Ganjil')
        .reduce((a: number, m: { mingguEfektif: number }) => a + (Number(m.mingguEfektif) || 0), 0);
      const effGenap = kaldik
        .filter((m: { semester: string }) => m.semester === 'Genap')
        .reduce((a: number, m: { mingguEfektif: number }) => a + (Number(m.mingguEfektif) || 0), 0);
      const totalJpGanjil = effGanjil * jpPerMinggu;
      const totalJpGenap = effGenap * jpPerMinggu;

      const kaldikSummary = kaldik
        .map(
          (m: { bulan: string; semester: string; mingguEfektif: number; statusMinggu: string[] }) =>
            `- ${m.bulan} (${m.semester}): ${m.mingguEfektif} minggu efektif; status per minggu: ${m.statusMinggu
              .map((st, idx) => `M${idx + 1}=${st}`)
              .join(', ')}`
        )
        .join('\n');

      const prompt = [
        `Susun Program Tahunan (Prota) dan Program Semester (Promes) yang TERSINKRONISASI PENUH dengan Kalender Pendidikan (Kaldik) berikut.`,
        `Kerangka: ${form.kerangkaKurikulum}`,
        `Jenjang: ${form.jenjang} | Fase & Kelas: ${form.faseKelas}`,
        `Mata Pelajaran: ${form.mapel} | Tahun Ajaran: ${form.tahunAjaran}`,
        `Alokasi JP per minggu: ${jpPerMinggu} JP`,
        `Total Semester Ganjil: ${effGanjil} minggu efektif = ${totalJpGanjil} JP (WAJIB TEPAT ${totalJpGanjil} JP)`,
        `Total Semester Genap: ${effGenap} minggu efektif = ${totalJpGenap} JP (WAJIB TEPAT ${totalJpGenap} JP)`,
        ``,
        `Rincian Kaldik:`,
        kaldikSummary,
        ``,
        `Syarat ketat:`,
        `- Total alokasiJp Prota Semester Ganjil HARUS tepat ${totalJpGanjil} JP, dan Genap tepat ${totalJpGenap} JP.`,
        `- Pada Promes, isi distribusiMinggu HANYA pada minggu yang berstatus "efektif" di Kaldik (jangan menjadwalkan JP di minggu "libur" atau "ujian").`,
        `- Setiap minggu efektif menampung total ${jpPerMinggu} JP.`,
      ].join('\n');

      const draftInteraction = await ai.interactions.create({
        model: MODEL_ID,
        input: prompt,
        system_instruction:
          'Anda adalah wakil kepala sekolah bidang kurikulum yang sangat teliti menghitung minggu efektif, Prota, dan distribusi mingguan Promes.',
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: { type: 'text', mime_type: 'application/json', schema: protaPromesSchema },
      });

      const draft = safeJsonParse<Record<string, unknown>>(draftInteraction.output_text, 'Prota & Promes');
      const prota = Array.isArray(draft.prota)
        ? (draft.prota as { semester: string; alokasiJp: number }[])
        : [];
      const sumGanjil = prota.filter((r) => r.semester === 'Ganjil').reduce((a, r) => a + (Number(r.alokasiJp) || 0), 0);
      const sumGenap = prota.filter((r) => r.semester === 'Genap').reduce((a, r) => a + (Number(r.alokasiJp) || 0), 0);
      const findings: string[] = [];
      if (sumGanjil !== totalJpGanjil) {
        findings.push(`Total JP Prota Ganjil (${sumGanjil} JP) tidak cocok dengan Kaldik (${totalJpGanjil} JP). Perbaiki agar tepat ${totalJpGanjil} JP.`);
      }
      if (sumGenap !== totalJpGenap) {
        findings.push(`Total JP Prota Genap (${sumGenap} JP) tidak cocok dengan Kaldik (${totalJpGenap} JP). Perbaiki agar tepat ${totalJpGenap} JP.`);
      }

      const auditResult = await runSelfAuditAndFix({
        docType: 'Prota & Promes Tersinkron Kaldik',
        draft,
        contextSummary: `Ganjil wajib ${totalJpGanjil} JP (${effGanjil} mgg efektif x ${jpPerMinggu} JP). Genap wajib ${totalJpGenap} JP (${effGenap} mgg efektif x ${jpPerMinggu} JP).\n${kaldikSummary}`,
        deterministicFindings: findings,
        schema: protaPromesSchema,
      });

      res.json({
        document: {
          ...auditResult.fixed,
          kaldik,
          identitas: {
            kerangkaKurikulum: form.kerangkaKurikulum,
            jenjang: form.jenjang,
            faseKelas: form.faseKelas,
            mataPelajaran: form.mapel,
            tahunAjaran: form.tahunAjaran,
            jpPerMinggu,
            totalMingguEfektifGanjil: effGanjil,
            totalMingguEfektifGenap: effGenap,
            totalJpGanjil,
            totalJpGenap,
          },
          audit: {
            status: auditResult.issuesFound.length > 0 ? 'diperbaiki' : 'terverifikasi',
            iterations: 2,
            issuesFound: auditResult.issuesFound,
            summary: auditResult.summary,
            timestamp: new Date().toISOString(),
          },
        },
      });
    } catch (err) {
      const info = extractGeminiError(err);
      res.status(info.status).json({ error: info.message });
    }
  });

  // 5. Manual Self-Audit & Auto-Fix on any edited document
  app.post('/api/audit-fix', async (req: Request, res: Response) => {
    try {
      const { docType, document } = req.body || {};
      if (!document || !docType) {
        res.status(400).json({ error: 'Dokumen yang akan diaudit tidak lengkap.' });
        return;
      }

      const schemaMap: Record<string, Record<string, unknown>> = {
        modul: modulSchema,
        lkpd: lkpdSchema,
        'cp-atp': cpAtpSchema,
        'prota-promes': protaPromesSchema,
      };
      const schema = schemaMap[docType];
      if (!schema) {
        res.status(400).json({ error: 'Tipe dokumen tidak dikenali.' });
        return;
      }

      const findings: string[] = [];
      let context = `Audit manual pengguna pada dokumen ${docType}`;
      if (docType === 'modul' && document.identitas?.totalMenit) {
        const steps = Array.isArray(document.kegiatanPembelajaran) ? document.kegiatanPembelajaran : [];
        const sum = steps.reduce((a: number, s: { durasiMenit?: number }) => a + (Number(s.durasiMenit) || 0), 0);
        context += ` | Target durasi wajib: ${document.identitas.totalMenit} menit.`;
        if (sum !== Number(document.identitas.totalMenit)) {
          findings.push(
            `Total durasi kegiatan (${sum} menit) belum sama dengan alokasi waktu identitas (${document.identitas.totalMenit} menit).`
          );
        }
      }

      // Extract only editable body matching schema
      const draftBody: Record<string, unknown> = {};
      const props = (schema.properties || {}) as Record<string, unknown>;
      for (const key of Object.keys(props)) {
        if (key in document) {
          draftBody[key] = document[key];
        }
      }

      const auditResult = await runSelfAuditAndFix({
        docType,
        draft: draftBody,
        contextSummary: context,
        deterministicFindings: findings,
        schema,
      });

      res.json({
        fixedFields: auditResult.fixed,
        audit: {
          status: auditResult.issuesFound.length > 0 ? 'diperbaiki' : 'terverifikasi',
          iterations: 1,
          issuesFound: auditResult.issuesFound,
          summary: auditResult.summary,
          timestamp: new Date().toISOString(),
        },
      });
    } catch (err) {
      const info = extractGeminiError(err);
      res.status(info.status).json({ error: info.message });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (isProd && fs.existsSync(path.resolve(__dirname, 'dist'))) {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ModulAjar server berjalan di http://localhost:${PORT}`);
  });
}

createApp();
