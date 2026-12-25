import {
  AlignmentType,
  BorderStyle,
  Document,
  ImageRun,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import {
  CpTpAtpDocument,
  LkpdDocument,
  ModulAjarDocument,
  ProtaPromesDocument,
  SchoolProfile,
} from '../types/curriculum';

function dataUrlToUint8Array(dataUrl: string): Uint8Array | null {
  if (!dataUrl || !dataUrl.includes(',')) return null;
  try {
    const base64 = dataUrl.split(',')[1];
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

function getImageType(dataUrl: string): 'png' | 'jpg' {
  return dataUrl.startsWith('data:image/jpeg') || dataUrl.startsWith('data:image/jpg') ? 'jpg' : 'png';
}

function noBorderCell(children: (Paragraph | Table)[], widthPct?: number): TableCell {
  return new TableCell({
    width: widthPct ? { size: widthPct, type: WidthType.PERCENTAGE } : undefined,
    borders: {
      top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
    },
    children,
  });
}

function dataCell(text: string, opts?: { bold?: boolean; shaded?: boolean; align?: (typeof AlignmentType)[keyof typeof AlignmentType]; widthPct?: number }): TableCell {
  return new TableCell({
    width: opts?.widthPct ? { size: opts.widthPct, type: WidthType.PERCENTAGE } : undefined,
    shading: opts?.shaded ? { fill: 'F1F5F9' } : undefined,
    margins: { top: 80, bottom: 80, left: 120, right: 120 },
    borders: {
      top: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
      bottom: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
      left: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
      right: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
    },
    children: [
      new Paragraph({
        alignment: opts?.align ?? AlignmentType.LEFT,
        children: [
          new TextRun({
            text: text || '-',
            bold: opts?.bold,
            size: 19,
            font: 'Calibri',
          }),
        ],
      }),
    ],
  });
}

function buildKopSurat(school: SchoolProfile): (Paragraph | Table)[] {
  const logoLeftBytes = dataUrlToUint8Array(school.logoKiri);
  const logoRightBytes = dataUrlToUint8Array(school.logoKanan);

  const leftLogoCell = noBorderCell(
    [
      logoLeftBytes
        ? new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new ImageRun({
                data: logoLeftBytes,
                type: getImageType(school.logoKiri),
                transformation: { width: 64, height: 64 },
              }),
            ],
          })
        : new Paragraph({ text: '' }),
    ],
    15
  );

  const rightLogoCell = noBorderCell(
    [
      logoRightBytes
        ? new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new ImageRun({
                data: logoRightBytes,
                type: getImageType(school.logoKanan),
                transformation: { width: 64, height: 64 },
              }),
            ],
          })
        : new Paragraph({ text: '' }),
    ],
    15
  );

  const contactParts = [
    school.telepon ? `Telp. ${school.telepon}` : '',
    school.email ? `Email: ${school.email}` : '',
    school.website ? school.website : '',
  ].filter(Boolean);

  const centerCell = noBorderCell(
    [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 20 },
        children: [
          new TextRun({
            text: (school.instansiInduk || '').toUpperCase(),
            bold: true,
            size: 19,
            font: 'Times New Roman',
          }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 20 },
        children: [
          new TextRun({
            text: (school.namaSekolah || 'NAMA SATUAN PENDIDIKAN').toUpperCase(),
            bold: true,
            size: 28,
            font: 'Times New Roman',
          }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 20 },
        children: [
          new TextRun({
            text: [
              school.akreditasi ? `Akreditasi ${school.akreditasi}` : '',
              school.npsn ? `NPSN: ${school.npsn}` : '',
            ]
              .filter(Boolean)
              .join('  |  '),
            size: 17,
            bold: true,
            font: 'Times New Roman',
          }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 10 },
        children: [
          new TextRun({
            text: [school.alamat, school.kota, school.provinsi, school.kodePos].filter(Boolean).join(', '),
            size: 17,
            font: 'Times New Roman',
          }),
        ],
      }),
      ...(contactParts.length > 0
        ? [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { after: 10 },
              children: [new TextRun({ text: contactParts.join('  |  '), size: 16, font: 'Times New Roman' })],
            }),
          ]
        : []),
    ],
    70
  );

  const kopTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: {
      top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      insideHorizontal: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      insideVertical: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
    },
    rows: [new TableRow({ children: [leftLogoCell, centerCell, rightLogoCell] })],
  });

  const divider = new Paragraph({
    spacing: { before: 60, after: 200 },
    border: {
      bottom: { style: BorderStyle.DOUBLE, size: 18, color: '0F172A' },
    },
    children: [],
  });

  return [kopTable, divider];
}

