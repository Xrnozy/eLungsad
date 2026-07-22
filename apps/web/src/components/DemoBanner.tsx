import { DEMO_BANNER_TEXT } from "../lib/demo";

export default function DemoBanner() {
  return (
    <div className="demo-banner" role="status">
      <strong>{DEMO_BANNER_TEXT}</strong>
    </div>
  );
}
