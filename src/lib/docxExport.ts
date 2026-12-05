'use client';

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
  convertMillimetersToTwip,
} from 'docx';
import QRCode from 'qrcode';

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
  includeQr?: boolean;
  qrUrl?: string;
}

const DOC_TYPE_CODE_MAP: Record<string, string> = {
  'Thông báo': 'TB/ĐTN',
  'Công văn': 'CV/ĐTN',
  'Kế hoạch': 'KH/ĐTN',
  'Quyết định': 'QĐ/ĐTN',
  'Hướng dẫn': 'HD/ĐTN',
  'Báo cáo': 'BC/ĐTN',
  'Chương trình': 'CTr/ĐTN',
};

export function suggestNextDocNumber(
  docType: string,
  existingNumbers: string[]
): string {
  const suffix = DOC_TYPE_CODE_MAP[docType] || 'CV/ĐTN';
  const shortPrefix = suffix.split('/')[0].toUpperCase();
  let maxNum = 0;

  for (const raw of existingNumbers) {
    const match = raw.trim().match(/^(\d+)-([A-Za-zĐđ]+)/);
    if (!match) continue;
    const num = Number(match[1]);
    const code = match[2].toUpperCase();
    if (code.startsWith(shortPrefix) && !Number.isNaN(num) && num > maxNum) {
      maxNum = num;
    }
  }

  return `${String(maxNum + 1).padStart(2, '0')}-${suffix}`;
}

export function toGoogleDrivePreviewUrl(url?: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  const fileMatch = trimmed.match(/drive\.google\.com\/file\/d\/([^/]+)/);
  if (fileMatch) {
    return `https://drive.google.com/file/d/${fileMatch[1]}/preview`;
  }
  const sheetMatch = trimmed.match(/docs\.google\.com\/spreadsheets\/d\/([^/]+)/);
  if (sheetMatch) {
    return `https://docs.google.com/spreadsheets/d/${sheetMatch[1]}/preview`;
  }
  const docMatch = trimmed.match(/docs\.google\.com\/document\/d\/([^/]+)/);
  if (docMatch) {
    return `https://docs.google.com/document/d/${docMatch[1]}/preview`;
  }
  return null;
}

export function buildDocumentShareText(input: {
  docNumber: string;
  docType: string;
  date: string;
  title: string;
  driveUrl?: string;
}): string {
  const lines = [
    `[ĐOÀN PHƯỜNG TÂN THỚI HIỆP] TRIỂN KHAI VĂN BẢN`,
    `• ${input.docType} số: ${input.docNumber} (ngày ${input.date})`,
    `• Nội dung: ${input.title}`,
  ];
  if (input.driveUrl) {
    lines.push(`• File đính kèm: ${input.driveUrl}`);
  } else {
    lines.push(`• Tra cứu trên Cổng số: ${typeof window !== 'undefined' ? window.location.origin : ''}/documents`);
  }
  lines.push(`Đề nghị các đ/c Bí thư cơ sở Đoàn nghiên cứu, triển khai thực hiện nghiêm túc.`);
  return lines.join('\n');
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

function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1] || '';
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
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

  let qrBytes: Uint8Array | null = null;
  if (input.includeQr) {
    const targetPayload =
      input.qrUrl ||
      `Doan Phuong Tan Thoi Hiep | ${input.docNumber} | ${input.date} | ${input.title}`;
    const qrDataUrl = await QRCode.toDataURL(targetPayload, {
      width: 140,
      margin: 1,
      color: { dark: '#0056A3', light: '#FFFFFF' },
    });
    qrBytes = dataUrlToUint8Array(qrDataUrl);
  }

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

  const leftCellParagraphs: Paragraph[] = [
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
      children: [makeRun(`Số: ${input.docNumber || '.../CV-ĐTN'}`, { sizePt: 13 })],
    }),
  ];

  if (qrBytes) {
    leftCellParagraphs.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 40, after: 40 },
        children: [
          new ImageRun({
            type: 'png',
            data: qrBytes,
            transformation: { width: 54, height: 54 },
          }),
        ],
      })
    );
  }

  const headerTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: NO_BORDERS,
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 43, type: WidthType.PERCENTAGE },
            borders: NO_BORDERS,
            children: leftCellParagraphs,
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
