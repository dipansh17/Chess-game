import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import DiceFace from "../components/DiceFace";
import { TopNav } from "../components/TopNav";
import { Dialog } from "../components/Dialog";
import { AuthModal } from "../components/AuthModal";
import { useAuth } from "../hooks/UseAuth";

const route: { r: number; c: number }[] = [
  {r:6,c:1},{r:6,c:2},{r:6,c:3},{r:6,c:4},{r:6,c:5},{r:5,c:6},{r:4,c:6},{r:3,c:6},{r:2,c:6},{r:1,c:6},{r:0,c:6},{r:0,c:7},{r:0,c:8},{r:1,c:8},{r:2,c:8},{r:3,c:8},{r:4,c:8},{r:5,c:8},{r:6,c:9},{r:6,c:10},{r:6,c:11},{r:6,c:12},{r:6,c:13},{r:6,c:14},{r:7,c:14},{r:8,c:14},{r:8,c:13},{r:8,c:12},{r:8,c:11},{r:8,c:10},{r:8,c:9},{r:9,c:8},{r:10,c:8},{r:11,c:8},{r:12,c:8},{r:13,c:8},{r:14,c:8},{r:14,c:7},{r:14,c:6},{r:13,c:6},{r:12,c:6},{r:11,c:6},{r:10,c:6},{r:9,c:6},{r:8,c:5},{r:8,c:4},{r:8,c:3},{r:8,c:2},{r:8,c:1},{r:8,c:0},{r:7,c:0},{r:6,c:0}
];

const yardSlots = [
  [{r:2,c:2},{r:2,c:4},{r:4,c:2},{r:4,c:4}],
  [{r:2,c:10},{r:2,c:12},{r:4,c:10},{r:4,c:12}],
  [{r:10,c:10},{r:10,c:12},{r:12,c:10},{r:12,c:12}],
  [{r:10,c:2},{r:10,c:4},{r:12,c:2},{r:12,c:4}],
];

const PLAYER_NAMES = ["Red", "Green", "Yellow", "Blue"] as const;
const PLAYER_COLORS = ["red", "green", "yellow", "blue"] as const;

