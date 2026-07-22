import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { loadDraft } from "../../lib/student/draft";

async function sha256Hex(value: string): Promise<string> {
  const data = new TextEncoder().encode(value);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export default function StudentIntegrityPage() {
  const [digest, setDigest] = useState<string | null>(null);
  const [metadataPreview, setMetadataPreview] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      const draft = await loadDraft();
      if (!draft?.pdfSha256) return;

      const metadata = {
        title: draft.title,
        shortDescription: draft.shortDescription,
        longDescription: draft.motivation,
        institution: draft.institution,
        status: draft.status,
        sectorTags: draft.sectorTags,
        projectTypeTags: draft.projectTypeTags,
        visibility: draft.visibility,
        pdfSha256: draft.pdfSha256,
      };
      setMetadataPreview(JSON.stringify(metadata, null, 2));
      const combined = await sha256Hex(`${draft.pdfSha256}:${JSON.stringify(metadata)}`);
      setDigest(combined);
    })();
  }, []);

  return (
    <>
      <h1 className="student-page-title">Integrity Receipt</h1>
      <p className="student-page-subtitle">
        Stage 3 — hash of PDF digest + metadata. No eGovChain; demo receipt only.
      </p>

      <div className="student-banner student-banner--demo">
        Integrity receipt (demo) — SHA-256 digest for authorship attribution evidence.
        Not a blockchain anchor.
      </div>

      <div className="student-card student-card--receipt">
        <p className="student-card-title">Authorship digest (demo)</p>
        <p style={{ fontSize: 11, wordBreak: "break-all" }}>
          {digest ?? "Complete Stage 1 draft with PDF to generate digest…"}
        </p>
        {metadataPreview && (
          <>
            <p className="student-card-title" style={{ marginTop: 12 }}>
              Metadata hashed (not stored on-chain)
            </p>
            <pre style={{ fontSize: 10, whiteSpace: "pre-wrap", margin: 0 }}>
              {metadataPreview}
            </pre>
          </>
        )}
        <p style={{ marginTop: 12, fontSize: 12, color: "#64748b" }}>
          Timestamp: {new Date().toISOString()} · Receipt type: local demo
        </p>
      </div>

      <Link to="/student/submission" className="student-link">
        ← Back to signing
      </Link>
    </>
  );
}
