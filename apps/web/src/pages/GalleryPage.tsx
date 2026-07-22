import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { GalleryEntry } from "@e-innovation/contracts";
import AppFooter from "../components/AppFooter";
import { apiGet } from "../lib/api";
import { isWebDemoMode } from "../lib/demo";
import { userFacingError } from "../lib/demoUi";

export default function GalleryPage() {
  const [entries, setEntries] = useState<GalleryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const result = await apiGet<{ entries: GalleryEntry[] }>("/gallery");
      setEntries(result.entries);
    } catch (err) {
      if (!isWebDemoMode()) {
        setError(userFacingError(err, "Gallery is temporarily unavailable."));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="page-shell">
      <header className="portal-header">
        <div className="portal-header__inner">
          <Link to="/" className="portal-logo">
            <span className="portal-logo__mark">ei</span>
            <span className="portal-logo__text">
              <strong>e-Innovation</strong>
              <small>Public gallery</small>
            </span>
          </Link>
          <Link to="/" className="reviewer-app__back">
            ← Back to roles
          </Link>
        </div>
      </header>

      <main className="page-main content-fade-in">
        <div className="welcome-card" style={{ marginBottom: 24 }}>
          <div className="welcome-card__profile">
            <div className="welcome-card__avatar" aria-hidden="true">
              G
            </div>
            <div className="welcome-card__info">
              <h2>Public Gallery</h2>
              <p className="welcome-card__subtitle">Published innovations — metadata only</p>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="loading-panel">
            <div className="loading-panel__spinner" aria-hidden="true" />
            <span>Loading published projects…</span>
          </div>
        ) : (
          <>
            {error && <div className="alert alert--error">{error}</div>}

            {entries.length === 0 ? (
              <div className="card">
                <h3>No published projects yet</h3>
                <p>
                  Complete the agency publish step to see FloodWatch IoT here. The full demo path
                  is Student → DOST → School → Gallery.
                </p>
                <Link to="/reviewer/agency" className="button">
                  Go to Agency review
                </Link>
              </div>
            ) : (
              <div className="gallery-grid">
                {entries.map((entry) => (
                  <article className="gallery-card" key={entry.id}>
                    <h3>{entry.title}</h3>
                    <p>{entry.approvedSummary}</p>
                    <p>
                      <span className="badge badge--success">{entry.implementationStatus}</span>
                    </p>
                    <p>
                      {entry.sectorTags.join(", ")} · {entry.region} · {entry.institution}
                    </p>
                    <p>Authors: {entry.displayAuthors.join(", ")}</p>
                  </article>
                ))}
              </div>
            )}
          </>
        )}
      </main>

      <AppFooter />
    </div>
  );
}
