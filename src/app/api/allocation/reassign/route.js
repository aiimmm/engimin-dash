import { withApiCrypto } from "@/lib/api/withApiCrypto";
import { authorizationHeaders, upstreamApi } from "@/lib/api/upstream";
import { getSession } from "@/lib/auth/session";
import { safeError } from "@/lib/security";
import { today } from "@/modules/shared/work-orders/lib";
import { NextResponse } from "next/server";

function jakartaDateTimeNow() {
  const parts = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(new Date());
  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${map.year}-${map.month}-${map.day} ${map.hour}:${map.minute}:${map.second}`;
}

async function handlePOST(request) {
  const session = await getSession();
  if (!session || !session.user || !session.user.id) {
    return NextResponse.json({ message: "Session expired." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { idReassign = [], idEngineer, nameEngineer } = body;

    const ids = Array.isArray(idReassign) ? idReassign.map(Number).filter(Boolean) : [];
    if (ids.length === 0) {
      return NextResponse.json(
        { message: "Pilih minimal satu task untuk di-reassign." },
        { status: 400 },
      );
    }
    if (!idEngineer || !nameEngineer) {
      return NextResponse.json(
        { message: "Pilih engineer tujuan terlebih dahulu." },
        { status: 400 },
      );
    }

    const updatedUser = session.user?.name || session.user?.username || "User";
    const payload = {
      idReassign: ids,
      idEngineer: Number(idEngineer),
      nameEngineer: String(nameEngineer),
      updated_id: String(session.user.id),
      updated_user: updatedUser,
      pos_date: today(),
      updated_time: jakartaDateTimeNow(),
    };

    const response = await upstreamApi.post(
      `/reassignTask?id=${encodeURIComponent(session.user.id)}`,
      payload,
      { headers: authorizationHeaders(session), timeout: 30000 },
    );

    return NextResponse.json({ success: true, data: response.data });
  } catch (error) {
    const safe = safeError(error);
    return NextResponse.json({ message: safe.message }, { status: safe.status });
  }
}

export const POST = withApiCrypto(handlePOST);
