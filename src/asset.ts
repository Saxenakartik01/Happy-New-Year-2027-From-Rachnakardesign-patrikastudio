/** Resolves a public/ asset path cleanly under both `/` and nested Vite `--base` deployments. */
export function assetUrl(path: string): string {
  return `${import.meta.env.BASE_URL}${path.replace(/^\/+/, '')}`;
}

