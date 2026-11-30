import { useMemo, useState } from 'react';
import { BarChart3, Layers, MapPin, PieChart as PieChartIcon, RotateCcw } from 'lucide-react';

export interface DashboardFarmItem {
  id: string;
  name: string;
  status: string;
  area: number | null;
  areaUnit?: string | null;
  lat: number | null;
  lon: number | null;
  outOfEgypt?: boolean;
  governorate: string | null;
  markaz: string | null;
  village: string | null;
}

export type CoordFilterValue = 'all' | 'mapped' | 'no-coords' | 'out-of-egypt';

interface ChartSlice {
  key: string;
  label: string;
  value: number;
  count: number;
  area: number;
  color: string;
  filterable?: boolean;
}

interface PieDonutCardProps {
  title: string;
  subtitle: string;
  slices: ChartSlice[];
  totalValue: number;
  valueSuffix?: string;
  formatValue?: (val: number) => string;
  activeKey: string;
  onSelectKey?: (key: string) => void;
  headerRight?: React.ReactNode;
  emptyMessage?: string;
}

const CHART_PALETTE = [
  '#047857', // emerald-700
  '#0284c7', // sky-600
  '#d97706', // amber-600
  '#4f46e5', // indigo-600
  '#0f766e', // teal-700
  '#b45309', // amber-700
  '#0369a1', // sky-700
  '#6d28d9', // violet-700
  '#be123c', // rose-700
  '#475569', // slate-600
];

function polarToCartesian(cx: number, cy: number, radius: number, angleInDegrees: number) {
  const angleInRadians = ((angleInDegrees - 90) * Math.PI) / 180.0;
  return {
    x: cx + radius * Math.cos(angleInRadians),
    y: cy + radius * Math.sin(angleInRadians),
  };
}

function describeDonutArc(
  cx: number,
  cy: number,
  outerRadius: number,
  innerRadius: number,
  startAngle: number,
  endAngle: number,
): string {
  const safeEnd = Math.min(endAngle, startAngle + 359.999);
  const startOuter = polarToCartesian(cx, cy, outerRadius, safeEnd);
  const endOuter = polarToCartesian(cx, cy, outerRadius, startAngle);
  const startInner = polarToCartesian(cx, cy, innerRadius, safeEnd);
  const endInner = polarToCartesian(cx, cy, innerRadius, startAngle);
  const largeArcFlag = safeEnd - startAngle <= 180 ? '0' : '1';

  return [
    'M',
    startOuter.x.toFixed(3),
    startOuter.y.toFixed(3),
    'A',
    outerRadius,
    outerRadius,
    0,
    largeArcFlag,
    0,
    endOuter.x.toFixed(3),
    endOuter.y.toFixed(3),
    'L',
    endInner.x.toFixed(3),
    endInner.y.toFixed(3),
    'A',
    innerRadius,
    innerRadius,
    0,
    largeArcFlag,
    1,
    startInner.x.toFixed(3),
    startInner.y.toFixed(3),
    'Z',
  ].join(' ');
}

