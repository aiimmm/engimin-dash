// ============================================================================
// LIB / API — /dashboard/action-dates (Payload Generator)
// Purpose: Payload generator for action dates work order queries
// Description: Queries work orders based on actionDate_from and actionDate_to
// ============================================================================

import { today, yesterday } from "@/modules/shared/work-orders/lib";

/**
 * Generate request payload for Action Dates Work Orders.
 */
export function createActionDatesPayload(filters = {}) {
  const yDate = yesterday();
  const tDate = today();
  const rawCluster = filters.cluster_id || filters.cluster;
  let cluster_id = [];
  if (Array.isArray(rawCluster)) {
    cluster_id = rawCluster
      .flatMap((c) => (typeof c === "string" && c.includes(",") ? c.split(",") : c))
      .map((c) => String(c).trim())
      .filter(Boolean)
      .map((c) => (isNaN(Number(c)) ? c : Number(c)));
  } else if (rawCluster !== undefined && rawCluster !== null && rawCluster !== "") {
    const str = String(rawCluster).trim();
    if (str.includes(",")) {
      cluster_id = str
        .split(",")
        .map((c) => c.trim())
        .filter(Boolean)
        .map((c) => (isNaN(Number(c)) ? c : Number(c)));
    } else {
      cluster_id = [isNaN(Number(str)) ? str : Number(str)];
    }
  }

  return {
    status: filters.status?.length ? filters.status : ["1", "2"],
    cluster_id,
    engginerId: filters.engineer || "",
    departmentInCharge: filters.department || "",
    actionDate_from: filters.dateFrom || filters.actionDate_from || yDate,
    actionDate_to: filters.dateTo || filters.actionDate_to || yDate,
    skipCountPaging: 0,
    poStatus: "",
    pos_date: filters.posDate || filters.pos_date || tDate,
    limit: filters.limit ?? "",
    offset: Number(filters.offset || 0),
  };
}
