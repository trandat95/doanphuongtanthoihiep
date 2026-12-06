'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CalendarClock,
  CheckCircle2,
  Clock,
  MapPin,
  QrCode,
  Camera,
  Sparkles,
  ArrowRight,
  Users,
} from 'lucide-react';
import { db } from '@/lib/database';
import { stripLocationGpsTag } from '@/lib/geofence';
import { useM5Store } from '@/store/m5Store';

interface CountdownEventItem {
  id: string;
  title: string;
  targetMs: number;
  dateLabel: string;
  location: string;
  scopeLabel: string;
  attendeeHint: string;
  isHighlight?: boolean;
}

function parseDateMs(rawDate: string, fallbackHour = '08:00:00'): number {
  if (!rawDate) return 0;
  // Already ISO with time
  if (rawDate.includes('T')) {
    const ms = Date.parse(rawDate);
    return Number.isNaN(ms) ? 0 : ms;
  }
  // Date-only YYYY-MM-DD -> anchor at Vietnam timezone (+07:00)
  const ms = Date.parse(`${rawDate}T${fallbackHour}+07:00`);
  return Number.isNaN(ms) ? 0 : ms;
}

function splitCountdown(diffMs: number) {
  if (diffMs <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true };
  }
  const totalSec = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return { days, hours, minutes, seconds, expired: false };
}

function pad2(n: number) {
  return String(n).padStart(2, '0');
}

