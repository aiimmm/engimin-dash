"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Skeleton } from "@/components/ui/skeleton";
import { apiClient } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRightIcon,
  CheckIcon,
  ChevronDownIcon,
  LoaderCircleIcon,
  SearchIcon,
  UserRoundXIcon,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

const TYPE_TABS = [
  { key: "all", label: "Semua" },
  { key: "internal", label: "Internal" },
  { key: "vendor", label: "Vendor" },
];

function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function ReassignTaskDialog({ open, onOpenChange, selectedTasks = [], onSuccess }) {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all"); // "all" | "internal" | "vendor"
  const [selectedEngineer, setSelectedEngineer] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const engineersQuery = useQuery({
    queryKey: ["engineers-list"],
    queryFn: async () => {
      const res = await apiClient.get("/engineers");
      return res.data?.data || [];
    },
    enabled: open,
    staleTime: 5 * 60 * 1000,
  });

  const engineers = useMemo(() => engineersQuery.data || [], [engineersQuery.data]);

  const filteredEngineers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return engineers.filter((eng) => {
      const isVendor = eng.userType === "vendor_engineer" || eng.userType?.includes("vendor");
      if (typeFilter === "internal" && isVendor) return false;
      if (typeFilter === "vendor" && !isVendor) return false;
      if (!q) return true;
      return (
        String(eng.fullname || "")
          .toLowerCase()
          .includes(q) ||
        String(eng.username || "")
          .toLowerCase()
          .includes(q) ||
        String(eng.name || "")
          .toLowerCase()
          .includes(q)
      );
    });
  }, [engineers, search, typeFilter]);

  const handleOpenChange = (nextOpen) => {
    if (!nextOpen) {
      setSearch("");
      setTypeFilter("all");
      setSelectedEngineer(null);
    }
    onOpenChange(nextOpen);
  };

  const handleConfirm = async () => {
    if (!selectedEngineer) {
      toast.warning("Pilih engineer tujuan terlebih dahulu.");
      return;
    }

    const idReassign = selectedTasks
      .map((t) => Number(t.rawRow?.id))
      .filter((id) => Number.isFinite(id) && id > 0);

    if (idReassign.length === 0) {
      toast.error("Tidak ada task valid yang dipilih.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiClient.post("/allocation/reassign", {
        idReassign,
        idEngineer: Number(selectedEngineer.id),
        nameEngineer: selectedEngineer.fullname || selectedEngineer.name,
      });

      if (res.data?.success) {
        toast.success(
          `${idReassign.length} task berhasil di-reassign ke ${selectedEngineer.fullname || selectedEngineer.name}.`,
        );
        handleOpenChange(false);
        if (onSuccess) onSuccess();
      } else {
        toast.error(res.data?.message || "Gagal melakukan reassign task.");
      }
    } catch (error) {
      toast.error(
        error?.response?.data?.message || error?.message || "Gagal melakukan reassign task.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const targetName = selectedEngineer?.fullname || selectedEngineer?.name;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="flex max-h-[90dvh] w-full flex-col gap-0 overflow-hidden rounded-2xl p-0 sm:max-w-lg">
        {/* Header: polos & ringan */}
        <DialogHeader className="shrink-0 space-y-1 px-5 pb-3 pt-5 pr-12 text-left">
          <DialogTitle className="text-base font-semibold tracking-tight">
            Reassign Task
          </DialogTitle>
          <DialogDescription className="text-xs">
            Pindahkan {selectedTasks.length} work order ke engineer lain.
          </DialogDescription>
        </DialogHeader>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-5 pb-4">
          {/* Ringkasan WO: lipat otomatis supaya dialog tidak penuh */}
          <details className="group rounded-xl bg-muted/40">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2.5 text-xs [&::-webkit-details-marker]:hidden">
              <span className="font-medium text-foreground">
                {selectedTasks.length} work order dipilih
              </span>
              <span className="inline-flex items-center gap-1 text-muted-foreground">
                Lihat
                <ChevronDownIcon className="size-3.5 transition-transform group-open:rotate-180" />
              </span>
            </summary>

            <ul className="max-h-40 divide-y divide-border/50 overflow-y-auto border-t border-border/50">
              {selectedTasks.map((task, idx) => (
                <li
                  key={`${task.rawRow?.id || task.woNo}-${idx}`}
                  className="flex items-center justify-between gap-3 px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="truncate font-mono text-[11px] font-medium text-foreground">
                      {task.woNo}
                    </p>
                    <p className="truncate text-[11px] text-muted-foreground">
                      {task.woTypeTitle} • {task.location}
                    </p>
                  </div>
                  <span className="shrink-0 text-[10px] text-muted-foreground">
                    {task.rawRow?.engineer_1 || "UNASSIGNED"}
                  </span>
                </li>
              ))}
            </ul>
          </details>

          {/* Engineer tujuan */}
          <div className="space-y-2.5">
            <p className="text-xs font-medium text-foreground">Engineer tujuan</p>

            {/* Segmented control */}
            <div role="tablist" className="grid grid-cols-3 rounded-lg bg-muted p-0.5">
              {TYPE_TABS.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={typeFilter === tab.key}
                  onClick={() => setTypeFilter(tab.key)}
                  className={cn(
                    "rounded-md py-1.5 text-xs font-medium transition-all",
                    typeFilter === tab.key
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <InputGroup className="w-full">
              <InputGroupAddon>
                <SearchIcon className="size-4 text-muted-foreground" />
              </InputGroupAddon>
              <InputGroupInput
                placeholder="Cari nama atau username..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="text-xs"
              />
            </InputGroup>

            {/* List */}
            <div
              role="radiogroup"
              aria-label="Pilih engineer"
              className="-mx-1 max-h-60 space-y-0.5 overflow-y-auto px-1 py-0.5"
            >
              {engineersQuery.isLoading ? (
                <div className="space-y-1.5">
                  {[0, 1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-12 w-full rounded-xl" />
                  ))}
                </div>
              ) : filteredEngineers.length > 0 ? (
                filteredEngineers.map((eng) => {
                  const isSelected = selectedEngineer?.id === eng.id;
                  const isVendor =
                    eng.userType === "vendor_engineer" || eng.userType?.includes("vendor");
                  const displayName = eng.fullname || eng.name;

                  return (
                    <button
                      key={eng.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => setSelectedEngineer(eng)}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors",
                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                        isSelected ? "bg-primary/8 ring-1 ring-primary/30" : "hover:bg-muted/60",
                      )}
                    >
                      <span
                        className={cn(
                          "flex size-8 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold transition-colors",
                          isSelected
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted text-muted-foreground",
                        )}
                      >
                        {isSelected ? <CheckIcon className="size-4" /> : getInitials(displayName)}
                      </span>

                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-xs font-medium text-foreground">
                          {displayName}
                        </span>
                        <span className="block truncate text-[11px] text-muted-foreground">
                          {eng.username ? `@${eng.username} • ` : ""}
                          {isVendor ? "Vendor" : "Internal"}
                        </span>
                      </span>
                    </button>
                  );
                })
              ) : (
                <div className="flex flex-col items-center gap-1.5 py-10 text-center">
                  <UserRoundXIcon className="size-6 text-muted-foreground/50" />
                  <p className="text-xs text-muted-foreground">Engineer tidak ditemukan.</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <DialogFooter className="shrink-0 flex-col gap-3 border-t px-5 py-3 sm:flex-row sm:items-center sm:justify-between sm:space-x-0">
          <p className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
            {selectedEngineer ? (
              <>
                <span className="shrink-0 font-medium text-foreground">
                  {selectedTasks.length} WO
                </span>
                <ArrowRightIcon className="size-3.5 shrink-0" />
                <span className="truncate font-medium text-primary">{targetName}</span>
              </>
            ) : (
              "Belum ada engineer dipilih"
            )}
          </p>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0">
            <Button
              type="button"
              variant="ghost"
              onClick={() => handleOpenChange(false)}
              disabled={submitting}
            >
              Batal
            </Button>
            <Button
              type="button"
              onClick={handleConfirm}
              disabled={submitting || !selectedEngineer}
            >
              {submitting && <LoaderCircleIcon className="size-4 animate-spin" />}
              Reassign
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
