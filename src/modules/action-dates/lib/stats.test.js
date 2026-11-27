import { describe, expect, it } from "vitest";
import { calculateActionDatesStats } from "./stats";

describe("calculateActionDatesStats", () => {
  it("calculates all 12 action dates stats correctly", () => {
    const mockRows = [
      {
        id: "1",
        roomCode: "ROOM-001",
        engineer: "Budi Santoso",
        department: "Engineering",
      },
      {
        id: "2",
        roomCode: "ROOM-001", // duplicate unit -> unique unit count = 1
        engineer: "UNASSIGNED",
        department: "ORM",
      },
      {
        id: "3",
        roomCode: "ROOM-002",
        engineer: "Arip",
        department: "Operational",
      },
      {
        id: "4",
        roomCode: "ROOM-003",
        engineer: "-",
        department: "Customer Service", // CS
      },
      {
        id: "5",
        roomCode: "ROOM-004",
        engineer: "Dedi",
        department: "Traveliomart",
      },
      {
        id: "6",
        roomCode: "ROOM-005",
        engineer: "",
        department: "Technical Auditor",
      },
      {
        id: "7",
        roomCode: "ROOM-006",
        engineer: "Eko",
        department: "Admin Inventory",
      },
      {
        id: "8",
        roomCode: "ROOM-007",
        engineer: "Fajar",
        department: "-", // Unassigned / null DIC
      },
    ];

    const stats = calculateActionDatesStats(mockRows);

    expect(stats).toEqual({
      Total: 8,
      TotalUnit: 7,
      Assigned: 5, // rows 1, 3, 5, 7, 8
      Unassigned: 3, // rows 2, 4, 6
      Engineering: 1,
      ORM: 1,
      Operational: 1,
      CS: 1,
      Traveliomart: 1,
      TechnicalAuditor: 1,
      AdminInventory: 1,
      UnassignedDIC: 1,
    });
  });

  it("handles empty rows gracefully", () => {
    const stats = calculateActionDatesStats([]);
    expect(stats).toEqual({
      Total: 0,
      TotalUnit: 0,
      Assigned: 0,
      Unassigned: 0,
      Engineering: 0,
      ORM: 0,
      Operational: 0,
      CS: 0,
      Traveliomart: 0,
      TechnicalAuditor: 0,
      AdminInventory: 0,
      UnassignedDIC: 0,
    });
  });
});