export default function EventCountdownBanner({ isGuest }: { isGuest?: boolean }) {
  const m5Events = useM5Store((s) => s.events);
  const [mounted, setMounted] = useState(false);
  const [nowMs, setNowMs] = useState<number>(1796520000000);

  useEffect(() => {
    setMounted(true);
    setNowMs(Date.now());
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const upcomingEvents = useMemo<CountdownEventItem[]>(() => {
    const map = new Map<string, CountdownEventItem>();

    // 1. From database.json events_schedule
    for (const ev of db.events_schedule) {
      if (isGuest && !ev.is_public) continue;
      const ms = parseDateMs(ev.start_at);
      if (!ms) continue;
      const dt = new Date(ms);
      const dateStr = dt.toLocaleString('vi-VN', {
        timeZone: 'Asia/Ho_Chi_Minh',
        hour: '2-digit',
        minute: '2-digit',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      });
      map.set(ev.id, {
        id: ev.id,
        title: ev.title,
        targetMs: ms,
        dateLabel: dateStr,
        location: ev.location,
        scopeLabel: ev.is_public ? 'Công khai' : 'Nội bộ Chi đoàn',
        attendeeHint: ev.expected_attendees
          ? `Dự kiến ${ev.expected_attendees} ĐVTN`
          : ev.assigned_units
          ? `${ev.assigned_units.length} đơn vị nộp tham luận`
          : 'Toàn thể 55 Chi đoàn - Liên đội',
        isHighlight: ev.id === 'evt_01',
      });
    }

    // 2. Merge live M5 events from Nhost (update existing titles/counts or append newly created ones)
    for (const m5 of m5Events) {
      if (isGuest && m5.scope !== 'Công khai') continue;
      const ms = parseDateMs(m5.event_date, '14:00:00');
      if (!ms) continue;
      // Avoid near-duplicate on same day & similar title
      const existingSameTitle = Array.from(map.values()).find(
        (x) =>
          x.id === m5.id ||
          (x.title.toLowerCase().includes('lễ hội mùa đông') &&
            m5.title.toLowerCase().includes('lễ hội mùa đông')) ||
          (x.title.toLowerCase().includes('tổng kết') &&
            m5.title.toLowerCase().includes('tổng kết'))
      );

      const regCount = m5.registrations?.length || 0;
      const attCount = m5.attendance_logs?.length || 0;
      if (existingSameTitle) {
        existingSameTitle.attendeeHint = `${regCount} lượt đăng ký • ${attCount} QR check-in`;
      } else {
        const dt = new Date(ms);
        map.set(m5.id, {
          id: m5.id,
          title: m5.title,
          targetMs: ms,
          dateLabel: m5.event_date.includes('T')
            ? dt.toLocaleString('vi-VN', {
                timeZone: 'Asia/Ho_Chi_Minh',
                hour: '2-digit',
                minute: '2-digit',
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
              })
            : dt.toLocaleDateString('vi-VN', {
                timeZone: 'Asia/Ho_Chi_Minh',
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
              }),
          location: stripLocationGpsTag(m5.location),
          scopeLabel: m5.scope === 'Công khai' ? 'Công khai' : 'Nội bộ Chi đoàn',
          attendeeHint: `${regCount} đăng ký • ${attCount} điểm danh`,
        });
      }
    }

    const all = Array.from(map.values()).sort((a, b) => a.targetMs - b.targetMs);
    const futureOrLive = all.filter((e) => e.targetMs + 4 * 3600 * 1000 > nowMs);
    return futureOrLive.length > 0 ? futureOrLive : all.slice(-3);
  }, [m5Events, isGuest, nowMs]);

  if (upcomingEvents.length === 0) return null;

  const primary = upcomingEvents[0];
  const secondary = upcomingEvents.slice(1, 3);
  const diff = primary.targetMs - nowMs;
  const cd = splitCountdown(diff);
  const isOngoing = diff <= 0 && diff > -4 * 3600 * 1000;

  return (
    <section
      id="events-countdown"
      aria-label="Đếm ngược hoạt động sắp diễn ra"
      className="rounded-2xl border border-[#0056A3]/20 bg-gradient-to-br from-[#004480] via-[#0056A3] to-[#0077CC] p-4 sm:p-6 text-white shadow-md"
    >
      <div className="flex flex-col lg:flex-row lg:items-stretch justify-between gap-5">
        {/* Primary Countdown Hero */}
        <div className="flex-1 flex flex-col justify-between gap-4 min-w-0">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-200 border border-amber-300/30">
                <CalendarClock className="h-3.5 w-3.5 animate-pulse" />
                {isOngoing ? 'Hoạt động đang diễn ra' : 'Đếm ngược hoạt động sắp tới'}
              </span>
            </div>

            <h2 className="mt-2.5 text-lg sm:text-2xl font-extrabold leading-snug text-white">
              {primary.title}
            </h2>

            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-sky-100/95">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Clock className="h-3.5 w-3.5 text-amber-300 shrink-0" />
                {primary.dateLabel}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-sky-200 shrink-0" />
                <span className="line-clamp-1">{primary.location}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-emerald-300 shrink-0" />
                {primary.attendeeHint}
              </span>
            </div>
          </div>

          {/* Digital Countdown Clock + Primary CTAs */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
            {isOngoing ? (
              <div className="inline-flex items-center gap-2 rounded-xl bg-emerald-500/25 border border-emerald-300/40 px-4 py-2.5 text-sm font-bold text-emerald-100">
                <CheckCircle2 className="h-5 w-5 text-emerald-300" />
                Đang diễn ra — Chi đoàn tiến hành điểm danh QR ngay!
              </div>
            ) : (
              <div className="grid grid-cols-4 gap-2 sm:gap-2.5 max-w-sm">
                {[
                  { label: 'Ngày', val: mounted ? pad2(cd.days) : '--' },
                  { label: 'Giờ', val: mounted ? pad2(cd.hours) : '--' },
                  { label: 'Phút', val: mounted ? pad2(cd.minutes) : '--' },
                  { label: 'Giây', val: mounted ? pad2(cd.seconds) : '--' },
                ].map((box) => (
                  <div
                    key={box.label}
                    className="rounded-xl bg-slate-950/35 px-2.5 py-2 text-center ring-1 ring-white/15 backdrop-blur-xs"
                  >
                    <p
                      suppressHydrationWarning
                      className="text-xl sm:text-2xl font-black tabular-nums tracking-tight text-white"
                    >
                      {box.val}
                    </p>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-sky-200/90">
                      {box.label}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/events"
                className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-xs sm:text-sm font-bold text-[#0056A3] shadow-sm transition-colors hover:bg-sky-50"
              >
                <QrCode className="h-4 w-4" />
                Đăng ký & Điểm danh QR
              </Link>
              {!isGuest && (
                <Link
                  href="/tasks?tab=tasks"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/30 bg-white/10 px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-white/20"
                >
                  <Camera className="h-4 w-4" />
                  Gửi minh chứng
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Next 2 Upcoming Events Queue */}
        {secondary.length > 0 && (
          <div className="w-full lg:w-[340px] shrink-0 flex flex-col gap-2.5 border-t lg:border-t-0 lg:border-l border-white/15 pt-4 lg:pt-0 lg:pl-5">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-sky-200">
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                Hoạt động tiếp theo
              </span>
              <Link
                href="/events"
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-white hover:underline"
              >
                Xem tất cả <ArrowRight className="h-3 w-3" />
              </Link>
            </div>

            {secondary.map((ev) => {
              const evDiff = splitCountdown(ev.targetMs - nowMs);
              return (
                <Link
                  key={ev.id}
                  href="/events"
                  className="group rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 p-3 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs sm:text-sm font-bold text-white line-clamp-2 group-hover:underline">
                      {ev.title}
                    </p>
                    <span
                      suppressHydrationWarning
                      className="shrink-0 rounded-lg bg-amber-400/20 px-2 py-1 text-[11px] font-extrabold text-amber-200 tabular-nums"
                    >
                      {evDiff.expired
                        ? 'Đã qua'
                        : evDiff.days > 0
                        ? `Còn ${evDiff.days}d ${evDiff.hours}h`
                        : `Còn ${evDiff.hours}h ${evDiff.minutes}m`}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[11px] text-sky-100/90 truncate">
                    {ev.dateLabel} • {ev.location}
                  </p>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
