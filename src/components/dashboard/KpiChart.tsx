'use client';

import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Cell,
} from 'recharts';
import type { KpiTarget } from '@/types/database';
import { parseKpiPercent } from '@/lib/database';

interface KpiChartProps {
  targets: KpiTarget[];
}

export default function KpiChart({ targets }: KpiChartProps) {
  const chartData = targets.map((kpi) => ({
    name: `CT ${kpi.id}`,
    fullTitle: kpi.target_name,
    planned: 100,
    actual: parseKpiPercent(kpi),
    rateLabel: kpi.rate,
    plannedText: kpi.planned,
    actualText: kpi.actual,
  }));

  return (
    <div className="w-full overflow-x-auto pb-2">
      <div className="h-64 sm:h-72 min-w-[560px] sm:min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            margin={{ top: 12, right: 12, left: -16, bottom: 4 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
            <XAxis
              dataKey="name"
              tick={{ fontSize: 11, fill: '#6b7280' }}
              axisLine={{ stroke: '#e5e7eb' }}
              tickLine={false}
            />
            <YAxis
              tick={{ fontSize: 11, fill: '#6b7280' }}
              axisLine={false}
              tickLine={false}
              unit="%"
            />
            <ReferenceLine y={100} stroke="#10b981" strokeDasharray="4 4" />
            <Tooltip
              cursor={{ fill: 'rgba(0, 86, 163, 0.06)' }}
              content={({ active, payload }) => {
                if (!active || !payload || !payload.length) return null;
                const item = payload[0].payload as (typeof chartData)[number];
                return (
                  <div className="max-w-xs rounded-xl border border-gray-200 bg-white p-3 shadow-lg text-xs">
                    <p className="font-bold text-gray-900">
                      Chỉ tiêu {item.name.replace('CT ', '')}: {item.fullTitle}
                    </p>
                    <p className="mt-1.5 text-gray-600">
                      <span className="font-medium">Kế hoạch:</span> {item.plannedText}
                    </p>
                    <p className="mt-0.5 text-gray-600">
                      <span className="font-medium">Thực hiện:</span> {item.actualText}
                    </p>
                    <p className="mt-1.5 inline-block rounded-full bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700">
                      Tỷ lệ: {item.rateLabel}
                    </p>
                  </div>
                );
              }}
            />
            <Bar dataKey="actual" radius={[6, 6, 0, 0]} maxBarSize={28}>
              {chartData.map((entry, idx) => (
                <Cell
                  key={`cell-${idx}`}
                  fill={entry.actual > 100 ? '#0070D2' : '#0056A3'}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