function buildSectionHeading(text: string): Paragraph {
  return new Paragraph({
    spacing: { before: 220, after: 80 },
    children: [new TextRun({ text, bold: true, size: 22, color: '1E3A8A', font: 'Calibri' })],
  });
}

function buildBodyParagraph(text: string, opts?: { boldPrefix?: string; bullet?: boolean }): Paragraph {
  const children: TextRun[] = [];
  if (opts?.bullet) {
    children.push(new TextRun({ text: '•  ', bold: true, size: 20, font: 'Calibri' }));
  }
  if (opts?.boldPrefix) {
    children.push(new TextRun({ text: `${opts.boldPrefix}: `, bold: true, size: 20, font: 'Calibri' }));
  }
  children.push(new TextRun({ text: text || '-', size: 20, font: 'Calibri' }));
  return new Paragraph({ spacing: { after: 60 }, children });
}

function buildSignatureTable(school: SchoolProfile): Table {
  const ttdKepsek = dataUrlToUint8Array(school.ttdKepsek);
  const ttdGuru = dataUrlToUint8Array(school.ttdGuru);

  const left = noBorderCell(
    [
      new Paragraph({ text: 'Mengetahui,', spacing: { after: 20 } }),
      new Paragraph({ text: school.jabatanKepsek || 'Kepala Sekolah', spacing: { after: 80 } }),
      ttdKepsek
        ? new Paragraph({
            spacing: { after: 40 },
            children: [
              new ImageRun({
                data: ttdKepsek,
                type: getImageType(school.ttdKepsek),
                transformation: { width: 130, height: 55 },
              }),
            ],
          })
        : new Paragraph({ spacing: { before: 400, after: 40 }, text: '' }),
      new Paragraph({
        children: [
          new TextRun({
            text: school.namaKepsek || '_______________________',
            bold: true,
            underline: {},
            size: 20,
            font: 'Calibri',
          }),
        ],
      }),
      new Paragraph({
        children: [new TextRun({ text: `NIP. ${school.nipKepsek || '-'}`, size: 18, font: 'Calibri' })],
      }),
    ],
    50
  );

  const right = noBorderCell(
    [
      new Paragraph({
        text: `${school.kotaPenetapan || school.kota || 'Kota'}, ${school.tanggalPenetapan || ''}`,
        spacing: { after: 20 },
      }),
      new Paragraph({ text: 'Guru Mata Pelajaran,', spacing: { after: 80 } }),
      ttdGuru
        ? new Paragraph({
            spacing: { after: 40 },
            children: [
              new ImageRun({
                data: ttdGuru,
                type: getImageType(school.ttdGuru),
                transformation: { width: 130, height: 55 },
              }),
            ],
          })
        : new Paragraph({ spacing: { before: 400, after: 40 }, text: '' }),
      new Paragraph({
        children: [
          new TextRun({
            text: school.namaGuru || '_______________________',
            bold: true,
            underline: {},
            size: 20,
            font: 'Calibri',
          }),
        ],
      }),
      new Paragraph({
        children: [new TextRun({ text: `NIP. ${school.nipGuru || '-'}`, size: 18, font: 'Calibri' })],
      }),
    ],
    50
  );

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: {
      top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      insideHorizontal: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      insideVertical: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
    },
    rows: [new TableRow({ children: [left, right] })],
  });
}

