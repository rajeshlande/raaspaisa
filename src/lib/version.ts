/** Versions shown in the app. Set at build time; see vite.config.ts. */
export const APP_VERSION: string = __APP_VERSION__;
export const SCHEMA_VERSION: string = __SCHEMA_VERSION__;
/** Commit the build came from; "-dirty" means uncommitted changes were built. */
export const BUILD_ID: string = __BUILD_ID__;

/** Compares dotted numeric versions such as "0.10.0". Returns <0, 0, or >0. */
export function compareVersions(a: string, b: string): number {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
}
