// ============================================================================
// LIB / API — /dashboard/aging (Payload & Default Range)
// Purpose: Aging work orders payload generator and default 4-days-back date range
// ============================================================================

import { addDays, format } from "date-fns";
import {
  EXCLUDED_CONFLICT_ARTICLES,
  isExcludedConflictArticle,
  today,
  yesterday,
} from "@/modules/shared/work-orders/lib";

export { EXCLUDED_CONFLICT_ARTICLES, isExcludedConflictArticle };
export { isExcludedConflictArticle as isExcludedAgingArticle };

/**
 * Generate default date range for Aging work orders:
 * - from: 4 days before today (format yyyy-MM-dd)
 * - to: yesterday (format yyyy-MM-dd)
 */
export function defaultAgingDateRange(baseDate = new Date()) {
  return {
    from: format(addDays(baseDate, -4), "yyyy-MM-dd"),
    to: format(addDays(baseDate, -1), "yyyy-MM-dd"),
  };
}

/**
 * Generate request payload for Aging Work Orders.
 * POST https://liohd.travelio.com/v1/api/listWONewSedangDiRefactor
 */
export function createAgingPayload(filters = {}) {
  const defaultRange = defaultAgingDateRange();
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
    status: Array.isArray(filters.status) && filters.status.length ? filters.status : ["1", "2"],
    cluster_id,
    engginerId: filters.engineer || filters.engginerId || "",
    departmentInCharge: filters.department || filters.departmentInCharge || "",
    isInHouse: filters.isInHouse || "no",
    isPreComplete: filters.isPreComplete || "incomplete",
    from_date: filters.dateFrom || filters.fromDate || filters.from_date || defaultRange.from,
    to_date: filters.dateTo || filters.toDate || filters.to_date || defaultRange.to,
    skipCountPaging: 0,
    poStatus: filters.poStatus || "",
    pos_date: filters.posDate || filters.pos_date || tDate,
    limit: filters.limit !== undefined && filters.limit !== null ? String(filters.limit) : "",
    offset: Number(filters.offset || 0),
    sortBy: filters.sortBy || "",
    sortDirection: filters.sortDirection || "",
  };
}
