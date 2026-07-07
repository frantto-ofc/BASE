import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';

/**
 * Hand-rolled SVG charts following the dataviz spec: thin marks with 4px
 * rounded data-ends, hairline gridlines, hover tooltips, legends for ≥2
 * series and text in ink tokens (never the series color).
 */

// ---- Shared helpers -----------------------------------------------------

function useMeasure(): [React.RefObject<HTMLDivElement>, number] {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => setWidth(entries[0].contentRect.width));
    ro.observe(el);
    setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);
  return [ref, width];
}

/** Rounds the axis ceiling to a clean number (1/2/2.5/5 × 10^n). */
function niceCeil(value: number): number {
  if (value <= 0) return 100;
  const exp = Math.floor(Math.log10(value));
  const base = Math.pow(10, exp);
  for (const m of [1, 2, 2.5, 5, 10]) {
    if (value <= m * base) return m * base;
  }
  return 10 * base;
}

/** Bar with a 4px rounded data-end and a square baseline end. */
function roundedTopRect(x: number, y: number, w: number, h: number, r: number): string {
  const rr = Math.min(r, w / 2, h);
  return [
    `M${x},${y + h}`,
    `V${y + rr}`,
    `Q${x},${y} ${x + rr},${y}`,
    `H${x + w - rr}`,
    `Q${x + w},${y} ${x + w},${y + rr}`,
    `V${y + h}`,
    'Z',
  ].join(' ');
}

interface TooltipState {
  x: number;
  y: number;
  content: ReactNode;
}

function Tooltip({ tip }: { tip: TooltipState | null }) {
  if (!tip) return null;
  return (
    <div className="chart-tooltip" style={{ left: tip.x, top: tip.y }}>
      {tip.content}
    </div>
  );
}

export interface SeriesDef {
  name: string;
  color: string;
}

export function ChartLegend({ series }: { series: SeriesDef[] }) {
  if (series.length < 2) return null;
  return (
    <div className="chart-legend">
      {series.map((s) => (
        <span key={s.name} className="legend-item">
          <span className="legend-swatch" style={{ background: s.color }} />
          {s.name}
        </span>
      ))}
    </div>
  );
}

const MARGIN = { top: 12, right: 8, bottom: 24, left: 68 };

// ---- Grouped bars (Receita × Despesas) --------------------------------------

export interface BarGroup {
  label: string;
  values: number[];
}

interface GroupedBarChartProps {
  groups: BarGroup[];
  series: SeriesDef[];
  height?: number;
  formatValue: (v: number) => string;
  formatAxis: (v: number) => string;
}

export function GroupedBarChart({
  groups,
  series,
  height = 220,
  formatValue,
  formatAxis,
}: GroupedBarChartProps) {
  const [ref, width] = useMeasure();
  const [tip, setTip] = useState<TooltipState | null>(null);

  const innerW = Math.max(0, width - MARGIN.left - MARGIN.right);
  const innerH = height - MARGIN.top - MARGIN.bottom;
  const max = niceCeil(Math.max(1, ...groups.flatMap((g) => g.values)));
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * max);

  const bandW = groups.length > 0 ? innerW / groups.length : 0;
  const barW = Math.min(24, Math.max(6, (bandW * 0.55) / Math.max(1, series.length)));
  const gap = 2;

  return (
    <div ref={ref} style={{ position: 'relative' }}>
      {width > 0 && (
        <svg width={width} height={height} role="img">
          {/* gridlines + axis labels */}
          {ticks.map((tick) => {
            const y = MARGIN.top + innerH - (tick / max) * innerH;
            return (
              <g key={tick}>
                <line
                  x1={MARGIN.left}
                  x2={width - MARGIN.right}
                  y1={y}
                  y2={y}
                  stroke="var(--grid-line)"
                  strokeWidth={1}
                />
                <text
                  x={MARGIN.left - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  fontSize={11}
                  fill="var(--ink-3)"
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {formatAxis(tick)}
                </text>
              </g>
            );
          })}
          {groups.map((group, gi) => {
            const groupX = MARGIN.left + gi * bandW;
            const totalBars = series.length * barW + (series.length - 1) * gap;
            const startX = groupX + (bandW - totalBars) / 2;
            return (
              <g key={group.label}>
                {group.values.map((v, si) => {
                  const h = (Math.max(0, v) / max) * innerH;
                  const x = startX + si * (barW + gap);
                  const y = MARGIN.top + innerH - h;
                  return (
                    <path
                      key={si}
                      d={roundedTopRect(x, y, barW, Math.max(h, v > 0 ? 2 : 0), 4)}
                      fill={series[si].color}
                      onMouseEnter={() =>
                        setTip({
                          x: x + barW / 2,
                          y,
                          content: (
                            <>
                              <div className="tt-title">{group.label}</div>
                              <div className="tt-row">
                                <span className="tt-swatch" style={{ background: series[si].color }} />
                                {series[si].name}: {formatValue(v)}
                              </div>
                            </>
                          ),
                        })
                      }
                      onMouseLeave={() => setTip(null)}
                    />
                  );
                })}
                <text
                  x={groupX + bandW / 2}
                  y={height - 6}
                  textAnchor="middle"
                  fontSize={11}
                  fill="var(--ink-3)"
                >
                  {group.label}
                </text>
              </g>
            );
          })}
        </svg>
      )}
      <Tooltip tip={tip} />
    </div>
  );
}

