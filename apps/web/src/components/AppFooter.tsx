import { Link } from "react-router-dom";

export default function AppFooter() {
  return (
    <footer className="app-footer">
      <div className="app-footer__inner">
        <nav className="app-footer__links" aria-label="Secondary links">
          <Link to="/gallery">Public gallery</Link>
        </nav>
        <p className="app-footer__copy">e-Innovation · DICT eGov hackathon demo</p>
      </div>
    </footer>
  );
}