async function downloadDoc(doc: Document, filename: string): Promise<void> {
  const blob = await Packer.toBlob(doc);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.docx') ? filename : `${filename}.docx`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function exportModulToDocx(modul: ModulAjarDocument, school: SchoolProfile): Promise<void> {
  const children: (Paragraph | Table)[] = [
    ...buildKopSurat(school),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 60 },
      children: [new TextRun({ text: 'MODUL AJAR', bold: true, size: 28, font: 'Calibri' })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 200 },
      children: [new TextRun({ text: modul.judul, bold: true, size: 22, color: '1E3A8A', font: 'Calibri' })],
    }),
    buildSectionHeading('A. Informasi Umum'),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        ['Satuan Pendidikan', school.namaSekolah],
        ['Kerangka Kurikulum', modul.identitas.kerangkaKurikulum],
        ['Jenjang / Fase & Kelas', `${modul.identitas.jenjang} — ${modul.identitas.faseKelas}`],
        ['Mata Pelajaran', modul.identitas.mataPelajaran],
        ['Topik / Materi Pokok', modul.identitas.topik],
        ['Alokasi Waktu', `${modul.identitas.alokasiWaktu} (${modul.identitas.totalMenit} menit)`],
        ['Model Pembelajaran', modul.identitas.modelPembelajaran],
        ['Target Peserta Didik', modul.identitas.targetPesertaDidik],
        ['Sarana & Prasarana', modul.identitas.saranaPrasarana],
        ['Tahun Ajaran / Semester', `${school.tahunAjaran} / ${school.semester}`],
      ].map(
        ([k, v]) =>
          new TableRow({
            children: [dataCell(k, { bold: true, shaded: true, widthPct: 32 }), dataCell(v, { widthPct: 68 })],
          })
      ),
    }),
    buildSectionHeading('B. Kompetensi Awal & Dimensi Profil Lulusan'),
    buildBodyParagraph(modul.kompetensiAwal, { boldPrefix: 'Kompetensi Awal' }),
    buildBodyParagraph(modul.dimensiProfilLulusan.join(', '), { boldPrefix: 'Dimensi Profil Lulusan' }),
    buildSectionHeading('C. Capaian, Tujuan & Alur Tujuan Pembelajaran'),
    buildBodyParagraph(modul.capaianPembelajaran, { boldPrefix: 'Capaian Pembelajaran (CP)' }),
    new Paragraph({ spacing: { before: 80, after: 40 }, children: [new TextRun({ text: 'Tujuan Pembelajaran (TP):', bold: true, size: 20, font: 'Calibri' })] }),
    ...modul.tujuanPembelajaran.map((tp) => buildBodyParagraph(tp, { bullet: true })),
    new Paragraph({ spacing: { before: 80, after: 40 }, children: [new TextRun({ text: 'Alur Tujuan Pembelajaran (ATP):', bold: true, size: 20, font: 'Calibri' })] }),
    ...modul.alurTujuanPembelajaran.map((atp, i) => buildBodyParagraph(`${i + 1}. ${atp}`)),
    buildSectionHeading('D. Pemahaman Bermakna & Pertanyaan Pemantik'),
    buildBodyParagraph(modul.pemahamanBermakna, { boldPrefix: 'Pemahaman Bermakna' }),
    ...modul.pertanyaanPemantik.map((q) => buildBodyParagraph(q, { bullet: true })),
    buildSectionHeading('E. Langkah-Langkah Kegiatan Pembelajaran'),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          children: [
            dataCell('Tahap', { bold: true, shaded: true, widthPct: 16 }),
            dataCell('Durasi', { bold: true, shaded: true, align: AlignmentType.CENTER, widthPct: 10 }),
            dataCell('Aktivitas Guru', { bold: true, shaded: true, widthPct: 26 }),
            dataCell('Aktivitas Siswa', { bold: true, shaded: true, widthPct: 26 }),
            dataCell('Prinsip Deep Learning', { bold: true, shaded: true, widthPct: 22 }),
          ],
        }),
        ...modul.kegiatanPembelajaran.map(
          (step) =>
            new TableRow({
              children: [
                dataCell(step.tahap, { bold: true }),
                dataCell(`${step.durasiMenit} mnt`, { align: AlignmentType.CENTER }),
                dataCell(step.aktivitasGuru),
                dataCell(step.aktivitasSiswa),
                dataCell(step.catatanDeepLearning),
              ],
            })
        ),
      ],
    }),
    buildSectionHeading('F. Asesmen, Pengayaan & Remedial'),
    buildBodyParagraph(modul.asesmen.diagnostik, { boldPrefix: 'Asesmen Diagnostik' }),
    buildBodyParagraph(modul.asesmen.formatif, { boldPrefix: 'Asesmen Formatif' }),
    buildBodyParagraph(modul.asesmen.sumatif, { boldPrefix: 'Asesmen Sumatif' }),
    buildBodyParagraph(modul.asesmen.teknikDanInstrumen, { boldPrefix: 'Teknik & Instrumen' }),
    buildBodyParagraph(modul.pengayaanDanRemedial.pengayaan, { boldPrefix: 'Pengayaan' }),
    buildBodyParagraph(modul.pengayaanDanRemedial.remedial, { boldPrefix: 'Remedial' }),
    buildSectionHeading('G. Refleksi & Ringkasan Materi'),
    buildBodyParagraph(modul.refleksi.refleksiGuru, { boldPrefix: 'Refleksi Guru' }),
    buildBodyParagraph(modul.refleksi.refleksiSiswa, { boldPrefix: 'Refleksi Peserta Didik' }),
    buildBodyParagraph(modul.ringkasanMateri, { boldPrefix: 'Ringkasan Materi' }),
    buildSectionHeading('H. Glosarium & Daftar Pustaka'),
    ...modul.glosarium.map((g) => buildBodyParagraph(`${g.definisi}`, { boldPrefix: g.istilah, bullet: true })),
    ...modul.daftarPustaka.map((d) => buildBodyParagraph(d, { bullet: true })),
    new Paragraph({ spacing: { before: 280 }, text: '' }),
    buildSignatureTable(school),
  ];

  const doc = new Document({ sections: [{ children }] });
  const slug = `${modul.identitas.mataPelajaran}-${modul.identitas.topik}`.replace(/[^a-zA-Z0-9-_]+/g, '_').slice(0, 48);
  await downloadDoc(doc, `ModulAjar_${slug}.docx`);
}

