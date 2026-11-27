"use client";

import { createContext, useCallback, useContext, useMemo, useSyncExternalStore } from "react";

const STORAGE_KEY = "engimin-wo-shared-filters-v1";

export const DEFAULT_TABLE_FILTERS = {
  globalFilter: "",
  selectedDics: [],
  filterWoStatus: "all",
  filterTracingStatus: "all",
  filterInHouse: "all",
  filterEngineer: "all",
  filterRoomStatus: "all",
  filterCloseOut: "all",
  filterWoByOwner: "all",
  filterPostCharge: "all",
  filterBreakContract: "all",
  pageSize: 10,
  sorting: [],
};

const DEFAULT_STORE_STATE = {
  selectedClusters: [],
  tableFilters: DEFAULT_TABLE_FILTERS,
};

let clientState = null;
const listeners = new Set();

function readFromStorage() {
  if (typeof window === "undefined") return DEFAULT_STORE_STATE;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STORE_STATE;
    const parsed = JSON.parse(raw);
    return {
      selectedClusters: Array.isArray(parsed?.selectedClusters) ? parsed.selectedClusters : [],
      tableFilters: {
        ...DEFAULT_TABLE_FILTERS,
        ...(parsed?.tableFilters && typeof parsed.tableFilters === "object"
          ? parsed.tableFilters
          : {}),
        selectedDics: Array.isArray(parsed?.tableFilters?.selectedDics)
          ? parsed.tableFilters.selectedDics
          : DEFAULT_TABLE_FILTERS.selectedDics,
        sorting: Array.isArray(parsed?.tableFilters?.sorting)
          ? parsed.tableFilters.sorting
          : DEFAULT_TABLE_FILTERS.sorting,
        pageSize:
          typeof parsed?.tableFilters?.pageSize === "number" && parsed.tableFilters.pageSize > 0
            ? parsed.tableFilters.pageSize
            : DEFAULT_TABLE_FILTERS.pageSize,
      },
    };
  } catch {
    return DEFAULT_STORE_STATE;
  }
}

function getSnapshot() {
  if (!clientState) {
    clientState = readFromStorage();
  }
  return clientState;
}

function getServerSnapshot() {
  return DEFAULT_STORE_STATE;
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function setStoreState(updater) {
  const prev = getSnapshot();
  const next = typeof updater === "function" ? updater(prev) : updater;
  if (next === prev) return;
  clientState = next;
  try {
    if (typeof window !== "undefined") {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    }
  } catch {
    // Ignore storage quota errors
  }
  listeners.forEach((l) => l());
}

const WorkOrderFilterContext = createContext(null);

export function WorkOrderFilterProvider({ children }) {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const setSelectedClusters = useCallback((valueOrUpdater) => {
    setStoreState((prev) => {
      const nextClusters =
        typeof valueOrUpdater === "function"
          ? valueOrUpdater(prev.selectedClusters)
          : valueOrUpdater;
      if (nextClusters === prev.selectedClusters) return prev;
      return { ...prev, selectedClusters: nextClusters };
    });
  }, []);

  const updateTableFilter = useCallback((key, valueOrUpdater) => {
    setStoreState((prev) => {
      const prevVal = prev.tableFilters[key];
      const nextVal =
        typeof valueOrUpdater === "function" ? valueOrUpdater(prevVal) : valueOrUpdater;
      if (prevVal === nextVal) return prev;
      return {
        ...prev,
        tableFilters: { ...prev.tableFilters, [key]: nextVal },
      };
    });
  }, []);

  const resetTableFilters = useCallback(() => {
    setStoreState((prev) => ({
      ...prev,
      tableFilters: {
        ...DEFAULT_TABLE_FILTERS,
        pageSize: prev.tableFilters.pageSize,
      },
    }));
  }, []);

  const value = useMemo(
    () => ({
      selectedClusters: state.selectedClusters,
      setSelectedClusters,
      tableFilters: state.tableFilters,
      updateTableFilter,
      resetTableFilters,
    }),
    [
      state.selectedClusters,
      state.tableFilters,
      setSelectedClusters,
      updateTableFilter,
      resetTableFilters,
    ],
  );

  return (
    <WorkOrderFilterContext.Provider value={value}>{children}</WorkOrderFilterContext.Provider>
  );
}

/**
 * Returns shared work order filter state, or null when rendered outside WorkOrderFilterProvider.
 */
export function useWorkOrderFilters() {
  return useContext(WorkOrderFilterContext);
}
