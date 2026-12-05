import React, { useState, useRef } from 'react';

/**
 * Helper to format Indian currency or numbers cleanly
 */
export const formatCurrency = (val) => {
  if (val === undefined || val === null) return '₹0';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(val);
};

export const formatCompactNumber = (val) => {
  if (val === undefined || val === null) return '0';
  if (val >= 10000000) return `₹${(val / 10000000).toFixed(2)} Cr`;
  if (val >= 100000) return `₹${(val / 100000).toFixed(1)} L`;
  if (val >= 1000) return `₹${Math.round(val / 1000)}k`;
  return `₹${val}`;
};

/**
 * Calculates a smooth Bézier path string from coordinate points [{x, y}]
 */
function getSplinePath(points) {
  if (!points || points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i === 0 ? i : i - 1];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2 < points.length ? i + 2 : i + 1];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

/**
 * 1. Sparkline Component
 * Minimalist responsive SVG sparkline for KPI cards
 */
export function Sparkline({
  data = [],
  color = '#0F172A',
  fillColor,
  type = 'area', // 'area', 'line', 'bar'
  width = 120,
  height = 36,
  strokeWidth = 2,
}) {
  const normalized = Array.isArray(data) ? data.map((v) => Number(v) || 0) : [];
  const safeData = normalized.length >= 2 ? normalized : normalized.length === 1 ? [normalized[0], normalized[0]] : [0, 0];
  const minVal = Math.min(...safeData);
  const maxVal = Math.max(...safeData);
  const range = maxVal - minVal || 1;

  const padY = 4;
  const padX = 3;
  const availW = width - padX * 2;
  const availH = height - padY * 2;

  const points = safeData.map((val, idx) => {
    const x = padX + (idx / (safeData.length - 1)) * availW;
    const y = padY + availH - ((val - minVal) / range) * availH;
    return { x, y, val };
  });

  const linePath = getSplinePath(points);
  const firstPt = points[0];
  const lastPt = points[points.length - 1];
  const areaPath = `${linePath} L ${lastPt.x.toFixed(1)} ${height} L ${firstPt.x.toFixed(1)} ${height} Z`;

  const gradId = `spark-grad-${color.replace(/[^a-zA-Z0-9]/g, '')}`;

  if (type === 'bar') {
    const barWidth = Math.max(3, (availW / safeData.length) * 0.65);
    return (
      <svg width={width} height={height} className="admin-sparkline-svg" aria-hidden="true">
        {safeData.map((val, idx) => {
          const barH = Math.max(3, ((val - minVal) / range) * availH);
          const x = padX + (idx / safeData.length) * availW + 2;
          const y = height - barH;
          return (
            <rect
              key={idx}
              x={x}
              y={y}
              width={barWidth}
              height={barH}
              fill={color}
              rx={1.5}
              opacity={idx === safeData.length - 1 ? 1 : 0.45 + (idx / safeData.length) * 0.5}
            />
          );
        })}
      </svg>
    );
  }

  return (
    <svg width={width} height={height} className="admin-sparkline-svg" aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={fillColor || color} stopOpacity={0.28} />
          <stop offset="100%" stopColor={fillColor || color} stopOpacity={0.0} />
        </linearGradient>
      </defs>
      {type === 'area' && <path d={areaPath} fill={`url(#${gradId})`} />}
      <path
        d={linePath}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* End pulse dot */}
      <circle
        cx={lastPt.x}
        cy={lastPt.y}
        r={3}
        fill={color}
        stroke="#FFFFFF"
        strokeWidth={1.5}
      />
    </svg>
  );
}

/**
 * 2. Interactive Trajectory Chart
 * Multi-series Spline Area Chart with crosshair, hover tooltips, and gridlines
 */
