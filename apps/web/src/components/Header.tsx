import { Link } from "react-router-dom";

export default function Header() {
  return (
    <header className="portal-header">
      <div className="portal-header__inner">
        <Link to="/" className="portal-logo">
          <span className="portal-logo__mark">ei</span>
          <span className="portal-logo__text">
            <strong>e-Innovation</strong>
            <small>Research platform</small>
          </span>
        </Link>

        <nav className="portal-nav" aria-label="Main navigation">
          <Link to="/" className="portal-nav__link">
            Roles
          </Link>
          <Link to="/gallery" className="portal-nav__link">
            Gallery
          </Link>
        </nav>
      </div>
    </header>
  );
}
