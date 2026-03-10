export function resolveAssetUrl(assetPath?: string) {
  if (!assetPath) return "";
  if (assetPath.startsWith("http://") || assetPath.startsWith("https://")) return assetPath;
  const rawBase = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/+$/, "");
  const base = rawBase.endsWith("/api") ? rawBase.slice(0, -4) : rawBase;
  const normalizedPath = assetPath.startsWith("/") ? assetPath : `/${assetPath}`;
  return `${base}${normalizedPath}`;
}
