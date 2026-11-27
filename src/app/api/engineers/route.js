import { withApiCrypto } from "@/lib/api/withApiCrypto";
import { authorizationHeaders, upstreamApi } from "@/lib/api/upstream";
import { getSession } from "@/lib/auth/session";
import { safeError } from "@/lib/security";
import { NextResponse } from "next/server";

const CACHE_TTL_MS = 5 * 60 * 1000;
let cachedEngineers = null;
let cachedExpiresAt = 0;

async function fetchEngineeringList(userId, headers) {
  const options = { headers, timeout: 10000 };
  const attempts = [
    () => upstreamApi.get(`/listEngineering?id=`, options),
    () => upstreamApi.get(`/listEngineering?id=${encodeURIComponent(userId)}`, options),
    () => upstreamApi.post(`/listEngineering?id=`, {}, options),
  ];

  for (const attempt of attempts) {
    try {
      const res = await attempt();
      const list =
        res.data?.data ||
        res.data?.payload?.data ||
        res.data?.payload ||
        res.data?.result ||
        res.data?.rows ||
        res.data?.list ||
        (Array.isArray(res.data) ? res.data : null);

      if (Array.isArray(list) && list.length > 0) {
        return list;
      }
    } catch {
      // try next attempt
    }
  }
  return [];
}

async function handleGET() {
  const session = await getSession();
  if (!session || !session.user || !session.user.id) {
    return NextResponse.json({ message: "Session expired." }, { status: 401 });
  }

  try {
    if (cachedEngineers && cachedExpiresAt > Date.now()) {
      return NextResponse.json({ success: true, data: cachedEngineers });
    }

    const rawList = await fetchEngineeringList(session.user.id, authorizationHeaders(session));
    const normalized = rawList
      .map((eng) => {
        const id = eng.id || eng.user_id || eng.engineer_id || null;
        const fullname = String(eng.fullname || eng.full_name || eng.name || "").trim();
        const username = String(eng.username || eng.user_name || "").trim();
        const name = fullname || username;
        const userType = String(eng.user_type || eng.userType || eng.type || "")
          .trim()
          .toLowerCase();
        return { id, name, fullname, username, userType };
      })
      .filter((eng) => eng.id && eng.name)
      .sort((a, b) => a.name.localeCompare(b.name));

    if (normalized.length > 0) {
      cachedEngineers = normalized;
      cachedExpiresAt = Date.now() + CACHE_TTL_MS;
    }

    return NextResponse.json({ success: true, data: normalized });
  } catch (error) {
    const safe = safeError(error);
    return NextResponse.json({ message: safe.message }, { status: safe.status });
  }
}

export const GET = withApiCrypto(handleGET);