const Ludo = () => {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const [authOpen, setAuthOpen] = useState(false);

  const [mode, setMode] = useState<"2" | "4" | null>(null);
  const [pieces, setPieces] = useState<number[]>(Array(16).fill(-1));
  const [turn, setTurn] = useState(0);
  const [dice, setDice] = useState<number | null>(null);
  const [rolling, setRolling] = useState(false);
  const [winner, setWinner] = useState<string | null>(null);
  const [status, setStatus] = useState("Choose a mode to begin");

  const getLegalMoves = useCallback(
    (player: number, roll: number, boardPieces: number[]) =>
      boardPieces
        .map((progress, index) => ({ progress, index }))
        .filter(
          ({ index, progress }) =>
            Math.floor(index / 4) === player &&
            ((progress === -1 && roll === 6) || (progress >= 0 && progress + roll <= 40))
        )
        .map(({ index }) => index),
    []
  );

  const legalIndices = useMemo(() => {
    if (dice === null || rolling || winner) return new Set<number>();
    if (mode === "2" && turn === 2) return new Set<number>();
    return new Set(getLegalMoves(turn, dice, pieces));
  }, [dice, rolling, winner, mode, turn, pieces, getLegalMoves]);

  const applyMove = useCallback(
    (index: number, roll: number, currentPieces: number[], activeTurn: number) => {
      const next = [...currentPieces];
      next[index] = currentPieces[index] === -1 ? 0 : currentPieces[index] + roll;
      setPieces(next);
      setDice(null);

      if (
        next[index] === 40 &&
        next.slice(activeTurn * 4, activeTurn * 4 + 4).every((p) => p === 40)
      ) {
        setWinner(PLAYER_NAMES[activeTurn]);
        setStatus(`${PLAYER_NAMES[activeTurn]} wins the match!`);
        return;
      }

      if (roll === 6) {
        setStatus(`${PLAYER_NAMES[activeTurn]} rolled a 6 — bonus roll`);
        return;
      }

      const nextTurn = mode === "4" ? (activeTurn + 1) % 4 : activeTurn === 0 ? 2 : 0;
      setTurn(nextTurn);
      setStatus(
        `${PLAYER_NAMES[nextTurn]}${mode === "2" && nextTurn === 2 ? " (Engine)" : ""}'s turn`
      );
    },
    [mode]
  );

  const rollDice = () => {
    if (!mode || rolling || winner || dice !== null) return;
    if (mode === "2" && turn === 2) return;

    setRolling(true);
    setDice(null);
    const roll = Math.floor(Math.random() * 6) + 1;

    window.setTimeout(() => {
      setDice(roll);
      const choices = getLegalMoves(turn, roll, pieces);
      setRolling(false);

      if (!choices.length) {
        setStatus(`${PLAYER_NAMES[turn]} rolled ${roll} — no legal token`);
        window.setTimeout(() => {
          setDice(null);
          if (mode === "2") {
            const nextTurn = turn === 0 ? 2 : 0;
            setTurn(nextTurn);
            setStatus(`${PLAYER_NAMES[nextTurn]}${nextTurn === 2 ? " (Engine)" : ""}'s turn`);
          } else {
            const nextTurn = (turn + 1) % 4;
            setTurn(nextTurn);
            setStatus(`${PLAYER_NAMES[nextTurn]}'s turn`);
          }
        }, 650);
      } else {
        setStatus(`${PLAYER_NAMES[turn]} rolled ${roll} — select a highlighted token`);
      }
    }, 420);
  };

  const movePiece = (index: number) => {
    if (dice === null || turn !== Math.floor(index / 4)) return;
    if (!getLegalMoves(turn, dice, pieces).includes(index)) return;
    applyMove(index, dice, pieces, turn);
  };

  useEffect(() => {
    if (mode !== "2" || turn !== 2 || winner) return;
    const timer = window.setTimeout(() => {
      setRolling(true);
      const roll = Math.floor(Math.random() * 6) + 1;
      window.setTimeout(() => {
        setDice(roll);
        const choices = getLegalMoves(2, roll, pieces);
        if (!choices.length) {
          setDice(null);
          setRolling(false);
          setTurn(0);
          setStatus("Red's turn");
          return;
        }
        const index = choices[Math.floor(Math.random() * choices.length)];
        applyMove(index, roll, pieces, 2);
        setRolling(false);
      }, 420);
    }, 750);
    return () => window.clearTimeout(timer);
  }, [mode, turn, winner, pieces, applyMove, getLegalMoves]);

  const startMode = (selected: "2" | "4") => {
    setMode(selected);
    setPieces(Array(16).fill(-1));
    setTurn(0);
    setDice(null);
    setRolling(false);
    setWinner(null);
    setStatus("Red's turn — roll the dice");
  };

  const getCellPieces = (r: number, c: number) => {
    const result: number[] = [];
    pieces.forEach((progress, index) => {
      if (progress === -1) {
        const player = Math.floor(index / 4);
        if (mode === "2" && player !== 0 && player !== 2) return;
        if (
          yardSlots[player][index % 4].r === r &&
          yardSlots[player][index % 4].c === c
        ) {
          result.push(index);
        }
      } else if (progress < 40) {
        const offset = Math.floor(index / 4) * 13;
        const routeIndex = (progress + offset) % 52;
        if (route[routeIndex]?.r === r && route[routeIndex]?.c === c) {
          result.push(index);
        }
      }
    });
    return result;
  };

  const cellType = (r: number, c: number) => {
    if (r <= 5 && c <= 5) return "ludo-yard red-yard";
    if (r <= 5 && c >= 9) return "ludo-yard green-yard";
    if (r >= 9 && c >= 9) return "ludo-yard yellow-yard";
    if (r >= 9 && c <= 5) return "ludo-yard blue-yard";
    if (r === 7 && c >= 1 && c <= 5) return "ludo-home red-home";
    if (c === 7 && r >= 1 && r <= 5) return "ludo-home green-home";
    if (r === 7 && c >= 9 && c <= 13) return "ludo-home yellow-home";
    if (c === 7 && r >= 9 && r <= 13) return "ludo-home blue-home";
    if (r >= 6 && r <= 8 && c >= 6 && c <= 8) return "ludo-center";
    if (
      (r === 6 && c === 1) ||
      (r === 1 && c === 8) ||
      (r === 8 && c === 13) ||
      (r === 13 && c === 6)
    ) {
      return "ludo-safe";
    }
    if ((r >= 6 && r <= 8) || (c >= 6 && c <= 8)) return "ludo-track";
    return "ludo-grid";
  };

  const activePlayers = mode === "4" ? [0, 1, 2, 3] : [0, 2];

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
          <section className="board-stage-card" aria-label="Ludo board">
            <div className="board-topbar">
              <div className="match-badge">
                <span className="status-dot ready" />
                {mode === "4" ? "LUDO · 4 PLAYERS LOCAL" : "LUDO · 2 PLAYERS VS ENGINE"}
              </div>
              <span className="staging-spec">
                Turn: {PLAYER_NAMES[turn]}
              </span>
            </div>

            <div className="ludo-board-frame" role="grid" aria-label="15 by 15 Ludo board">
              {Array.from({ length: 225 }, (_, i) => {
                const r = Math.floor(i / 15);
                const c = i % 15;
                const cellPieces = getCellPieces(r, c);
                return (
                  <div key={i} className={`ludo-cell ${cellType(r, c)}`}>
                    {cellPieces.map((index) => {
                      const player = Math.floor(index / 4);
                      const color = PLAYER_COLORS[player];
                      const canMove = legalIndices.has(index);
                      return (
                        <button
                          key={index}
                          type="button"
                          disabled={!canMove}
                          className={`ludo-token ${color} ${canMove ? "selectable" : ""}`}
                          onClick={() => movePiece(index)}
                          aria-label={`${PLAYER_NAMES[player]} token ${(index % 4) + 1}${
                            canMove ? ", ready to move" : ""
                          }`}
                        />
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </section>

          <aside className="scorebook-panel" aria-label="Ludo controls and scorebook">
            <div className="status-banner" style={{ borderTop: 0, paddingTop: 0 }} aria-live="polite">
              <p className="kicker">LUDO MATCH</p>
              <h1 className="status-heading">{status}</h1>
              <p className="status-sub">
                Roll a 6 to exit the yard. Exact count reaches Home (40 tiles).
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
                <span>PLAYER HOME PROGRESS</span>
                <span>FINISHED</span>
              </div>
              <div style={{ padding: "var(--space-2) var(--space-3)" }}>
                {activePlayers.map((pIdx) => {
                  const homeCount = pieces
                    .slice(pIdx * 4, pIdx * 4 + 4)
                    .filter((p) => p === 40).length;
                  const onBoardCount = pieces
                    .slice(pIdx * 4, pIdx * 4 + 4)
                    .filter((p) => p >= 0 && p < 40).length;
                  return (
                    <div
                      key={pIdx}
                      className="ledger-row"
                      style={{
                        gridTemplateColumns: "1fr auto",
                        fontWeight: turn === pIdx ? 600 : 400,
                      }}
                    >
                      <span className="ledger-ply">
                        {PLAYER_NAMES[pIdx]}
                        {mode === "2" && pIdx === 2 ? " (Engine)" : ""} · {onBoardCount} active
                      </span>
                      <span className="ledger-num">{homeCount} / 4</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="panel-actions">
              {winner ? (
                <button
                  type="button"
                  className="btn btn-primary btn-full"
                  onClick={() => startMode(mode || "2")}
                >
                  Play Again
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary btn-full"
                  disabled={!mode || (mode === "2" && turn !== 0) || rolling || dice !== null}
                  onClick={rollDice}
                >
                  {rolling ? "Rolling..." : "Roll Dice"}
                </button>
              )}

              <button
                type="button"
                className="btn btn-ghost btn-full"
                onClick={() => setMode(null)}
              >
                Switch Mode (2P / 4P)
              </button>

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

      <Dialog open={!mode} dismissible={false} titleId="ludo-mode-title">
        <p className="kicker">NEW LUDO MATCH</p>
        <h2 id="ludo-mode-title" className="dialog-title">
          Select player setup
        </h2>
        <p className="dialog-desc">
          Play solo against the automated yellow opponent or pass-and-play locally with four players.
        </p>
        <div className="mode-options">
          <button
            type="button"
            className="mode-option-btn"
            onClick={() => startMode("2")}
          >
            <strong>2 Players</strong>
            <span>Red (You) vs Yellow (Engine)</span>
          </button>
          <button
            type="button"
            className="mode-option-btn"
            onClick={() => startMode("4")}
          >
            <strong>4 Players</strong>
            <span>Red, Green, Yellow, Blue locally</span>
          </button>
        </div>
      </Dialog>

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        user={user}
        onSignOut={signOut}
      />
    </div>
  );
};

export default Ludo;
