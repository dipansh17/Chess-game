import { useLocation, useNavigate } from "react-router-dom";
import UseTheme from "../hooks/UseTheme";
import { AuthUser } from "../hooks/UseAuth";
import { ChessPiece } from "./ChessPiece";

interface TopNavProps {
  user?: AuthUser | null;
  onOpenAuth?: () => void;
  actionLabel?: string;
  onAction?: () => void;
}

const ROOMS = [
  { label: "Lobby", path: "/" },
  { label: "Chess", path: "/game?mode=computer", matchPrefix: "/game" },
  { label: "Ludo", path: "/ludo", matchPrefix: "/ludo" },
  { label: "Snakes & Ladders", path: "/snake-ladder", matchPrefix: "/snake-ladder" },
];

export const TopNav = ({ user, onOpenAuth, actionLabel, onAction }: TopNavProps) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { theme, toggleTheme } = UseTheme();

  const isActive = (room: (typeof ROOMS)[number]) => {
    if (room.path === "/") return location.pathname === "/";
    return location.pathname.startsWith(room.matchPrefix || room.path);
  };

  return (
    <>
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <header className="top-nav">
        <div className="container top-nav-inner">
          <button
            type="button"
            className="brand-btn"
            onClick={() => navigate("/")}
            aria-label="Knightfall Lobby"
          >
            <span className="brand-mark" aria-hidden="true">
              <ChessPiece color="w" type="n" />
            </span>
            <span>Knightfall</span>
          </button>

          <nav className="nav-rooms" aria-label="Game rooms">
            {ROOMS.map((room) => (
              <button
                key={room.label}
                type="button"
                className="nav-room-link"
                aria-current={isActive(room) ? "page" : undefined}
                onClick={() => navigate(room.path)}
              >
                {room.label}
              </button>
            ))}
          </nav>

          <div className="nav-utilities">
            <button
              type="button"
              className="icon-btn"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
              title={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
            >
              {theme === "light" ? (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                </svg>
              ) : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
                </svg>
              )}
            </button>

            {actionLabel && onAction ? (
              <button type="button" className="account-btn" onClick={onAction}>
                {actionLabel}
              </button>
            ) : (
              onOpenAuth && (
                <button type="button" className="account-btn" onClick={onOpenAuth}>
                  {user?.avatar && <img className="account-avatar" src={user.avatar} alt="" />}
                  <span>{user ? user.name : "Sign in"}</span>
                </button>
              )
            )}
          </div>
        </div>
      </header>

      <nav className="mobile-room-bar" aria-label="Game rooms mobile">
        {ROOMS.map((room) => (
          <button
            key={room.label}
            type="button"
            className="nav-room-link"
            aria-current={isActive(room) ? "page" : undefined}
            onClick={() => navigate(room.path)}
          >
            {room.label}
          </button>
        ))}
      </nav>
    </>
  );
};
