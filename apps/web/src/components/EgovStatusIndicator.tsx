import { useEffect, useState } from "react";
import { apiGet } from "../lib/api";
import { isWebDemoMode } from "../lib/demo";
import { isSimulationMode } from "../simulation/config";

type PublicConfig = {
  liveApiEnabled?: boolean;
  demoMode?: boolean;
};

export default function EgovStatusIndicator() {
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isSimulationMode()) {
      setLoading(false);
      return;
    }
    apiGet<PublicConfig>("/config/public")
      .then((config) => {
        const live = Boolean(config.liveApiEnabled) && !isWebDemoMode() && !config.demoMode;
        setConnected(live);
      })
      .catch(() => setConnected(false))
      .finally(() => setLoading(false));
  }, []);

  if (isSimulationMode() || loading) return null;

  return (
    <span
      className={`egov-status${connected ? " egov-status--live" : ""}`}
      title={connected ? "Live eGov API calls succeeding" : "Demo or offline mode"}
    >
      <span className="egov-status__dot" aria-hidden="true" />
      {connected ? "Connected to eGov" : "Demo mode"}
    </span>
  );
}
