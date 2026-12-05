'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  FileDown,
  Save,
  Sparkles,
  FileText,
  Eye,
  Edit3,
  CheckCircle2,
  Printer,
  QrCode,
  ExternalLink,
  Wand2,
  ZoomIn,
  ZoomOut,
  Stamp,
} from 'lucide-react';
import QRCode from 'qrcode';
import type { CustomDocumentRecord } from '@/app/api/m3-state/route';
import {
  downloadDecree30Docx,
  suggestNextDocNumber,
} from '@/lib/docxExport';
import { useAuthStore } from '@/store/authStore';
import { useM3Store } from '@/store/m3Store';
import { useToastStore } from '@/store/toastStore';

interface DocxComposerModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialDoc?: CustomDocumentRecord | null;
  isClone?: boolean;
  existingDocNumbers?: string[];
}

const DOC_TYPES = [
  'Thông báo',
  'Công văn',
  'Kế hoạch',
  'Quyết định',
  'Hướng dẫn',
  'Báo cáo',
];

const QUICK_TEMPLATES: Array<{
  label: string;
  docType: string;
  title: string;
  recipientHeader: string;
  bodyContent: string;
  recipients: string;
}> = [
  {
    label: 'Thông báo Giao ban',
    docType: 'Thông báo',
    title: 'Về việc triệu tập Hội nghị Giao ban công tác Đoàn và phong trào thanh thiếu nhi tháng 12/2026',
    recipientHeader: 'Ban Chấp hành Đoàn phường và Bí thư 48 cơ sở Đoàn trực thuộc',
    bodyContent: `Thực hiện Chương trình công tác Đoàn và phong trào thanh thiếu nhi năm 2026 của Ban Chấp hành Đoàn phường Tân Thới Hiệp; Ban Thường vụ Đoàn phường thông báo triệu tập Hội nghị Giao ban tháng 12/2026 với các nội dung cụ thể như sau:

1. Thời gian: 18g00, Thứ Ba ngày 08/12/2026.
2. Địa điểm: Hội trường UBND phường Tân Thới Hiệp (Số 226 Trương Thị Hoa, KP9).
3. Thành phần tham dự:
- Các đồng chí Ủy viên Ban Thường vụ, Ủy viên Ban Chấp hành Đoàn phường.
- Bí thư hoặc Phó Bí thư 48 cơ sở Đoàn trực thuộc (Khu phố, Trường học, HCSN - LLVT - Doanh nghiệp).
4. Nội dung trọng tâm:
- Đánh giá tiến độ Đại hội Chi đoàn nhiệm kỳ 2026 - 2027 và công tác thu nộp Đoàn phí 6 tháng cuối năm 2026.
- Triển khai kế hoạch Lễ hội Mùa đông năm 2026 và chăm lo Tết Nguyên đán cho thanh thiếu nhi có hoàn cảnh khó khăn.

Đề nghị các đồng chí sắp xếp thời gian tham dự đúng giờ, đầy đủ thành phần quy định.`,
    recipients: `- Đảng ủy - UBND phường (để b/c);\n- Ủy viên BCH Đoàn phường;\n- 48 cơ sở Đoàn trực thuộc (thực hiện);\n- Lưu VP Đoàn phường.`,
  },
  {
    label: 'Công văn KHLT',
    docType: 'Công văn',
    title: 'V/v phối hợp tổ chức các hoạt động an sinh xã hội và chuyển đổi số cộng đồng',
    recipientHeader: 'Ban Thường vụ Đoàn Trường / Đơn vị kết nghĩa',
    bodyContent: `Thực hiện Kế hoạch liên tịch giữa Đoàn TNCS Hồ Chí Minh phường Tân Thới Hiệp và các đơn vị kết nghĩa giai đoạn 2026 - 2027;

Nhằm phát huy tinh thần xung kích, tình nguyện của đoàn viên, thanh niên trong công tác chăm lo thiếu nhi có hoàn cảnh khó khăn và hỗ trợ người dân thực hiện dịch vụ công trực tuyến trên địa bàn phường, Ban Thường vụ Đoàn phường Tân Thới Hiệp trân trọng đề nghị Quý đơn vị quan tâm phối hợp triển khai một số nội dung trọng tâm như sau:

1. Phối hợp cử 15 - 20 đoàn viên, sinh viên tình nguyện tham gia Đội hình "Bình dân học vụ số" tại Điểm hỗ trợ dịch vụ công trực tuyến Khu phố vào sáng Thứ Bảy hàng tuần.
2. Vận động nguồn lực trao tặng học bổng và quà Tết cho thiếu nhi vượt khó học tốt tại 07 Liên đội trên địa bàn phường.

Rất mong nhận được sự quan tâm, phối hợp của Quý đơn vị để các hoạt động đạt hiệu quả thiết thực.`,
    recipients: `- Như trên;\n- Ban Thường vụ Thành Đoàn (để b/c);\n- Đảng ủy phường (để b/c);\n- Lưu VP Đoàn phường.`,
  },
  {
    label: 'Kế hoạch Ra quân',
    docType: 'Kế hoạch',
    title: 'Tổ chức Ngày Chủ nhật xanh và xây dựng Tuyến hẻm Văn minh - An toàn năm 2026',
    recipientHeader: '48 cơ sở Đoàn và 07 Liên đội trực thuộc',
    bodyContent: `I. MỤC ĐÍCH, YÊU CẦU:
- Phát huy vai trò xung kích của tuổi trẻ phường Tân Thới Hiệp trong bảo vệ môi trường, xóa các điểm tồn đọng rác thải và xây dựng mỹ quan đô thị.
- Đảm bảo 100% cơ sở Đoàn Khu phố ra quân đồng loạt, thiết thực, an toàn và có sản phẩm cụ thể lưu ảnh minh chứng trên hệ thống số.

II. NỘI DUNG THỰC HIỆN:
1. Tổng vệ sinh, bóc xóa quảng cáo rao vặt sai quy định tại các tuyến đường Trương Thị Hoa, Nguyễn Thị Kiểu, Dương Thị Mười.
2. Chăm sóc mảng xanh thanh niên tại Công viên Cây Xoài và kiểm tra vận hành các điểm Camera an ninh, Đèn năng lượng mặt trời trong hẻm.

III. TỔ CHỨC THỰC HIỆN:
Giao Ban Chấp hành các Chi đoàn Khu phố tổng hợp quân số tham gia và cập nhật hình ảnh kết quả về Thường trực Đoàn phường ngay sau buổi ra quân.`,
    recipients: `- UBND phường (để b/c);\n- 48 cơ sở Đoàn, 07 Liên đội;\n- Lưu VP Đoàn phường.`,
  },
];

