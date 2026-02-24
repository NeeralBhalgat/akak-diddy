import { useState, useEffect, useCallback } from "react";
import FlowPage from "./FlowPage";

const API_BASE = import.meta.env.VITE_API_URL || "";

function useOdds() {
  const [state, setState] = useState({
    rooms: [],
    totalPool: 0,
    transactions: [],
    history: [],
    top4RoomIds: []
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchState = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/state`);
      if (!res.ok) throw new Error("Failed to load odds");
      const data = await res.json();
      setState({
        rooms: Array.isArray(data.rooms) ? data.rooms : [],
        totalPool: typeof data.totalPool === "number" ? data.totalPool : 0,
        transactions: Array.isArray(data.transactions) ? data.transactions : [],
        history: Array.isArray(data.history) ? data.history : [],
        top4RoomIds: Array.isArray(data.top4RoomIds) ? data.top4RoomIds : []
      });
      setError(null);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchState();
    const interval = setInterval(fetchState, 2000);
    return () => clearInterval(interval);
  }, [fetchState]);

  const placeBet = useCallback(async (roomId, amount) => {
    const res = await fetch(`${API_BASE}/api/bet`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ roomId, amount: Number(amount) })
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || "Bet failed");
    }
    const data = await res.json();
    setState({
      rooms: Array.isArray(data.rooms) ? data.rooms : [],
      totalPool: typeof data.totalPool === "number" ? data.totalPool : 0,
      transactions: Array.isArray(data.transactions) ? data.transactions : [],
      history: Array.isArray(data.history) ? data.history : [],
      top4RoomIds: Array.isArray(data.top4RoomIds) ? data.top4RoomIds : []
    });
    return data;
  }, []);

  return { ...state, loading, error, placeBet, refetch: fetchState };
}

function formatOdds(odds) {
  const n = Number(odds);
  if (!Number.isFinite(n)) return "—";
  if (n >= 100) return n.toFixed(0);
  if (n >= 10) return n.toFixed(1);
  if (n >= 1) return n.toFixed(2);
  return n.toFixed(2);
}

function formatProb(p) {
  const n = Number(p);
  if (!Number.isFinite(n)) return "—";
  return (n * 100).toFixed(1);
}

function formatTime(ts) {
  const t = Number(ts);
  if (!Number.isFinite(t)) return "—";
  const now = Date.now();
  const sec = Math.floor((now - t) / 1000);
  if (sec < 60) return `${sec}s ago`;
  if (sec < 3600) return `${Math.floor(sec / 60)}m ago`;
  return new Date(t).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

// Volume intensity 0–1 for color coding (more volume = darker)
function volumeIntensity(totalBet, maxBet) {
  if (maxBet <= 0) return 0;
  return Math.min(1, totalBet / Math.max(maxBet, 1));
}

function Top4Charts({ history: historyData, top4RoomIds, rooms = [] }) {
  const safeRooms = Array.isArray(rooms) ? rooms : [];
  const safeTop4 = Array.isArray(top4RoomIds) ? top4RoomIds : [];
  if (!historyData?.length || !safeTop4.length) return null;
  const roomMap = new Map(safeRooms.map((r) => [r.id, r]));
  const points = historyData.slice(-30);

  return (
    <div className="top4-charts">
      <h3 className="sidebar-heading">Odds over time (Top 4)</h3>
      <div className="charts-row">
        {safeTop4.map((roomId) => {
          const room = roomMap.get(roomId);
          const series = points.map((p) => {
            const r = p.rooms?.find((x) => x.id === roomId);
            return r ? r.odds : 0;
          });
          const min = Math.min(...series);
          const max = Math.max(...series) || 1;
          const range = max - min || 1;
          return (
            <div key={roomId} className="mini-chart">
              <div className="mini-chart-label">Room {roomId}</div>
              <div className="mini-chart-bars">
                {series.map((val, i) => (
                  <div
                    key={i}
                    className="mini-chart-bar"
                    style={{
                      height: `${Math.max(4, ((val - min) / range) * 100)}%`
                    }}
                    title={`${val.toFixed(1)}×`}
                  />
                ))}
              </div>
              {room && (
                <div className="mini-chart-odds">
                  {formatOdds(room.odds)}×
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function LiveTransactions({ transactions = [], rooms = [] }) {
  const safeRooms = Array.isArray(rooms) ? rooms : [];
  const safeTx = Array.isArray(transactions) ? transactions : [];
  const maxBet = Math.max(...safeRooms.map((r) => r.totalBet), 1);
  const roomMap = new Map(safeRooms.map((r) => [r.id, r]));
  const now = Date.now();
  const RECENT_MS = 60000; // transactions from last 60s show in blue

  return (
    <div className="live-transactions">
      <h3 className="sidebar-heading">Live transactions</h3>
      <div className="tx-list">
        {safeTx.length === 0 ? (
          <div className="tx-empty">No bets yet — place one!</div>
        ) : (
          [...safeTx].reverse().map((tx, i) => {
            const isRecent = now - Number(tx.timestamp) < RECENT_MS;
            const room = roomMap.get(tx.roomId);
            const intensity = room
              ? volumeIntensity(room.totalBet, maxBet)
              : 0;
            const darkness = 0.25 + intensity * 0.75;
            return (
              <div
                key={`${tx.timestamp}-${i}`}
                className={`tx-row ${isRecent ? "tx-row-recent" : ""}`}
                style={
                  isRecent
                    ? {
                        "--tx-bg": "rgba(59, 130, 246, 0.35)",
                        "--tx-border": "rgba(59, 130, 246, 0.9)"
                      }
                    : {
                        "--tx-bg": `rgba(16, 185, 129, ${darkness * 0.35})`,
                        "--tx-border": `rgba(16, 185, 129, ${darkness * 0.8})`
                      }
                }
              >
                <span className={`tx-message ${isRecent ? "tx-amount-blue" : ""}`}>
                  Bet placed: ${Number(tx.amount).toFixed(0)} on Room {tx.roomId}
                </span>
                <span className="tx-time">{formatTime(tx.timestamp)}</span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

export default function App() {
  const {
    rooms,
    totalPool,
    transactions,
    history: historyData,
    top4RoomIds,
    loading,
    error,
    placeBet,
    refetch
  } = useOdds();

  const [selectedRoom, setSelectedRoom] = useState(null);
  const [amount, setAmount] = useState("10");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState(null);
  const [view, setView] = useState("markets");

  const maxBet = Math.max(
    ...(Array.isArray(rooms) ? rooms : []).map((r) => r.totalBet),
    1
  );

  const handleBet = async () => {
    if (!selectedRoom || !amount || Number(amount) <= 0) return;
    setSubmitting(true);
    setMessage(null);
    try {
      await placeBet(selectedRoom.id, amount);
      setMessage(`Bet placed: $${amount} on Room ${selectedRoom.id}`);
      setSelectedRoom(null);
      setAmount("10");
      refetch();
    } catch (e) {
      setMessage(e.message || "Bet failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="app">
      <header className="header">
        <h1 className="title">AKAK DIDDY</h1>
        <p className="subtitle">Live room odds — more action, lower payouts</p>
        {totalPool > 0 && (
          <div className="pool-badge">
            Total pool: <span className="pool-value">${Number(totalPool).toFixed(0)}</span>
          </div>
        )}
      </header>

      {error && (
        <div className="banner error">
          {error} — make sure the API is running on port 3001.
        </div>
      )}

      {message && (
        <div className={`banner ${String(message).startsWith("Bet placed") ? "success" : "error"}`}>
          {message}
        </div>
      )}

      <nav className="nav-tabs">
        <button
          className={`nav-tab ${view === "markets" ? "active" : ""}`}
          onClick={() => setView("markets")}
        >
          Markets
        </button>
        <button
          className={`nav-tab ${view === "flow" ? "active" : ""}`}
          onClick={() => setView("flow")}
        >
          Flow
        </button>
      </nav>

      {view === "flow" ? (
        <div className="app-body flow-view">
          <FlowPage history={historyData} rooms={rooms} />
          <aside className="sidebar">
            <LiveTransactions transactions={transactions} rooms={rooms} />
          </aside>
        </div>
      ) : (
      <div className="app-body">
        <main className="main">
          {loading && (!rooms || rooms.length === 0) ? (
            <div className="loading">Loading live odds…</div>
          ) : (
            <div className="room-grid">
              {(Array.isArray(rooms) ? rooms : []).map((room) => {
                const intensity = volumeIntensity(room.totalBet, maxBet);
                const cardDarkness = 0.5 + intensity * 0.5;
                return (
                  <div
                    key={room.id}
                    className={`room-card ${selectedRoom?.id === room.id ? "selected" : ""}`}
                    onClick={() =>
                      setSelectedRoom(selectedRoom?.id === room.id ? null : room)
                    }
                    style={{
                      "--card-bg": `rgba(26, 31, 46, ${cardDarkness})`,
                      "--card-border-opacity": 0.4 + intensity * 0.4
                    }}
                  >
                    <div className="room-label">Room {room.id}</div>
                    <div className="room-odds">
                      <span className="odds-value">{formatOdds(room.odds)}</span>
                      <span className="odds-unit">×</span>
                    </div>
                    <div className="room-meta">
                      {formatProb(room.impliedProbability)}% · $
                      {Number(room.totalBet).toFixed(0)} volume
                    </div>
                    <button
                      className="btn-buy"
                      style={{
                        "--btn-bg": intensity > 0.6
                          ? "#2563eb"
                          : intensity > 0.3
                            ? "#0d9488"
                            : "var(--accent-green)",
                        "--btn-hover": intensity > 0.6
                          ? "#1d4ed8"
                          : intensity > 0.3
                            ? "#0f766e"
                            : "var(--accent-green-hover)"
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedRoom(room);
                      }}
                    >
                      Buy
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </main>

        <aside className="sidebar">
          <Top4Charts
            history={historyData}
            top4RoomIds={top4RoomIds}
            rooms={rooms}
          />
          <LiveTransactions transactions={transactions} rooms={rooms} />
        </aside>
      </div>
      )}

      {selectedRoom && (
        <div className="modal-overlay" onClick={() => setSelectedRoom(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Room {selectedRoom.id}</h2>
            <p className="modal-odds">
              Current odds: <strong>{formatOdds(selectedRoom?.odds)}×</strong> payout
            </p>
            <label className="input-label">Amount ($)</label>
            <input
              type="number"
              min="1"
              step="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="input-amount"
            />
            <div className="modal-actions">
              <button className="btn-cancel" onClick={() => setSelectedRoom(null)}>
                Cancel
              </button>
              <button
                className="btn-confirm"
                onClick={handleBet}
                disabled={submitting || !amount || Number(amount) <= 0}
              >
                {submitting ? "Placing…" : `Bet $${amount || "0"}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
