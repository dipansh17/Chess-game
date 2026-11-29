import { useMemo, useState } from "react";
import { Chess, Square } from "chess.js";
import { useNavigate } from "react-router-dom";
import { ChessPiece, getPieceLabel } from "./ChessPiece";

interface OpeningPreset {
  id: string;
  name: string;
  eco: string;
  summary: string;
  moves: string[];
}

const OPENINGS: OpeningPreset[] = [
  {
    id: "ruy",
    name: "Ruy López",
    eco: "ECO C60",
    summary:
      "White develops rapidly and challenges Black's c6 knight, exerting long-term pressure on the central e5 pawn.",
    moves: ["e4", "e5", "Nf3", "Nc6", "Bb5", "a6", "Ba4", "Nf6"],
  },
  {
    id: "qg",
    name: "Queen's Gambit",
    eco: "ECO D30",
    summary:
      "A classical flank challenge to Black's d5 anchor, trading wing space for central influence and piece activity.",
    moves: ["d4", "d5", "c4", "e6", "Nc3", "Nf6", "Bg5", "Be7"],
  },
  {
    id: "najdorf",
    name: "Sicilian Najdorf",
    eco: "ECO B90",
    summary:
      "Asymmetric counter-attacking setup. Black controls b5 with ...a6 before contesting the center.",
    moves: ["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "a6"],
  },
];

export const OpeningSpecimen = () => {
  const navigate = useNavigate();
  const [presetIndex, setPresetIndex] = useState(0);
  const [ply, setPly] = useState(4);
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);

  const preset = OPENINGS[presetIndex];

  const { board, lastMove, legalTargets, fen, turn } = useMemo(() => {
    const engine = new Chess();
    let last: { from: Square; to: Square } | null = null;
    const clampedPly = Math.min(ply, preset.moves.length);
    for (let i = 0; i < clampedPly; i++) {
      const applied = engine.move(preset.moves[i]);
      if (applied) {
        last = { from: applied.from, to: applied.to };
      }
    }
    const targets = selectedSquare
      ? new Set(engine.moves({ square: selectedSquare, verbose: true }).map((m) => m.to))
      : new Set<string>();
    return {
      board: engine.board(),
      lastMove: last,
      legalTargets: targets,
      fen: engine.fen(),
      turn: engine.turn(),
    };
  }, [preset, ply, selectedSquare]);

  const selectPreset = (idx: number) => {
    setPresetIndex(idx);
    setPly(Math.min(4, OPENINGS[idx].moves.length));
    setSelectedSquare(null);
  };

  return (
    <section className="specimen-panel" aria-label="Interactive opening study board">
      <div className="specimen-topbar">
        <div className="specimen-tabs" role="tablist" aria-label="Opening lines">
          {OPENINGS.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={idx === presetIndex}
              className="specimen-tab"
              onClick={() => selectPreset(idx)}
            >
              {item.name}
            </button>
          ))}
        </div>
        <span className="specimen-eco">{preset.eco}</span>
      </div>

      <div className="specimen-body">
        <div className="specimen-board-wrap">
          <div className="chess-board-frame mini" role="grid" aria-label={`${preset.name} board preview`}>
            {board.map((row, rIdx) => (
              <div className="chess-row" role="row" key={rIdx}>
                {row.map((cell, cIdx) => {
                  const sqName = `${String.fromCharCode(97 + cIdx)}${8 - rIdx}` as Square;
                  const isLight = (rIdx + cIdx) % 2 === 0;
                  const isLast = lastMove && (lastMove.from === sqName || lastMove.to === sqName);
                  const isSelected = selectedSquare === sqName;
                  const isTarget = legalTargets.has(sqName);

                  return (
                    <button
                      key={sqName}
                      type="button"
                      className={`chess-square ${isLight ? "light" : "dark"} ${isLast ? "last-move" : ""} ${isSelected ? "selected" : ""}`}
                      aria-label={
                        cell ? `${sqName}, ${getPieceLabel(cell.color, cell.type)}` : `${sqName}, empty`
                      }
                      onClick={() => {
                        if (selectedSquare === sqName) {
                          setSelectedSquare(null);
                        } else if (cell && cell.color === turn) {
                          setSelectedSquare(sqName);
                        } else {
                          setSelectedSquare(null);
                        }
                      }}
                    >
                      {rIdx === 7 && <span className="coord-file">{String.fromCharCode(97 + cIdx)}</span>}
                      {cIdx === 0 && <span className="coord-rank">{8 - rIdx}</span>}
                      {isTarget && (
                        <span className={cell ? "legal-capture-ring" : "legal-dot"} aria-hidden="true" />
                      )}
                      {cell && (
                        <span className="piece-svg-wrap">
                          <ChessPiece color={cell.color} type={cell.type} />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        <div className="specimen-notes">
          <div>
            <h2 className="specimen-title">{preset.name}</h2>
            <p className="specimen-summary">{preset.summary}</p>
            <div className="specimen-moves" aria-label="Opening moves">
              <button
                type="button"
                className="ply-btn"
                aria-current={ply === 0 ? "step" : undefined}
                onClick={() => {
                  setPly(0);
                  setSelectedSquare(null);
                }}
              >
                Start
              </button>
              {preset.moves.map((san, idx) => {
                const moveNumber = Math.floor(idx / 2) + 1;
                const prefix = idx % 2 === 0 ? `${moveNumber}.` : "";
                return (
                  <button
                    key={`${san}-${idx}`}
                    type="button"
                    className="ply-btn"
                    aria-current={ply === idx + 1 ? "step" : undefined}
                    onClick={() => {
                      setPly(idx + 1);
                      setSelectedSquare(null);
                    }}
                  >
                    {prefix}
                    {san}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="specimen-controls">
              <div style={{ display: "flex", gap: "var(--space-1)" }}>
                <button
                  type="button"
                  className="choice-chip"
                  disabled={ply === 0}
                  onClick={() => {
                    setPly((p) => Math.max(0, p - 1));
                    setSelectedSquare(null);
                  }}
                  aria-label="Previous move"
                >
                  ← Prev
                </button>
                <button
                  type="button"
                  className="choice-chip"
                  disabled={ply === preset.moves.length}
                  onClick={() => {
                    setPly((p) => Math.min(preset.moves.length, p + 1));
                    setSelectedSquare(null);
                  }}
                  aria-label="Next move"
                >
                  Next →
                </button>
              </div>

              <button
                type="button"
                className="choice-chip"
                onClick={() =>
                  navigate(`/game?mode=computer&fen=${encodeURIComponent(fen)}`)
                }
              >
                Spar from here →
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