export async function exportLkpdToDocx(lkpd: LkpdDocument, school: SchoolProfile): Promise<void> {
  const children: (Paragraph | Table)[] = [
    ...buildKopSurat(school),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 60 },
      children: [new TextRun({ text: 'LEMBAR KERJA PESERTA DIDIK (LKPD)', bold: true, size: 26, font: 'Calibri' })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 160 },
      children: [new TextRun({ text: lkpd.judul, bold: true, size: 22, color: '1E3A8A', font: 'Calibri' })],
    }),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          children: [
            dataCell(`Mata Pelajaran: ${lkpd.identitas.mataPelajaran}`, { shaded: true, widthPct: 50 }),
            dataCell(`Nama / Kelompok: ....................................`, { widthPct: 50 }),
          ],
        }),
        new TableRow({
          children: [
            dataCell(`Kelas / Fase: ${lkpd.identitas.faseKelas}`, { shaded: true, widthPct: 50 }),
            dataCell(`Hari / Tanggal: .......................................`, { widthPct: 50 }),
          ],
        }),
      ],
    }),
    buildSectionHeading('A. Tujuan Pembelajaran'),
    ...lkpd.tujuanPembelajaran.map((t) => buildBodyParagraph(t, { bullet: true })),
    buildSectionHeading('B. Petunjuk Kerja & Alat/Bahan'),
    ...lkpd.petunjukKerja.map((p, i) => buildBodyParagraph(`${i + 1}. ${p}`)),
    buildBodyParagraph(lkpd.alatDanBahan.join(', '), { boldPrefix: 'Alat & Bahan' }),
    buildSectionHeading('C. Stimulus Kontekstual'),
    buildBodyParagraph(lkpd.stimulusKontekstual),
    buildSectionHeading('D. Langkah Kegiatan & Tugas'),
    ...lkpd.tugasDanLangkah.flatMap((t) => [
      buildBodyParagraph(`[${t.jenis}] ${t.instruksi}`, { boldPrefix: `Tugas ${t.nomor}` }),
      ...Array.from({ length: Math.min(6, Math.max(2, t.ruangJawabanBaris)) }).map(
        () =>
          new Paragraph({
            spacing: { after: 100 },
            border: { bottom: { style: BorderStyle.DOTTED, size: 4, color: '94A3B8' } },
            text: '',
          })
      ),
    ]),
    buildSectionHeading('E. Rubrik Penilaian'),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          children: [
            dataCell('Aspek', { bold: true, shaded: true, widthPct: 20 }),
            dataCell('Sangat Baik', { bold: true, shaded: true, widthPct: 20 }),
            dataCell('Baik', { bold: true, shaded: true, widthPct: 20 }),
            dataCell('Cukup', { bold: true, shaded: true, widthPct: 20 }),
            dataCell('Perlu Bimbingan', { bold: true, shaded: true, widthPct: 20 }),
          ],
        }),
        ...lkpd.rubrikPenilaian.map(
          (r) =>
            new TableRow({
              children: [
                dataCell(r.aspek, { bold: true }),
                dataCell(r.sangatBaik),
                dataCell(r.baik),
                dataCell(r.cukup),
                dataCell(r.perluBimbingan),
              ],
            })
        ),
      ],
    }),
    new Paragraph({ spacing: { before: 280 }, text: '' }),
    buildSignatureTable(school),
  ];

  const doc = new Document({ sections: [{ children }] });
  const slug = `${lkpd.identitas.mataPelajaran}-${lkpd.identitas.topik}`.replace(/[^a-zA-Z0-9-_]+/g, '_').slice(0, 48);
  await downloadDoc(doc, `LKPD_${slug}.docx`);
}

