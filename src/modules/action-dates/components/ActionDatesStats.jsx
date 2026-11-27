"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { StatsCard } from "@/modules/shared/components/DashboardComponents";
import {
  Building03Icon,
  ClipboardListIcon,
  CustomerService01Icon,
  Home07Icon,
  PackageIcon,
  Settings01Icon,
  ShieldCheckIcon,
  ShoppingBag01Icon,
  UserCheck01Icon,
  UserGroupIcon,
  UserRemove01Icon,
  Wrench01Icon,
} from "@hugeicons/core-free-icons";
import { useMemo } from "react";
import { calculateActionDatesStats } from "../lib/stats";

export const ActionDatesStats = ({ rows = [], selectedClusters = [], isLoading = false }) => {
  const clusterHelperText =
    selectedClusters.length > 0 ? "Selected clusters" : "All action date work orders";

  const stats = useMemo(() => calculateActionDatesStats(rows), [rows]);

  if (isLoading) {
    return (
      <div className="grid gap-4 grid-cols-2 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 12 }).map((_, i) => (
          <Skeleton key={i} className="h-24 w-full rounded-xl" />
        ))}
      </div>
    );
  }

  return (
    <div className="grid gap-4 grid-cols-2 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {/* 1. Total Wo */}
      <StatsCard
        label="Total Wo"
        value={stats.Total}
        helperText={clusterHelperText}
        icon={ClipboardListIcon}
      />

      {/* 2. Total Unit */}
      <StatsCard
        label="Total Unit"
        value={stats.TotalUnit}
        helperText="Unique units (GenID)"
        icon={Home07Icon}
      />

      {/* 3. Assigned */}
      <StatsCard
        label="Assigned"
        value={stats.Assigned}
        helperText="Assigned to engineers"
        icon={UserCheck01Icon}
      />

      {/* 4. Unassigned */}
      <StatsCard
        label="Unassigned"
        value={stats.Unassigned}
        helperText="Awaiting engineer assignment"
        icon={UserRemove01Icon}
      />

      {/* 5. Engineering */}
      <StatsCard
        label="Engineering"
        value={stats.Engineering}
        helperText="Engineering work orders"
        icon={Wrench01Icon}
      />

      {/* 6. ORM */}
      <StatsCard label="ORM" value={stats.ORM} helperText="ORM work orders" icon={Building03Icon} />

      {/* 7. Operational */}
      <StatsCard
        label="Operational"
        value={stats.Operational}
        helperText="Operational work orders"
        icon={Settings01Icon}
      />

      {/* 8. CS */}
      <StatsCard
        label="CS"
        value={stats.CS}
        helperText="Customer Service work orders"
        icon={CustomerService01Icon}
      />

      {/* 9. Traveliomart */}
      <StatsCard
        label="Traveliomart"
        value={stats.Traveliomart}
        helperText="Traveliomart work orders"
        icon={ShoppingBag01Icon}
      />

      {/* 10. Technical Audit */}
      <StatsCard
        label="Technical Audit"
        value={stats.TechnicalAuditor}
        helperText="Technical audit work orders"
        icon={ShieldCheckIcon}
      />

      {/* 11. Admin Inventory */}
      <StatsCard
        label="Admin Inventory"
        value={stats.AdminInventory}
        helperText="Inventory work orders"
        icon={PackageIcon}
      />

      {/* 12. Unassigned DIC */}
      <StatsCard
        label="Unassigned DIC"
        value={stats.UnassignedDIC}
        helperText="Work orders without a DIC"
        icon={UserGroupIcon}
      />
    </div>
  );
};

export default ActionDatesStats;
