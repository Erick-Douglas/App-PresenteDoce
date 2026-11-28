import { handleGateway } from "../server/storeGateway.js";
export const maxDuration = 30;
function environment() {
  if (process.env.VERCEL_ENV !== "preview")
    return {
      url: process.env.VITE_CATALOG_SUPABASE_URL || process.env.VITE_SUPABASE_URL,
      publicKey: process.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    };
  const url = process.env.VITE_PREVIEW_SUPABASE_URL?.replace(/\/$/, "");
  if (url === "https://gpwcuuqsvnsqudghkylb.supabase.co") return {};
  return { url, publicKey: process.env.VITE_PREVIEW_SUPABASE_PUBLISHABLE_KEY };
}
export function POST(request: Request) {
  return handleGateway(request, environment());
}

export function GET() {
 const { url, publicKey } = environment();
 const configured = /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url || "") && publicKey?.startsWith("sb_publishable_");
 return Response.json({ready:configured,method:'POST'},{status:configured?405:503,headers:{'Cache-Control':'no-store'}});
}
