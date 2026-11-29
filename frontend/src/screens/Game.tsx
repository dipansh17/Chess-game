import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Chess, Move, PieceSymbol, Square } from "chess.js";
import ChessBoard from "../components/ChessBoard";
import { ChessPiece } from "../components/ChessPiece";
import { TopNav } from "../components/TopNav";
import { AuthModal } from "../components/AuthModal";
import UseSocket from "../hooks/UseSocket";
import { useAuth } from "../hooks/UseAuth";

export const INIT_GAME = "init_game";
export const MOVE = "move";
export const GAME_OVER = "game_over";

const PIECE_VALUES: Record<PieceSymbol, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0,
};

const CENTER_SQUARES = new Set(["d4", "e4", "d5", "e5"]);

function pickComputerMove(chess: Chess, level: "casual" | "tactical"): Move | null {
  const moves = chess.moves({ verbose: true });
  if (!moves.length) return null;

  if (level === "casual") {
    const captures = moves.filter((m) => m.captured);
    const pool = captures.length && Math.random() < 0.65 ? captures : moves;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  let bestScore = -Infinity;
  let bestMoves: Move[] = [];

  for (const candidate of moves) {
    let score = Math.random() * 4;
    if (candidate.captured) {
      score += PIECE_VALUES[candidate.captured] * 12 - PIECE_VALUES[candidate.piece] * 2;
    }
    if (candidate.promotion) {
      score += PIECE_VALUES[candidate.promotion] * 10;
    }
    if (CENTER_SQUARES.has(candidate.to)) {
      score += 8;
    }

    chess.move(candidate);
    if (chess.isCheckmate()) {
      score += 10000;
    } else if (chess.inCheck()) {
      score += 18;
    } else if (chess.isStalemate() || chess.isDraw()) {
      score -= 40;
    } else {
      // Penalize moving onto a square where an opponent capture leaves us worse off
      const replies = chess.moves({ verbose: true });
      let maxLoss = 0;
      for (const reply of replies) {
        if (reply.to === candidate.to && reply.captured) {
          maxLoss = Math.max(maxLoss, PIECE_VALUES[reply.captured] * 9);
        }
      }
      score -= maxLoss;
    }
    chess.undo();

    if (score > bestScore) {
      bestScore = score;
      bestMoves = [candidate];
    } else if (Math.abs(score - bestScore) < 0.01) {
      bestMoves.push(candidate);
    }
  }

  return bestMoves[Math.floor(Math.random() * bestMoves.length)] || moves[0];
}

function createInitialChess(fenParam: string | null): Chess {
  if (fenParam) {
    try {
      return new Chess(fenParam);
    } catch {
      return new Chess();
    }
  }
  return new Chess();
}

const GamePage = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const mode = params.get("mode") === "computer" ? "computer" : "online";
  const level = params.get("level") === "casual" ? "casual" : "tactical";
  const requestedSide = params.get("side") === "b" ? "b" : "w";
  const initialFen = params.get("fen");

  const socket = mode === "online" ? UseSocket() : null;
  const { user, signOut } = useAuth();
  const [authOpen, setAuthOpen] = useState(false);

  const [chess, setChess] = useState(() => createInitialChess(initialFen));
  const [board, setBoard] = useState(() => chess.board());
  const [started, setStarted] = useState(mode === "computer");
  const [playerColor, setPlayerColor] = useState<"w" | "b">(
    mode === "computer" ? requestedSide : "w"
  );
  const [turn, setTurn] = useState<"w" | "b">(() => chess.turn());
  const [history, setHistory] = useState<Move[]>([]);
  const [lastMove, setLastMove] = useState<{ from: Square; to: Square } | null>(null);
  const [timeLeft, setTimeLeft] = useState<Record<"w" | "b", number>>({ w: 600, b: 600 });
  const [copiedPgn, setCopiedPgn] = useState(false);
  const [status, setStatus] = useState(() => {
    if (mode === "online") return "Ready to join matchmaking";
    return chess.turn() === requestedSide ? "Your move" : "Engine is thinking...";
  });

  const botThinking = useRef(false);
  const ledgerEndRef = useRef<HTMLDivElement | null>(null);

  const syncFromChess = useCallback((instance: Chess) => {
    setBoard(instance.board());
    setTurn(instance.turn());
    const verboseHistory = instance.history({ verbose: true });
    setHistory(verboseHistory);
    const last = verboseHistory[verboseHistory.length - 1];
    setLastMove(last ? { from: last.from, to: last.to } : null);
  }, []);

  const formatResultStatus = useCallback(
    (instance: Chess, activeSide: "w" | "b") => {
      if (instance.isCheckmate()) {
        const winner = instance.turn() === "w" ? "b" : "w";
        if (mode === "computer") {
          return winner === activeSide ? "Checkmate — you win" : "Checkmate — engine wins";
        }
        return winner === activeSide ? "Checkmate — you win" : "Checkmate — opponent wins";
      }
      if (instance.isStalemate()) return "Draw by stalemate";
      if (instance.isThreefoldRepetition()) return "Draw by repetition";
      if (instance.isInsufficientMaterial()) return "Draw — insufficient material";
      if (instance.isDraw()) return "Game drawn";
      if (instance.inCheck()) {
        return instance.turn() === activeSide ? "Check — your move" : "Check on opponent";
      }
      if (mode === "computer") {
        return instance.turn() === activeSide ? "Your move" : "Engine is thinking...";
      }
      return instance.turn() === activeSide ? "Your move" : "Opponent's move";
    },
    [mode]
  );

  // Trigger computer move when it's engine's turn
  const runComputerTurn = useCallback(
    (instance: Chess, humanSide: "w" | "b") => {
      if (botThinking.current || instance.isGameOver()) return;
      if (instance.turn() === humanSide) return;

      botThinking.current = true;
      setStatus("Engine is thinking...");

      window.setTimeout(() => {
        const chosen = pickComputerMove(instance, level);
        if (chosen) {
          instance.move(chosen);
          syncFromChess(instance);
        }
        botThinking.current = false;
        if (instance.isGameOver()) {
          setStarted(false);
        }
        setStatus(formatResultStatus(instance, humanSide));
      }, 450);
    },
    [formatResultStatus, level, syncFromChess]
  );

  // If computer mode starts with Black selected, engine opens immediately
  useEffect(() => {
    if (mode === "computer" && started && chess.turn() !== playerColor && !chess.isGameOver()) {
      runComputerTurn(chess, playerColor);
    }
  }, [mode, started, chess, playerColor, runComputerTurn]);

  // WebSocket message handling for live multiplayer
  useEffect(() => {
    if (!socket) return;
    socket.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        if (message.type === INIT_GAME) {
          const assigned: "w" | "b" = message.payload?.color === "b" ? "b" : "w";
          const fresh = new Chess();
          setChess(fresh);
          setBoard(fresh.board());
          setHistory([]);
          setLastMove(null);
          setPlayerColor(assigned);
          setStarted(true);
          setTurn("w");
          setTimeLeft({ w: 600, b: 600 });
          setStatus(assigned === "w" ? "Match started — your move" : "Match started — opponent opens");
        } else if (message.type === MOVE) {
          const move = message.payload?.move || message.payload;
          chess.move(move);
          syncFromChess(chess);
          setStatus(formatResultStatus(chess, playerColor));
        } else if (message.type === GAME_OVER) {
          setStarted(false);
          if (message.payload?.reason === "opponent_disconnected") {
            setStatus("Opponent disconnected");
          } else if (message.payload?.winner === "draw") {
            setStatus("Game drawn");
          } else {
            const winColor = message.payload?.winner === "w" ? "White" : "Black";
            setStatus(`Checkmate — ${winColor} wins`);
          }
        } else if (message.type === "waiting_for_opponent") {
          setStatus("Waiting in live queue...");
        } else if (message.type === "game_over") {
          setStatus("Opponent disconnected");
          setStarted(false);
        } else if (message.type === "invalid_move") {
          setStatus(message.payload?.message || "Invalid move");
        }
      } catch {
        setStatus("Received an invalid server message");
      }
    };
  }, [socket, chess, playerColor, formatResultStatus, syncFromChess]);

  // Countdown clock
  useEffect(() => {
    if (!started || chess.isGameOver()) return;
    const interval = window.setInterval(() => {
      setTimeLeft((current) => {
        const next = Math.max(0, current[turn] - 1);
        if (next === 0) {
          window.clearInterval(interval);
          setStarted(false);
          setStatus(`${turn === "w" ? "White" : "Black"} ran out of time`);
        }
        return { ...current, [turn]: next };
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [started, turn, chess]);

  // Auto-scroll move ledger
  useEffect(() => {
    ledgerEndRef.current?.scrollIntoView({ block: "nearest" });
  }, [history.length]);

  const afterLocalMove = () => {
    syncFromChess(chess);
    if (chess.isGameOver()) {
      setStarted(false);
      setStatus(formatResultStatus(chess, playerColor));
      return;
    }
    setStatus(formatResultStatus(chess, playerColor));
    if (mode === "computer") {
      runComputerTurn(chess, playerColor);
    }
  };

  const playOnline = () => {
    if (!socket || socket.readyState !== WebSocket.OPEN) return;
    socket.send(JSON.stringify({ type: INIT_GAME }));
    setStatus("Joining live queue...");
  };

  const restartComputerMatch = () => {
    botThinking.current = false;
    const fresh = createInitialChess(initialFen);
    setChess(fresh);
    setBoard(fresh.board());
    setHistory([]);
    setLastMove(null);
    setTurn(fresh.turn());
    setTimeLeft({ w: 600, b: 600 });
    setStarted(true);
    setStatus(fresh.turn() === playerColor ? "Your move" : "Engine is thinking...");
  };

  const resignMatch = () => {
    if (!started) return;
    setStarted(false);
    setStatus(
      mode === "computer"
        ? "You resigned — engine wins"
        : "You resigned from the match"
    );
  };

  const copyPgn = async () => {
    try {
      await navigator.clipboard.writeText(chess.pgn() || "*");
      setCopiedPgn(true);
      window.setTimeout(() => setCopiedPgn(false), 1800);
    } catch {
      /* clipboard unavailable */
    }
  };

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainder = seconds % 60;
    return `${minutes}:${remainder.toString().padStart(2, "0")}`;
  };

  // Captured pieces & material delta
  const { capturedByWhite, capturedByBlack, materialDiff } = useMemo(() => {
    const byW: PieceSymbol[] = [];
    const byB: PieceSymbol[] = [];
    let whiteSum = 0;
    let blackSum = 0;

    for (const m of history) {
      if (m.captured) {
        if (m.color === "w") {
          byW.push(m.captured);
          whiteSum += PIECE_VALUES[m.captured];
        } else {
          byB.push(m.captured);
          blackSum += PIECE_VALUES[m.captured];
        }
      }
    }
    return {
      capturedByWhite: byW,
      capturedByBlack: byB,
      materialDiff: whiteSum - blackSum,
    };
  }, [history]);

  // Pair moves into scorebook rows
  const movePairs = useMemo(() => {
    const rows: { num: number; white?: string; black?: string }[] = [];
    for (let i = 0; i < history.length; i += 2) {
      rows.push({
        num: i / 2 + 1,
        white: history[i]?.san,
        black: history[i + 1]?.san,
      });
    }
    return rows;
  }, [history]);

  const topColor: "w" | "b" = playerColor === "w" ? "b" : "w";
  const bottomColor: "w" | "b" = playerColor;
  const topCaptured = topColor === "w" ? capturedByWhite : capturedByBlack;
  const bottomCaptured = bottomColor === "w" ? capturedByWhite : capturedByBlack;
  const topAdvantage = topColor === "w" ? materialDiff : -materialDiff;
  const bottomAdvantage = bottomColor === "w" ? materialDiff : -materialDiff;

  const topLabel =
    mode === "computer"
      ? `Knightfall Engine (${level})`
      : "Online Opponent";
  const bottomLabel = user ? user.name : "You";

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
          <section className="board-stage-card" aria-label="Chess playing board">
            <div className="board-topbar">
              <div className="match-badge">
                <span className={`status-dot ${mode === "online" ? (started ? "live" : "") : "ready"}`} />
                {mode === "computer"
                  ? `CHESS · ENGINE (${level.toUpperCase()})`
                  : "CHESS · LIVE WEBSOCKET"}
              </div>
              <span className="staging-spec">
                Playing as {playerColor === "w" ? "White" : "Black"}
              </span>
            </div>

            <div className="board-seat-bar">
              <div className="seat-identity">
                <span className={`seat-swatch ${topColor === "w" ? "white" : "black"}`} />
                <span>{topLabel}</span>
              </div>
              <div className="captured-strip" aria-label="Opponent captured pieces">
                {topCaptured.map((piece, idx) => (
                  <span key={`${piece}-${idx}`} className="captured-piece-mini">
                    <ChessPiece color={bottomColor} type={piece} />
                  </span>
                ))}
                {topAdvantage > 0 && <span>+{topAdvantage}</span>}
              </div>
            </div>

            <ChessBoard
              chess={chess}
              board={board}
              socket={socket}
              setBoard={setBoard}
              playerColor={playerColor}
              disabled={!started || chess.turn() !== playerColor || chess.isGameOver()}
              lastMove={lastMove}
              onLocalMove={afterLocalMove}
            />

            <div className="board-seat-bar">
              <div className="seat-identity">
                <span className={`seat-swatch ${bottomColor === "w" ? "white" : "black"}`} />
                <span>{bottomLabel}</span>
              </div>
              <div className="captured-strip" aria-label="Your captured pieces">
                {bottomCaptured.map((piece, idx) => (
                  <span key={`${piece}-${idx}`} className="captured-piece-mini">
                    <ChessPiece color={topColor} type={piece} />
                  </span>
                ))}
                {bottomAdvantage > 0 && <span>+{bottomAdvantage}</span>}
              </div>
            </div>
          </section>

          <aside className="scorebook-panel" aria-label="Match controls and scorebook">
            <div>
              <p className="kicker">MATCH CLOCKS</p>
              <div className="clock-pair" style={{ marginTop: "var(--space-3)" }}>
                <div
                  className={`clock-cell ${turn === "w" && started ? "active" : ""} ${
                    timeLeft.w <= 30 ? "low" : ""
                  }`}
                >
                  <span className="clock-label">
                    <span>WHITE</span>
                    {turn === "w" && started && <span>TURN</span>}
                  </span>
                  <strong className="clock-value">{formatTime(timeLeft.w)}</strong>
                </div>

                <div
                  className={`clock-cell ${turn === "b" && started ? "active" : ""} ${
                    timeLeft.b <= 30 ? "low" : ""
                  }`}
                >
                  <span className="clock-label">
                    <span>BLACK</span>
                    {turn === "b" && started && <span>TURN</span>}
                  </span>
                  <strong className="clock-value">{formatTime(timeLeft.b)}</strong>
                </div>
              </div>
            </div>

            <div className="status-banner" aria-live="polite">
              <p className="kicker">STATUS</p>
              <h1 className="status-heading">{status}</h1>
              <p className="status-sub">
                {history.length === 0
                  ? "Select a piece to highlight legal destinations."
                  : `Ply ${history.length} · ${chess.inCheck() ? "King in check" : "10+0 Rapid"}`}
              </p>
            </div>

            <div className="ledger-wrap">
              <div className="ledger-head">
                <span>SCOREBOOK (SAN)</span>
                <button
                  type="button"
                  className="ledger-copy-btn"
                  onClick={copyPgn}
                  disabled={history.length === 0}
                >
                  {copiedPgn ? "Copied PGN" : "Copy PGN"}
                </button>
              </div>
              <div className="ledger-scroll" role="region" aria-label="Move notation history">
                {movePairs.length === 0 ? (
                  <div className="ledger-empty">No moves recorded yet.</div>
                ) : (
                  movePairs.map((row) => (
                    <div className="ledger-row" key={row.num}>
                      <span className="ledger-num">{row.num}.</span>
                      <span className="ledger-ply">{row.white || ""}</span>
                      <span className="ledger-ply">{row.black || ""}</span>
                    </div>
                  ))
                )}
                <div ref={ledgerEndRef} />
              </div>
            </div>

            <div className="panel-actions">
              {mode === "online" && !started && (
                <button
                  type="button"
                  className="btn btn-primary btn-full"
                  onClick={playOnline}
                  disabled={!socket || socket.readyState !== WebSocket.OPEN}
                >
                  {socket && socket.readyState === WebSocket.OPEN
                    ? "Find Online Opponent"
                    : "Connecting to Server..."}
                </button>
              )}

              {mode === "computer" && (
                <button
                  type="button"
                  className="btn btn-primary btn-full"
                  onClick={restartComputerMatch}
                >
                  New Engine Match
                </button>
              )}

              {started && (
                <button
                  type="button"
                  className="btn btn-ghost btn-full"
                  onClick={resignMatch}
                >
                  Resign Match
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

export default GamePage;
