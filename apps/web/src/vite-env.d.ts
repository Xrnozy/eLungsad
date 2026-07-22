/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
  readonly VITE_SIMULATION_MODE?: string;
  readonly VITE_EGOV_CLIENT_ID?: string;
  readonly VITE_SSO_REDIRECT_TARGET?: string;
  readonly VITE_DEMO_MODE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
