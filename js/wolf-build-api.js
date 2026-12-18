// Test environment only. No production fallback.
export const WOLF_BUILD_API = "https://muuljcthjwwcmahyryry.supabase.co/functions/v1/wolf-build-api";
export async function wolfBuildRequest(action, building) {
  const initData = window.Telegram?.WebApp?.initData;
  if (!initData) throw new Error("Telegram authentication required");
  const response = await fetch(WOLF_BUILD_API, {
    method: "POST",
    headers: {"Content-Type":"application/json"},
    cache: "no-store",
    body: JSON.stringify({action, building, initData})
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "Request failed");
  return result;
}
export const loadHoldings = () => wolfBuildRequest("snapshot");
export const loadFangRanking = () => wolfBuildRequest("ranking");
export const startConstruction = building => wolfBuildRequest("start", building);