export function InteractiveTrajectoryChart({
  data = [],
  series = [
    { key: 'rev', name: 'Gross Revenue', color: '#0F172A', fill: true },
    { key: 'profit', name: 'Net Operating Profit', color: '#059669', fill: false },
  ],
  height = 290,
  viewMode = 'all', // 'all', 'revenue', 'profit'
}) {
  const containerRef = useRef(null);
  const [hoverIndex, setHoverIndex] = useState(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });

  if (!data || data.length === 0) {
    return <div style={{ padding: '3rem', textAlign: 'center', color: '#94A3B8' }}>No trajectory data available</div>;
  }

  // Filter active series based on viewMode
  const activeSeries = series.filter((s) => {
    if (viewMode === 'revenue') return s.key === 'rev';
    if (viewMode === 'profit') return s.key === 'profit';
    return true;
  });

  // Calculate dynamic scale limits
  let allVals = [];
  data.forEach((d) => {
    activeSeries.forEach((s) => {
      if (d[s.key] !== undefined) allVals.push(d[s.key]);
    });
  });
  const maxVal = Math.max(10000, ...allVals) * 1.15; // 15% headroom
  const minVal = Math.min(0, ...allVals);

  // SVG Dimension constants
  const padLeft = 65;
  const padRight = 25;
  const padTop = 20;
  const padBottom = 35;
  const chartWidth = 760; // viewBox width
  const chartHeight = height;

  const plotW = chartWidth - padLeft - padRight;
  const plotH = chartHeight - padTop - padBottom;

  // Grid steps (4 horizontal guide lines)
  const gridTicks = [0, 0.33, 0.66, 1.0].map((pct) => {
    const val = minVal + pct * (maxVal - minVal);
    const y = padTop + plotH - pct * plotH;
    return { val, y };
  });

  // Generate coordinates for each series safely (including single-point datasets)
  const getX = (idx) => (data.length === 1 ? padLeft + plotW / 2 : padLeft + (idx / (data.length - 1)) * plotW);
  const labelStep = Math.max(1, Math.ceil(data.length / 7));

  const seriesPaths = activeSeries.map((s) => {
    const pts = data.map((d, idx) => {
      const x = getX(idx);
      const rawVal = Number(d[s.key] || 0);
      const pct = (rawVal - minVal) / (maxVal - minVal || 1);
      const y = padTop + plotH - pct * plotH;
      return { x, y, val: rawVal, period: d.period };
    });

    const linePath = getSplinePath(pts);
    const firstPt = pts[0];
    const lastPt = pts[pts.length - 1];
    const areaPath = `${linePath} L ${lastPt.x.toFixed(1)} ${padTop + plotH} L ${firstPt.x.toFixed(1)} ${padTop + plotH} Z`;

    return {
      ...s,
      points: pts,
      linePath,
      areaPath,
      gradId: `grad-trajectory-${s.key}`,
    };
  });

  const handleMouseMove = (e) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const clientX = e.clientX - rect.left;
    const clientY = e.clientY - rect.top;

    const scaleX = chartWidth / rect.width;
    const currentChartX = clientX * scaleX;

    let closestIdx = 0;
    let closestDist = Infinity;
    for (let i = 0; i < data.length; i++) {
      const ptX = getX(i);
      const dist = Math.abs(currentChartX - ptX);
      if (dist < closestDist) {
        closestDist = dist;
        closestIdx = i;
      }
    }

    setHoverIndex(closestIdx);
    setTooltipPos({
      x: Math.min(rect.width - 180, Math.max(10, clientX + 15)),
      y: Math.max(10, clientY - 80),
    });
  };

  const handleMouseLeave = () => {
    setHoverIndex(null);
  };

  const hoveredData = hoverIndex !== null ? data[hoverIndex] : null;

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ position: 'relative', width: '100%', height }}
    >
      <svg
        viewBox={`0 0 ${chartWidth} ${chartHeight}`}
        preserveAspectRatio="none"
        style={{ width: '100%', height: '100%', overflow: 'visible' }}
      >
        <defs>
          {seriesPaths.map((s) => (
            <linearGradient key={s.gradId} id={s.gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={s.color} stopOpacity={s.fill ? 0.22 : 0.08} />
              <stop offset="100%" stopColor={s.color} stopOpacity={0.0} />
            </linearGradient>
          ))}
        </defs>

        {/* Horizontal Grid lines and Y-axis labels */}
        {gridTicks.map((tick, i) => (
          <g key={i}>
            <line
              x1={padLeft}
              y1={tick.y}
              x2={chartWidth - padRight}
              y2={tick.y}
              stroke="#E2E8F0"
              strokeDasharray={i === 0 ? 'none' : '3 3'}
              strokeWidth={i === 0 ? 1.5 : 1}
            />
            <text
              x={padLeft - 10}
              y={tick.y + 3}
              textAnchor="end"
              fontSize="10"
              fontWeight="600"
              fill="#94A3B8"
            >
              {formatCompactNumber(tick.val)}
            </text>
          </g>
        ))}

        {/* X-axis labels */}
        {data.map((d, i) => {
          if (i % labelStep !== 0 && i !== data.length - 1) return null;
          const x = getX(i);
          return (
            <text
              key={i}
              x={x}
              y={chartHeight - 12}
              textAnchor="middle"
              fontSize="11"
              fontWeight={hoverIndex === i ? '700' : '600'}
              fill={hoverIndex === i ? '#0F172A' : '#64748B'}
            >
              {d.period}
            </text>
          );
        })}

        {/* Filled Areas */}
        {seriesPaths.map((s) => (
          <path key={`area-${s.key}`} d={s.areaPath} fill={`url(#${s.gradId})`} />
        ))}

        {/* Curved Lines + Data Points */}
        {seriesPaths.map((s) => (
          <g key={`line-${s.key}`}>
            <path
              d={s.linePath}
              fill="none"
              stroke={s.color}
              strokeWidth={s.key === 'rev' ? 2.8 : 2.2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {s.points.map((pt, pIdx) => (
              (data.length <= 12 || pt.val > 0) && (
                <circle
                  key={pIdx}
                  cx={pt.x}
                  cy={pt.y}
                  r={data.length === 1 ? 5 : 2.5}
                  fill={s.color}
                  stroke="#FFFFFF"
                  strokeWidth={1.2}
                />
              )
            ))}
          </g>
        ))}

        {/* Active Hover Crosshair Line */}
        {hoverIndex !== null && (
          <g>
            {(() => {
              const hoverX = getX(hoverIndex);
              return (
                <>
                  <line
                    x1={hoverX}
                    y1={padTop}
                    x2={hoverX}
                    y2={padTop + plotH}
                    stroke="#0F172A"
                    strokeWidth={1.5}
                    strokeDasharray="4 4"
                    opacity={0.4}
                  />
                  {seriesPaths.map((s) => {
                    const pt = s.points[hoverIndex];
                    return (
                      <g key={s.key}>
                        <circle cx={pt.x} cy={pt.y} r={7} fill={s.color} opacity={0.2} />
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={4.5}
                          fill={s.color}
                          stroke="#FFFFFF"
                          strokeWidth={2}
                        />
                      </g>
                    );
                  })}
                </>
              );
            })()}
          </g>
        )}
      </svg>

      {/* Floating Glassmorphic Tooltip */}
      {hoverIndex !== null && hoveredData && (
        <div
          className="admin-chart-tooltip"
          style={{
            left: `${tooltipPos.x}px`,
            top: `${tooltipPos.y}px`,
          }}
        >
          <div className="admin-chart-tooltip-header">Period: {hoveredData.period}</div>
          {activeSeries.map((s) => (
            <div key={s.key} className="admin-chart-tooltip-row">
              <span className="admin-chart-tooltip-label">
                <span
                  style={{
                    width: 7,
                    height: 7,
                    borderRadius: '50%',
                    backgroundColor: s.color,
                    display: 'inline-block',
                  }}
                />
                {s.name}
              </span>
              <span className="admin-chart-tooltip-value">
                {formatCurrency(hoveredData[s.key])}
              </span>
            </div>
          ))}
          {hoveredData.rev && hoveredData.profit && (
            <div
              className="admin-chart-tooltip-row"
              style={{
                marginTop: '0.35rem',
                paddingTop: '0.25rem',
                borderTop: '1px solid rgba(255,255,255,0.1)',
              }}
            >
              <span style={{ color: '#94A3B8', fontSize: '0.68rem' }}>Operating Margin</span>
              <span style={{ color: '#34D399', fontWeight: 700, fontSize: '0.72rem' }}>
                {((hoveredData.profit / hoveredData.rev) * 100).toFixed(1)}%
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * 3. Donut Fulfillment Chart
 * Circular SVG Radial Donut Chart for Live Order Dispatches & Statuses
 */
export function DonutFulfillmentChart({
  segments = [],
  totalOrders = 0,
  size = 190,
  strokeWidth = 26,
}) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const totalCount = segments.reduce((sum, s) => sum + s.count, 0) || 1;

  const renderedSegments = React.useMemo(() => {
    const offsets = [];
    let acc = 0;
    for (let i = 0; i < segments.length; i++) {
      offsets.push(acc);
      acc += (segments[i].count / totalCount) * circumference;
    }
    return segments.map((seg, idx) => {
      const fraction = seg.count / totalCount;
      const strokeDasharray = `${fraction * circumference} ${circumference}`;
      const strokeDashoffset = -offsets[idx];
      return {
        ...seg,
        strokeDasharray,
        strokeDashoffset,
        fraction,
      };
    });
  }, [segments, totalCount, circumference]);

  return (
    <div className="admin-donut-container">
      <div className="admin-donut-chart-wrap" style={{ width: size, height: size }}>
        <svg width={size} height={size} style={{ transform: 'rotate(-90deg)', overflow: 'visible' }}>
          {/* Subtle track background */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke="#F1F5F9"
            strokeWidth={strokeWidth}
          />
          {renderedSegments.map((seg, idx) => (
            <circle
              key={idx}
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="transparent"
              stroke={seg.color}
              strokeWidth={hoveredIdx === idx ? strokeWidth + 4 : strokeWidth}
              strokeDasharray={seg.strokeDasharray}
              strokeDashoffset={seg.strokeDashoffset}
              strokeLinecap="round"
              style={{
                transition: 'stroke-width 0.2s ease, opacity 0.2s ease',
                cursor: 'pointer',
                opacity: hoveredIdx === null || hoveredIdx === idx ? 1 : 0.45,
              }}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
            />
          ))}
        </svg>

        {/* Center Text */}
        <div className="admin-donut-center-info">
          <span className="admin-donut-center-val">{totalOrders}</span>
          <span className="admin-donut-center-lbl">Total Orders</span>
        </div>
      </div>

      {/* Legend list */}
      <div className="admin-donut-legend">
        {renderedSegments.map((seg, idx) => {
          const pct = Math.round(seg.fraction * 100);
          const isSelected = hoveredIdx === idx;
          return (
            <div
              key={idx}
              className="admin-donut-legend-item"
              style={{
                borderColor: isSelected ? seg.color : undefined,
                backgroundColor: isSelected ? '#FFFFFF' : undefined,
                boxShadow: isSelected ? '0 2px 8px rgba(0,0,0,0.06)' : undefined,
              }}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
            >
              <div className="admin-donut-legend-label">
                <span className="admin-donut-legend-dot" style={{ backgroundColor: seg.color }} />
                <span>{seg.label}</span>
              </div>
              <div className="admin-donut-legend-val">
                {seg.count} ({pct}%)
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * 4. Category Inventory Allocation Bar Chart
 */
export function CategoryInventoryBarChart({
  categories = [],
  totalUnits = 0,
}) {
  if (!categories || categories.length === 0) {
    return <div style={{ padding: '2rem', textAlign: 'center', color: '#94A3B8', fontSize: '0.85rem' }}>No category stock data in database.</div>;
  }
  const maxUnits = Math.max(...categories.map((c) => c.units)) || 1;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
      {categories.map((cat, idx) => {
        const pctOfMax = Math.round((cat.units / maxUnits) * 100);
        const shareOfTotal = Math.round((cat.units / (totalUnits || 1)) * 100);

        return (
          <div key={idx} className="admin-dist-bar-item">
            <div className="admin-dist-header">
              <span className="admin-dist-title">{cat.name}</span>
              <span className="admin-dist-stats">
                {cat.units.toLocaleString()} units ({shareOfTotal}%) &bull; {formatCompactNumber(cat.valuation)}
              </span>
            </div>
            <div className="admin-dist-track">
              <div
                className="admin-dist-fill"
                style={{
                  width: `${pctOfMax}%`,
                  backgroundColor: cat.color || '#0F172A',
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

/**
 * 5. Payment Gateway Share Visual
 * PayU vs COD vs Razorpay share representation
 */
export function PaymentGatewayShareVisual({
  breakdown = [],
}) {
  if (!breakdown || breakdown.length === 0) {
    return <div style={{ padding: '2rem', textAlign: 'center', color: '#94A3B8', fontSize: '0.85rem' }}>No payment transactions recorded yet.</div>;
  }
  const totalVal = breakdown.reduce((sum, b) => sum + Number(b.value || 0), 0) || 1;

  return (
    <div>
      <div className="admin-payment-share-bar">
        {breakdown.map((item, i) => {
          const pct = (item.value / totalVal) * 100;
          return (
            <div
              key={i}
              className="admin-payment-segment"
              style={{
                width: `${pct}%`,
                backgroundColor: item.color,
              }}
              title={`${item.method}: ${formatCurrency(item.value)} (${pct.toFixed(1)}%)`}
            />
          );
        })}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '0.75rem' }}>
        {breakdown.map((item, i) => {
          const pct = Math.round((item.value / totalVal) * 100);
          return (
            <div
              key={i}
              style={{
                padding: '0.75rem',
                borderRadius: '8px',
                backgroundColor: '#F8FAFC',
                border: '1px solid #E2E8F0',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.35rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#0F172A' }}>
                  {item.method}
                </span>
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    backgroundColor: item.color,
                  }}
                />
              </div>
              <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0F172A' }}>
                {formatCurrency(item.value)}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: '#64748B' }}>
                <span>{item.count} orders ({pct}%)</span>
                <span style={{ fontWeight: 600 }}>{item.tag}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * 6. Circular Health Gauge
 * Radial arc representing inventory/stock health
 */
export function CircularHealthGauge({
  healthyUnits = 0,
  totalSkus = 0,
  lowStockCount = 0,
  outOfStockCount = 0,
  size = 110,
}) {
  const strokeWidth = 10;
  const radius = (size - strokeWidth) / 2;
  const circumference = Math.PI * radius; // Half circle arc
  const issueCount = lowStockCount + outOfStockCount;
  const pct = totalSkus > 0 ? Math.max(0, Math.min(1, (totalSkus - issueCount) / totalSkus)) : 1;
  const pctLabel = Math.round(pct * 100);
  const strokeDashoffset = circumference * (1 - pct);

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
      <div style={{ width: size, height: size / 2 + 15, position: 'relative', overflow: 'hidden' }}>
        <svg width={size} height={size} style={{ transform: 'rotate(-180deg)' }}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke="#F1F5F9"
            strokeWidth={strokeWidth}
            strokeDasharray={`${circumference} ${circumference}`}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke="#059669"
            strokeWidth={strokeWidth}
            strokeDasharray={`${circumference} ${circumference}`}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            style={{ transition: 'stroke-dashoffset 0.8s ease' }}
          />
        </svg>
        <div
          style={{
            position: 'absolute',
            bottom: 4,
            left: 0,
            right: 0,
            textAlign: 'center',
            fontSize: '1rem',
            fontWeight: 800,
            color: '#059669',
          }}
        >
          {pctLabel}%
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem', fontSize: '0.75rem' }}>
        <span style={{ fontWeight: 700, color: '#0F172A' }}>
          {issueCount === 0 ? 'Optimal Warehouse Stock' : `${issueCount} SKU(s) Need Attention`}
        </span>
        <span style={{ color: outOfStockCount > 0 ? '#DC2626' : '#059669', fontWeight: 600 }}>
          {outOfStockCount === 0 ? '✓ Zero Stockouts' : `${outOfStockCount} Out of Stock`}
        </span>
        <span style={{ color: '#64748B' }}>{Number(healthyUnits || 0).toLocaleString()} total units live</span>
      </div>
    </div>
  );
}
