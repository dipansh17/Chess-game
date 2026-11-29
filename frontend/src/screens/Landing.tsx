import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { TopNav } from "../components/TopNav";
import { AuthModal } from "../components/AuthModal";
import { OpeningSpecimen } from "../components/OpeningSpecimen";
import { useAuth } from "../hooks/UseAuth";

const Landing = () => {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const [authOpen, setAuthOpen] = useState(false);

  const [matchMode, setMatchMode] = useState<"computer" | "online">("computer");
  const [engineLevel, setEngineLevel] = useState<"casual" | "tactical">("tactical");
  const [playerSide, setPlayerSide] = useState<"w" | "b">("w");

  const startStagedMatch = () => {
    if (matchMode === "online") {
      navigate("/game?mode=online");
    } else {
      navigate(`/game?mode=computer&level=${engineLevel}&side=${playerSide}`);
    }
  };

  return (
    <div className="app-shell">
      <TopNav user={user} onOpenAuth={() => setAuthOpen(true)} />

      <main id="main-content" className="lobby-main">
        {/* Asymmetric 5:7 Match Staging Hero */}
        <section className="hero-section">
          <div className="container hero-grid">
            <div className="hero-staging">
              <p className="kicker">TABLETOP STRATEGY SALON</p>
              <h1 className="hero-title">
                Play with <em>precision</em> and quiet focus.
              </h1>
              <p className="hero-lead">
                Live WebSocket chess, tactical local sparring, and classic parlor boards arranged like a tournament scorebook—free of visual noise.
              </p>

              <div className="staging-box" aria-label="Match staging">
                <div className="staging-header">
                  <span className="staging-label">Quick Match Setup</span>
                  <span className="staging-spec">
                    {matchMode === "online" ? "10:00 Rapid · Live Queue" : "10:00 Rapid · Local Engine"}
                  </span>
                </div>

                <div className="segmented-control" role="group" aria-label="Opponent type">
                  <button
                    type="button"
                    className="segment-btn"
                    aria-pressed={matchMode === "computer"}
                    onClick={() => setMatchMode("computer")}
                  >
                    Engine Sparring
                  </button>
                  <button
                    type="button"
                    className="segment-btn"
                    aria-pressed={matchMode === "online"}
                    onClick={() => setMatchMode("online")}
                  >
                    Live Multiplayer
                  </button>
                </div>

                {matchMode === "computer" ? (
                  <>
                    <div className="staging-options">
                      <span>Engine profile</span>
                      <div className="pill-group" role="group" aria-label="Engine difficulty">
                        <button
                          type="button"
                          className="choice-chip"
                          aria-pressed={engineLevel === "casual"}
                          onClick={() => setEngineLevel("casual")}
                        >
                          Casual
                        </button>
                        <button
                          type="button"
                          className="choice-chip"
                          aria-pressed={engineLevel === "tactical"}
                          onClick={() => setEngineLevel("tactical")}
                        >
                          Tactical
                        </button>
                      </div>
                    </div>

                    <div className="staging-options">
                      <span>Play as</span>
                      <div className="pill-group" role="group" aria-label="Piece color">
                        <button
                          type="button"
                          className="choice-chip"
                          aria-pressed={playerSide === "w"}
                          onClick={() => setPlayerSide("w")}
                        >
                          White
                        </button>
                        <button
                          type="button"
                          className="choice-chip"
                          aria-pressed={playerSide === "b"}
                          onClick={() => setPlayerSide("b")}
                        >
                          Black
                        </button>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="staging-options">
                    <span>Pairing protocol</span>
                    <span className="staging-spec">WebSocket queue · Auto color</span>
                  </div>
                )}

                <div className="staging-actions">
                  <button type="button" className="btn btn-primary" onClick={startStagedMatch}>
                    {matchMode === "online" ? "Enter Live Queue →" : "Start Chess Match →"}
                  </button>
                  <a className="btn btn-secondary" href="#rooms">
                    All Rooms
                  </a>
                </div>
              </div>
            </div>

            <OpeningSpecimen />
          </div>
        </section>

        {/* Tabletop Rooms: Featured Chess Salon + Parlor Annex */}
        <section id="rooms" className="rooms-section" aria-labelledby="rooms-heading">
          <div className="container">
            <div className="section-header">
              <div>
                <p className="kicker">TABLETOP DIRECTORY</p>
                <h2 id="rooms-heading" className="section-title">
                  Three boards, built for actual play
                </h2>
              </div>
              <p className="section-subtitle">
                Enter the main chess salon for rated-style clocks and algebraic notation, or switch to the parlor annex for Ludo and Snakes &amp; Ladders.
              </p>
            </div>

            <article className="salon-feature">
              <div className="salon-feature-main">
                <div>
                  <p className="kicker">PRIMARY ARENA</p>
                  <h3 className="salon-feature-title">Chess Salon</h3>
                  <p className="salon-feature-desc">
                    Full legal move validation via chess.js, Staunton vector pieces, algebraic SAN scorebook with PGN export, pawn promotion selection, and synchronized 10-minute match clocks.
                  </p>
                </div>

                <dl className="spec-grid">
                  <div className="spec-item">
                    <dt>Time Control</dt>
                    <dd>10 + 0 Rapid</dd>
                  </div>
                  <div className="spec-item">
                    <dt>Notation</dt>
                    <dd>Live SAN Ledger</dd>
                  </div>
                  <div className="spec-item">
                    <dt>Match Modes</dt>
                    <dd>WebSocket / Engine</dd>
                  </div>
                </dl>
              </div>

              <div className="salon-feature-actions">
                <button
                  type="button"
                  className="btn btn-primary btn-full"
                  onClick={() => navigate("/game?mode=computer&level=tactical&side=w")}
                >
                  Play vs Tactical Engine →
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-full"
                  onClick={() => navigate("/game?mode=online")}
                >
                  Find Online Opponent
                </button>
                <p className="salon-action-note">
                  Online matchmaking connects directly to the WebSocket game server.
                </p>
              </div>
            </article>

            <div className="parlor-ledger" aria-label="Parlor annex boards">
              <article className="parlor-entry">
                <div>
                  <div className="parlor-entry-head">
                    <h3 className="parlor-entry-title">Ludo</h3>
                    <span className="parlor-tag">2P Engine · 4P Local</span>
                  </div>
                  <p className="parlor-entry-desc">
                    15×15 classic cross-track board. Roll a six to deploy from yard, land on star sanctuaries, and race all four tokens into the central home column.
                  </p>
                </div>

                <div className="parlor-meta-row">
                  <span className="parlor-rules-summary">52-tile perimeter · Bonus roll on 6</span>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => navigate("/ludo")}
                  >
                    Open Ludo →
                  </button>
                </div>
              </article>

              <article className="parlor-entry">
                <div>
                  <div className="parlor-entry-head">
                    <h3 className="parlor-entry-title">Snakes &amp; Ladders</h3>
                    <span className="parlor-tag">100-Square Race</span>
                  </div>
                  <p className="parlor-entry-desc">
                    10×10 alternating-row board with mapped vector paths connecting every ladder climb and snake slide. Requires an exact die roll to reach square 100.
                  </p>
                </div>

                <div className="parlor-meta-row">
                  <span className="parlor-rules-summary">7 ladders · 7 snakes · Exact 100 finish</span>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => navigate("/snake-ladder")}
                  >
                    Open Board →
                  </button>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* Practical Player Reference */}
        <section className="reference-section" aria-label="Player reference">
          <div className="container reference-grid">
            <div className="reference-col">
              <h3>Keyboard &amp; Pointer</h3>
              <p>
                Select any piece with mouse or keyboard Tab + Enter. Legal destination squares and captures highlight immediately before committing a move.
              </p>
            </div>
            <div className="reference-col">
              <h3>Notation &amp; Export</h3>
              <p>
                Every chess ply is recorded in Standard Algebraic Notation alongside captured material counts, ready to copy as PGN when the game concludes.
              </p>
            </div>
            <div className="reference-col">
              <h3>Player Identity</h3>
              <p>
                Sign in with Google, GitHub, or Meta to carry your display name and avatar across browser sessions, or play immediately as a guest.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container site-footer-inner">
          <span>Knightfall Tabletop Strategy Salon</span>
          <span className="footer-meta">CHESS · LUDO · SNAKES &amp; LADDERS</span>
        </div>
      </footer>

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        user={user}
        onSignOut={signOut}
      />
    </div>
  );
};

export default Landing;
