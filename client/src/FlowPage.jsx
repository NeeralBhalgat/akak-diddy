import { useMemo } from "react";

function formatOdds(odds) {
  const n = Number(odds);
  if (!Number.isFinite(n)) return "—";
  if (n >= 100) return n.toFixed(0);
  if (n >= 10) return n.toFixed(1);
  return n.toFixed(2);
}

const FLOW_CHART_COLORS = [
  "#10b981", /* Room 1 green */
  "#3b82f6", /* Room 2 blue */
  "#8b5cf6", /* Room 3 purple */
  "#f59e0b", /* Room 4 amber */
  "#ec4899"  /* Room 5 pink */
];

const FLOW_ROOM_IDS = [1, 2, 3, 4, 5];

export default function FlowPage({ history: historyData = [], rooms = [] }) {
  const safeHistory = Array.isArray(historyData) ? historyData : [];
  const safeRooms = Array.isArray(rooms) ? rooms : [];
  const points = useMemo(() => {
    const fromServer = safeHistory.slice(-40);
    if (fromServer.length >= 2) return fromServer;
    const pool = safeRooms.length
      ? safeRooms.reduce((s, r) => s + (r.totalBet ?? 0), 0)
      : 19;
    const roomList = safeRooms.length
      ? safeRooms
      : FLOW_ROOM_IDS.map((id) => ({ id, totalBet: 1, odds: pool }));
    const now = Date.now();
    return [
      {
        time: now - 60000,
        totalPool: pool,
        rooms: roomList.map((r) => ({ id: r.id, totalBet: r.totalBet ?? 1, odds: r.odds ?? pool }))
      },
      {
        time: now,
        totalPool: pool,
        rooms: roomList.map((r) => ({ id: r.id, totalBet: r.totalBet ?? 1, odds: r.odds ?? pool }))
      }
    ];
  }, [safeHistory, safeRooms]);

  const roomIds = FLOW_ROOM_IDS;

  const { padding, w, h, chartW, chartH, minY, maxY, rangeY, xScale, yScale, trends } = useMemo(() => {
    if (points.length < 2)
      return { padding: null, w: 0, h: 0, chartW: 0, chartH: 0, minY: 0, maxY: 1, rangeY: 1, xScale: () => 0, yScale: () => 0, trends: [] };

    const padding = { top: 20, right: 20, bottom: 36, left: 44 };
    const w = 640;
    const h = 280;
    const chartW = w - padding.left - padding.right;
    const chartH = h - padding.top - padding.bottom;

    const allOdds = roomIds.flatMap((id) =>
      points.map((p) => {
        const r = p.rooms?.find((x) => x.id === id);
        return r ? r.odds : 0;
      })
    );
    const minY = Math.min(...allOdds);
    const maxY = Math.max(...allOdds) || 1;
    const rangeY = maxY - minY || 1;

    const xScale = (i) => padding.left + (i / Math.max(points.length - 1, 1)) * chartW;
    const yScale = (val) => padding.top + chartH - ((val - minY) / rangeY) * chartH;

    const trends = roomIds.map((id) => {
      const series = points.map((p) => {
        const r = p.rooms?.find((x) => x.id === id);
        return r ? r.odds : 0;
      });
      const first = series[0];
      const last = series[series.length - 1];
      const trend = last > first ? "up" : last < first ? "down" : "flat";
      const pct = first > 0 ? (((last - first) / first) * 100).toFixed(1) : "0";
      return { id, trend, pct };
    });

    return { padding, w, h, chartW, chartH, minY, maxY, rangeY, xScale, yScale, trends };
  }, [points, roomIds]);

  const isFallback = safeHistory.length < 2;

  return (
    <div className="flow-page">
      <div className="flow-chart-card">
        <div className="flow-chart-title">
          Room odds over time — increasing vs decreasing
          {isFallback && (
            <span className="flow-chart-subtitle"> (current snapshot; place bets to see live flow)</span>
          )}
        </div>
        <svg className="flow-chart-svg" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="xMidYMid meet">
          {[minY, minY + rangeY * 0.5, maxY].map((val, i) => (
            <text
              key={i}
              x={padding.left - 6}
              y={yScale(val)}
              textAnchor="end"
              dominantBaseline="middle"
              fill="var(--text-muted)"
              fontSize="10"
              fontFamily="var(--font-mono)"
            >
              {formatOdds(val)}×
            </text>
          ))}
          <text
            x={padding.left + chartW / 2}
            y={h - 8}
            textAnchor="middle"
            fill="var(--text-muted)"
            fontSize="10"
          >
            Time →
          </text>
          <line
            x1={padding.left}
            y1={padding.top + chartH}
            x2={padding.left + chartW}
            y2={padding.top + chartH}
            stroke="var(--border)"
            strokeWidth="1"
          />
          {roomIds.map((roomId, idx) => {
            const series = points.map((p) => {
              const r = p.rooms?.find((x) => x.id === roomId);
              return r ? r.odds : 0;
            });
            const d = series
              .map((val, i) => `${i === 0 ? "M" : "L"} ${xScale(i)} ${yScale(val)}`)
              .join(" ");
            return (
              <path
                key={roomId}
                d={d}
                fill="none"
                stroke={FLOW_CHART_COLORS[idx % FLOW_CHART_COLORS.length]}
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            );
          })}
        </svg>
        <div className="flow-legend">
          {roomIds.map((roomId, idx) => {
            const t = trends.find((x) => x.id === roomId);
            return (
              <div key={roomId} className="flow-legend-item">
                <span
                  className="flow-legend-dot"
                  style={{ background: FLOW_CHART_COLORS[idx % FLOW_CHART_COLORS.length] }}
                />
                <span>Room {roomId}</span>
                {t && (
                  <span className={`flow-legend-trend ${t.trend}`}>
                    {t.trend === "up" ? "↑" : t.trend === "down" ? "↓" : "→"} {t.pct}%
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
