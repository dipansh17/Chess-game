import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import DiceFace from "../components/DiceFace";
import { TopNav } from "../components/TopNav";
import { AuthModal } from "../components/AuthModal";
import { useAuth } from "../hooks/UseAuth";

const ladders: Record<number, number> = {
  3: 22,
  8: 30,
  20: 41,
  28: 55,
  58: 77,
  71: 92,
  80: 99,
};

const snakes: Record<number, number> = {
  97: 78,
  88: 24,
  62: 18,
  48: 26,
  36: 6,
  32: 10,
  95: 56,
};

function getSquareCenter(squareNumber: number): { x: number; y: number } {
  const zeroBased = squareNumber - 1;
  const rowFromBottom = Math.floor(zeroBased / 10);
  const visualRow = 9 - rowFromBottom;
  const colInRow = zeroBased % 10;
  const visualCol = rowFromBottom % 2 === 0 ? colInRow : 9 - colInRow;
  return {
    x: visualCol * 100 + 50,
    y: visualRow * 100 + 50,
  };
}

interface RollEvent {
  id: number;
  actor: string;
  roll: number;
  note: string;
}

const SnakeLadder = () => {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const [authOpen, setAuthOpen] = useState(false);

  const [positions, setPositions] = useState({ player: 1, computer: 1 });
  const [turn, setTurn] = useState<"player" | "computer">("player");
  const [dice, setDice] = useState<number | null>(null);
  const [status, setStatus] = useState("Your turn — roll the dice");
  const [winner, setWinner] = useState<"player" | "computer" | null>(null);
  const [rolling, setRolling] = useState(false);
  const [log, setLog] = useState<RollEvent[]>([]);

  const resolveMove = (side: "player" | "computer", roll: number) => {
    setRolling(true);
    setDice(roll);
    const actor = side === "player" ? "You" : "Engine";

    window.setTimeout(() => {
      setPositions((current) => {
        const start = current[side];
        const target = start + roll;

        if (target > 100) {
          const msg =
            side === "player"
              ? `Need ${100 - start} to finish — rolled ${roll} (stay on ${start})`
              : `Engine overshot 100 with ${roll}`;
          setStatus(msg);
          setLog((prev) => [{ id: Date.now(), actor, roll, note: `Overshot (${start})` }, ...prev].slice(0, 12));
          setRolling(false);
          setTurn(side === "player" ? "computer" : "player");
          return current;
        }

        const landed = ladders[target] || snakes[target] || target;
        let note = `→ ${landed}`;
        if (ladders[target]) {
          note = `${target} ↑ Ladder to ${landed}`;
          setStatus(`${actor} climbed a ladder to ${landed}!`);
        } else if (snakes[target]) {
          note = `${target} ↓ Snake to ${landed}`;
          setStatus(`${actor} slid down a snake to ${landed}`);
        } else {
          setStatus(side === "player" ? `Moved to ${landed}` : "Your turn — roll the dice");
        }

        setLog((prev) => [{ id: Date.now(), actor, roll, note }, ...prev].slice(0, 12));

        const next = { ...current, [side]: landed };
        if (landed === 100) {
          setWinner(side);
          setStatus(side === "player" ? "Square 100 reached — you win!" : "Engine reached 100 first");
          setRolling(false);
          return next;
        }

        setRolling(false);
        setTurn(side === "player" ? "computer" : "player");
        return next;
      });
    }, 550);
  };

  const roll = () => {
    if (rolling || winner || turn !== "player") return;
    resolveMove("player", Math.floor(Math.random() * 6) + 1);
  };

  useEffect(() => {
    if (turn !== "computer" || winner || rolling) return;
    const timer = window.setTimeout(
      () => resolveMove("computer", Math.floor(Math.random() * 6) + 1),
      800
    );
    return () => window.clearTimeout(timer);
  }, [turn, winner, rolling]);

  const reset = () => {
    setPositions({ player: 1, computer: 1 });
    setTurn("player");
    setDice(null);
    setWinner(null);
    setStatus("Your turn — roll the dice");
    setRolling(false);
    setLog([]);
  };

  return (
    <div className="app-shell">
      <TopNav
        user={user}
        onOpenAuth={() => setAuthOpen(true)}
        actionLabel="Back to Lobby"
        onAction={() => navigate("/")}
      />

      <main id="main-content" className="arena-main">
        <div className="container arena-workspace">
          <section className="board-stage-card" aria-label="Snakes and Ladders board">
            <div className="board-topbar">
              <div className="match-badge">
                <span className="status-dot ready" />
                SNAKES &amp; LADDERS · 100-SQUARE RACE
              </div>
              <span className="staging-spec">
                You (Red): {positions.player} · Engine (Blue): {positions.computer}
              </span>
            </div>

            <div className="snake-board-wrap">
              <div className="snake-grid" role="grid" aria-label="10 by 10 Snakes and Ladders board">
                {Array.from({ length: 100 }, (_, i) => {
                  const row = Math.floor(i / 10);
                  const col = i % 10;
                  const rowFromBottom = 9 - row;
                  const indexInRow = rowFromBottom % 2 === 0 ? col : 9 - col;
                  const num = rowFromBottom * 10 + indexInRow + 1;
                  const isLadder = Boolean(ladders[num]);
                  const isSnake = Boolean(snakes[num]);
                  const playerHere = positions.player === num;
                  const computerHere = positions.computer === num;

                  return (
                    <div
                      key={num}
                      className={`snake-cell ${(row + col) % 2 ? "light" : "dark"} ${
                        isLadder ? "is-ladder" : ""
                      } ${isSnake ? "is-snake" : ""}`}
                    >
                      <span className="snake-num">{num}</span>
                      {(playerHere || computerHere) && (
                        <div className="snake-markers">
                          {playerHere && (
                            <span className="snake-pawn player" title="Your token" />
                          )}
                          {computerHere && (
                            <span className="snake-pawn computer" title="Engine token" />
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Architectural SVG Vector Overlay for Ladders & Snakes */}
              <svg
                className="snake-svg-overlay"
                viewBox="0 0 1000 1000"
                aria-hidden="true"
              >
                {Object.entries(ladders).map(([fromStr, toNum]) => {
                  const from = getSquareCenter(Number(fromStr));
                  const to = getSquareCenter(toNum);
                  const dx = to.x - from.x;
                  const dy = to.y - from.y;
                  const len = Math.hypot(dx, dy) || 1;
                  const nx = (-dy / len) * 10;
                  const ny = (dx / len) * 10;

                  const rungs = 5;
                  return (
                    <g key={`ladder-${fromStr}`} stroke="var(--pigment-green)" strokeWidth="4" opacity="0.82">
                      <line x1={from.x - nx} y1={from.y - ny} x2={to.x - nx} y2={to.y - ny} />
                      <line x1={from.x + nx} y1={from.y + ny} x2={to.x + nx} y2={to.y + ny} />
                      {Array.from({ length: rungs }, (_, rIdx) => {
                        const t = (rIdx + 1) / (rungs + 1);
                        const rx = from.x + dx * t;
                        const ry = from.y + dy * t;
                        return (
                          <line
                            key={rIdx}
                            x1={rx - nx}
                            y1={ry - ny}
                            x2={rx + nx}
                            y2={ry + ny}
                            strokeWidth="3"
                          />
                        );
                      })}
                    </g>
                  );
                })}

                {Object.entries(snakes).map(([fromStr, toNum]) => {
                  const from = getSquareCenter(Number(fromStr));
                  const to = getSquareCenter(toNum);
                  const mx = (from.x + to.x) / 2;
                  const my = (from.y + to.y) / 2;
                  const dx = to.x - from.x;
                  const dy = to.y - from.y;
                  const ctrlX = mx - dy * 0.22;
                  const ctrlY = my + dx * 0.22;

                  return (
                    <g key={`snake-${fromStr}`} opacity="0.84">
                      <path
                        d={`M ${from.x} ${from.y} Q ${ctrlX} ${ctrlY} ${to.x} ${to.y}`}
                        fill="none"
                        stroke="var(--pigment-red)"
                        strokeWidth="5"
                        strokeDasharray="8 5"
                        strokeLinecap="round"
                      />
                      <circle cx={from.x} cy={from.y} r="9" fill="var(--pigment-red)" />
                      <circle cx={to.x} cy={to.y} r="5" fill="var(--pigment-red)" />
                    </g>
                  );
                })}
              </svg>
            </div>
          </section>

          <aside className="scorebook-panel" aria-label="Snakes and Ladders controls">
            <div className="clock-pair">
              <div className={`clock-cell ${turn === "player" && !winner ? "active" : ""}`}>
                <span className="clock-label">
                  <span>YOU (RED)</span>
                </span>
                <strong className="clock-value">{positions.player} / 100</strong>
              </div>
              <div className={`clock-cell ${turn === "computer" && !winner ? "active" : ""}`}>
                <span className="clock-label">
                  <span>ENGINE (BLUE)</span>
                </span>
                <strong className="clock-value">{positions.computer} / 100</strong>
              </div>
            </div>

            <div className="status-banner" aria-live="polite">
              <p className="kicker">MATCH STATUS</p>
              <h1 className="status-heading">{status}</h1>
              <p className="status-sub">
                Green rails climb up; dashed terracotta arcs slide down. Exact roll required for 100.
              </p>
            </div>

            <div className="dice-tray">
              <div className="dice-meta">
                <span>Active Die</span>
                <strong>{rolling ? "..." : dice ?? "—"}</strong>
              </div>
              <DiceFace value={dice} rolling={rolling} />
            </div>

            <div className="ledger-wrap">
              <div className="ledger-head">
                <span>ROLL LOG</span>
                <span>OUTCOME</span>
              </div>
              <div className="ledger-scroll" style={{ height: "148px" }}>
                {log.length === 0 ? (
                  <div className="ledger-empty">Roll the dice to start climbing.</div>
                ) : (
                  log.map((entry) => (
                    <div
                      key={entry.id}
                      className="ledger-row"
                      style={{ gridTemplateColumns: "56px 36px 1fr" }}
                    >
                      <span className="ledger-num">{entry.actor}</span>
                      <span className="ledger-ply">[{entry.roll}]</span>
                      <span className="ledger-ply">{entry.note}</span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="panel-actions">
              {winner ? (
                <button type="button" className="btn btn-primary btn-full" onClick={reset}>
                  Play Again
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary btn-full"
                  disabled={turn !== "player" || rolling}
                  onClick={roll}
                >
                  {rolling ? "Rolling..." : "Roll Dice"}
                </button>
              )}

              <button
                type="button"
                className="btn btn-secondary btn-full"
                onClick={() => navigate("/")}
              >
                Return to Lobby
              </button>
            </div>
          </aside>
        </div>
      </main>

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        user={user}
        onSignOut={signOut}
      />
    </div>
  );
};

export default SnakeLadder;
