import { Link, useLocation } from "react-router-dom";
import type { ReactNode } from "react";
import { DEMO_BANNER_TEXT } from "../lib/demo";
import "../styles/portal.css";

export type PortalCard = {
  title: string;
  subtitle: string;
  description: string;
  to: string;
  icon?: string;
};

export type PortalId = "school" | "dost" | "ereport";

type PortalLayoutProps = {
  portalId: PortalId;
  portalTitle: string;
  portalSubtitle: string;
  userName: string;
  userEmail: string;
  userRole: string;
  catalogTitle: string;
  cards?: PortalCard[];
  showDemoBanner?: boolean;
  welcomeActions?: ReactNode;
  children?: ReactNode;
  breadcrumb?: ReactNode;
};

const PORTAL_META: Record<
  PortalId,
  { logo: string; basePath: string; accent: string }
> = {
  school: { logo: "SCH", basePath: "/portal/school", accent: "#1d4ed8" },
  dost: { logo: "DST", basePath: "/portal/dost", accent: "#1d4ed8" },
  ereport: { logo: "eR", basePath: "/portal/ereport", accent: "#1d4ed8" },
};

export default function PortalLayout({
  portalId,
  portalTitle,
  portalSubtitle,
  userName,
  userEmail,
  userRole,
  catalogTitle,
  cards,
  showDemoBanner = true,
  welcomeActions,
  children,
  breadcrumb,
}: PortalLayoutProps) {
  const location = useLocation();
  const meta = PORTAL_META[portalId];
  const initial = userName.charAt(0).toUpperCase();
  const isHome = location.pathname === meta.basePath;

  return (
    <div className="portal-root">
      {showDemoBanner && (
        <div className="portal-demo-banner" role="status">
          <strong>{DEMO_BANNER_TEXT}</strong>
        </div>
      )}

      <header className="portal-header">
        <div className="portal-header-inner">
          <Link to={meta.basePath} className="portal-brand">
            <div className="portal-logo" style={{ background: meta.accent }}>
              {meta.logo}
            </div>
            <div className="portal-brand-text">
              <span className="portal-brand-title">{portalTitle}</span>
              <span className="portal-brand-sub">{portalSubtitle}</span>
            </div>
          </Link>

          <nav className="portal-nav" aria-label="Portal navigation">
            <Link
              to={meta.basePath}
              className={isHome ? "active" : undefined}
            >
              Home
            </Link>
            <Link to={`${meta.basePath}#profile`}>Profile</Link>
          </nav>

          <div className="portal-user">
            <span className="portal-user-name">{userName}</span>
            <Link to="/" className="portal-signout">
              Sign out
            </Link>
          </div>
        </div>
      </header>

      <main className="portal-main">
        {breadcrumb && <div className="portal-breadcrumb">{breadcrumb}</div>}

        <section className="portal-welcome" id="profile">
          <div className="portal-avatar" aria-hidden="true">
            {initial}
          </div>
          <div className="portal-welcome-body">
            <span className="portal-welcome-role">{userRole}</span>
            <h1>Welcome, {userName}</h1>
            <p className="portal-welcome-email">{userEmail}</p>
            {welcomeActions && (
              <div className="portal-welcome-actions">{welcomeActions}</div>
            )}
          </div>
        </section>

        {cards && cards.length > 0 && (
          <section>
            <h2 className="portal-section-title">{catalogTitle}</h2>
            <div className="portal-grid">
              {cards.map((card) => (
                <Link key={card.to} to={card.to} className="portal-card">
                  <div className="portal-card-icon">{card.icon ?? "•"}</div>
                  <h3 className="portal-card-title">{card.title}</h3>
                  <p className="portal-card-subtitle">{card.subtitle}</p>
                  <p className="portal-card-desc">{card.description}</p>
                </Link>
              ))}
            </div>
          </section>
        )}

        {children && <div className="portal-content">{children}</div>}
      </main>
    </div>
  );
}