export default function DocxComposerModal({
  isOpen,
  onClose,
  initialDoc,
  isClone = false,
  existingDocNumbers = [],
}: DocxComposerModalProps) {
  const { user } = useAuthStore();
  const { upsertDocument } = useM3Store();
  const { showToast } = useToastStore();

  const [docType, setDocType] = useState('Thông báo');
  const [docNumber, setDocNumber] = useState('72-TB/ĐTN');
  const [numberEditedManually, setNumberEditedManually] = useState(false);
  const [date, setDate] = useState('2026-12-05');
  const [scope, setScope] = useState<'Công khai' | 'Nội bộ'>('Công khai');
  const [formatStyle, setFormatStyle] = useState<'doan' | 'hanhchinh'>('doan');
  const [title, setTitle] = useState('');
  const [recipientHeader, setRecipientHeader] = useState('');
  const [bodyContent, setBodyContent] = useState('');
  const [recipients, setRecipients] = useState(
    '- Đảng ủy - UBND phường (để b/c);\n- 48 cơ sở Đoàn trực thuộc;\n- Lưu VP Đoàn phường.'
  );
  const [signerTitle, setSignerTitle] = useState('BÍ THƯ');
  const [signerName, setSignerName] = useState('Phạm Hữu Lộc');
  const [driveUrl, setDriveUrl] = useState('');
  const [includeQr, setIncludeQr] = useState(true);
  const [showStamp, setShowStamp] = useState(true);
  const [previewZoom, setPreviewZoom] = useState<'fit' | 'large'>('fit');
  const [qrPreviewUrl, setQrPreviewUrl] = useState<string>('');
  const [mobileTab, setMobileTab] = useState<'form' | 'preview'>('form');
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    if (initialDoc) {
      setDocType(initialDoc.doc_type);
      setDocNumber(
        isClone
          ? suggestNextDocNumber(initialDoc.doc_type, existingDocNumbers)
          : initialDoc.doc_number
      );
      setNumberEditedManually(!isClone);
      setDate(isClone ? new Date().toISOString().slice(0, 10) : initialDoc.date);
      setScope(initialDoc.scope);
      setFormatStyle(initialDoc.format_style);
      setTitle(initialDoc.title);
      setRecipientHeader(initialDoc.summary || '');
      setBodyContent(initialDoc.body_content || '');
      setRecipients(
        initialDoc.recipients ||
          '- Đảng ủy - UBND phường (để b/c);\n- 48 cơ sở Đoàn trực thuộc;\n- Lưu VP Đoàn phường.'
      );
      setSignerTitle(initialDoc.signer_title || 'BÍ THƯ');
      setSignerName(initialDoc.signer_name || 'Phạm Hữu Lộc');
      setDriveUrl(isClone ? '' : initialDoc.drive_url || '');
    } else {
      const tpl = QUICK_TEMPLATES[0];
      const nextNum = suggestNextDocNumber(tpl.docType, existingDocNumbers);
      setDocType(tpl.docType);
      setDocNumber(nextNum);
      setNumberEditedManually(false);
      setDate(new Date().toISOString().slice(0, 10));
      setScope('Công khai');
      setFormatStyle('doan');
      setTitle(tpl.title);
      setRecipientHeader(tpl.recipientHeader);
      setBodyContent(tpl.bodyContent);
      setRecipients(tpl.recipients);
      setSignerTitle(user?.role === 'BTV' ? 'PHÓ BÍ THƯ' : 'BÍ THƯ');
      setSignerName(user?.name || 'Phạm Hữu Lộc');
      setDriveUrl('');
    }
  }, [isOpen, initialDoc, user, existingDocNumbers]);

  useEffect(() => {
    if (!isOpen || !includeQr) {
      setQrPreviewUrl('');
      return;
    }
    const payload =
      driveUrl.trim() ||
      `Doan Phuong Tan Thoi Hiep | ${docNumber} | ${date} | ${title || docType}`;
    void QRCode.toDataURL(payload, {
      width: 120,
      margin: 1,
      color: { dark: '#0056A3', light: '#FFFFFF' },
    })
      .then((url) => setQrPreviewUrl(url))
      .catch(() => setQrPreviewUrl(''));
  }, [isOpen, includeQr, driveUrl, docNumber, date, title, docType]);

  const wordStats = useMemo(() => {
    const words = bodyContent.trim() ? bodyContent.trim().split(/\s+/).length : 0;
    const estimatedPages = Math.max(1, Math.ceil(words / 420));
    return { words, estimatedPages };
  }, [bodyContent]);

  if (!isOpen) return null;

  const handleDocTypeChange = (nextType: string) => {
    setDocType(nextType);
    if ((!initialDoc || isClone) && !numberEditedManually) {
      setDocNumber(suggestNextDocNumber(nextType, existingDocNumbers));
    }
  };

  const applyTemplate = (tpl: (typeof QUICK_TEMPLATES)[number]) => {
    setDocType(tpl.docType);
    if (!initialDoc || isClone) {
      setDocNumber(suggestNextDocNumber(tpl.docType, existingDocNumbers));
      setNumberEditedManually(false);
    }
    setTitle(tpl.title);
    setRecipientHeader(tpl.recipientHeader);
    setBodyContent(tpl.bodyContent);
    setRecipients(tpl.recipients);
    showToast(`Đã nạp mẫu NĐ 30/2020: ${tpl.label}`, 'info');
  };

  const buildRecord = (): CustomDocumentRecord => ({
    id: !isClone && initialDoc?.id ? initialDoc.id : `doc_m3_${Date.now()}`,
    doc_number: docNumber.trim() || suggestNextDocNumber(docType, existingDocNumbers),
    doc_type: docType,
    date: date || new Date().toISOString().slice(0, 10),
    title: title.trim() || 'Văn bản điều hành công tác Đoàn phường',
    scope,
    summary: recipientHeader.trim(),
    body_content: bodyContent,
    recipients,
    signer_name: signerName.trim() || 'Phạm Hữu Lộc',
    signer_title: signerTitle.trim() || 'BÍ THƯ',
    format_style: formatStyle,
    drive_url: driveUrl.trim() || undefined,
    created_by: user?.name || 'Ban Thường trực',
    updated_at: new Date().toISOString(),
  });

  const handleSaveOnly = () => {
    if (!title.trim() || !bodyContent.trim()) {
      showToast('Vui lòng nhập đầy đủ Trích yếu và Nội dung văn bản.', 'warning');
      return;
    }
    const rec = buildRecord();
    upsertDocument(rec);
    showToast(`Đã lưu ${rec.doc_number} lên Nhost Postgres`, 'success');
    onClose();
  };

  const handleSaveAndDownloadDocx = async () => {
    if (!title.trim() || !bodyContent.trim()) {
      showToast('Vui lòng nhập đầy đủ Trích yếu và Nội dung văn bản.', 'warning');
      return;
    }
    setExporting(true);
    try {
      const rec = buildRecord();
      upsertDocument(rec);
      const fileName = await downloadDecree30Docx({
        docNumber: rec.doc_number,
        docType: rec.doc_type,
        date: rec.date,
        title: rec.title,
        recipientHeader: rec.summary,
        bodyContent: rec.body_content,
        recipients: rec.recipients,
        signerTitle: rec.signer_title,
        signerName: rec.signer_name,
        formatStyle: rec.format_style,
        includeQr,
        qrUrl: rec.drive_url,
      });
      showToast(`Đã lưu Nhost Postgres & tải xuống ${fileName}`, 'success');
      onClose();
    } catch (err) {
      showToast(
        `Lỗi tạo file .docx: ${err instanceof Error ? err.message : 'Vui lòng thử lại.'}`,
        'warning'
      );
    } finally {
      setExporting(false);
    }
  };

  const handlePrintA4 = () => {
    if (!title.trim()) {
      showToast('Vui lòng nhập Trích yếu trước khi in.', 'warning');
      return;
    }
    window.print();
  };

  const dateMatch = date.match(/^(\d{4})-(\d{2})-(\d{2})/);
  const dateDisplay = dateMatch
    ? `Tân Thới Hiệp, ngày ${dateMatch[3]} tháng ${dateMatch[2]} năm ${dateMatch[1]}`
    : 'Tân Thới Hiệp, ngày ... tháng ... năm ...';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-2 sm:p-4 backdrop-blur-xs">
      <div className="flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl">
        {/* Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 bg-gradient-to-r from-[#0056A3] to-[#0070D2] px-4 py-3 text-white sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold">
                Soạn nhanh Văn bản chuẩn Nghị định 30/2020/NĐ-CP
              </h2>
              <p className="text-[11px] text-sky-100">
                Tự đánh số văn thư • QR tra cứu • In A4 PDF & Xuất file Word (.docx)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <a
              href="https://docs.google.com/document/u/0/create"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-white/25"
            >
              Mở Google Docs
              <ExternalLink className="h-3 w-3" />
            </a>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-white/10 p-1.5 text-white hover:bg-white/20"
              aria-label="Đóng (Esc)"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Mobile Form / Preview Toggle */}
        <div className="flex border-b border-gray-200 bg-gray-50 p-1.5 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileTab('form')}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold ${
              mobileTab === 'form' ? 'bg-white text-[#0056A3] shadow-xs' : 'text-gray-600'
            }`}
          >
            <Edit3 className="h-3.5 w-3.5" />
            Soạn nội dung
          </button>
          <button
            type="button"
            onClick={() => setMobileTab('preview')}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold ${
              mobileTab === 'preview' ? 'bg-white text-[#0056A3] shadow-xs' : 'text-gray-600'
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            Xem trước bản A4
          </button>
        </div>

        {/* Main Split Body */}
        <div className="grid flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-12">
          {/* Left Form */}
          <div
            className={`space-y-3.5 border-gray-200 p-4 sm:p-5 lg:col-span-6 lg:border-r lg:overflow-y-auto ${
              mobileTab === 'preview' ? 'hidden lg:block' : 'block'
            }`}
          >
            {/* Quick Templates */}
            <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3">
              <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold text-[#0056A3]">
                <Sparkles className="h-3.5 w-3.5" />
                Nạp nhanh mẫu văn bản Đoàn phường:
              </div>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.label}
                    type="button"
                    onClick={() => applyTemplate(tpl)}
                    className="rounded-lg border border-sky-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0056A3] hover:bg-[#0056A3] hover:text-white transition-colors"
                  >
                    {tpl.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Style Switch */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setFormatStyle('doan')}
                className={`rounded-xl border p-2.5 text-left text-xs transition-colors ${
                  formatStyle === 'doan'
                    ? 'border-[#0056A3] bg-sky-50 font-semibold text-[#0056A3]'
                    : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span>Thể thức Đoàn TNCS</span>
                  {formatStyle === 'doan' && <CheckCircle2 className="h-3.5 w-3.5" />}
                </div>
                <p className="mt-0.5 text-[10px] font-normal text-gray-500">
                  BCH Đoàn phường • ĐOÀN TNCS HCM
                </p>
              </button>
              <button
                type="button"
                onClick={() => setFormatStyle('hanhchinh')}
                className={`rounded-xl border p-2.5 text-left text-xs transition-colors ${
                  formatStyle === 'hanhchinh'
                    ? 'border-[#0056A3] bg-sky-50 font-semibold text-[#0056A3]'
                    : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span>Quốc hiệu NĐ 30/2020</span>
                  {formatStyle === 'hanhchinh' && <CheckCircle2 className="h-3.5 w-3.5" />}
                </div>
                <p className="mt-0.5 text-[10px] font-normal text-gray-500">
                  Cộng hòa XHCN Việt Nam • Độc lập...
                </p>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-gray-700">
                  Loại văn bản
                </label>
                <select
                  value={docType}
                  onChange={(e) => handleDocTypeChange(e.target.value)}
                  className="min-h-[40px] w-full rounded-xl border border-gray-200 bg-gray-50 px-3 text-xs text-gray-800 focus:border-[#0056A3] focus:bg-white focus:outline-none"
                >
                  {DOC_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-[11px] font-semibold text-gray-700">
                    Số ký hiệu
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setDocNumber(suggestNextDocNumber(docType, existingDocNumbers));
                      setNumberEditedManually(false);
                    }}
                    className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[#0056A3] hover:underline"
                    title="Gợi ý số văn bản kế tiếp"
                  >
                    <Wand2 className="h-2.5 w-2.5" />
                    Số mới
                  </button>
                </div>
                <input
                  type="text"
                  value={docNumber}
                  onChange={(e) => {
                    setDocNumber(e.target.value);
                    setNumberEditedManually(true);
                  }}
                  placeholder="72-TB/ĐTN"
                  className="min-h-[40px] w-full rounded-xl border border-gray-200 bg-gray-50 px-3 text-xs text-gray-800 focus:border-[#0056A3] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-gray-700">
                  Ngày ban hành
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="min-h-[40px] w-full rounded-xl border border-gray-200 bg-gray-50 px-3 text-xs text-gray-800 focus:border-[#0056A3] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-[11px] font-semibold text-gray-700">
                  Kính gửi (tùy chọn)
                </label>
                <input
                  type="text"
                  value={recipientHeader}
                  onChange={(e) => setRecipientHeader(e.target.value)}
                  placeholder="Ban Chấp hành 48 cơ sở Đoàn trực thuộc"
                  className="min-h-[40px] w-full rounded-xl border border-gray-200 bg-gray-50 px-3 text-xs text-gray-800 focus:border-[#0056A3] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-gray-700">
                  Phạm vi hiển thị
                </label>
                <select
                  value={scope}
                  onChange={(e) => setScope(e.target.value as 'Công khai' | 'Nội bộ')}
                  className="min-h-[40px] w-full rounded-xl border border-gray-200 bg-gray-50 px-3 text-xs text-gray-800 focus:border-[#0056A3] focus:bg-white focus:outline-none"
                >
                  <option value="Công khai">Công khai</option>
                  <option value="Nội bộ">Nội bộ</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-gray-700">
                Trích yếu nội dung *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="V/v tổ chức hội nghị / triển khai kế hoạch..."
                className="min-h-[40px] w-full rounded-xl border border-gray-200 bg-gray-50 px-3 text-xs font-medium text-gray-800 focus:border-[#0056A3] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-gray-700">
                Nội dung chi tiết *
              </label>
              <textarea
                rows={6}
                value={bodyContent}
                onChange={(e) => setBodyContent(e.target.value)}
                placeholder="Nhập nội dung từng đoạn (mỗi dòng trống tách đoạn chuẩn NĐ 30/2020)..."
                className="w-full rounded-xl border border-gray-200 bg-gray-50 p-3 text-xs leading-relaxed text-gray-800 focus:border-[#0056A3] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-gray-700">
                  Link Google Drive / Docs đính kèm (tùy chọn)
                </label>
                <input
                  type="url"
                  value={driveUrl}
                  onChange={(e) => setDriveUrl(e.target.value)}
                  placeholder="https://drive.google.com/file/d/..."
                  className="min-h-[38px] w-full rounded-xl border border-gray-200 bg-gray-50 px-3 text-xs text-gray-800 focus:border-[#0056A3] focus:bg-white focus:outline-none"
                />
              </div>
              <div className="flex items-end">
                <label className="flex min-h-[38px] w-full cursor-pointer items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-3 text-xs font-medium text-gray-700 hover:bg-sky-50/50">
                  <input
                    type="checkbox"
                    checked={includeQr}
                    onChange={(e) => setIncludeQr(e.target.checked)}
                    className="h-4 w-4 rounded border-gray-300 text-[#0056A3] focus:ring-[#0056A3]"
                  />
                  <QrCode className="h-4 w-4 text-[#0056A3]" />
                  <span>Kèm mã QR tra cứu trên .docx & bản in</span>
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-gray-700">
                  Nơi nhận (mỗi dòng 1 nơi)
                </label>
                <textarea
                  rows={3}
                  value={recipients}
                  onChange={(e) => setRecipients(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 p-2.5 text-[11px] text-gray-800 focus:border-[#0056A3] focus:bg-white focus:outline-none"
                />
              </div>
              <div className="space-y-2">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-gray-700">
                    Chức vụ người ký
                  </label>
                  <input
                    type="text"
                    value={signerTitle}
                    onChange={(e) => setSignerTitle(e.target.value)}
                    placeholder="BÍ THƯ"
                    className="min-h-[38px] w-full rounded-xl border border-gray-200 bg-gray-50 px-3 text-xs text-gray-800 focus:border-[#0056A3] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-gray-700">
                    Họ tên người ký
                  </label>
                  <input
                    type="text"
                    value={signerName}
                    onChange={(e) => setSignerName(e.target.value)}
                    placeholder="Phạm Hữu Lộc"
                    className="min-h-[38px] w-full rounded-xl border border-gray-200 bg-gray-50 px-3 text-xs font-medium text-gray-800 focus:border-[#0056A3] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Right Live A4 Preview */}
          <div
            className={`bg-slate-100 p-4 sm:p-5 lg:col-span-6 lg:overflow-y-auto ${
              mobileTab === 'form' ? 'hidden lg:block' : 'block'
            }`}
          >
            {/* Preview Mini Toolbar */}
            <div className="mx-auto mb-3 flex max-w-[600px] flex-wrap items-center justify-between gap-2 rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-[11px] shadow-xs">
              <span className="font-semibold text-gray-600">
                {wordStats.words} từ • ~{wordStats.estimatedPages} trang A4
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowStamp((p) => !p)}
                  className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 font-semibold transition-colors ${
                    showStamp
                      ? 'bg-rose-50 text-rose-700 border border-rose-200'
                      : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  <Stamp className="h-3 w-3" />
                  Dấu mộc minh họa
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setPreviewZoom((z) => (z === 'fit' ? 'large' : 'fit'))
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-gray-50 px-2 py-1 font-semibold text-gray-700 hover:bg-gray-100"
                >
                  {previewZoom === 'fit' ? (
                    <>
                      <ZoomIn className="h-3 w-3" />
                      100%
                    </>
                  ) : (
                    <>
                      <ZoomOut className="h-3 w-3" />
                      Vừa khung
                    </>
                  )}
                </button>
              </div>
            </div>

            <div
              id="nd30-print-sheet"
              className={`mx-auto rounded-md border border-gray-300 bg-white p-7 text-gray-900 shadow-md transition-all ${
                previewZoom === 'large' ? 'max-w-[680px]' : 'max-w-[540px]'
              }`}
              style={{ fontFamily: '"Times New Roman", Times, serif' }}
            >
              <div className="grid grid-cols-12 gap-2 text-center text-[11px] leading-snug">
                <div className="col-span-5">
                  <p>
                    {formatStyle === 'hanhchinh'
                      ? 'UBND PHƯỜNG TÂN THỚI HIỆP'
                      : 'ĐOÀN TNCS HỒ CHÍ MINH TP.HCM'}
                  </p>
                  <p className="font-bold">
                    {formatStyle === 'hanhchinh'
                      ? 'ĐOÀN THANH NIÊN PHƯỜNG'
                      : 'BCH ĐOÀN P. TÂN THỚI HIỆP'}
                  </p>
                  <div className="mx-auto my-1 h-[1px] w-16 bg-gray-800" />
                  <p className="text-[11px]">Số: {docNumber || '.../CV-ĐTN'}</p>
                  {includeQr && qrPreviewUrl && (
                    <img
                      src={qrPreviewUrl}
                      alt="QR tra cứu văn bản"
                      className="mx-auto mt-1.5 h-12 w-12 border border-gray-200 p-0.5"
                    />
                  )}
                </div>
                <div className="col-span-7">
                  <p className="font-bold">
                    {formatStyle === 'hanhchinh'
                      ? 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM'
                      : 'ĐOÀN TNCS HỒ CHÍ MINH'}
                  </p>
                  {formatStyle === 'hanhchinh' && (
                    <p className="font-bold">Độc lập - Tự do - Hạnh phúc</p>
                  )}
                  <div className="mx-auto my-1 h-[1px] w-24 bg-gray-800" />
                  <p className="italic text-[11px]">{dateDisplay}</p>
                </div>
              </div>

              <div className="mt-5 text-center">
                {!docType.toLowerCase().includes('công văn') && (
                  <p className="text-sm font-bold uppercase tracking-wide">{docType}</p>
                )}
                <p className="mt-1 text-xs font-bold leading-relaxed">
                  {title || '(Trích yếu văn bản sẽ hiển thị tại đây)'}
                </p>
                {!docType.toLowerCase().includes('công văn') && (
                  <div className="mx-auto mt-1.5 h-[1px] w-24 bg-gray-700" />
                )}
              </div>

              {recipientHeader.trim() && (
                <p className="mt-3 text-center text-xs">
                  <span className="font-bold">Kính gửi:</span> {recipientHeader}
                </p>
              )}

              <div className="mt-4 space-y-2 text-justify text-[12px] leading-relaxed">
                {(bodyContent || 'Nội dung văn bản...').split(/\r?\n/).map((line, i) =>
                  line.trim() ? (
                    <p key={i} className="indent-6">
                      {line}
                    </p>
                  ) : null
                )}
              </div>

              <div className="mt-6 grid grid-cols-12 gap-2 text-[10px]">
                <div className="col-span-6">
                  <p className="font-bold italic">Nơi nhận:</p>
                  {recipients
                    .split(/\r?\n/)
                    .filter((l) => l.trim())
                    .map((r, i) => (
                      <p key={i} className="leading-snug">
                        {r.trim().startsWith('-') ? r.trim() : `- ${r.trim()}`}
                      </p>
                    ))}
                </div>
                <div className="relative col-span-6 text-center text-[11px]">
                  <p className="font-bold">TM. BAN THƯỜNG VỤ ĐOÀN PHƯỜNG</p>
                  <p className="font-bold uppercase">{signerTitle || 'BÍ THƯ'}</p>
                  <div className="relative flex h-14 items-center justify-center">
                    {showStamp && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none select-none flex h-16 w-16 -rotate-12 items-center justify-center rounded-full border-2 border-dashed border-rose-600/75 text-center text-[7px] font-bold uppercase leading-tight text-rose-600/80"
                      >
                        BCH ĐOÀN
                        <br />
                        P. TÂN THỚI HIỆP
                      </div>
                    )}
                  </div>
                  <p className="font-bold">{signerName || 'Phạm Hữu Lộc'}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-200 bg-gray-50 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] rounded-xl border border-gray-200 bg-white px-4 text-xs font-semibold text-gray-700 hover:bg-gray-100"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={handlePrintA4}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 text-xs font-semibold text-gray-700 hover:bg-gray-100"
            >
              <Printer className="h-4 w-4 text-[#0056A3]" />
              In A4 / PDF
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSaveOnly}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#0056A3]/30 bg-sky-50 px-4 text-xs font-semibold text-[#0056A3] hover:bg-sky-100"
            >
              <Save className="h-4 w-4" />
              Lưu lên Nhost
            </button>
            <button
              type="button"
              disabled={exporting}
              onClick={handleSaveAndDownloadDocx}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#0056A3] px-4 text-xs font-semibold text-white shadow-xs hover:bg-[#004482] disabled:opacity-60"
            >
              <FileDown className="h-4 w-4" />
              {exporting ? 'Đang tạo .docx...' : 'Lưu Nhost & Xuất Word (.docx)'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