function PieDonutCard({
  title,
  subtitle,
  slices,
  totalValue,
  valueSuffix = '',
  formatValue = (v) => v.toLocaleString('en-US', { maximumFractionDigits: 1 }),
  activeKey,
  onSelectKey,
  headerRight,
  emptyMessage = 'لا توجد بيانات كافية لعرض الرسم البياني.',
}: PieDonutCardProps) {
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  const computedArcs = useMemo(() => {
    if (totalValue <= 0 || slices.length === 0) return [];
    let currentAngle = 0;
    return slices.map((slice) => {
      const ratio = slice.value / totalValue;
      const sweep = ratio * 360;
      const startAngle = currentAngle;
      const endAngle = currentAngle + sweep;
      currentAngle = endAngle;
      return {
        ...slice,
        ratio,
        percent: ratio * 100,
        startAngle,
        endAngle,
      };
    });
  }, [slices, totalValue]);

  const highlightedSlice = useMemo(() => {
    const keyToShow = hoveredKey || (activeKey !== 'ALL' ? activeKey : null);
    if (!keyToShow) return null;
    return computedArcs.find((s) => s.key === keyToShow) || null;
  }, [activeKey, computedArcs, hoveredKey]);

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col gap-5 text-right">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3.5">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <PieChartIcon className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
            <h3 className="text-base font-semibold text-slate-900">{title}</h3>
          </div>
          <p className="text-xs text-slate-500">{subtitle}</p>
        </div>
        {headerRight}
      </div>

      {computedArcs.length === 0 ? (
        <div className="py-12 text-center text-sm text-slate-500">{emptyMessage}</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
          {/* Interactive SVG Donut */}
          <div className="md:col-span-5 flex flex-col items-center justify-center">
            <div className="relative w-48 h-48">
              <svg
                viewBox="0 0 220 220"
                className="w-full h-full overflow-visible"
                role="img"
                aria-label={title}
              >
                {computedArcs.map((arc) => {
                  const isActive = activeKey === arc.key;
                  const isHovered = hoveredKey === arc.key;
                  const isDimmed =
                    (activeKey !== 'ALL' && !isActive && !isHovered) ||
                    (hoveredKey !== null && !isHovered && !isActive);
                  const outerR = isActive || isHovered ? 98 : 92;
                  const innerR = 56;
                  const pathD = describeDonutArc(
                    110,
                    110,
                    outerR,
                    innerR,
                    arc.startAngle,
                    arc.endAngle,
                  );

                  return (
                    <path
                      key={arc.key}
                      d={pathD}
                      fill={arc.color}
                      stroke="#ffffff"
                      strokeWidth={2}
                      opacity={isDimmed ? 0.35 : 1}
                      className={`transition-all duration-150 ${
                        arc.filterable !== false && onSelectKey ? 'cursor-pointer' : ''
                      }`}
                      onMouseEnter={() => setHoveredKey(arc.key)}
                      onMouseLeave={() => setHoveredKey(null)}
                      onClick={() => {
                        if (arc.filterable === false || !onSelectKey) return;
                        onSelectKey(activeKey === arc.key ? 'ALL' : arc.key);
                      }}
                    >
                      <title>
                        {`${arc.label}: ${formatValue(arc.value)}${valueSuffix ? ` ${valueSuffix}` : ''} (${arc.percent.toFixed(1)}%)`}
                      </title>
                    </path>
                  );
                })}
              </svg>

              {/* Center Metric Readout */}
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none px-6 text-center">
                {highlightedSlice ? (
                  <>
                    <span className="text-[11px] font-medium text-slate-500 line-clamp-1 max-w-[96px]">
                      {highlightedSlice.label}
                    </span>
                    <span className="text-xl font-bold text-slate-900 font-mono tabular-nums leading-tight mt-0.5">
                      {formatValue(highlightedSlice.value)}
                    </span>
                    <span className="text-[11px] font-mono tabular-nums text-emerald-700 font-semibold">
                      {highlightedSlice.percent.toFixed(1)}%
                    </span>
                  </>
                ) : (
                  <>
                    <span className="text-[11px] font-medium text-slate-500">الإجمالي</span>
                    <span className="text-xl font-bold text-slate-900 font-mono tabular-nums leading-tight mt-0.5">
                      {formatValue(totalValue)}
                    </span>
                    {valueSuffix && (
                      <span className="text-[11px] text-slate-500">{valueSuffix}</span>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Interactive Legend Table */}
          <div className="md:col-span-7 divide-y divide-slate-100 max-h-60 overflow-y-auto pl-1">
            {computedArcs.map((arc) => {
              const isSelected = activeKey === arc.key;
              const isClickable = arc.filterable !== false && Boolean(onSelectKey);

              return (
                <button
                  key={arc.key}
                  type="button"
                  disabled={!isClickable}
                  onMouseEnter={() => setHoveredKey(arc.key)}
                  onMouseLeave={() => setHoveredKey(null)}
                  onClick={() => {
                    if (!isClickable || !onSelectKey) return;
                    onSelectKey(isSelected ? 'ALL' : arc.key);
                  }}
                  className={`w-full py-2 px-2.5 flex items-center justify-between gap-3 text-xs text-right transition-colors rounded ${
                    isSelected
                      ? 'bg-emerald-50 text-emerald-950 font-semibold'
                      : isClickable
                        ? 'hover:bg-slate-50 text-slate-800 cursor-pointer'
                        : 'text-slate-700 cursor-default'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-xs shrink-0"
                      style={{ backgroundColor: arc.color }}
                      aria-hidden="true"
                    />
                    <span className="truncate">{arc.label}</span>
                  </div>

                  <div className="flex items-center gap-3 shrink-0 font-mono tabular-nums">
                    <span className="font-semibold text-slate-900">
                      {formatValue(arc.value)}
                    </span>
                    <span className="w-12 text-left text-slate-500">
                      {arc.percent.toFixed(1)}%
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

interface DashboardAnalyticsProps {
  allFarms: DashboardFarmItem[];
  filteredFarms: DashboardFarmItem[];
  selectedGov: string;
  selectedMarkaz: string;
  selectedStatus: string;
  coordFilter: CoordFilterValue;
  onSelectGov: (gov: string) => void;
  onSelectMarkaz: (markaz: string) => void;
  onSelectStatus: (status: string) => void;
  onSelectCoordFilter: (filter: CoordFilterValue) => void;
  onResetAllFilters: () => void;
  hasActiveFilters: boolean;
}

export default function DashboardAnalytics({
  allFarms,
  filteredFarms,
  selectedGov,
  selectedMarkaz,
  selectedStatus,
  coordFilter,
  onSelectGov,
  onSelectMarkaz,
  onSelectStatus,
  onSelectCoordFilter,
  onResetAllFilters,
  hasActiveFilters,
}: DashboardAnalyticsProps) {
  const [govMetric, setGovMetric] = useState<'count' | 'area'>('count');
  const [secondaryChartMode, setSecondaryChartMode] = useState<'markaz' | 'status' | 'coords'>('markaz');

  // KPI cards reflect currently filtered dataset (and show share vs total when filtered)
  const kpiStats = useMemo(() => {
    const totalCount = filteredFarms.length;
    const allCount = allFarms.length;
    const mappedCount = filteredFarms.filter(
      (f) => f.lat !== null && f.lon !== null && !f.outOfEgypt,
    ).length;
    const missingCoordsCount = filteredFarms.filter(
      (f) => (f.lat === null || f.lon === null) && !f.outOfEgypt,
    ).length;
    const outOfEgyptCount = filteredFarms.filter((f) => Boolean(f.outOfEgypt)).length;

    const farmsWithArea = filteredFarms.filter((f) => f.area !== null && f.area > 0);
    const totalArea = farmsWithArea.reduce((sum, f) => sum + (f.area ?? 0), 0);
    const avgArea = farmsWithArea.length > 0 ? totalArea / farmsWithArea.length : 0;

    const mappedPct = totalCount > 0 ? (mappedCount / totalCount) * 100 : 0;
    const sharePct = allCount > 0 ? (totalCount / allCount) * 100 : 0;

    const distinctGovs = new Set(
      filteredFarms
        .filter((f) => !f.outOfEgypt && f.governorate && f.governorate !== 'غير محدد' && f.governorate !== 'خارج مصر')
        .map((f) => f.governorate!),
    ).size;

    const distinctMarkazes = new Set(
      filteredFarms
        .filter((f) => !f.outOfEgypt && f.markaz && f.markaz !== 'غير محدد' && f.markaz !== 'خارج مصر')
        .map((f) => `${f.governorate || ''}__${f.markaz!}`),
    ).size;

    const distinctVillages = new Set(
      filteredFarms
        .filter((f) => !f.outOfEgypt && f.village && f.village !== 'غير محدد')
        .map((f) => `${f.markaz || ''}__${f.village!}`),
    ).size;

    return {
      totalCount,
      allCount,
      mappedCount,
      missingCoordsCount,
      outOfEgyptCount,
      totalArea,
      avgArea,
      farmsWithAreaCount: farmsWithArea.length,
      mappedPct,
      sharePct,
      distinctGovs,
      distinctMarkazes,
      distinctVillages,
    };
  }, [allFarms, filteredFarms]);

  // Chart 1: Distribution by Governorate (computed from allFarms excluding outOfEgypt, or matching status/coord if helpful - using filtered minus gov so clicking slices switches smoothly)
  const govChartData = useMemo(() => {
    const groups = new Map<string, { count: number; area: number }>();
    for (const f of allFarms) {
      if (f.outOfEgypt || f.governorate === 'خارج مصر') continue;
      if (selectedStatus !== 'ALL' && (f.status || 'غير محدد') !== selectedStatus) continue;
      const gov = f.governorate && f.governorate !== 'غير محدد' ? f.governorate : 'غير محدد';
      const entry = groups.get(gov) || { count: 0, area: 0 };
      entry.count += 1;
      entry.area += f.area ?? 0;
      groups.set(gov, entry);
    }

    const sorted = Array.from(groups.entries())
      .map(([name, stats]) => ({
        name,
        count: stats.count,
        area: stats.area,
        metricVal: govMetric === 'area' ? stats.area : stats.count,
      }))
      .filter((item) => item.metricVal > 0)
      .sort((a, b) => b.metricVal - a.metricVal);

    const topItems = sorted.slice(0, 8);
    const otherItems = sorted.slice(8);

    const slices: ChartSlice[] = topItems.map((item, idx) => ({
      key: item.name,
      label: item.name,
      value: item.metricVal,
      count: item.count,
      area: item.area,
      color: CHART_PALETTE[idx % CHART_PALETTE.length],
      filterable: item.name !== 'غير محدد',
    }));

    if (otherItems.length > 0) {
      const otherVal = otherItems.reduce((s, x) => s + x.metricVal, 0);
      const otherCount = otherItems.reduce((s, x) => s + x.count, 0);
      const otherArea = otherItems.reduce((s, x) => s + x.area, 0);
      slices.push({
        key: '__OTHER_GOVS__',
        label: `محافظات أخرى (${otherItems.length})`,
        value: otherVal,
        count: otherCount,
        area: otherArea,
        color: '#94a3b8',
        filterable: false,
      });
    }

    const total = slices.reduce((s, x) => s + x.value, 0);
    return { slices, total };
  }, [allFarms, govMetric, selectedStatus]);

  // Chart 2: Markaz (within selected Gov or overall) OR Farm Status OR GPS Coverage
  const secondaryChartData = useMemo(() => {
    if (secondaryChartMode === 'markaz') {
      const source = allFarms.filter((f) => {
        if (f.outOfEgypt || f.markaz === 'خارج مصر') return false;
        if (selectedGov !== 'ALL' && (f.governorate || 'غير محدد') !== selectedGov) return false;
        if (selectedStatus !== 'ALL' && (f.status || 'غير محدد') !== selectedStatus) return false;
        return true;
      });

      const groups = new Map<string, { count: number; area: number }>();
      for (const f of source) {
        const mkz = f.markaz && f.markaz !== 'غير محدد' ? f.markaz : 'غير محدد';
        const entry = groups.get(mkz) || { count: 0, area: 0 };
        entry.count += 1;
        entry.area += f.area ?? 0;
        groups.set(mkz, entry);
      }

      const sorted = Array.from(groups.entries())
        .map(([name, stats]) => ({ name, ...stats }))
        .sort((a, b) => b.count - a.count);

      const top = sorted.slice(0, 8);
      const rest = sorted.slice(8);

      const slices: ChartSlice[] = top.map((item, idx) => ({
        key: item.name,
        label: item.name,
        value: item.count,
        count: item.count,
        area: item.area,
        color: CHART_PALETTE[idx % CHART_PALETTE.length],
        filterable: item.name !== 'غير محدد',
      }));

      if (rest.length > 0) {
        slices.push({
          key: '__OTHER_MKZ__',
          label: `مراكز أخرى (${rest.length})`,
          value: rest.reduce((s, x) => s + x.count, 0),
          count: rest.reduce((s, x) => s + x.count, 0),
          area: rest.reduce((s, x) => s + x.area, 0),
          color: '#94a3b8',
          filterable: false,
        });
      }

      return {
        title: selectedGov !== 'ALL' ? `توزيع المراكز في ${selectedGov}` : 'أعلى المراكز حسب عدد المزارع',
        subtitle: 'اضغط على أي مركز لفلترة الخريطة والجداول مباشرة',
        slices,
        total: slices.reduce((s, x) => s + x.value, 0),
        activeKey: selectedMarkaz,
        onSelectKey: onSelectMarkaz,
        valueSuffix: 'مزرعة',
      };
    }

    if (secondaryChartMode === 'status') {
      const source = allFarms.filter((f) => {
        if (selectedGov !== 'ALL' && (f.governorate || 'غير محدد') !== selectedGov) return false;
        if (selectedMarkaz !== 'ALL' && (f.markaz || 'غير محدد') !== selectedMarkaz) return false;
        return true;
      });

      const groups = new Map<string, { count: number; area: number }>();
      for (const f of source) {
        const st = f.status && f.status.trim() ? f.status.trim() : 'غير محدد';
        const entry = groups.get(st) || { count: 0, area: 0 };
        entry.count += 1;
        entry.area += f.area ?? 0;
        groups.set(st, entry);
      }

      const slices: ChartSlice[] = Array.from(groups.entries())
        .sort((a, b) => b[1].count - a[1].count)
        .map(([name, stats], idx) => ({
          key: name,
          label: name,
          value: stats.count,
          count: stats.count,
          area: stats.area,
          color: CHART_PALETTE[idx % CHART_PALETTE.length],
          filterable: true,
        }));

      return {
        title: 'توزيع المزارع حسب الحالة',
        subtitle: 'اضغط على أي حالة لفلترة السجلات في الجداول والخريطة',
        slices,
        total: slices.reduce((s, x) => s + x.value, 0),
        activeKey: selectedStatus,
        onSelectKey: onSelectStatus,
        valueSuffix: 'مزرعة',
      };
    }

    // Coords coverage breakdown
    const source = allFarms.filter((f) => {
      if (selectedGov !== 'ALL' && (f.governorate || 'غير محدد') !== selectedGov) return false;
      if (selectedMarkaz !== 'ALL' && (f.markaz || 'غير محدد') !== selectedMarkaz) return false;
      if (selectedStatus !== 'ALL' && (f.status || 'غير محدد') !== selectedStatus) return false;
      return true;
    });

    const mapped = source.filter((f) => f.lat !== null && f.lon !== null && !f.outOfEgypt);
    const noCoords = source.filter((f) => (f.lat === null || f.lon === null) && !f.outOfEgypt);
    const outEgypt = source.filter((f) => Boolean(f.outOfEgypt));

    const slices: ChartSlice[] = [
      {
        key: 'mapped',
        label: 'إحداثيات صحيحة داخل مصر',
        value: mapped.length,
        count: mapped.length,
        area: mapped.reduce((s, f) => s + (f.area ?? 0), 0),
        color: '#047857',
        filterable: true,
      },
      {
        key: 'no-coords',
        label: 'بدون إحداثيات مسجلة',
        value: noCoords.length,
        count: noCoords.length,
        area: noCoords.reduce((s, f) => s + (f.area ?? 0), 0),
        color: '#d97706',
        filterable: true,
      },
      {
        key: 'out-of-egypt',
        label: 'إحداثيات خارج حدود مصر',
        value: outEgypt.length,
        count: outEgypt.length,
        area: outEgypt.reduce((s, f) => s + (f.area ?? 0), 0),
        color: '#be123c',
        filterable: true,
      },
    ].filter((s) => s.value > 0);

    return {
      title: 'جاهزية الإحداثيات الجغرافية (GPS)',
      subtitle: 'اضغط على أي شريحة لعرض المزارع المطابقة في الجدول',
      slices,
      total: slices.reduce((s, x) => s + x.value, 0),
      activeKey: coordFilter === 'all' ? 'ALL' : coordFilter,
      onSelectKey: (k: string) =>
        onSelectCoordFilter(k === 'ALL' ? 'all' : (k as CoordFilterValue)),
      valueSuffix: 'مزرعة',
    };
  }, [
    allFarms,
    coordFilter,
    onSelectCoordFilter,
    onSelectMarkaz,
    onSelectStatus,
    secondaryChartMode,
    selectedGov,
    selectedMarkaz,
    selectedStatus,
  ]);

  if (allFarms.length === 0) {
    return null;
  }

  return (
    <section aria-label="لوحة التحليلات والرسوم البيانية" className="space-y-5">
      {/* Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
          <h2 className="text-base font-semibold text-slate-900">
            لوحة المؤشرات والتوزيع الجغرافي
          </h2>
          {hasActiveFilters && (
            <span className="text-xs text-emerald-800 font-medium">
              · مفلتر ({kpiStats.totalCount} من {kpiStats.allCount})
            </span>
          )}
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onResetAllFilters}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>إعادة ضبط الفلاتر</span>
          </button>
        )}
      </div>

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>إجمالي المزارع المعروضة</span>
            <Layers className="w-4 h-4 text-slate-400" aria-hidden="true" />
          </div>
          <p className="text-3xl font-semibold tracking-tight text-slate-900 font-mono tabular-nums">
            {kpiStats.totalCount.toLocaleString('en-US')}
          </p>
          <p className="text-xs text-slate-500 font-mono tabular-nums">
            {hasActiveFilters
              ? `${kpiStats.sharePct.toFixed(1)}% من إجمالي ${kpiStats.allCount} مزرعة`
              : `إجمالي السجلات المسحوبة من ERPNext`}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>إجمالي المساحة</span>
            <BarChart3 className="w-4 h-4 text-emerald-700" aria-hidden="true" />
          </div>
          <p className="text-3xl font-semibold tracking-tight text-slate-900 font-mono tabular-nums">
            {kpiStats.totalArea.toLocaleString('en-US', { maximumFractionDigits: 1 })}
          </p>
          <p className="text-xs text-slate-500 font-mono tabular-nums">
            {kpiStats.farmsWithAreaCount > 0
              ? `متوسط ${kpiStats.avgArea.toLocaleString('en-US', { maximumFractionDigits: 1 })} لكل مزرعة (${kpiStats.farmsWithAreaCount})`
              : 'لا توجد مساحات مسجلة'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>التغطية على خريطة مصر</span>
            <MapPin className="w-4 h-4 text-emerald-700" aria-hidden="true" />
          </div>
          <div className="flex items-baseline gap-2">
            <p className="text-3xl font-semibold tracking-tight text-slate-900 font-mono tabular-nums">
              {kpiStats.mappedPct.toFixed(0)}%
            </p>
            <span className="text-sm font-mono tabular-nums text-emerald-700 font-semibold">
              ({kpiStats.mappedCount})
            </span>
          </div>
          <p className="text-xs text-slate-500 font-mono tabular-nums">
            {kpiStats.missingCoordsCount} بدون إحداثيات
            {kpiStats.outOfEgyptCount > 0 ? ` · ${kpiStats.outOfEgyptCount} خارج مصر` : ''}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>النطاق الإداري</span>
            <PieChartIcon className="w-4 h-4 text-sky-700" aria-hidden="true" />
          </div>
          <p className="text-3xl font-semibold tracking-tight text-slate-900 font-mono tabular-nums">
            {kpiStats.distinctMarkazes}
          </p>
          <p className="text-xs text-slate-500 font-mono tabular-nums">
            {kpiStats.distinctGovs} محافظة · {kpiStats.distinctVillages} قرية / منطقة
          </p>
        </div>
      </div>

      {/* 2 Interactive Pie/Donut Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <PieDonutCard
          title="توزيع المزارع حسب المحافظة"
          subtitle="اضغط على أي محافظة لتصفية الخريطة وجدول المزارع"
          slices={govChartData.slices}
          totalValue={govChartData.total}
          valueSuffix={govMetric === 'area' ? 'مساحة' : 'مزرعة'}
          formatValue={(v) =>
            govMetric === 'area'
              ? v.toLocaleString('en-US', { maximumFractionDigits: 1 })
              : v.toLocaleString('en-US', { maximumFractionDigits: 0 })
          }
          activeKey={selectedGov}
          onSelectKey={onSelectGov}
          headerRight={
            <div
              role="group"
              aria-label="مقياس توزيع المحافظات"
              className="inline-flex items-center p-0.5 bg-slate-100 border border-slate-200 rounded-lg"
            >
              <button
                type="button"
                onClick={() => setGovMetric('count')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  govMetric === 'count'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                المزارع
              </button>
              <button
                type="button"
                onClick={() => setGovMetric('area')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  govMetric === 'area'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                المساحة
              </button>
            </div>
          }
        />

        <PieDonutCard
          title={secondaryChartData.title}
          subtitle={secondaryChartData.subtitle}
          slices={secondaryChartData.slices}
          totalValue={secondaryChartData.total}
          valueSuffix={secondaryChartData.valueSuffix}
          formatValue={(v) => v.toLocaleString('en-US', { maximumFractionDigits: 0 })}
          activeKey={secondaryChartData.activeKey}
          onSelectKey={secondaryChartData.onSelectKey}
          headerRight={
            <div
              role="group"
              aria-label="نوع التوزيع الثانوي"
              className="inline-flex items-center p-0.5 bg-slate-100 border border-slate-200 rounded-lg"
            >
              <button
                type="button"
                onClick={() => setSecondaryChartMode('markaz')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  secondaryChartMode === 'markaz'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                المراكز
              </button>
              <button
                type="button"
                onClick={() => setSecondaryChartMode('status')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  secondaryChartMode === 'status'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                الحالة
              </button>
              <button
                type="button"
                onClick={() => setSecondaryChartMode('coords')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  secondaryChartMode === 'coords'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                الإحداثيات
              </button>
            </div>
          }
        />
      </div>
    </section>
  );
}
