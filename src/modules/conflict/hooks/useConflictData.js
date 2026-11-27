"use client";

import { toast } from "@/components/ui/toast";
import { apiClient } from "@/lib/api/client";
import { QUERY_STALE_MS, useAutoRefreshInterval } from "@/lib/config/refresh";
import { calculateConflictStats, defaultConflictRange } from "@/modules/conflict/lib";
import { useWorkOrderFilters } from "@/modules/shared/work-orders";
import { getDepartmentCategory } from "@/modules/shared/work-orders/lib";
import { useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

const EMPTY_ROWS = [];

export function useConflictData() {
  const initialDateRange = useMemo(() => defaultConflictRange(), []);
  const [dateRange, setDateRange] = useState(initialDateRange);
  const sharedFilters = useWorkOrderFilters();
  const [localClusters, setLocalClusters] = useState([]);
  const selectedClusters = sharedFilters ? sharedFilters.selectedClusters : localClusters;
  const setSelectedClusters = sharedFilters ? sharedFilters.setSelectedClusters : setLocalClusters;

  const [localDics, setLocalDics] = useState([]);
  const selectedDics = sharedFilters ? sharedFilters.tableFilters.selectedDics : localDics;
  const setSelectedDics = useCallback(
    (v) => (sharedFilters ? sharedFilters.updateTableFilter("selectedDics", v) : setLocalDics(v)),
    [sharedFilters],
  );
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
      dateFrom: dateRange?.from || initialDateRange.from,
      dateTo: dateRange?.to || dateRange?.from || initialDateRange.to,
      clusters: [...selectedClusters],
      clusterIds,
    });
  };

  const query = useQuery({
    queryKey: [
      "workorders-conflict",
      searchParams?.dateFrom,
      searchParams?.dateTo,
      searchParams?.clusterIds,
    ],
    queryFn: async () => {
      if (!searchParams) return { rows: [] };
      const params = {
        all: 1,
        conflict: 1,
        dateFrom: searchParams.dateFrom,
        dateTo: searchParams.dateTo,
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
        toast.add({ type: "info", title: `${newCount} new conflict date work order(s) found.` });
    }
    knownIds.current = new Set(nextIds);
  }, [query.data]);

  const rows = query.data?.rows || EMPTY_ROWS;

  // Backend sudah memfilter berdasarkan cluster_id — hanya filter DIC di frontend.
  const filteredRows = useMemo(() => {
    if (selectedDics.length === 0) return rows;
    return rows.filter((row) => {
      const cat = getDepartmentCategory(row.department);
      return selectedDics.includes(cat);
    });
  }, [rows, selectedDics]);

  const stats = useMemo(() => calculateConflictStats(filteredRows), [filteredRows]);

  return {
    dateRange,
    setDateRange,
    selectedClusters,
    setSelectedClusters,
    selectedDics,
    setSelectedDics,
    clusters,
    isLoadingClusters: clustersQuery.isLoading,
    hasSearched,
    handleSearch,
    query,
    rows,
    filteredRows,
    stats,
  };
}
