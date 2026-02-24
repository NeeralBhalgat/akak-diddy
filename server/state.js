/**
 * AKAK DIDDY — Live betting state (shared across all users)
 * Rooms: 1-10, 31-37, 41, 420
 * Parimutuel-style: more bets on a room → lower payout (odds decrease)
 */

const ROOM_IDS = [
  ...Array.from({ length: 10 }, (_, i) => i + 1),
  ...Array.from({ length: 7 }, (_, i) => 31 + i),
  41,
  420
];

const MAX_TRANSACTIONS = 80;
const MAX_HISTORY_POINTS = 45;

const betsByRoom = new Map(ROOM_IDS.map((id) => [String(id), 1]));
const transactions = [];
const history = [];

// Prepopulate transaction log with sample activity (old timestamps = green; new ones from bets = blue in UI)
function prepopulateTransactions() {
  const now = Date.now();
  const amounts = [5, 10, 15, 20, 25, 30, 50, 75, 100];
  const sampleRooms = [1, 2, 3, 4, 5, 31, 41, 420];
  for (let i = 0; i < 18; i++) {
    transactions.push({
      roomId: sampleRooms[i % sampleRooms.length],
      amount: amounts[i % amounts.length],
      timestamp: now - (i + 1) * 120000 - Math.random() * 60000
    });
  }
}
prepopulateTransactions();

function totalPool() {
  return ROOM_IDS.reduce((sum, id) => sum + (betsByRoom.get(String(id)) ?? 0), 0);
}

function getOdds(roomId) {
  const total = totalPool();
  const bet = betsByRoom.get(String(roomId)) ?? 1;
  if (bet <= 0) return 0;
  return total / bet;
}

function snapshot() {
  const pool = totalPool();
  return {
    time: Date.now(),
    totalPool: pool,
    rooms: ROOM_IDS.map((id) => ({
      id,
      totalBet: betsByRoom.get(String(id)) ?? 1,
      odds: getOdds(id)
    }))
  };
}

function pushHistory() {
  history.push(snapshot());
  if (history.length > MAX_HISTORY_POINTS) history.shift();
}

// Prepopulate history with random-looking data for top 4 (rooms 1,2,3,4) so charts look good on first load
function prepopulateHistory() {
  const base = 19;
  for (let i = 0; i < 25; i++) {
    const t = Date.now() - (25 - i) * 8000;
    const pool = base + i * 0.4 + Math.sin(i * 0.5) * 2;
    const r1 = 1 + i * 0.15 + Math.random() * 0.8;
    const r2 = 1 + i * 0.12 + Math.random() * 0.6;
    const r3 = 1 + i * 0.1 + Math.random() * 0.5;
    const r4 = 1 + i * 0.08 + Math.random() * 0.4;
    const r5 = 1 + i * 0.06 + Math.random() * 0.3;
    const roomData = {
      1: { totalBet: r1, odds: pool / r1 },
      2: { totalBet: r2, odds: pool / r2 },
      3: { totalBet: r3, odds: pool / r3 },
      4: { totalBet: r4, odds: pool / r4 },
      5: { totalBet: r5, odds: pool / r5 }
    };
    history.push({
      time: t,
      totalPool: pool,
      rooms: ROOM_IDS.map((id) => {
        const d = roomData[id];
        if (d) return { id, ...d };
        return { id, totalBet: 1, odds: pool };
      })
    });
  }
}
prepopulateHistory();

export function getState() {
  const pool = totalPool();
  const rooms = ROOM_IDS.map((id) => ({
    id,
    totalBet: betsByRoom.get(String(id)) ?? 1,
    odds: getOdds(id),
    impliedProbability:
      pool > 0 ? (betsByRoom.get(String(id)) ?? 1) / pool : 1 / ROOM_IDS.length
  }));

  // Top 4 by total volume (for sidebar charts)
  const top4 = [...rooms].sort((a, b) => b.totalBet - a.totalBet).slice(0, 4);

  return {
    rooms,
    totalPool: pool,
    transactions: [...transactions],
    history: history.map((h) => ({
      time: h.time,
      totalPool: h.totalPool,
      rooms: h.rooms
    })),
    top4RoomIds: top4.map((r) => r.id)
  };
}

export function placeBet(roomId, amount) {
  const key = String(roomId);
  if (!ROOM_IDS.includes(Number(roomId)) || amount <= 0) return null;
  const prev = betsByRoom.get(key) ?? 1;
  betsByRoom.set(key, prev + amount);

  transactions.push({ roomId: Number(roomId), amount, timestamp: Date.now() });
  if (transactions.length > MAX_TRANSACTIONS) transactions.shift();

  pushHistory();
  return getState();
}