// ---- Line/area (fluxo de caixa) ------------------------------------------------

export interface LinePoint {
  label: string;
  value: number;
}

interface LineChartProps {
  points: LinePoint[];
  color: string;
  height?: number;
  formatValue: (v: number) => string;
  formatAxis: (v: number) => string;
}

export function LineChart({ points, color, height = 220, formatValue, formatAxis }: LineChartProps) {
  const [ref, width] = useMeasure();
  const [hover, setHover] = useState<number | null>(null);

  const innerW = Math.max(0, width - MARGIN.left - MARGIN.right);
  const innerH = height - MARGIN.top - MARGIN.bottom;

  const values = points.map((p) => p.value);
  const rawMax = Math.max(1, ...values);
  const rawMin = Math.min(0, ...values);
  const max = niceCeil(rawMax);
  const min = rawMin < 0 ? -niceCeil(-rawMin) : 0;
  const range = max - min || 1;

  const xAt = (i: number) =>
    MARGIN.left + (points.length > 1 ? (i / (points.length - 1)) * innerW : innerW / 2);
  const yAt = (v: number) => MARGIN.top + innerH - ((v - min) / range) * innerH;

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${xAt(i)},${yAt(p.value)}`).join(' ');
  const areaPath =
    points.length > 1
      ? `${linePath} L${xAt(points.length - 1)},${yAt(0)} L${xAt(0)},${yAt(0)} Z`
      : '';

  const ticks = [min, min + range * 0.5, max];
  const zeroY = yAt(0);

  return (
    <div ref={ref} style={{ position: 'relative' }}>
      {width > 0 && (
        <svg
          width={width}
          height={height}
          role="img"
          onMouseMove={(e) => {
            if (points.length === 0) return;
            const rect = e.currentTarget.getBoundingClientRect();
            const x = e.clientX - rect.left - MARGIN.left;
            const idx = Math.round((x / Math.max(1, innerW)) * (points.length - 1));
            setHover(Math.max(0, Math.min(points.length - 1, idx)));
          }}
          onMouseLeave={() => setHover(null)}
        >
          {ticks.map((tick) => (
            <g key={tick}>
              <line
                x1={MARGIN.left}
                x2={width - MARGIN.right}
                y1={yAt(tick)}
                y2={yAt(tick)}
                stroke="var(--grid-line)"
                strokeWidth={1}
              />
              <text
                x={MARGIN.left - 8}
                y={yAt(tick) + 3.5}
                textAnchor="end"
                fontSize={11}
                fill="var(--ink-3)"
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {formatAxis(tick)}
              </text>
            </g>
          ))}
          {min < 0 && (
            <line
              x1={MARGIN.left}
              x2={width - MARGIN.right}
              y1={zeroY}
              y2={zeroY}
              stroke="var(--ink-3)"
              strokeWidth={1}
            />
          )}
          {areaPath && <path d={areaPath} fill={color} opacity={0.1} />}
          <path d={linePath} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          {hover !== null && (
            <line
              x1={xAt(hover)}
              x2={xAt(hover)}
              y1={MARGIN.top}
              y2={MARGIN.top + innerH}
              stroke="var(--ink-3)"
              strokeWidth={1}
              strokeDasharray="none"
              opacity={0.5}
            />
          )}
          {points.map((p, i) => (
            <circle
              key={p.label}
              cx={xAt(i)}
              cy={yAt(p.value)}
              r={hover === i ? 5 : 4}
              fill={color}
              stroke="var(--surface)"
              strokeWidth={2}
            />
          ))}
          {points.map((p, i) => (
            <text
              key={p.label}
              x={xAt(i)}
              y={height - 6}
              textAnchor="middle"
              fontSize={11}
              fill="var(--ink-3)"
            >
              {p.label}
            </text>
          ))}
        </svg>
      )}
      <Tooltip
        tip={
          hover !== null && points[hover]
            ? {
                x: xAt(hover),
                y: yAt(points[hover].value),
                content: (
                  <>
                    <div className="tt-title">{points[hover].label}</div>
                    <div className="tt-row">
                      <span className="tt-swatch" style={{ background: color }} />
                      {formatValue(points[hover].value)}
                    </div>
                  </>
                ),
              }
            : null
        }
      />
    </div>
  );
}

// ---- Horizontal bar list (rankings, categorias) -----------------------------------

export interface HBarItem {
  label: string;
  value: number;
  sublabel?: string;
}

interface HBarListProps {
  items: HBarItem[];
  color?: string;
  formatValue: (v: number) => string;
}

export function HBarList({ items, color = 'var(--accent)', formatValue }: HBarListProps) {
  const max = Math.max(1, ...items.map((i) => Math.abs(i.value)));
  return (
    <div className="stack" style={{ gap: 12 }}>
      {items.map((item) => (
        <div key={item.label} className="stack" style={{ gap: 4 }}>
          <div className="row-between text-sm">
            <span style={{ fontWeight: 550, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {item.label}
              {item.sublabel && <span className="subtle"> · {item.sublabel}</span>}
            </span>
            <span className="mono-num" style={{ flex: 'none' }}>
              {formatValue(item.value)}
            </span>
          </div>
          <div className="progress" style={{ height: 6 }}>
            <div
              className="progress-fill"
              style={{ width: `${(Math.abs(item.value) / max) * 100}%`, background: color }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
