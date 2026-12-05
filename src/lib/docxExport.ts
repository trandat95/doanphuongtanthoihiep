'use client';

import {
  AlignmentType,
  BorderStyle,
  Document,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
  convertMillimetersToTwip,
} from 'docx';

export interface DocxDraftInput {
  docNumber: string;
  docType: string;
  date: string; // YYYY-MM-DD
  title: string;
  recipientHeader?: string; // Kính gửi
  bodyContent: string;
  recipients: string; // Nơi nhận (mỗi dòng 1 mục)
  signerTitle: string;
  signerName: string;
  formatStyle: 'doan' | 'hanhchinh';
}

const NO_BORDERS = {
  top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  insideHorizontal: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  insideVertical: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
};

function formatVietnameseDateParts(isoDate: string): {
  day: string;
  month: string;
  year: string;
} {
  const m = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) {
    return { year: m[1], month: m[2], day: m[3] };
  }
  const now = new Date();
  return {
    day: String(now.getDate()).padStart(2, '0'),
    month: String(now.getMonth() + 1).padStart(2, '0'),
    year: String(now.getFullYear()),
  };
}

function makeRun(
  text: string,
  options: { bold?: boolean; italics?: boolean; sizePt?: number } = {}
) {
  return new TextRun({
    text,
    font: 'Times New Roman',
    bold: options.bold ?? false,
    italics: options.italics ?? false,
    size: (options.sizePt ?? 14) * 2,
  });
}