export async function exportCpAtpToDocx(data: CpTpAtpDocument, school: SchoolProfile): Promise<void> {
  const children: (Paragraph | Table)[] = [
    ...buildKopSurat(school),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 60 },
      children: [new TextRun({ text: 'ANALISIS CP, TP & ATP', bold: true, size: 26, font: 'Calibri' })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 180 },
      children: [new TextRun({ text: data.judul, bold: true, size: 21, color: '1E3A8A', font: 'Calibri' })],
    }),
    buildBodyParagraph(
      `${data.identitas.mataPelajaran} | ${data.identitas.faseKelas} | ${data.identitas.jenjang} | Total: ${data.identitas.totalJpTahunan} JP`,
      { boldPrefix: 'Identitas' }
    ),
    buildSectionHeading('A. Pemetaan Elemen & Capaian Pembelajaran (CP)'),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          children: [
            dataCell('Elemen', { bold: true, shaded: true, widthPct: 18 }),
            dataCell('Capaian Pembelajaran', { bold: true, shaded: true, widthPct: 42 }),
            dataCell('Kompetensi', { bold: true, shaded: true, widthPct: 20 }),
            dataCell('Konten Inti', { bold: true, shaded: true, widthPct: 20 }),
          ],
        }),
        ...data.elemenUtama.map(
          (el) =>
            new TableRow({
              children: [
                dataCell(el.namaElemen, { bold: true }),
                dataCell(el.capaianPembelajaran),
                dataCell(el.kataKunciKompetensi.join(', ')),
                dataCell(el.kontenInti.join(', ')),
              ],
            })
        ),
      ],
    }),
    buildSectionHeading('B. Rumusan Tujuan Pembelajaran (TP) & Alur (ATP)'),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          children: [
            dataCell('Kode', { bold: true, shaded: true, widthPct: 10 }),
            dataCell('Elemen & Materi', { bold: true, shaded: true, widthPct: 18 }),
            dataCell('Rumusan TP', { bold: true, shaded: true, widthPct: 30 }),
            dataCell('Indikator Ketercapaian', { bold: true, shaded: true, widthPct: 22 }),
            dataCell('Smt', { bold: true, shaded: true, align: AlignmentType.CENTER, widthPct: 10 }),
            dataCell('JP', { bold: true, shaded: true, align: AlignmentType.CENTER, widthPct: 10 }),
          ],
        }),
        ...data.barisAnalisis.map(
          (r) =>
            new TableRow({
              children: [
                dataCell(r.kodeTp, { bold: true }),
                dataCell(`${r.elemen}\n${r.materiEsensial}`),
                dataCell(`${r.rumusanTp} (${r.kompetensiBloom})`),
                dataCell(r.indikatorKetercapaian),
                dataCell(r.semester, { align: AlignmentType.CENTER }),
                dataCell(String(r.alokasiJp), { align: AlignmentType.CENTER }),
              ],
            })
        ),
      ],
    }),
    new Paragraph({ spacing: { before: 120 }, text: '' }),
    buildBodyParagraph(data.catatanPenyelarasan, { boldPrefix: 'Catatan Penyelarasan' }),
    new Paragraph({ spacing: { before: 280 }, text: '' }),
    buildSignatureTable(school),
  ];

  const doc = new Document({ sections: [{ children }] });
  const slug = `${data.identitas.mataPelajaran}-${data.identitas.faseKelas}`.replace(/[^a-zA-Z0-9-_]+/g, '_').slice(0, 48);
  await downloadDoc(doc, `Analisis_CP_TP_ATP_${slug}.docx`);
}

