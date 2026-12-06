'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  UserPlus,
  Download,
  Upload,
  Search,
  CheckCircle2,
  Clock,
  BookOpen,
  Wallet,
  Banknote,
  X,
  Pencil,
  FileSpreadsheet,
  Copy,
  Check,
  RotateCcw,
} from 'lucide-react';
import { useUnitsStore } from '@/store/unitsStore';
import { useToastStore } from '@/store/toastStore';
import { db } from '@/lib/database';
import { canExportOrCopyZalo } from '@/lib/geofence';
import { normalizeVi } from '@/lib/textUtils';
import {
  downloadMembersTemplate,
  exportRowsToExcel,
  parseMembersFromExcelFile,
} from '@/lib/excelExport';
import type { RoleCode, UnionMember } from '@/types/database';

interface MembersDuesSectionProps {
  role: RoleCode;
  userCode: string;
  initialSubTab?: 'members' | 'dues' | 'loans';
}

export default function MembersDuesSection({
  role,
  userCode,
  initialSubTab = 'members',
}: MembersDuesSectionProps) {
  const { showToast } = useToastStore();
  const {
    members,
    paidUnitDues,
    loans,
    addMember,
    importMembers,
    updateMember,
    toggleMemberDues,
    togglePaperBookSync,
    updateMemberStatus,
    toggleUnitDuesPaid,
    setBulkUnitDuesPaid,
    setBulkMembersDuesPaid,
    setBulkMembersPaperSynced,
  } = useUnitsStore();

  const isExecutive = role === 'TT' || role === 'BTV';
  const isBranch = role === 'CD';
  const canExportData = canExportOrCopyZalo(role);
  const [subTab, setSubTab] = useState<'members' | 'dues' | 'loans'>(initialSubTab);
  const [search, setSearch] = useState('');
  const [duesSearch, setDuesSearch] = useState('');
  const [duesStatusFilter, setDuesStatusFilter] = useState<'all' | 'unpaid' | 'paid'>('all');
  const [duesBlockFilter, setDuesBlockFilter] = useState<string>('Tất cả');
  const [copiedDuesZalo, setCopiedDuesZalo] = useState(false);
  const [selectedDuesCodes, setSelectedDuesCodes] = useState<string[]>([]);
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);
  const [unitFilter, setUnitFilter] = useState<string>(isBranch ? userCode : 'Tất cả');
  const [showMemberModal, setShowMemberModal] = useState(false);
  const [editingMemberId, setEditingMemberId] = useState<string | null>(null);
  const [importNotice, setImportNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [newName, setNewName] = useState('');
  const [newDob, setNewDob] = useState('2004-01-01');
  const [newGender, setNewGender] = useState<'Nam' | 'Nữ'>('Nam');
  const [newUnit, setNewUnit] = useState(isBranch ? userCode : 'TTH.CD.KP01');
  const [newCard, setNewCard] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newParty, setNewParty] = useState(false);

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && showMemberModal) {
        setShowMemberModal(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [showMemberModal]);

  const unitOptions = useMemo(() => {
    const kps = db.units.khu_pho_branches.map((k) => ({ code: k.code, name: k.name }));
    const schools = db.units.school_youth_unions.map((s) => ({ code: s.code, name: s.name }));
    const hcsn = db.units.hcsn_llvt_dn_units.map((h) => ({ code: h.code, name: h.name }));
    return [...kps, ...schools, ...hcsn];
  }, []);

  const filteredMembers = useMemo(() => {
    const q = normalizeVi(search);
    return members.filter((m) => {
      if (isBranch && m.unit_code.toUpperCase() !== userCode.toUpperCase()) {
        return false;
      }
      if (!isBranch && unitFilter !== 'Tất cả' && m.unit_code !== unitFilter) {
        return false;
      }
      if (!q) return true;
      return normalizeVi(`${m.full_name} ${m.card_no} ${m.unit_code}`).includes(q);
    });
  }, [members, isBranch, userCode, unitFilter, search]);

  const duesLedger = useMemo(() => {
    const allUnits = [
      ...db.units.khu_pho_branches.map((u) => ({
        code: u.code,
        name: u.name,
        block: 'Khu phố',
        members: u.member_count,
        dues: u.dues_6m_vnd,
      })),
      ...db.units.school_youth_unions.map((u) => ({
        code: u.code,
        name: u.name,
        block: 'Trường học',
        members: u.member_count,
        dues: u.dues_6m_vnd,
      })),
      ...db.units.hcsn_llvt_dn_units.map((u) => ({
        code: u.code,
        name: u.name,
        block: u.code.startsWith('TTH.DT.') ? 'Ngoài nhà nước / DN' : 'HCSN & LLVT',
        members: u.member_count,
        dues: u.dues_6m_vnd ?? 0,
      })),
    ];
    return isBranch
      ? allUnits.filter((u) => u.code.toUpperCase() === userCode.toUpperCase())
      : allUnits;
  }, [isBranch, userCode]);

  const duesBlockStats = useMemo(() => {
    const blocks = ['Khu phố', 'Trường học', 'HCSN & LLVT', 'Ngoài nhà nước / DN'];
    return blocks.map((blk) => {
      const items = duesLedger.filter((u) => u.block === blk);
      const paid = items.filter((u) => paidUnitDues[u.code]).length;
      const pct = items.length > 0 ? Math.round((paid / items.length) * 100) : 0;
      return { block: blk, total: items.length, paid, pct };
    });
  }, [duesLedger, paidUnitDues]);

  const filteredDuesLedger = useMemo(() => {
    const q = normalizeVi(duesSearch);
    return duesLedger.filter((u) => {
      if (duesBlockFilter !== 'Tất cả' && u.block !== duesBlockFilter) return false;
      const paid = Boolean(paidUnitDues[u.code]);
      if (duesStatusFilter === 'unpaid' && paid) return false;
      if (duesStatusFilter === 'paid' && !paid) return false;
      if (!q) return true;
      return normalizeVi(`${u.code} ${u.name} ${u.block}`).includes(q);
    });
  }, [duesLedger, paidUnitDues, duesSearch, duesStatusFilter, duesBlockFilter]);

  const duesTotals = useMemo(() => {
    const expected = duesLedger.reduce((s, u) => s + u.dues, 0);
    const collected = duesLedger
      .filter((u) => paidUnitDues[u.code])
      .reduce((s, u) => s + u.dues, 0);
    const paidCount = duesLedger.filter((u) => paidUnitDues[u.code]).length;
    return { expected, collected, paidCount, totalCount: duesLedger.length };
  }, [duesLedger, paidUnitDues]);

  const openAddModal = () => {
    setEditingMemberId(null);
    setNewName('');
    setNewDob('2004-01-01');
    setNewGender('Nam');
    setNewUnit(isBranch ? userCode : unitFilter !== 'Tất cả' ? unitFilter : 'TTH.CD.KP01');
    setNewCard('');
    setNewPhone('');
    setNewParty(false);
    setShowMemberModal(true);
  };

  const openEditModal = (m: UnionMember) => {
    setEditingMemberId(m.id);
    setNewName(m.full_name);
    setNewDob(m.dob);
    setNewGender(m.gender);
    setNewUnit(m.unit_code);
    setNewCard(m.card_no);
    setNewPhone(m.phone);
    setNewParty(m.is_party_member);
    setShowMemberModal(true);
  };

  const handleSaveMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    if (editingMemberId) {
      updateMember(editingMemberId, {
        full_name: newName.trim(),
        dob: newDob,
        gender: newGender,
        unit_code: isBranch ? userCode : newUnit,
        card_no: newCard.trim() || `TTH-2026-${Math.floor(1000 + Math.random() * 9000)}`,
        phone: newPhone.trim(),
        is_party_member: newParty,
      });
    } else {
      addMember({
        full_name: newName.trim(),
        dob: newDob,
        gender: newGender,
        unit_code: isBranch ? userCode : newUnit,
        card_no: newCard.trim() || `TTH-2026-${Math.floor(1000 + Math.random() * 9000)}`,
        join_date: new Date().toISOString().slice(0, 10),
        is_party_member: newParty,
        is_outstanding: false,
        paper_book_synced: false,
        dues_paid: true,
        status: 'Đang sinh hoạt',
        phone: newPhone.trim(),
      });
    }
    setShowMemberModal(false);
    showToast(
      editingMemberId
        ? `Đã cập nhật hồ sơ đoàn viên ${newName.trim()}`
        : `Đã thêm đoàn viên ${newName.trim()}`
    );
  };

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const items = await parseMembersFromExcelFile(
        file,
        isBranch ? userCode : unitFilter !== 'Tất cả' ? unitFilter : 'TTH.CD.KP01',
        isBranch ? userCode : undefined
      );
      if (items.length === 0) {
        setImportNotice('Không tìm thấy dòng hợp lệ (cần cột "Họ và tên").');
        showToast('File không có dòng hợp lệ', 'warning');
      } else {
        importMembers(items);
        setImportNotice(`Đã import thành công ${items.length} đoàn viên từ ${file.name}.`);
        showToast(`Đã import ${items.length} đoàn viên từ ${file.name}`);
      }
    } catch {
      setImportNotice('Không đọc được tệp Excel/CSV. Vui lòng dùng đúng file mẫu.');
      showToast('Lỗi đọc tệp Excel/CSV', 'warning');
    } finally {
      e.target.value = '';
      setTimeout(() => setImportNotice(null), 5000);
    }
  };

  const handleExportMembers = () => {
    exportRowsToExcel(
      'DoanVien',
      'danh-sach-doan-vien-tan-thoi-hiep.xlsx',
      filteredMembers.map((m) => ({
        'Họ và tên': m.full_name,
        'Mã đơn vị': m.unit_code,
        'Số thẻ Đoàn': m.card_no,
        'Ngày sinh': m.dob,
        'Giới tính': m.gender,
        'SĐT': m.phone,
        'Đảng viên': m.is_party_member ? 'Có' : 'Không',
        'Sổ Đoàn giấy': m.paper_book_synced ? 'Đã ký đồng bộ' : 'Chưa ký',
        'Đoàn phí': m.dues_paid ? 'Đã nộp' : 'Chưa nộp',
        'Trạng thái': m.status,
      }))
    );
    showToast(`Đã xuất Excel ${filteredMembers.length} đoàn viên`);
  };

  const handleExportDues = (onlySelected = false) => {
    if (!canExportData) return;
    const rows = onlySelected
      ? filteredDuesLedger.filter((u) => selectedDuesCodes.includes(u.code))
      : filteredDuesLedger;
    exportRowsToExcel(
      'SoDoanPhi',
      'so-doan-phi-6-thang-tan-thoi-hiep.xlsx',
      rows.map((u) => ({
        'Mã đơn vị': u.code,
        'Tên Chi đoàn': u.name,
        'Khối': u.block,
        'Quân số': u.members,
        'Đoàn phí 6 tháng (VNĐ)': u.dues,
        'Trạng thái nộp': paidUnitDues[u.code] ? 'Đã nộp' : 'Chưa nộp',
      }))
    );
    showToast(`Đã xuất Excel ${rows.length} đơn vị trong Sổ Đoàn phí`);
  };

  const handleCopyDuesZalo = async () => {
    if (!canExportData) return;
    const unpaid = duesLedger.filter((u) => !paidUnitDues[u.code]);
    const text =
      unpaid.length === 0
        ? '[ĐOÀN PHƯỜNG TÂN THỚI HIỆP] Tất cả 48/48 Chi đoàn đã hoàn tất đối soát đoàn phí 6 tháng!'
        : `[NHẮC ĐỐI SOÁT ĐOÀN PHÍ 6 THÁNG - ĐOÀN PHƯỜNG TÂN THỚI HIỆP]\nHiện còn ${unpaid.length}/${duesLedger.length} đơn vị chưa xác nhận nộp:\n` +
          unpaid.map((u, i) => `${i + 1}. ${u.name} (${u.code})`).join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedDuesZalo(true);
      showToast(`Đã chép danh sách ${unpaid.length} đơn vị gửi nhóm Zalo!`);
      setTimeout(() => setCopiedDuesZalo(false), 2500);
    } catch {
      showToast('Không thể sao chép tự động', 'warning');
    }
  };

  const canEditMembers = isExecutive || isBranch;

  return (
    <div className="space-y-4">
      {/* Sub-tabs & Action Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'members' as const, label: `Hồ sơ Đoàn viên (${filteredMembers.length})` },
            { id: 'dues' as const, label: `Sổ Đoàn phí (${duesTotals.paidCount}/${duesTotals.totalCount})` },
            { id: 'loans' as const, label: `Vốn vay NHCSXH (${loans.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`min-h-[38px] rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                subTab === t.id
                  ? 'bg-[#0056A3] text-white shadow-xs'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          {subTab === 'members' && canEditMembers && (
            <>
              <button
                type="button"
                onClick={openAddModal}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#0056A3] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0070D2]"
              >
                <UserPlus className="h-4 w-4" />
                <span>Thêm Đoàn viên</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#0056A3]/30 bg-sky-50 px-3 py-2 text-xs font-semibold text-[#0056A3] hover:bg-sky-100"
              >
                <Upload className="h-4 w-4" />
                <span>Import Excel/CSV</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadMembersTemplate(isBranch ? userCode : 'TTH.CD.KP01')
                }
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
              >
                <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
                <span>File mẫu</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleFileImport}
                className="hidden"
              />
            </>
          )}
          {subTab === 'members' && canExportData && (
            <button
              type="button"
              onClick={handleExportMembers}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
            >
              <Download className="h-4 w-4" />
              <span>Xuất Excel ĐV</span>
            </button>
          )}
          {subTab === 'dues' && canExportData && (
            <>
              {isExecutive && (
                <button
                  type="button"
                  onClick={handleCopyDuesZalo}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-semibold text-[#0056A3] hover:bg-sky-100"
                >
                  {copiedDuesZalo ? (
                    <Check className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                  <span>{copiedDuesZalo ? 'Đã chép Zalo' : 'Copy nhắc nợ Zalo'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => handleExportDues(false)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
              >
                <Download className="h-4 w-4" />
                <span>Xuất Excel Đoàn phí</span>
              </button>
            </>
          )}
        </div>
      </div>

      {importNotice && (
        <div className="rounded-xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-xs font-semibold text-[#0056A3]">
          {importNotice}
        </div>
      )}

      {/* MEMBERS SUB-TAB */}
      {subTab === 'members' && (
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm tên đoàn viên, số thẻ Đoàn..."
                className="min-h-[42px] w-full rounded-xl border border-gray-200 bg-gray-50 pl-9 pr-3 text-xs focus:border-[#0056A3] focus:bg-white focus:outline-none"
              />
            </div>
            {!isBranch && (
              <select
                value={unitFilter}
                onChange={(e) => setUnitFilter(e.target.value)}
                className="min-h-[42px] rounded-xl border border-gray-200 bg-gray-50 px-3 text-xs text-gray-700 focus:border-[#0056A3] focus:bg-white focus:outline-none"
              >
                <option value="Tất cả">Tất cả Chi đoàn</option>
                {unitOptions.map((u) => (
                  <option key={u.code} value={u.code}>
                    {u.code} — {u.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          <p className="text-[11px] text-gray-500">
            * Quy chuẩn nghiệp vụ Điều lệ Đoàn: Cập nhật song song trạng thái trên hệ thống số &amp; ký duyệt{' '}
            <strong>Sổ Đoàn viên giấy</strong>.
          </p>

          {/* Mobile Cards */}
          <div className="space-y-2.5 md:hidden">
            {filteredMembers.map((m) => (
              <div
                key={m.id}
                className="rounded-xl border border-gray-200 bg-gray-50/70 p-3.5 text-xs space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-bold text-gray-900">{m.full_name}</p>
                    <p className="text-[11px] text-[#0056A3] font-medium">
                      {m.unit_code} • {m.card_no}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {canEditMembers && (
                      <button
                        type="button"
                        onClick={() => openEditModal(m)}
                        className="rounded-lg border border-gray-200 bg-white p-1.5 text-gray-600 hover:text-[#0056A3]"
                        aria-label={`Sửa ${m.full_name}`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <select
                      value={m.status}
                      onChange={(e) =>
                        updateMemberStatus(m.id, e.target.value as UnionMember['status'])
                      }
                      disabled={!canEditMembers}
                      className="rounded-lg border border-gray-200 bg-white px-2 py-1 text-[11px] font-semibold"
                    >
                      <option value="Đang sinh hoạt">Đang sinh hoạt</option>
                      <option value="Chuyển đi">Chuyển đi</option>
                      <option value="Trưởng thành Đoàn">Trưởng thành Đoàn</option>
                    </select>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => toggleMemberDues(m.id)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                      m.dues_paid
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {m.dues_paid ? '✓ Đã nộp đoàn phí' : '○ Chưa nộp đoàn phí'}
                  </button>
                  <button
                    type="button"
                    onClick={() => togglePaperBookSync(m.id)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                      m.paper_book_synced
                        ? 'bg-sky-100 text-[#0056A3]'
                        : 'bg-gray-200 text-gray-600'
                    }`}
                  >
                    {m.paper_book_synced ? '✓ Đã ký Sổ giấy' : '○ Chưa ký Sổ giấy'}
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Bulk Action Bar for Members */}
          {canEditMembers && selectedMemberIds.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#0056A3]/30 bg-sky-50 px-3.5 py-2.5 text-xs">
              <span className="font-bold text-[#0056A3]">
                Đã chọn {selectedMemberIds.length} đoàn viên
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setBulkMembersDuesPaid(selectedMemberIds, true);
                    showToast(`Đã xác nhận nộp đoàn phí cho ${selectedMemberIds.length} đoàn viên`);
                    setSelectedMemberIds([]);
                  }}
                  className="rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-700"
                >
                  ✓ Đã nộp ĐP
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setBulkMembersPaperSynced(selectedMemberIds, true);
                    showToast(`Đã ký Sổ Đoàn giấy cho ${selectedMemberIds.length} đoàn viên`);
                    setSelectedMemberIds([]);
                  }}
                  className="rounded-lg bg-[#0056A3] px-3 py-1.5 font-semibold text-white hover:bg-[#0070D2]"
                >
                  ✓ Đã ký Sổ giấy
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedMemberIds([])}
                  className="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 font-medium text-gray-600 hover:bg-gray-50"
                >
                  Bỏ chọn
                </button>
              </div>
            </div>
          )}

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto rounded-xl border border-gray-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 text-gray-500 border-b border-gray-200">
                <tr>
                  {canEditMembers && (
                    <th className="py-3 pl-4 pr-2 w-9">
                      <input
                        type="checkbox"
                        aria-label="Chọn tất cả đoàn viên"
                        checked={
                          filteredMembers.length > 0 &&
                          filteredMembers.every((m) => selectedMemberIds.includes(m.id))
                        }
                        onChange={(e) =>
                          setSelectedMemberIds(
                            e.target.checked ? filteredMembers.map((m) => m.id) : []
                          )
                        }
                        className="h-4 w-4 rounded border-gray-300 text-[#0056A3]"
                      />
                    </th>
                  )}
                  <th className="py-3 px-4 font-semibold">Họ tên &amp; Số thẻ</th>
                  <th className="py-3 px-4 font-semibold">Chi đoàn</th>
                  <th className="py-3 px-4 font-semibold">Phân loại</th>
                  <th className="py-3 px-4 font-semibold">Đoàn phí</th>
                  <th className="py-3 px-4 font-semibold">Sổ Đoàn giấy</th>
                  <th className="py-3 px-4 font-semibold">Trạng thái</th>
                  {canEditMembers && <th className="py-3 px-4 font-semibold text-right">Thao tác</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {filteredMembers.map((m) => (
                  <tr key={m.id} className="hover:bg-sky-50/40">
                    {canEditMembers && (
                      <td className="py-3 pl-4 pr-2">
                        <input
                          type="checkbox"
                          aria-label={`Chọn ${m.full_name}`}
                          checked={selectedMemberIds.includes(m.id)}
                          onChange={(e) =>
                            setSelectedMemberIds((prev) =>
                              e.target.checked
                                ? [...prev, m.id]
                                : prev.filter((id) => id !== m.id)
                            )
                          }
                          className="h-4 w-4 rounded border-gray-300 text-[#0056A3]"
                        />
                      </td>
                    )}
                    <td className="py-3 px-4">
                      <p className="font-bold text-gray-900">{m.full_name}</p>
                      <p className="text-[11px] text-gray-500">
                        {m.card_no} • {m.dob}
                      </p>
                    </td>
                    <td className="py-3 px-4 font-semibold text-[#0056A3] whitespace-nowrap">
                      {m.unit_code}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap gap-1">
                        {m.is_party_member && (
                          <span className="rounded bg-rose-50 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
                            Đảng viên
                          </span>
                        )}
                        {m.is_outstanding && (
                          <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-700">
                            ĐV Ưu tú
                          </span>
                        )}
                        {!m.is_party_member && !m.is_outstanding && (
                          <span className="text-gray-400">Đoàn viên</span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => toggleMemberDues(m.id)}
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                          m.dues_paid
                            ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            : 'bg-amber-50 text-amber-800 hover:bg-amber-100'
                        }`}
                      >
                        {m.dues_paid ? (
                          <CheckCircle2 className="h-3 w-3" />
                        ) : (
                          <Clock className="h-3 w-3" />
                        )}
                        <span>{m.dues_paid ? 'Đã nộp' : 'Chưa nộp'}</span>
                      </button>
                    </td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => togglePaperBookSync(m.id)}
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                          m.paper_book_synced
                            ? 'bg-sky-50 text-[#0056A3] hover:bg-sky-100'
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        <BookOpen className="h-3 w-3" />
                        <span>{m.paper_book_synced ? 'Đã ký sổ' : 'Chưa ký'}</span>
                      </button>
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={m.status}
                        onChange={(e) =>
                          updateMemberStatus(
                            m.id,
                            e.target.value as UnionMember['status']
                          )
                        }
                        disabled={!canEditMembers}
                        className="rounded-lg border border-gray-200 bg-gray-50 px-2 py-1 text-[11px] font-semibold text-gray-700"
                      >
                        <option value="Đang sinh hoạt">Đang sinh hoạt</option>
                        <option value="Chuyển đi">Chuyển đi</option>
                        <option value="Trưởng thành Đoàn">Trưởng thành Đoàn</option>
                      </select>
                    </td>
                    {canEditMembers && (
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => openEditModal(m)}
                          className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1 text-[11px] font-semibold text-gray-700 hover:bg-sky-50 hover:text-[#0056A3]"
                        >
                          <Pencil className="h-3 w-3" />
                          <span>Sửa</span>
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* DUES LEDGER SUB-TAB */}
      {subTab === 'dues' && (
        <div className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl border border-sky-100 bg-sky-50 p-3.5">
              <p className="text-[11px] text-gray-500 flex items-center gap-1">
                <Wallet className="h-3.5 w-3.5 text-[#0056A3]" />
                <span>Tổng định mức 6 tháng</span>
              </p>
              <p className="mt-1 text-lg font-extrabold text-gray-900">
                {duesTotals.expected.toLocaleString('vi-VN')} đ
              </p>
            </div>
            <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-3.5">
              <p className="text-[11px] text-gray-500">Đã đối soát thu</p>
              <p className="mt-1 text-lg font-extrabold text-emerald-700">
                {duesTotals.collected.toLocaleString('vi-VN')} đ
              </p>
            </div>
            <div className="rounded-xl border border-amber-100 bg-amber-50 p-3.5">
              <div className="flex items-center justify-between text-[11px] text-gray-600">
                <span>Tiến độ đối soát đơn vị</span>
                <span className="font-bold text-amber-800">
                  {Math.round((duesTotals.paidCount / Math.max(1, duesTotals.totalCount)) * 100)}%
                </span>
              </div>
              <p className="mt-1 text-lg font-extrabold text-amber-900">
                {duesTotals.paidCount}/{duesTotals.totalCount} đơn vị
              </p>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-amber-200">
                <div
                  className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                  style={{
                    width: `${Math.round(
                      (duesTotals.paidCount / Math.max(1, duesTotals.totalCount)) * 100
                    )}%`,
                  }}
                />
              </div>
            </div>
          </div>

          {/* 4-Block Dues Progress Strip */}
          {!isBranch && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
              {duesBlockStats.map((st) => {
                const isSelected = duesBlockFilter === st.block;
                return (
                  <button
                    key={st.block}
                    type="button"
                    onClick={() =>
                      setDuesBlockFilter((prev) =>
                        prev === st.block ? 'Tất cả' : st.block
                      )
                    }
                    className={`rounded-xl border p-3 text-left transition-all ${
                      isSelected
                        ? 'border-[#0056A3] bg-sky-50/90 ring-1 ring-[#0056A3]/40'
                        : 'border-gray-200 bg-gray-50/70 hover:bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-gray-800 truncate">{st.block}</span>
                      <span className="font-extrabold text-[#0056A3]">{st.pct}%</span>
                    </div>
                    <p className="mt-1 text-xs font-semibold text-gray-600">
                      {st.paid}/{st.total} đơn vị đã nộp
                    </p>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-gray-200">
                      <div
                        className="h-full rounded-full bg-[#0056A3] transition-all duration-300"
                        style={{ width: `${st.pct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Search & Status Filter */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: `Tất cả (${duesLedger.length})` },
                  {
                    id: 'unpaid',
                    label: `Chưa đối soát (${duesLedger.length - duesTotals.paidCount})`,
                  },
                  { id: 'paid', label: `Đã nộp (${duesTotals.paidCount})` },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setDuesStatusFilter(f.id)}
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                    duesStatusFilter === f.id
                      ? 'bg-[#0056A3] text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={duesSearch}
                onChange={(e) => setDuesSearch(e.target.value)}
                placeholder="Tìm mã hoặc tên Chi đoàn..."
                className="min-h-[38px] w-full sm:w-64 rounded-xl border border-gray-200 bg-gray-50 pl-9 pr-3 text-xs focus:border-[#0056A3] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {/* Bulk Action Bar for Dues */}
          {isExecutive && selectedDuesCodes.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#0056A3]/30 bg-sky-50 px-3.5 py-2.5 text-xs">
              <span className="font-bold text-[#0056A3]">
                Đã chọn {selectedDuesCodes.length} Chi đoàn
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setBulkUnitDuesPaid(selectedDuesCodes, true);
                    showToast(`Đã xác nhận nộp đoàn phí cho ${selectedDuesCodes.length} đơn vị`);
                    setSelectedDuesCodes([]);
                  }}
                  className="rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-700"
                >
                  ✓ Xác nhận đã nộp
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setBulkUnitDuesPaid(selectedDuesCodes, false);
                    showToast(
                      `Đã chuyển ${selectedDuesCodes.length} đơn vị sang "Chưa đối soát"`,
                      'warning'
                    );
                    setSelectedDuesCodes([]);
                  }}
                  className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 font-semibold text-amber-800 hover:bg-amber-100"
                >
                  Chuyển chưa nộp
                </button>
                {canExportData && (
                  <button
                    type="button"
                    onClick={() => handleExportDues(true)}
                    className="rounded-lg border border-emerald-200 bg-white px-3 py-1.5 font-semibold text-emerald-700 hover:bg-emerald-50"
                  >
                    Xuất Excel chọn
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedDuesCodes([])}
                  className="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 font-medium text-gray-600 hover:bg-gray-50"
                >
                  Bỏ chọn
                </button>
              </div>
            </div>
          )}

          {filteredDuesLedger.length === 0 ? (
            <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 p-6 text-center text-xs text-gray-500">
              <p>Không có đơn vị nào khớp với bộ lọc hiện tại.</p>
              <button
                type="button"
                onClick={() => {
                  setDuesSearch('');
                  setDuesStatusFilter('all');
                  setDuesBlockFilter('Tất cả');
                }}
                className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-[#0056A3] px-3 py-1.5 font-semibold text-white hover:bg-[#0070D2]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Đặt lại bộ lọc</span>
              </button>
            </div>
          ) : (
          <div className="overflow-x-auto rounded-xl border border-gray-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 text-gray-500 border-b border-gray-200">
                <tr>
                  {isExecutive && (
                    <th className="py-2.5 pl-4 pr-2 w-9">
                      <input
                        type="checkbox"
                        aria-label="Chọn tất cả Chi đoàn đang hiển thị"
                        checked={
                          filteredDuesLedger.length > 0 &&
                          filteredDuesLedger.every((u) => selectedDuesCodes.includes(u.code))
                        }
                        onChange={(e) =>
                          setSelectedDuesCodes(
                            e.target.checked ? filteredDuesLedger.map((u) => u.code) : []
                          )
                        }
                        className="h-4 w-4 rounded border-gray-300 text-[#0056A3]"
                      />
                    </th>
                  )}
                  <th className="py-2.5 px-4 font-semibold">Mã đơn vị</th>
                  <th className="py-2.5 px-4 font-semibold">Tên Chi đoàn</th>
                  <th className="py-2.5 px-4 font-semibold">Khối</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Quân số</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Đoàn phí 6T</th>
                  <th className="py-2.5 px-4 font-semibold">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {filteredDuesLedger.map((u) => {
                  const paid = Boolean(paidUnitDues[u.code]);
                  return (
                    <tr key={u.code} className="hover:bg-sky-50/40 transition-colors">
                      {isExecutive && (
                        <td className="py-2.5 pl-4 pr-2">
                          <input
                            type="checkbox"
                            aria-label={`Chọn ${u.name}`}
                            checked={selectedDuesCodes.includes(u.code)}
                            onChange={(e) =>
                              setSelectedDuesCodes((prev) =>
                                e.target.checked
                                  ? [...prev, u.code]
                                  : prev.filter((c) => c !== u.code)
                              )
                            }
                            className="h-4 w-4 rounded border-gray-300 text-[#0056A3]"
                          />
                        </td>
                      )}
                      <td className="py-2.5 px-4 font-semibold text-[#0056A3] whitespace-nowrap">
                        {u.code}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-gray-800">{u.name}</td>
                      <td className="py-2.5 px-4 text-gray-500 whitespace-nowrap">
                        {u.block}
                      </td>
                      <td className="py-2.5 px-4 text-right font-semibold">{u.members}</td>
                      <td className="py-2.5 px-4 text-right font-bold text-gray-900 whitespace-nowrap">
                        {u.dues > 0 ? `${u.dues.toLocaleString('vi-VN')} đ` : '—'}
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <button
                          type="button"
                          disabled={!isExecutive}
                          onClick={() => {
                            toggleUnitDuesPaid(u.code);
                            showToast(
                              paid
                                ? `Đã chuyển ${u.code} sang "Chưa đối soát"`
                                : `Đã xác nhận thu đoàn phí ${u.code}`,
                              paid ? 'warning' : 'success'
                            );
                          }}
                          className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                            paid
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-amber-100 text-amber-800'
                          } ${isExecutive ? 'cursor-pointer hover:opacity-80' : 'cursor-default'}`}
                        >
                          {paid ? 'Đã nộp' : 'Chưa đối soát'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          )}
        </div>
      )}

      {/* LOANS SUB-TAB */}
      {subTab === 'loans' && (
        <div className="space-y-3">
          <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-4 text-xs">
            <p className="font-bold text-[#0056A3] flex items-center gap-1.5">
              <Banknote className="h-4 w-4" />
              <span>Hỗ trợ Vốn vay Giải quyết việc làm (NHCSXH — Chỉ tiêu #6)</span>
            </p>
            <p className="mt-1 text-gray-700">
              Giải ngân năm 2026: <strong>1,8 tỷ đồng</strong> (180% kế hoạch) • Tổng dư nợ quản lý:{' '}
              <strong>1,95 tỷ đồng</strong>.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {loans.map((loan) => (
              <div
                key={loan.id}
                className="rounded-xl border border-gray-200 bg-white p-4 text-xs space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#0056A3]">{loan.unit_code}</span>
                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                    {loan.status}
                  </span>
                </div>
                <p className="text-sm font-bold text-gray-900">{loan.borrower_name}</p>
                <p className="text-base font-extrabold text-[#0056A3]">
                  {(loan.amount_vnd / 1_000_000).toLocaleString('vi-VN')} triệu đ
                </p>
                <p className="text-gray-600">{loan.purpose}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add / Edit Member Modal */}
      {showMemberModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          onClick={() => setShowMemberModal(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-gray-100 pb-3 mb-4">
              <h4 className="text-base font-bold text-gray-900">
                {editingMemberId ? 'Cập nhật Hồ sơ Đoàn viên' : 'Thêm Hồ sơ Đoàn viên'}
              </h4>
              <button
                type="button"
                onClick={() => setShowMemberModal(false)}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSaveMember} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">
                  Họ và tên *
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="VD: Nguyễn Văn An"
                  className="w-full rounded-xl border border-gray-300 px-3 py-2.5 focus:border-[#0056A3] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Ngày sinh</label>
                  <input
                    type="date"
                    value={newDob}
                    onChange={(e) => setNewDob(e.target.value)}
                    className="w-full rounded-xl border border-gray-300 px-3 py-2.5 focus:border-[#0056A3] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Giới tính</label>
                  <select
                    value={newGender}
                    onChange={(e) => setNewGender(e.target.value as 'Nam' | 'Nữ')}
                    className="w-full rounded-xl border border-gray-300 px-3 py-2.5 focus:border-[#0056A3] focus:outline-none"
                  >
                    <option value="Nam">Nam</option>
                    <option value="Nữ">Nữ</option>
                  </select>
                </div>
              </div>
              {!isBranch && (
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Chi đoàn</label>
                  <select
                    value={newUnit}
                    onChange={(e) => setNewUnit(e.target.value)}
                    className="w-full rounded-xl border border-gray-300 px-3 py-2.5 focus:border-[#0056A3] focus:outline-none"
                  >
                    {unitOptions.map((u) => (
                      <option key={u.code} value={u.code}>
                        {u.code} — {u.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Số thẻ Đoàn</label>
                  <input
                    type="text"
                    value={newCard}
                    onChange={(e) => setNewCard(e.target.value)}
                    placeholder="Tự sinh nếu bỏ trống"
                    className="w-full rounded-xl border border-gray-300 px-3 py-2.5 focus:border-[#0056A3] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">SĐT liên hệ</label>
                  <input
                    type="tel"
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    placeholder="09..."
                    className="w-full rounded-xl border border-gray-300 px-3 py-2.5 focus:border-[#0056A3] focus:outline-none"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  checked={newParty}
                  onChange={(e) => setNewParty(e.target.checked)}
                  className="rounded border-gray-300 text-[#0056A3]"
                />
                <span className="font-medium text-gray-700">Là Đảng viên sinh hoạt Đoàn</span>
              </label>
              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowMemberModal(false)}
                  className="rounded-xl border border-gray-200 px-4 py-2 font-semibold text-gray-600 hover:bg-gray-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#0056A3] px-4 py-2 font-semibold text-white hover:bg-[#0070D2]"
                >
                  {editingMemberId ? 'Lưu cập nhật' : 'Lưu Đoàn viên'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