export function buildSafeDocxFileName(docNumber: string, docType: string): string {
  const clean = `${docNumber || docType || 'van-ban-doan'}`
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .replace(/[^a-zA-Z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `${clean || 'van-ban-tth'}.docx`;
}

export async function generateDecree30DocxBlob(input: DocxDraftInput): Promise<Blob> {
  const { day, month, year } = formatVietnameseDateParts(input.date);
  const dateLine = `Tân Thới Hiệp, ngày ${day} tháng ${month} năm ${year}`;
  const isCongVan = input.docType.toLowerCase().includes('công văn');

  const leftOrgTop =
    input.formatStyle === 'hanhchinh'
      ? 'UBND PHƯỜNG TÂN THỚI HIỆP'
      : 'ĐOÀN TNCS HỒ CHÍ MINH TP. HỒ CHÍ MINH';
  const leftOrgMain =
    input.formatStyle === 'hanhchinh'
      ? 'ĐOÀN THANH NIÊN PHƯỜNG'
      : 'BCH ĐOÀN PHƯỜNG TÂN THỚI HIỆP';
  const rightMottoTop =
    input.formatStyle === 'hanhchinh'
      ? 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM'
      : 'ĐOÀN TNCS HỒ CHÍ MINH';
  const rightMottoSub =
    input.formatStyle === 'hanhchinh' ? 'Độc lập - Tự do - Hạnh phúc' : '';

  const headerTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: NO_BORDERS,
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 43, type: WidthType.PERCENTAGE },
            borders: NO_BORDERS,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 40 },
                children: [makeRun(leftOrgTop, { sizePt: 11.5 })],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 40 },
                children: [makeRun(leftOrgMain, { bold: true, sizePt: 12 })],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 100 },
                children: [makeRun('──────────', { sizePt: 10 })],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 60 },
                children: [
                  makeRun(`Số: ${input.docNumber || '.../CV-ĐTN'}`, { sizePt: 13 }),
                ],
              }),
            ],
          }),
          new TableCell({
            width: { size: 57, type: WidthType.PERCENTAGE },
            borders: NO_BORDERS,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 40 },
                children: [makeRun(rightMottoTop, { bold: true, sizePt: 12 })],
              }),
              ...(rightMottoSub
                ? [
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      spacing: { after: 40 },
                      children: [makeRun(rightMottoSub, { bold: true, sizePt: 13 })],
                    }),
                  ]
                : []),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 80 },
                children: [makeRun('─────────────────', { sizePt: 10 })],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 80 },
                children: [makeRun(dateLine, { italics: true, sizePt: 13 })],
              }),
            ],
          }),
        ],
      }),
    ],
  });

  const titleParagraphs: Paragraph[] = [];
  if (isCongVan) {
    titleParagraphs.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 220, after: 120 },
        children: [makeRun(input.title.trim(), { bold: true, sizePt: 13.5 })],
      })
    );
  } else {
    titleParagraphs.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 220, after: 60 },
        children: [makeRun(input.docType.toUpperCase(), { bold: true, sizePt: 14 })],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 140 },
        children: [makeRun(input.title.trim(), { bold: true, sizePt: 13.5 })],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 180 },
        children: [makeRun('─────────────', { sizePt: 10 })],
      })
    );
  }

  if (input.recipientHeader?.trim()) {
    titleParagraphs.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 160 },
        children: [
          makeRun('Kính gửi: ', { bold: true, sizePt: 14 }),
          makeRun(input.recipientHeader.trim(), { sizePt: 14 }),
        ],
      })
    );
  }

  const bodyLines = (input.bodyContent || '')
    .split(/\r?\n/)
    .map((line) => line.trimEnd());

  const bodyParagraphs: Paragraph[] = bodyLines.map((line) => {
    if (!line.trim()) {
      return new Paragraph({ spacing: { after: 80 }, children: [makeRun('', { sizePt: 14 })] });
    }
    const isHeading =
      /^(I|II|III|IV|V|Điều \d+|1\.|2\.|3\.|4\.|5\.|\*)/.test(line.trim()) &&
      line.trim().length < 110;
    return new Paragraph({
      alignment: AlignmentType.BOTH,
      indent: { firstLine: convertMillimetersToTwip(10) },
      spacing: { after: 120, line: 312 },
      children: [makeRun(line.trim(), { bold: isHeading, sizePt: 14 })],
    });
  });

  const recipientLines = (input.recipients || '- Lưu VP Đoàn phường.')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const footerTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: NO_BORDERS,
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 48, type: WidthType.PERCENTAGE },
            borders: NO_BORDERS,
            children: [
              new Paragraph({
                spacing: { before: 240, after: 60 },
                children: [makeRun('Nơi nhận:', { bold: true, italics: true, sizePt: 12 })],
              }),
              ...recipientLines.map(
                (r) =>
                  new Paragraph({
                    spacing: { after: 30 },
                    children: [
                      makeRun(r.startsWith('-') ? r : `- ${r}`, { sizePt: 11 }),
                    ],
                  })
              ),
            ],
          }),
          new TableCell({
            width: { size: 52, type: WidthType.PERCENTAGE },
            borders: NO_BORDERS,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { before: 240, after: 40 },
                children: [
                  makeRun('TM. BAN THƯỜNG VỤ ĐOÀN PHƯỜNG', { bold: true, sizePt: 12.5 }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 720 },
                children: [
                  makeRun((input.signerTitle || 'BÍ THƯ').toUpperCase(), {
                    bold: true,
                    sizePt: 13,
                  }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { before: 120 },
                children: [
                  makeRun(input.signerName || 'Phạm Hữu Lộc', {
                    bold: true,
                    sizePt: 13.5,
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: {
              width: convertMillimetersToTwip(210),
              height: convertMillimetersToTwip(297),
            },
            margin: {
              top: convertMillimetersToTwip(20),
              bottom: convertMillimetersToTwip(20),
              left: convertMillimetersToTwip(30),
              right: convertMillimetersToTwip(15),
            },
          },
        },
        children: [headerTable, ...titleParagraphs, ...bodyParagraphs, footerTable],
      },
    ],
  });

  return Packer.toBlob(doc);
}

export async function downloadDecree30Docx(input: DocxDraftInput): Promise<string> {
  const blob = await generateDecree30DocxBlob(input);
  const fileName = buildSafeDocxFileName(input.docNumber, input.docType);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return fileName;
}
