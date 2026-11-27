"use client";

import { toast } from "@/components/ui/toast";
import { apiClient } from "@/lib/api/client";
import { QUERY_STALE_MS, useAutoRefreshInterval } from "@/lib/config/refresh";
import { calculateDicStats } from "@/modules/created-dates/lib";
import { useWorkOrderFilters } from "@/modules/shared/work-orders";
import { today } from "@/modules/shared/work-orders/lib";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";

const EMPTY_ROWS = [];

export function useCreatedDatesData() {
  const todayDate = useMemo(() => today(), []);

  // Default: hari ini s/d hari ini — user dapat mengubah lewat DatePickerWithRange
  const [dateRange, setDateRange] = useState(() => ({
    from: todayDate,
    to: todayDate,
  }));

  // Selected cluster names / labels (shared across dashboard pages)
  const sharedFilters = useWorkOrderFilters();
  const [localClusters, setLocalClusters] = useState([]);
  const selectedClusters = sharedFilters ? sharedFilters.selectedClusters : localClusters;
  const setSelectedClusters = sharedFilters ? sharedFilters.setSelectedClusters : setLocalClusters;
  const [hasSearched, setHasSearched] = useState(false);
  const [searchParams, setSearchParams] = useState(null);

  const knownIds = useRef(new Set());
  const refetchInterval = useAutoRefreshInterval();

  // Fetch cluster list from upstream API
  const clustersQuery = useQuery({
    queryKey: ["clusters-list"],
    queryFn: async () => {
      const res = await apiClient.get("/clusters");
      return res.data?.data || [];
    },
    staleTime: 10 * 60 * 1000,
  });

  const clusters = useMemo(() => clustersQuery.data || [], [clustersQuery.data]);

  // Map cluster names to IDs for backend API
  const clusterIdMap = useMemo(() => {
    const map = new Map();
    clusters.forEach((c) => {
      if (c.clusterName) map.set(c.clusterName, c.id);
      if (c.id) map.set(String(c.id), c.id);
    });
    return map;
  }, [clusters]);

  const handleSearch = () => {
    if (selectedClusters.length === 0) {
      toast.add({
        type: "warning",
        title: "Pilih Cluster Terlebih Dahulu",
        description: "Silakan pilih minimal satu cluster sebelum mencari data.",
      });
      return;
    }

    const clusterIds = selectedClusters.map((item) => clusterIdMap.get(item) || item);

    setHasSearched(true);
    setSearchParams({
      dateFrom: dateRange?.from || todayDate,
      dateTo: dateRange?.to || dateRange?.from || todayDate,
      clusters: [...selectedClusters],
      clusterIds,
    });
  };

  const query = useQuery({
    queryKey: [
      "workorders-created-today",
      searchParams?.dateFrom,
      searchParams?.dateTo,
      searchParams?.clusterIds,
    ],
    queryFn: async () => {
      if (!searchParams) return { rows: [] };
      const params = {
        all: 1,
        createdToday: 1,
        dateFrom: searchParams.dateFrom,
        dateTo: searchParams.dateTo,
        posDate: todayDate,
      };

      if (searchParams.clusterIds?.length) {
        params.cluster = searchParams.clusterIds;
      }

      const res = await apiClient.get("/workorders", { params });
      return res.data;
    },
    staleTime: QUERY_STALE_MS,
    refetchInterval: hasSearched ? refetchInterval : false,
    enabled: Boolean(hasSearched && searchParams),
  });

  useEffect(() => {
    if (!query.data?.rows) return;
    const nextIds = query.data.rows.map((row) => row.id);
    if (knownIds.current.size) {
      const newCount = nextIds.filter((id) => !knownIds.current.has(id)).length;
      if (newCount)
        toast.add({ type: "info", title: `${newCount} new work order(s) created today.` });
    }
    knownIds.current = new Set(nextIds);
  }, [query.data]);

  const rows = query.data?.rows || EMPTY_ROWS;

  // Backend sudah memfilter berdasarkan cluster_id — tidak perlu double-filter di frontend.
  const clusterFilteredRows = rows;

  const stats = useMemo(() => calculateDicStats(clusterFilteredRows), [clusterFilteredRows]);

  return {
    todayDate,
    dateRange,
    setDateRange,
    selectedClusters,
    setSelectedClusters,
    clusters,
    isLoadingClusters: clustersQuery.isLoading,
    hasSearched,
    handleSearch,
    query,
    rows,
    clusterFilteredRows,
    stats,
  };
}
