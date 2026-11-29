import { Chess, Color, Move, PieceSymbol, Square } from "chess.js";
import { useMemo, useState } from "react";
import { ChessPiece, getPieceLabel } from "./ChessPiece";
import { Dialog } from "./Dialog";

type Board = ({ square: Square; type: PieceSymbol; color: Color } | null)[][];

interface ChessBoardProps {
  chess: Chess;
  board: Board;
  socket: WebSocket | null;
  setBoard: React.Dispatch<React.SetStateAction<Board>>;
  playerColor?: "w" | "b";
  disabled?: boolean;
  lastMove?: { from: Square; to: Square } | null;
  onLocalMove?: (move: Move) => void;
}

const PROMO_PIECES: { type: "q" | "r" | "b" | "n"; label: string }[] = [
  { type: "q", label: "Queen" },
  { type: "r", label: "Rook" },
  { type: "b", label: "Bishop" },
  { type: "n", label: "Knight" },
];

const ChessBoard = ({
  chess,
  board,
  socket,
  setBoard,
  playerColor = "w",
  disabled = false,
  lastMove = null,
  onLocalMove,
}: ChessBoardProps) => {
  const [from, setFrom] = useState<Square | null>(null);
  const [targets, setTargets] = useState<Set<string>>(new Set());
  const [pendingPromotion, setPendingPromotion] = useState<{
    from: Square;
    to: Square;
  } | null>(null);

  const rows = useMemo(() => {
    const copy = board.map((row) => [...row]);
    return playerColor === "b" ? copy.reverse().map((row) => row.reverse()) : copy;
  }, [board, playerColor]);

  const checkedKingSquare = useMemo(() => {
    if (!chess.inCheck()) return null;
    const turnColor = chess.turn();
    for (const row of board) {
      for (const cell of row) {
        if (cell && cell.type === "k" && cell.color === turnColor) {
          return cell.square;
        }
      }
    }
    return null;
  }, [board, chess]);

  const commitMove = (source: Square, target: Square, promotion: "q" | "r" | "b" | "n" = "q") => {
    try {
      const applied = chess.move({ from: source, to: target, promotion });
      if (applied) {
        setBoard(chess.board());
        socket?.send(
          JSON.stringify({
            type: "move",
            payload: { move: { from: source, to: target, promotion } },
          })
        );
        onLocalMove?.(applied);
      }
    } catch {
      /* illegal moves are ignored */
    }
    setFrom(null);
    setTargets(new Set());
  };

  const handleSquareClick = (name: Square, square: { square: Square; type: PieceSymbol; color: Color } | null) => {
    if (disabled) return;

    if (!from) {
      if (!square || square.color !== playerColor) return;
      setFrom(name);
      setTargets(new Set(chess.moves({ square: name, verbose: true }).map((m) => m.to)));
      return;
    }

    if (from === name) {
      setFrom(null);
      setTargets(new Set());
      return;
    }

    if (square && square.color === playerColor) {
      setFrom(name);
      setTargets(new Set(chess.moves({ square: name, verbose: true }).map((m) => m.to)));
      return;
    }

    const legalFromSquare = chess.moves({ square: from, verbose: true });
    const matching = legalFromSquare.filter((m) => m.to === name);
    if (!matching.length) {
      setFrom(null);
      setTargets(new Set());
      return;
    }

    if (matching.some((m) => m.promotion)) {
      setPendingPromotion({ from, to: name });
      return;
    }

    commitMove(from, name);
  };

  return (
    <>
      <div className="chess-board-frame" role="grid" aria-label="Chess board">
        {rows.map((row, i) => (
          <div className="chess-row" role="row" key={i}>
            {row.map((square, j) => {
              const file = playerColor === "b" ? 7 - j : j;
              const rank = playerColor === "b" ? i + 1 : 8 - i;
              const fileChar = String.fromCharCode(97 + file);
              const name = `${fileChar}${rank}` as Square;
              const isSelected = from === name;
              const isTarget = targets.has(name);
              const isLastMove =
                lastMove !== null && (lastMove.from === name || lastMove.to === name);
              const isInCheck = checkedKingSquare === name;

              return (
                <button
                  type="button"
                  key={name}
                  role="gridcell"
                  aria-label={
                    square
                      ? `${name}, ${getPieceLabel(square.color, square.type)}${isTarget ? ", legal capture" : ""}`
                      : `${name}, empty${isTarget ? ", legal destination" : ""}`
                  }
                  aria-pressed={isSelected}
                  disabled={disabled}
                  className={`chess-square ${(i + j) % 2 === 0 ? "light" : "dark"} ${
                    isLastMove ? "last-move" : ""
                  } ${isSelected ? "selected" : ""} ${isInCheck ? "in-check" : ""}`}
                  onClick={() => handleSquareClick(name, square)}
                >
                  {j === 0 && <span className="coord-rank">{rank}</span>}
                  {i === 7 && <span className="coord-file">{fileChar}</span>}

                  {isTarget && (
                    <span
                      className={square ? "legal-capture-ring" : "legal-dot"}
                      aria-hidden="true"
                    />
                  )}

                  {square && (
                    <span className="piece-svg-wrap">
                      <ChessPiece color={square.color} type={square.type} />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      <Dialog
        open={pendingPromotion !== null}
        onClose={() => {
          setPendingPromotion(null);
          setFrom(null);
          setTargets(new Set());
        }}
        titleId="promotion-dialog-title"
      >
        <p className="kicker">PAWN PROMOTION</p>
        <h2 id="promotion-dialog-title" className="dialog-title">
          Choose promotion piece
        </h2>
        <p className="dialog-desc">
          Select which piece replaces your pawn on {pendingPromotion?.to}.
        </p>
        <div className="promotion-grid">
          {PROMO_PIECES.map(({ type, label }) => (
            <button
              key={type}
              type="button"
              className="promotion-choice"
              aria-label={`Promote to ${label}`}
              onClick={() => {
                if (pendingPromotion) {
                  commitMove(pendingPromotion.from, pendingPromotion.to, type);
                  setPendingPromotion(null);
                }
              }}
            >
              <div style={{ width: "44px", height: "44px" }}>
                <ChessPiece color={playerColor} type={type} />
              </div>
              <span>{label}</span>
            </button>
          ))}
        </div>
      </Dialog>
    </>
  );
};

export default ChessBoard;
