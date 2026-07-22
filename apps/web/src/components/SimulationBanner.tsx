import { DEMO_BANNER_TEXT, isSimulationMode } from "../simulation/config";

export default function SimulationBanner() {
  if (!isSimulationMode()) return null;

  return (
    <div className="simulation-banner" role="status">
      <strong>{DEMO_BANNER_TEXT}</strong>
    </div>
  );
}
