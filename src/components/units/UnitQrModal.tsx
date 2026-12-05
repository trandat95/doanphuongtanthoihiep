'use client';

import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { X, Download, Printer, ExternalLink, QrCode, Copy, Check, FileText } from 'lucide-react';
import AvatarBadge from '@/components/common/AvatarBadge';
import { getUnitAvatar } from '@/lib/avatars';
import { useToastStore } from '@/store/toastStore';

interface UnitQrModalProps {
  isOpen: boolean;
  onClose: () => void;
  unitCode: string;
  unitName: string;
  secretaryName: string;
  secretaryPhone: string;
  secretaryAvatar?: string;
}

export default function UnitQrModal({
  isOpen,
  onClose,
  unitCode,
  unitName,
  secretaryName,
  secretaryPhone,
  secretaryAvatar,
}: UnitQrModalProps) {
  const { showToast } = useToastStore();
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [targetUrl, setTargetUrl] = useState<string>('');
  const [viewMode, setViewMode] = useState<'compact' | 'poster'>('compact');
  const [copiedUrl, setCopiedUrl] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
    const url = `${origin}/unit-card?code=${encodeURIComponent(unitCode)}`;
    setTargetUrl(url);

    QRCode.toDataURL(url, {
      width: 480,
      margin: 2,
      color: {
        dark: '#0056A3',
        light: '#FFFFFF',
      },
    })
      .then((dataUrl) => setQrDataUrl(dataUrl))
      .catch(() => setQrDataUrl(''));
  }, [isOpen, unitCode]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleDownload = () => {
    if (!qrDataUrl) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = `QR-${unitCode}.png`;
    a.click();
    showToast(`Đã tải xuống mã QR-${unitCode}.png`);
  };

  const handleCopyUrl = async () => {
    if (!targetUrl) return;
    try {
      await navigator.clipboard.writeText(targetUrl);
      setCopiedUrl(true);
      showToast(`Đã sao chép đường dẫn Thẻ QR ${unitCode}`, 'info');
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      // Ignore clipboard error
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between bg-[#0056A3] px-5 py-4 text-white">
          <div className="flex items-center gap-2">
            <QrCode className="h-5 w-5 text-amber-300" />
            <h3 className="text-sm font-bold">Thẻ QR Chi đoàn (Digital Unit Card)</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-white/80 hover:bg-white/15"
            aria-label="Đóng thẻ QR"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="flex items-center justify-between border-b border-gray-100 bg-gray-50 px-5 py-2.5">
          <div className="inline-flex rounded-xl bg-gray-200/70 p-0.5 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => setViewMode('compact')}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 transition-colors ${
                viewMode === 'compact'
                  ? 'bg-white text-[#0056A3] shadow-2xs'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <QrCode className="h-3 w-3" />
              <span>Thẻ QR gọn</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('poster')}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 transition-colors ${
                viewMode === 'poster'
                  ? 'bg-white text-[#0056A3] shadow-2xs'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <FileText className="h-3 w-3" />
              <span>Mẫu In Poster A5</span>
            </button>
          </div>
          <span className="text-[10px] font-medium text-gray-500">Chuẩn dán Văn phòng KP</span>
        </div>

        {/* Printable Card / Poster Preview */}
        <div className="p-5 max-h-[80vh] overflow-y-auto">
          <div
            id="qr-printable-poster"
            className={`rounded-2xl border-2 text-center transition-all ${
              viewMode === 'poster'
                ? 'border-[#0056A3] bg-white p-6 shadow-md'
                : 'border-[#0056A3]/25 bg-gradient-to-b from-sky-50 via-white to-sky-50/70 p-5'
            }`}
          >
            {viewMode === 'poster' && (
              <div className="mb-3 -mx-6 -mt-6 rounded-t-xl bg-gradient-to-r from-[#004A8F] via-[#0056A3] to-[#0284C7] px-4 py-3 text-white">
                <div className="flex items-center justify-center gap-2.5">
                  <img
                    src="/images/logo-tth.webp"
                    alt="Phường Tân Thới Hiệp"
                    className="h-9 w-9 rounded-full bg-white p-0.5 object-contain"
                  />
                  <img
                    src="/images/logo-doan.webp"
                    alt="Đoàn TNCS HCM"
                    className="h-9 w-9 rounded-full bg-white p-0.5 object-contain"
                  />
                </div>
                <p className="mt-1.5 text-[11px] font-bold uppercase tracking-wider text-sky-100">
                  Đoàn TNCS Hồ Chí Minh Phường Tân Thới Hiệp
                </p>
                <p className="text-xs font-extrabold uppercase tracking-wide text-amber-300">
                  Điểm tiếp nhận Đoàn viên &amp; Thanh niên Khu phố
                </p>
              </div>
            )}

            {viewMode === 'compact' && (
              <>
                <div className="flex items-center justify-center gap-2.5">
                  <img
                    src="/images/logo-tth.webp"
                    alt="Phường Tân Thới Hiệp"
                    className="h-9 w-9 rounded-full bg-white p-0.5 object-contain border border-sky-100"
                  />
                  <img
                    src="/images/logo-doan.webp"
                    alt="Đoàn TNCS HCM"
                    className="h-9 w-9 rounded-full bg-white p-0.5 object-contain border border-sky-100"
                  />
                </div>
                <p className="mt-2 text-[11px] font-bold uppercase tracking-wider text-[#0056A3]">
                  Đoàn TNCS Hồ Chí Minh Phường Tân Thới Hiệp
                </p>
              </>
            )}

            <h4 className="mt-1 text-base sm:text-lg font-extrabold text-gray-900">{unitName}</h4>
            <p className="inline-block rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-bold text-[#0056A3] mt-1">
              {unitCode}
            </p>

            <div className="my-4 flex justify-center">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt={`Mã QR ${unitCode}`}
                  className={`rounded-xl border-2 border-[#0056A3]/20 bg-white p-2 shadow-sm ${
                    viewMode === 'poster' ? 'h-56 w-56' : 'h-48 w-48'
                  }`}
                />
              ) : (
                <div className="h-48 w-48 rounded-xl bg-gray-100 animate-pulse" />
              )}
            </div>

            <div
              className={`rounded-xl p-3 text-xs ${
                viewMode === 'poster'
                  ? 'bg-sky-50 border border-sky-200 space-y-1'
                  : 'bg-white border border-sky-100'
              }`}
            >
              <div className="flex items-center justify-center gap-2.5">
                <AvatarBadge
                  name={secretaryName}
                  src={getUnitAvatar(unitCode, secretaryAvatar)}
                  size="md"
                />
                <div className="text-left">
                  <p className="font-bold text-gray-900 text-sm">Bí thư: {secretaryName}</p>
                  {secretaryPhone && (
                    <p className="mt-0.5 font-extrabold text-[#0056A3] text-sm">
                      Hotline / Zalo: {secretaryPhone}
                    </p>
                  )}
                </div>
              </div>
              <p className="mt-1 text-[11px] text-gray-600 leading-relaxed">
                {viewMode === 'poster'
                  ? 'Thanh niên mới chuyển đến vui lòng quét mã QR bằng Camera hoặc Zalo để liên hệ Bí thư và làm thủ tục chuyển sinh hoạt Đoàn.'
                  : 'Quét QR để xem thông tin sinh hoạt & liên hệ chuyển sinh hoạt Đoàn'}
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-[#0056A3] px-3 py-2 font-semibold text-white hover:bg-[#0070D2]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Tải PNG</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 font-semibold text-amber-900 hover:bg-amber-100"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>{viewMode === 'poster' ? 'In Poster A5' : 'In thẻ'}</span>
            </button>
            <button
              type="button"
              onClick={handleCopyUrl}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 font-semibold text-gray-700 hover:bg-gray-100"
            >
              {copiedUrl ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              <span>{copiedUrl ? 'Đã chép' : 'Copy link'}</span>
            </button>
            <a
              href={`/unit-card?code=${encodeURIComponent(unitCode)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 font-semibold text-[#0056A3] hover:bg-sky-100"
            >
              <span>Mở thẻ</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>

          {targetUrl && (
            <p className="mt-2.5 truncate text-center text-[10px] text-gray-400">
              {targetUrl}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
