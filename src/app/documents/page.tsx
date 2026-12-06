'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import * as XLSX from 'xlsx';
import {
  FileText,
  Search,
  ExternalLink,
  FileDown,
  Plus,
  Lock,
  Globe,
  Calendar,
  Copy,
  Check,
  Edit3,
  Trash2,
  X,
  FolderOpen,
  Sparkles,
  ArrowLeft,
  FileSpreadsheet,
  MessageSquare,
  Eye,
  Pin,
  Link2,
  CopyPlus,
} from 'lucide-react';
import AppLayout from '@/components/layout/AppLayout';
import DocxComposerModal from '@/components/documents/DocxComposerModal';
import { db } from '@/lib/database';
import {
  DOCUMENT_DRIVE_LINKS,
  LICH_TUAN_SHEET_URL,
  NGTTB_REGULATION_DRIVE_URL,
  WINTER_FESTIVAL_PLAN_DRIVE_URL,
} from '@/lib/driveExtras';
import {
  buildDocumentShareText,
  downloadDecree30Docx,
  toGoogleDrivePreviewUrl,
} from '@/lib/docxExport';
import { normalizeVi } from '@/lib/textUtils';
import { canExportOrCopyZalo } from '@/lib/geofence';
import { useAuthStore } from '@/store/authStore';
import { useM3Store } from '@/store/m3Store';
import { useToastStore } from '@/store/toastStore';
import type { CustomDocumentRecord } from '@/app/api/m3-state/route';

interface UnifiedDocItem {
  id: string;
  doc_number: string;
  date: string;
  title: string;
  scope: 'Công khai' | 'Nội bộ';
  type: string;
  source: 'repository' | 'drive_extra' | 'nhost_custom';
  driveUrl?: string;
  customRecord?: CustomDocumentRecord;
}

const DRIVE_OVERRIDE_TYPE = '__DRIVE_LINK__';

const DOC_TYPE_STYLES: Record<string, string> = {
  'Báo cáo': 'bg-sky-50 text-[#0056A3] border-sky-200',
  'Quyết định': 'bg-purple-50 text-purple-700 border-purple-200',
  'Thông báo': 'bg-amber-50 text-amber-800 border-amber-200',
  'Kế hoạch': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Hướng dẫn': 'bg-teal-50 text-teal-700 border-teal-200',
  'Chương trình': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'Công văn': 'bg-rose-50 text-rose-700 border-rose-200',
  'Lịch tuần': 'bg-slate-100 text-slate-700 border-slate-200',
};

