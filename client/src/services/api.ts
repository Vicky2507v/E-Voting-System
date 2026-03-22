import axios from "axios";

export const apiBaseURL = import.meta.env.VITE_API_URL || "http://localhost:5001";

export const api = axios.create({
  baseURL: apiBaseURL,
  timeout: 15000,
});

export function setAuthToken(token: string | null) {
  if (token) api.defaults.headers.common.Authorization = `Bearer ${token}`;
  else delete api.defaults.headers.common.Authorization;
}

export async function downloadAuthenticatedPdf(path: string, filename: string) {
  const res = await api.get(path, { responseType: "blob" });
  const blob = res.data as Blob;
  if (blob.type && blob.type.includes("application/json")) {
    const text = await blob.text();
    const data = JSON.parse(text) as { message?: string };
    throw new Error(data.message || "Download failed");
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
