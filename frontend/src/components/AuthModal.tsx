import { Dialog } from "./Dialog";
import { AuthUser } from "../hooks/UseAuth";

const BACKEND_HTTP = import.meta.env.VITE_API_URL || "https://chess-game-production-059fd9e6.up.railway.app";

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  user: AuthUser | null;
  onSignOut: () => void;
}

export const AuthModal = ({ open, onClose, user, onSignOut }: AuthModalProps) => {
  const signIn = (provider: "google" | "github" | "meta") => {
    window.location.href = `${BACKEND_HTTP}/auth/${provider}`;
  };

  return (
    <Dialog open={open} onClose={onClose} titleId="auth-dialog-title">
      <p className="kicker">PLAYER IDENTITY</p>
      <h2 id="auth-dialog-title" className="dialog-title">
        {user ? `Signed in as ${user.name}` : "Save your tabletop identity"}
      </h2>
      <p className="dialog-desc">
        {user
          ? "Your player profile is stored for match attribution across sessions."
          : "Connect an OAuth provider to carry your display name and avatar into live matches."}
      </p>

      <div className="provider-list">
        <button type="button" className="provider-btn" onClick={() => signIn("google")}>
          <span className="provider-badge" aria-hidden="true">G</span>
          <span>Continue with Google</span>
          <span aria-hidden="true">→</span>
        </button>
        <button type="button" className="provider-btn" onClick={() => signIn("github")}>
          <span className="provider-badge" aria-hidden="true">GH</span>
          <span>Continue with GitHub</span>
          <span aria-hidden="true">→</span>
        </button>
        <button type="button" className="provider-btn" onClick={() => signIn("meta")}>
          <span className="provider-badge" aria-hidden="true">M</span>
          <span>Continue with Meta</span>
          <span aria-hidden="true">→</span>
        </button>
      </div>

      {user && (
        <button
          type="button"
          className="btn btn-ghost btn-full"
          style={{ marginTop: "var(--space-4)" }}
          onClick={() => {
            onSignOut();
            onClose();
          }}
        >
          Sign out of session
        </button>
      )}
    </Dialog>
  );
};