function DocumentsPageInner() {
  const searchParams = useSearchParams();
  const docQueryParam = searchParams.get('doc');

  const { user } = useAuthStore();
  const { customDocs, hydrateFromNhost, upsertDocument, deleteDocument } = useM3Store();
  const { showToast } = useToastStore();

  const currentRole = user?.role ?? 'GUEST';
  const canCompose = currentRole === 'BTV' || currentRole === 'TT';
  const canExportData = canExportOrCopyZalo(currentRole);
  const canViewInternalDocs =
    currentRole !== 'GUEST' && currentRole !== 'CD' && currentRole !== 'LD';

  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('Tất cả');
  const [scopeFilter, setScopeFilter] = useState<'Tất cả' | 'Công khai' | 'Nội bộ'>('Tất cả');
  const [sourceFilter, setSourceFilter] = useState<'Tất cả' | 'Drive' | 'NĐ 30/2020'>('Tất cả');

  const [selectedDoc, setSelectedDoc] = useState<UnifiedDocItem | null>(null);
  const [drawerTab, setDrawerTab] = useState<'info' | 'drive_preview'>('info');
  const [composerOpen, setComposerOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState<CustomDocumentRecord | null>(null);
  const [isCloneMode, setIsCloneMode] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [driveUrlDraft, setDriveUrlDraft] = useState('');
  const [editingDriveLink, setEditingDriveLink] = useState(false);

  useEffect(() => {
    void hydrateFromNhost();
  }, [hydrateFromNhost]);

  useEffect(() => {
    setDrawerTab('info');
    setConfirmDeleteId(null);
    setEditingDriveLink(false);
    setDriveUrlDraft(selectedDoc?.driveUrl || '');
  }, [selectedDoc?.id, selectedDoc?.driveUrl]);

  useEffect(() => {
    if (!selectedDoc) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedDoc(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedDoc]);

  const driveOverridesByNumber = useMemo(() => {
    const map: Record<string, string> = {};
    customDocs.forEach((d) => {
      if (d.doc_type === DRIVE_OVERRIDE_TYPE && d.drive_url) {
        map[d.doc_number] = d.drive_url;
      }
    });
    return map;
  }, [customDocs]);

  const allDocuments = useMemo<UnifiedDocItem[]>(() => {
    const customList: UnifiedDocItem[] = customDocs
      .filter((d) => d.doc_type !== DRIVE_OVERRIDE_TYPE)
      .map((d) => ({
        id: d.id,
        doc_number: d.doc_number,
        date: d.date,
        title: d.title,
        scope: d.scope,
        type: d.doc_type,
        source: 'nhost_custom',
        driveUrl: d.drive_url || driveOverridesByNumber[d.doc_number],
        customRecord: d,
      }));

    const repoList: UnifiedDocItem[] = db.documents_repository.map((doc, idx) => ({
      id: `repo_${idx}_${doc.doc_number}`,
      doc_number: doc.doc_number,
      date: doc.date,
      title: doc.title,
      scope: doc.scope === 'Nội bộ' ? 'Nội bộ' : 'Công khai',
      type: doc.type,
      source: 'repository',
      driveUrl:
        driveOverridesByNumber[doc.doc_number] || DOCUMENT_DRIVE_LINKS[doc.doc_number],
    }));

    const extraDriveList: UnifiedDocItem[] = [
      {
        id: 'drive_extra_winter',
        doc_number: 'KH-ĐTN-LHMĐ',
        date: '2026-11-28',
        title: 'Kế hoạch Tổ chức Lễ hội Mùa đông và Chung kết Các CLB Đội Nhóm 2026',
        scope: 'Công khai',
        type: 'Kế hoạch',
        source: 'drive_extra',
        driveUrl:
          driveOverridesByNumber['KH-ĐTN-LHMĐ'] || WINTER_FESTIVAL_PLAN_DRIVE_URL,
      },
      {
        id: 'drive_extra_ngttb',
        doc_number: 'QC-NGTTB-2026',
        date: '2026-11-05',
        title: 'Tiêu chuẩn & Bảng tổng hợp xét chọn Nhà giáo trẻ tiêu biểu cấp phường 2026',
        scope: 'Nội bộ',
        type: 'Hướng dẫn',
        source: 'drive_extra',
        driveUrl:
          driveOverridesByNumber['QC-NGTTB-2026'] || NGTTB_REGULATION_DRIVE_URL,
      },
      {
        id: 'drive_extra_lichtuan',
        doc_number: 'LT-W48/2026',
        date: '2026-11-30',
        title: 'Lịch công tác Tuần 48/2026 Cơ quan MTTQ & Đoàn phường Tân Thới Hiệp',
        scope: 'Công khai',
        type: 'Lịch tuần',
        source: 'drive_extra',
        driveUrl: driveOverridesByNumber['LT-W48/2026'] || LICH_TUAN_SHEET_URL,
      },
    ];

    return [...customList, ...repoList, ...extraDriveList].sort((a, b) =>
      b.date.localeCompare(a.date)
    );
  }, [customDocs, driveOverridesByNumber]);

  // Deep-link ?doc=33-BC/ĐTN -> open detail drawer automatically
  useEffect(() => {
    if (!docQueryParam) return;
    const match = allDocuments.find(
      (d) => d.doc_number.toLowerCase() === docQueryParam.toLowerCase() || d.id === docQueryParam
    );
    if (match && (canViewInternalDocs || match.scope === 'Công khai')) {
      setSelectedDoc(match);
    }
  }, [docQueryParam, allDocuments, canViewInternalDocs]);

  const pinnedDocuments = useMemo(() => {
    const visible = !canViewInternalDocs
      ? allDocuments.filter((d) => d.scope === 'Công khai')
      : allDocuments;
    return visible.slice(0, 3);
  }, [allDocuments, canViewInternalDocs]);

  const existingDocNumbers = useMemo(
    () => allDocuments.map((d) => d.doc_number),
    [allDocuments]
  );

  const docTypes = useMemo(() => {
    const visible = !canViewInternalDocs
      ? allDocuments.filter((d) => d.scope === 'Công khai')
      : allDocuments;
    const types = Array.from(new Set(visible.map((d) => d.type)));
    return ['Tất cả', ...types];
  }, [allDocuments, canViewInternalDocs]);

  const visibleDocuments = useMemo(() => {
    const q = normalizeVi(searchQuery);
    return allDocuments.filter((doc) => {
      if (!canViewInternalDocs && doc.scope !== 'Công khai') return false;
      if (scopeFilter !== 'Tất cả' && doc.scope !== scopeFilter) return false;
      if (typeFilter !== 'Tất cả' && doc.type !== typeFilter) return false;
      if (sourceFilter === 'Drive' && !doc.driveUrl) return false;
      if (sourceFilter === 'NĐ 30/2020' && doc.source !== 'nhost_custom') return false;
      if (q) {
        const hay = normalizeVi(
          `${doc.doc_number} ${doc.title} ${doc.type} ${doc.customRecord?.body_content ?? ''}`
        );
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allDocuments, canViewInternalDocs, scopeFilter, typeFilter, sourceFilter, searchQuery]);

  const stats = useMemo(() => {
    const base = !canViewInternalDocs
      ? allDocuments.filter((d) => d.scope === 'Công khai')
      : allDocuments;
    return {
      total: base.length,
      publicCount: base.filter((d) => d.scope === 'Công khai').length,
      internalCount: base.filter((d) => d.scope === 'Nội bộ').length,
      driveLinked: base.filter((d) => Boolean(d.driveUrl)).length,
      customDrafted: base.filter((d) => d.source === 'nhost_custom').length,
    };
  }, [allDocuments, canViewInternalDocs]);

  const handleCopyCitation = async (doc: UnifiedDocItem) => {
    const citation = `${doc.type} số ${doc.doc_number} ngày ${doc.date} của BCH Đoàn phường Tân Thới Hiệp: "${doc.title}"`;
    try {
      await navigator.clipboard.writeText(citation);
      setCopiedId(doc.id);
      showToast('Đã sao chép trích dẫn văn bản', 'success');
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      showToast('Không thể sao chép vào clipboard', 'warning');
    }
  };

  const handleCopyZalo = async (doc: UnifiedDocItem) => {
    if (!canExportData) return;
    const msg = buildDocumentShareText({
      docNumber: doc.doc_number,
      docType: doc.type,
      date: doc.date,
      title: doc.title,
      driveUrl: doc.driveUrl,
    });
    try {
      await navigator.clipboard.writeText(msg);
      showToast(`Đã chép tin nhắn Zalo triển khai ${doc.doc_number}`, 'success');
    } catch {
      showToast('Không thể sao chép tin Zalo', 'warning');
    }
  };

  const handleCopyDirectLink = async (doc: UnifiedDocItem) => {
    const url = `${window.location.origin}/documents?doc=${encodeURIComponent(doc.doc_number)}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast(`Đã sao chép link mở thẳng ${doc.doc_number}`, 'success');
    } catch {
      showToast('Không thể sao chép link', 'warning');
    }
  };

  const handleSaveDriveLinkOverride = (doc: UnifiedDocItem) => {
    const cleanUrl = driveUrlDraft.trim();
    if (!cleanUrl) {
      showToast('Vui lòng nhập đường dẫn Google Drive hợp lệ.', 'warning');
      return;
    }
    if (doc.customRecord) {
      upsertDocument({
        ...doc.customRecord,
        drive_url: cleanUrl,
        updated_at: new Date().toISOString(),
      });
    } else {
      upsertDocument({
        id: `drive_link_${doc.doc_number.replace(/[^a-zA-Z0-9_-]/g, '_')}`,
        doc_number: doc.doc_number,
        doc_type: DRIVE_OVERRIDE_TYPE,
        date: doc.date,
        title: doc.title,
        scope: doc.scope,
        summary: '',
        body_content: '',
        recipients: '',
        signer_name: 'Ban Thường trực',
        signer_title: 'BTV',
        format_style: 'doan',
        drive_url: cleanUrl,
        created_by: user?.name || 'Ban Thường trực',
        updated_at: new Date().toISOString(),
      });
    }
    setSelectedDoc({ ...doc, driveUrl: cleanUrl });
    setEditingDriveLink(false);
    showToast(`Đã gắn link Google Drive cho ${doc.doc_number} lên Nhost`, 'success');
  };

  const handleExportExcel = () => {
    if (!canExportData) {
      showToast('Tài khoản Chi đoàn / Liên đội chỉ có quyền xem văn bản công khai, không được xuất file.', 'warning');
      return;
    }
    const rows = visibleDocuments.map((doc, idx) => ({
      STT: idx + 1,
      'Số hiệu': doc.doc_number,
      'Loại văn bản': doc.type,
      'Ngày ban hành': doc.date,
      'Trích yếu nội dung': doc.title,
      'Phạm vi': doc.scope,
      Nguồn:
        doc.source === 'nhost_custom'
          ? 'Soạn NĐ 30 (Nhost)'
          : doc.driveUrl
            ? 'Google Drive'
            : 'Kho hệ thống',
      'Link Google Drive': doc.driveUrl || '',
    }));

    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'So_Van_Ban_2026');
    XLSX.writeFile(wb, 'So-Van-Ban-Doan-Phuong-TTH-2026.xlsx');
    showToast(`Đã xuất Excel Sổ văn bản (${rows.length} dòng)`, 'success');
  };

  const handleDownloadWord = async (doc: UnifiedDocItem) => {
    if (!canExportData) {
      showToast('Tài khoản Chi đoàn / Liên đội chỉ có quyền xem, không được xuất bản Word.', 'warning');
      return;
    }
    setDownloadingId(doc.id);
    try {
      const cr = doc.customRecord;
      const fileName = await downloadDecree30Docx({
        docNumber: doc.doc_number,
        docType: doc.type,
        date: doc.date,
        title: doc.title,
        recipientHeader:
          cr?.summary || 'Ban Chấp hành các cơ sở Đoàn, Liên đội trực thuộc',
        bodyContent:
          cr?.body_content ||
          `Căn cứ Chương trình công tác Đoàn và phong trào thanh thiếu nhi phường Tân Thới Hiệp năm 2026;\n\nBan Thường vụ Đoàn phường Tân Thới Hiệp thông tin đến các cơ sở Đoàn trực thuộc văn bản "${doc.title}" (Số ký hiệu: ${doc.doc_number}, ban hành ngày ${doc.date}).\n\n${
            doc.driveUrl
              ? `Tài liệu đính kèm toàn văn trên kho lưu trữ Google Drive: ${doc.driveUrl}\n\n`
              : ''
          }Đề nghị Ban Chấp hành các cơ sở Đoàn nghiên cứu triển khai thực hiện nghiêm túc, đúng tiến độ và báo cáo kết quả về Thường trực Đoàn phường.`,
        recipients:
          cr?.recipients ||
          '- Đảng ủy - UBND phường (để b/c);\n- 48 cơ sở Đoàn, 07 Liên đội trực thuộc;\n- Lưu VP Đoàn phường.',
        signerTitle: cr?.signer_title || 'BÍ THƯ',
        signerName: cr?.signer_name || 'Phạm Hữu Lộc',
        formatStyle: cr?.format_style || 'doan',
        includeQr: true,
        qrUrl: doc.driveUrl,
      });
      showToast(`Đã tải bản Word (.docx): ${fileName}`, 'success');
    } catch (err) {
      showToast(
        `Xuất Word thất bại: ${err instanceof Error ? err.message : 'Vui lòng thử lại.'}`,
        'warning'
      );
    } finally {
      setDownloadingId(null);
    }
  };

  const previewEmbedUrl = selectedDoc
    ? toGoogleDrivePreviewUrl(selectedDoc.driveUrl)
    : null;

  return (
    <AppLayout pageTitle="Kho Văn bản & Soạn thảo NĐ 30/2020">
      <div className="space-y-5">
        {/* Top Action Hero Banner */}
        <section className="rounded-2xl border border-[#0056A3]/15 bg-gradient-to-br from-[#004482] via-[#0056A3] to-[#0070D2] p-5 text-white shadow-sm sm:p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-medium text-sky-100 hover:bg-white/25"
                >
                  <ArrowLeft className="h-3 w-3" />
                  Tổng quan
                </Link>
                <span className="rounded-full bg-emerald-400/20 border border-emerald-300/30 px-2.5 py-1 text-[11px] font-semibold text-emerald-100">
                  Sổ Công văn số • Google Drive Preview & Nhost
                </span>
              </div>
              <h2 className="text-lg sm:text-2xl font-bold tracking-tight">
                Kho Văn bản Điều hành & Soạn nhanh chuẩn NĐ 30/2020/NĐ-CP
              </h2>
              <p className="max-w-2xl text-xs sm:text-sm text-sky-100/90">
                Tra cứu toàn bộ Quyết định, Kế hoạch, Thông báo, Báo cáo; xem trước trực tiếp Google Drive, tự đánh số văn thư, chèn QR tra cứu, in A4 hoặc tải file Word (.docx).
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {canExportData && (
                <button
                  type="button"
                  onClick={handleExportExcel}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-white/20"
                >
                  <FileSpreadsheet className="h-4 w-4" />
                  Xuất Sổ Excel
                </button>
              )}
              {canCompose ? (
                <button
                  type="button"
                  onClick={() => {
                    setEditingDoc(null);
                    setIsCloneMode(false);
                    setComposerOpen(true);
                  }}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs sm:text-sm font-bold text-[#0056A3] shadow-md transition hover:bg-sky-50"
                >
                  <Plus className="h-4 w-4" />
                  Soạn nhanh CV / Thông báo (NĐ 30)
                </button>
              ) : (
                <div className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2.5 text-xs text-sky-100">
                  <Lock className="h-4 w-4 shrink-0 text-amber-300" />
                  <span>
                    {canViewInternalDocs
                      ? 'Soạn mới NĐ 30/2020 chỉ mở cho BTV & Thường trực'
                      : 'Chế độ Chỉ xem Văn bản Công khai (Không xuất file)'}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Summary Metrics */}
          <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-xl bg-white/10 p-3 ring-1 ring-white/15">
              <p className="text-[11px] text-sky-100">Tổng văn bản hiển thị</p>
              <p className="mt-0.5 text-xl font-bold">{stats.total}</p>
            </div>
            <div className="rounded-xl bg-white/10 p-3 ring-1 ring-white/15">
              <p className="text-[11px] text-sky-100">Liên kết Google Drive</p>
              <p className="mt-0.5 text-xl font-bold">{stats.driveLinked}</p>
            </div>
            <div className="rounded-xl bg-white/10 p-3 ring-1 ring-white/15">
              <p className="text-[11px] text-sky-100">Soạn NĐ 30 trên Nhost</p>
              <p className="mt-0.5 text-xl font-bold">{stats.customDrafted}</p>
            </div>
            <div className="rounded-xl bg-white/10 p-3 ring-1 ring-white/15">
              <p className="text-[11px] text-sky-100">Phạm vi</p>
              <p className="mt-0.5 text-sm font-semibold">
                {canViewInternalDocs
                  ? `${stats.publicCount} Công khai • ${stats.internalCount} Nội bộ`
                  : `${stats.publicCount} Văn bản Công khai`}
              </p>
            </div>
          </div>
        </section>

        {/* Pinned Newest / Key Documents Strip */}
        <section className="space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-gray-500">
            <Pin className="h-3.5 w-3.5 text-[#0056A3]" />
            Văn bản mới ban hành gần đây
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {pinnedDocuments.map((doc) => (
              <div
                key={`pin_${doc.id}`}
                onClick={() => setSelectedDoc(doc)}
                className="cursor-pointer rounded-2xl border border-gray-200/80 bg-white p-4 shadow-xs transition-all hover:border-[#0056A3]/40 hover:shadow-sm flex flex-col justify-between gap-2.5"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md bg-sky-50 px-2 py-0.5 text-[11px] font-bold text-[#0056A3]">
                      {doc.doc_number}
                    </span>
                    <span className="text-[11px] font-mono text-gray-400">
                      {doc.date}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-gray-900 line-clamp-2 leading-snug">
                    {doc.title}
                  </p>
                </div>
                <div
                  className="flex items-center justify-between border-t border-gray-100 pt-2"
                  onClick={(e) => e.stopPropagation()}
                >
                  <span className="text-[10px] font-semibold text-gray-500">
                    {doc.type}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {doc.driveUrl && (
                      <a
                        href={doc.driveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg border border-gray-200 px-2 py-1 text-[10px] font-semibold text-gray-600 hover:text-[#0056A3]"
                      >
                        Drive
                      </a>
                    )}
                    {canExportData && (
                      <button
                        type="button"
                        onClick={() => handleDownloadWord(doc)}
                        className="rounded-lg bg-sky-50 px-2 py-1 text-[10px] font-semibold text-[#0056A3] hover:bg-[#0056A3] hover:text-white"
                      >
                        .docx
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Filter & Search Bar */}
        <section className="rounded-2xl border border-gray-200/80 bg-white p-4 shadow-xs space-y-3">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm không dấu theo số hiệu (33-BC, 71-TB...), trích yếu hoặc nội dung..."
                className="min-h-[42px] w-full rounded-xl border border-gray-200 bg-gray-50 pl-10 pr-4 text-xs sm:text-sm text-gray-800 placeholder:text-gray-400 focus:border-[#0056A3] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {canViewInternalDocs && (
                <div className="flex items-center rounded-xl bg-gray-100 p-1">
                  {(['Tất cả', 'Công khai', 'Nội bộ'] as const).map((sc) => (
                    <button
                      key={sc}
                      type="button"
                      onClick={() => setScopeFilter(sc)}
                      className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                        scopeFilter === sc
                          ? 'bg-white text-[#0056A3] shadow-xs'
                          : 'text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      {sc}
                    </button>
                  ))}
                </div>
              )}

              <div className="flex items-center rounded-xl bg-gray-100 p-1">
                {(['Tất cả', 'Drive', 'NĐ 30/2020'] as const).map((src) => (
                  <button
                    key={src}
                    type="button"
                    onClick={() => setSourceFilter(src)}
                    className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                      sourceFilter === src
                        ? 'bg-white text-[#0056A3] shadow-xs'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    {src}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-nowrap sm:flex-wrap items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {docTypes.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setTypeFilter(type)}
                className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                  typeFilter === type
                    ? 'bg-[#0056A3] text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {type}
              </button>
            ))}
          </div>
        </section>

        {/* Documents Table (Desktop) + Card List with Quick Actions (Mobile) */}
        <section className="rounded-2xl border border-gray-200/80 bg-white shadow-xs overflow-hidden">
          {visibleDocuments.length === 0 ? (
            <div className="p-10 text-center">
              <FolderOpen className="mx-auto h-10 w-10 text-gray-300" />
              <p className="mt-2 text-sm font-semibold text-gray-700">
                Không tìm thấy văn bản phù hợp
              </p>
              <p className="mt-1 text-xs text-gray-500">
                Thử xóa bộ lọc hoặc tìm bằng từ khóa ngắn hơn.
              </p>
            </div>
          ) : (
            <>
              {/* Mobile Cards with 1-tap quick actions */}
              <div className="divide-y divide-gray-100 md:hidden">
                {visibleDocuments.map((doc) => (
                  <div
                    key={doc.id}
                    onClick={() => setSelectedDoc(doc)}
                    className="cursor-pointer p-4 transition-colors hover:bg-sky-50/40 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#0056A3]">
                        {doc.doc_number}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                          doc.scope === 'Nội bộ'
                            ? 'border-amber-200 bg-amber-50 text-amber-800'
                            : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {doc.scope === 'Nội bộ' ? (
                          <Lock className="h-2.5 w-2.5" />
                        ) : (
                          <Globe className="h-2.5 w-2.5" />
                        )}
                        {doc.scope}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-gray-900 leading-snug">
                      {doc.title}
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-gray-500">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {doc.date}
                      </span>
                      <span
                        className={`rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${
                          DOC_TYPE_STYLES[doc.type] || 'bg-gray-100 text-gray-700 border-gray-200'
                        }`}
                      >
                        {doc.type}
                      </span>
                    </div>
                    <div
                      className="flex flex-wrap items-center gap-2 pt-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {canExportData && (
                        <button
                          type="button"
                          onClick={() => handleCopyZalo(doc)}
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-gray-200 bg-gray-50 px-2.5 text-[11px] font-semibold text-gray-700"
                        >
                          <MessageSquare className="h-3 w-3" />
                          Zalo
                        </button>
                      )}
                      {doc.driveUrl && (
                        <a
                          href={doc.driveUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-gray-200 bg-gray-50 px-2.5 text-[11px] font-semibold text-gray-700"
                        >
                          Drive
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                      {canExportData && (
                        <button
                          type="button"
                          disabled={downloadingId === doc.id}
                          onClick={() => handleDownloadWord(doc)}
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-sky-50 border border-sky-200 px-2.5 text-[11px] font-semibold text-[#0056A3]"
                        >
                          <FileDown className="h-3 w-3" />
                          Tải .docx
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-gray-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                    <tr>
                      <th className="px-4 py-3">Số hiệu</th>
                      <th className="px-4 py-3">Loại / Nguồn</th>
                      <th className="px-4 py-3">Trích yếu nội dung</th>
                      <th className="px-4 py-3">Ngày BH</th>
                      <th className="px-4 py-3">Phạm vi</th>
                      <th className="px-4 py-3 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {visibleDocuments.map((doc) => (
                      <tr
                        key={doc.id}
                        onClick={() => setSelectedDoc(doc)}
                        className="cursor-pointer transition-colors hover:bg-sky-50/40"
                      >
                        <td className="px-4 py-3.5 font-bold text-[#0056A3] whitespace-nowrap">
                          {doc.doc_number}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="flex flex-col items-start gap-1">
                            <span
                              className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${
                                DOC_TYPE_STYLES[doc.type] ||
                                'bg-gray-100 text-gray-700 border-gray-200'
                              }`}
                            >
                              {doc.type}
                            </span>
                            {doc.source === 'nhost_custom' && (
                              <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-emerald-700">
                                <Sparkles className="h-2.5 w-2.5" />
                                Soạn NĐ 30
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 font-medium text-gray-900 max-w-md">
                          <p className="line-clamp-2 leading-relaxed">{doc.title}</p>
                        </td>
                        <td className="px-4 py-3.5 text-gray-500 whitespace-nowrap font-mono text-[11px]">
                          {doc.date}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                              doc.scope === 'Nội bộ'
                                ? 'border-amber-200 bg-amber-50 text-amber-800'
                                : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                            }`}
                          >
                            {doc.scope === 'Nội bộ' ? (
                              <Lock className="h-2.5 w-2.5" />
                            ) : (
                              <Globe className="h-2.5 w-2.5" />
                            )}
                            {doc.scope}
                          </span>
                        </td>
                        <td
                          className="px-4 py-3.5 text-right whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center gap-1.5">
                            {canExportData && (
                              <button
                                type="button"
                                onClick={() => handleCopyZalo(doc)}
                                title="Chép thông báo gửi nhóm Zalo"
                                className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-[11px] font-semibold text-gray-600 hover:border-sky-300 hover:text-[#0056A3]"
                              >
                                <MessageSquare className="h-3 w-3" />
                                Zalo
                              </button>
                            )}
                            {doc.driveUrl && (
                              <a
                                href={doc.driveUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-gray-700 hover:border-[#0056A3]/40 hover:text-[#0056A3]"
                              >
                                Drive
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                            {canExportData && (
                              <button
                                type="button"
                                disabled={downloadingId === doc.id}
                                onClick={() => handleDownloadWord(doc)}
                                className="inline-flex items-center gap-1 rounded-lg bg-sky-50 border border-sky-200 px-2.5 py-1.5 text-[11px] font-semibold text-[#0056A3] hover:bg-[#0056A3] hover:text-white transition-colors"
                              >
                                <FileDown className="h-3 w-3" />
                                .docx
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      </div>

      {/* Document Detail Slide-over Drawer */}
      {selectedDoc && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-xs"
          onClick={() => setSelectedDoc(null)}
        >
          <div
            className="flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-gray-200 bg-slate-50 px-5 py-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-lg bg-[#0056A3] px-2.5 py-0.5 text-xs font-bold text-white">
                    {selectedDoc.doc_number}
                  </span>
                  <span
                    className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${
                      DOC_TYPE_STYLES[selectedDoc.type] || 'bg-gray-100 text-gray-700'
                    }`}
                  >
                    {selectedDoc.type}
                  </span>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                      selectedDoc.scope === 'Nội bộ'
                        ? 'border-amber-200 bg-amber-50 text-amber-800'
                        : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    {selectedDoc.scope}
                  </span>
                </div>
                <h3 className="text-sm sm:text-base font-bold text-gray-900 leading-snug pt-1">
                  {selectedDoc.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDoc(null)}
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-200 hover:text-gray-700"
                aria-label="Đóng (Esc)"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {previewEmbedUrl && (
              <div className="flex border-b border-gray-200 bg-white px-5 pt-2 gap-4">
                <button
                  type="button"
                  onClick={() => setDrawerTab('info')}
                  className={`border-b-2 pb-2 text-xs font-semibold transition-colors ${
                    drawerTab === 'info'
                      ? 'border-[#0056A3] text-[#0056A3]'
                      : 'border-transparent text-gray-500 hover:text-gray-800'
                  }`}
                >
                  Thông tin & Toàn văn
                </button>
                <button
                  type="button"
                  onClick={() => setDrawerTab('drive_preview')}
                  className={`inline-flex items-center gap-1.5 border-b-2 pb-2 text-xs font-semibold transition-colors ${
                    drawerTab === 'drive_preview'
                      ? 'border-[#0056A3] text-[#0056A3]'
                      : 'border-transparent text-gray-500 hover:text-gray-800'
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" />
                  Xem trước Google Drive
                </button>
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {drawerTab === 'drive_preview' && previewEmbedUrl ? (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900">
                    <span>
                      Nếu tài liệu nội bộ yêu cầu đăng nhập tài khoản Google phường, vui lòng bấm mở tab ngoài.
                    </span>
                    <a
                      href={selectedDoc.driveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-bold text-[#0056A3] underline shrink-0"
                    >
                      Mở Drive ↗
                    </a>
                  </div>
                  <div className="h-[500px] w-full overflow-hidden rounded-xl border border-gray-200 bg-slate-50">
                    <iframe
                      src={previewEmbedUrl}
                      title={`Xem trước ${selectedDoc.doc_number}`}
                      className="h-full w-full"
                      allow="autoplay"
                    />
                  </div>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-3 rounded-xl border border-gray-200 bg-gray-50 p-3.5 text-xs">
                    <div>
                      <p className="text-[11px] text-gray-500">Ngày ban hành</p>
                      <p className="font-semibold text-gray-900">{selectedDoc.date}</p>
                    </div>
                    <div>
                      <p className="text-[11px] text-gray-500">Nguồn lưu trữ</p>
                      <p className="font-semibold text-gray-900">
                        {selectedDoc.source === 'nhost_custom'
                          ? 'Nhost Postgres (Soạn NĐ 30)'
                          : selectedDoc.driveUrl
                            ? 'Google Drive Phường Tân Thới Hiệp'
                            : 'Hệ thống số Đoàn phường'}
                      </p>
                    </div>
                    {selectedDoc.customRecord && (
                      <>
                        <div>
                          <p className="text-[11px] text-gray-500">Người ký</p>
                          <p className="font-semibold text-gray-900">
                            {selectedDoc.customRecord.signer_title} —{' '}
                            {selectedDoc.customRecord.signer_name}
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] text-gray-500">Người soạn</p>
                          <p className="font-semibold text-gray-900">
                            {selectedDoc.customRecord.created_by || 'Ban Thường trực'}
                          </p>
                        </div>
                      </>
                    )}
                  </div>

                  {/* Attach/Update Drive Link for BTV/TT */}
                  {canCompose && (
                    <div className="rounded-xl border border-gray-200 bg-white p-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-700">
                          <Link2 className="h-3.5 w-3.5 text-[#0056A3]" />
                          Link Google Drive / PDF đính kèm
                        </span>
                        {!editingDriveLink && (
                          <button
                            type="button"
                            onClick={() => setEditingDriveLink(true)}
                            className="text-[11px] font-semibold text-[#0056A3] hover:underline"
                          >
                            {selectedDoc.driveUrl ? 'Sửa link Drive' : '+ Gắn link Drive'}
                          </button>
                        )}
                      </div>
                      {editingDriveLink ? (
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="url"
                            value={driveUrlDraft}
                            onChange={(e) => setDriveUrlDraft(e.target.value)}
                            placeholder="https://drive.google.com/file/d/..."
                            className="min-h-[36px] flex-1 rounded-lg border border-gray-200 bg-gray-50 px-3 text-xs text-gray-800 focus:border-[#0056A3] focus:bg-white focus:outline-none"
                          />
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleSaveDriveLinkOverride(selectedDoc)}
                              className="min-h-[36px] rounded-lg bg-[#0056A3] px-3 text-xs font-semibold text-white hover:bg-[#004482]"
                            >
                              Lưu Nhost
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingDriveLink(false)}
                              className="min-h-[36px] rounded-lg border border-gray-200 px-2.5 text-xs font-semibold text-gray-600"
                            >
                              Hủy
                            </button>
                          </div>
                        </div>
                      ) : (
                        <p className="truncate text-[11px] text-gray-500">
                          {selectedDoc.driveUrl || 'Chưa gắn link file gốc Google Drive.'}
                        </p>
                      )}
                    </div>
                  )}

                  {selectedDoc.customRecord ? (
                    <div className="space-y-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500">
                        Nội dung văn bản NĐ 30/2020
                      </h4>
                      <div className="whitespace-pre-wrap rounded-xl border border-gray-200 bg-white p-4 text-xs leading-relaxed text-gray-800 font-serif">
                        {selectedDoc.customRecord.body_content}
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-4 text-xs text-sky-900 space-y-1.5">
                      <p className="font-bold">Thông tin lưu trữ & Kết xuất nhanh</p>
                      <p className="leading-relaxed">
                        Văn bản thuộc hồ sơ điều hành chính thức năm 2026 của Đoàn TNCS Hồ Chí Minh phường Tân Thới Hiệp. Bạn có thể chuyển sang tab &ldquo;Xem trước Google Drive&rdquo; (nếu có), mở tab ngoài hoặc xuất nhanh bản dự thảo Word (`.docx`) chuẩn thể thức Nghị định 30/2020/NĐ-CP kèm mã QR tra cứu.
                      </p>
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="border-t border-gray-200 bg-gray-50 p-4 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                {selectedDoc.driveUrl && (
                  <a
                    href={selectedDoc.driveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    <ExternalLink className="h-4 w-4" />
                    Mở trên Google Drive
                  </a>
                )}
                {canExportData && (
                  <button
                    type="button"
                    onClick={() => handleDownloadWord(selectedDoc)}
                    className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0056A3] px-3 text-xs font-semibold text-white hover:bg-[#004482]"
                  >
                    <FileDown className="h-4 w-4" />
                    Tải bản Word (.docx) + QR
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleCopyCitation(selectedDoc)}
                    className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-gray-600 hover:bg-gray-200"
                  >
                    {copiedId === selectedDoc.id ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    Copy trích dẫn
                  </button>
                  {canExportData && (
                    <button
                      type="button"
                      onClick={() => handleCopyZalo(selectedDoc)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-sky-50 px-2.5 py-1.5 text-xs font-semibold text-[#0056A3] hover:bg-sky-100"
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      Copy tin Zalo
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleCopyDirectLink(selectedDoc)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-100"
                  >
                    <Link2 className="h-3.5 w-3.5" />
                    Copy link
                  </button>
                </div>

                {canCompose && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const base = selectedDoc.customRecord ?? {
                          id: '',
                          doc_number: selectedDoc.doc_number,
                          doc_type: selectedDoc.type === 'Lịch tuần' ? 'Thông báo' : selectedDoc.type,
                          date: selectedDoc.date,
                          title: selectedDoc.title,
                          scope: selectedDoc.scope,
                          summary: 'Ban Chấp hành các cơ sở Đoàn trực thuộc',
                          body_content: `Căn cứ ${selectedDoc.title} (${selectedDoc.doc_number});\n\nBan Thường vụ Đoàn phường Tân Thới Hiệp triển khai thực hiện các nội dung trọng tâm như sau:\n\n1. Thời gian thực hiện:\n2. Nội dung phối hợp:\n\nĐề nghị các cơ sở Đoàn nghiêm túc triển khai.`,
                          recipients:
                            '- Đảng ủy - UBND phường (để b/c);\n- 48 cơ sở Đoàn trực thuộc;\n- Lưu VP Đoàn phường.',
                          signer_name: 'Phạm Hữu Lộc',
                          signer_title: 'BÍ THƯ',
                          format_style: 'doan',
                        };
                        setEditingDoc(base);
                        setIsCloneMode(true);
                        setSelectedDoc(null);
                        setComposerOpen(true);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1.5 text-xs font-semibold text-[#0056A3] hover:bg-sky-100"
                    >
                      <CopyPlus className="h-3.5 w-3.5" />
                      Nhân bản số mới
                    </button>
                    {selectedDoc.customRecord && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingDoc(selectedDoc.customRecord || null);
                            setIsCloneMode(false);
                            setSelectedDoc(null);
                            setComposerOpen(true);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-100"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          Chỉnh sửa
                        </button>
                        {confirmDeleteId === selectedDoc.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                deleteDocument(selectedDoc.id);
                                setSelectedDoc(null);
                                showToast('Đã xóa văn bản khỏi Nhost Postgres', 'info');
                              }}
                              className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-rose-700"
                            >
                              Xác nhận xóa
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs font-semibold text-gray-600"
                            >
                              Hủy
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(selectedDoc.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Xóa
                          </button>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <DocxComposerModal
        isOpen={composerOpen}
        onClose={() => {
          setComposerOpen(false);
          setEditingDoc(null);
          setIsCloneMode(false);
        }}
        initialDoc={editingDoc}
        isClone={isCloneMode}
        existingDocNumbers={existingDocNumbers}
      />
    </AppLayout>
  );
}

export default function DocumentsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50 text-xs text-gray-500">
          Đang tải Kho Văn bản...
        </div>
      }
    >
      <DocumentsPageInner />
    </Suspense>
  );
}