export async function exportProtaPromesToDocx(data: ProtaPromesDocument, school: SchoolProfile): Promise<void> {
  const children: (Paragraph | Table)[] = [
    ...buildKopSurat(school),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 60 },
      children: [new TextRun({ text: 'PROGRAM TAHUNAN (PROTA) & PROMES', bold: true, size: 26, font: 'Calibri' })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 160 },
      children: [
        new TextRun({
          text: `${data.identitas.mataPelajaran} — ${data.identitas.faseKelas} — Tahun Ajaran ${data.identitas.tahunAjaran}`,
          bold: true,
          size: 20,
          color: '1E3A8A',
          font: 'Calibri',
        }),
      ],
    }),
    buildSectionHeading('A. Rekapitulasi Kalender Pendidikan (Minggu Efektif)'),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          children: [
            dataCell('Bulan', { bold: true, shaded: true, widthPct: 22 }),
            dataCell('Semester', { bold: true, shaded: true, align: AlignmentType.CENTER, widthPct: 16 }),
            dataCell('Jml Mgg', { bold: true, shaded: true, align: AlignmentType.CENTER, widthPct: 12 }),
            dataCell('Efektif', { bold: true, shaded: true, align: AlignmentType.CENTER, widthPct: 12 }),
            dataCell('Keterangan Agenda', { bold: true, shaded: true, widthPct: 38 }),
          ],
        }),
        ...data.kaldik.map(
          (m) =>
            new TableRow({
              children: [
                dataCell(m.bulan, { bold: true }),
                dataCell(m.semester, { align: AlignmentType.CENTER }),
                dataCell(String(m.jumlahMinggu), { align: AlignmentType.CENTER }),
                dataCell(String(m.mingguEfektif), { align: AlignmentType.CENTER }),
                dataCell(m.keteranganAgenda),
              ],
            })
        ),
      ],
    }),
    buildSectionHeading('B. Program Tahunan (Prota)'),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          children: [
            dataCell('No', { bold: true, shaded: true, align: AlignmentType.CENTER, widthPct: 7 }),
            dataCell('Smt', { bold: true, shaded: true, align: AlignmentType.CENTER, widthPct: 11 }),
            dataCell('Kode ATP', { bold: true, shaded: true, widthPct: 13 }),
            dataCell('Materi Pokok & Tujuan Pembelajaran', { bold: true, shaded: true, widthPct: 57 }),
            dataCell('JP', { bold: true, shaded: true, align: AlignmentType.CENTER, widthPct: 12 }),
          ],
        }),
        ...data.prota.map(
          (r) =>
            new TableRow({
              children: [
                dataCell(String(r.nomor), { align: AlignmentType.CENTER }),
                dataCell(r.semester, { align: AlignmentType.CENTER }),
                dataCell(r.kodeAtp, { bold: true }),
                dataCell(`${r.materiPokok} — ${r.tujuanPembelajaran}`),
                dataCell(`${r.alokasiJp} JP`, { align: AlignmentType.CENTER }),
              ],
            })
        ),
      ],
    }),
    buildSectionHeading('C. Distribusi Program Semester (Promes)'),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          children: [
            dataCell('No', { bold: true, shaded: true, align: AlignmentType.CENTER, widthPct: 7 }),
            dataCell('Smt', { bold: true, shaded: true, align: AlignmentType.CENTER, widthPct: 11 }),
            dataCell('Materi Pokok', { bold: true, shaded: true, widthPct: 32 }),
            dataCell('JP', { bold: true, shaded: true, align: AlignmentType.CENTER, widthPct: 10 }),
            dataCell('Jadwal Minggu Efektif', { bold: true, shaded: true, widthPct: 40 }),
          ],
        }),
        ...data.promes.map(
          (r) =>
            new TableRow({
              children: [
                dataCell(String(r.nomor), { align: AlignmentType.CENTER }),
                dataCell(r.semester, { align: AlignmentType.CENTER }),
                dataCell(r.materiPokok),
                dataCell(`${r.alokasiJp}`, { align: AlignmentType.CENTER }),
                dataCell(r.distribusiMinggu.map((d) => `${d.bulan} M${d.mingguKe} (${d.jp}JP)`).join(', ')),
              ],
            })
        ),
      ],
    }),
    new Paragraph({ spacing: { before: 280 }, text: '' }),
    buildSignatureTable(school),
  ];

  const doc = new Document({ sections: [{ children }] });
  const slug = `${data.identitas.mataPelajaran}-${data.identitas.tahunAjaran}`.replace(/[^a-zA-Z0-9-_]+/g, '_').slice(0, 48);
  await downloadDoc(doc, `Prota_Promes_${slug}.docx`);
}
