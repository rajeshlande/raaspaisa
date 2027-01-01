/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/react" />
interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string;
  readonly VITE_SUPABASE_PUBLISHABLE_KEY: string;
}
interface ImportMeta {
  readonly env: ImportMetaEnv;
}
/** App version from package.json, set at build time. */
declare const __APP_VERSION__: string;
/** Schema version this build expects, from the header of db/schema.sql. */
declare const __SCHEMA_VERSION__: string;
declare const __BUILD_ID__: string;
