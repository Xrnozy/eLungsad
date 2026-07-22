export { DEMO_BANNER_TEXT, isSimulationMode } from "../simulation/config";
import { isSimulationMode } from "../simulation/config";

export function isWebDemoMode(): boolean {
  return isSimulationMode();
}
