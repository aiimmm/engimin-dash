// ============================================================================
// LIB / API — /dashboard/action-dates (Stats Calculator)
// Purpose: Department, engineer assignment, and unit statistics calculation for Action Dates
// ============================================================================

import { getDepartmentCategory } from "@/modules/shared/work-orders/lib";

/**
 * Calculate statistics counters for Action Dates work orders.
 * @param {Array} rows - List of normalized work orders
 * @returns {Object} Calculated stats object
 */
export function calculateActionDatesStats(rows = []) {
  const genIds = new Set();
  let assigned = 0;
  let unassigned = 0;
  const dics = {
    Engineering: 0,
    ORM: 0,
    Operational: 0,
    CS: 0,
    Traveliomart: 0,
    TechnicalAuditor: 0,
    AdminInventory: 0,
    UnassignedDIC: 0,
  };

  rows.forEach((row) => {
    // Unique Unit calculation
    const genId = String(
      row.roomCode || row.roomcode || row.room_code || row.genId || row.gen_id || "",
    ).trim();
    const unitKey =
      genId && genId !== "—" && genId !== "-"
        ? genId
        : row.towerName && row.roomName
          ? `${row.towerName} - ${row.roomName}`
          : row.unit || row.id;
    if (unitKey && unitKey !== "—" && unitKey !== "-") {
      genIds.add(unitKey);
    }

    // Engineer assignment calculation
    const eng = String(row.engineer ?? "")
      .trim()
      .toLowerCase();
    const isUnassigned =
      !eng || eng === "—" || eng === "-" || eng === "null" || eng.includes("unassigned");
    if (isUnassigned) {
      unassigned += 1;
    } else {
      assigned += 1;
    }

    // Department In Charge calculation
    const category = getDepartmentCategory(row.department || row.department_in_charge);
    if (category === "Engineering") dics.Engineering += 1;
    else if (category === "ORM") dics.ORM += 1;
    else if (category === "Operational") dics.Operational += 1;
    else if (category === "CS") dics.CS += 1;
    else if (category === "Traveliomart") dics.Traveliomart += 1;
    else if (category === "Technical Auditor") dics.TechnicalAuditor += 1;
    else if (category === "Admin Inventory") dics.AdminInventory += 1;
    else dics.UnassignedDIC += 1;
  });

  return {
    Total: rows.length,
    TotalUnit: genIds.size,
    Assigned: assigned,
    Unassigned: unassigned,
    ...dics,
  };
}
