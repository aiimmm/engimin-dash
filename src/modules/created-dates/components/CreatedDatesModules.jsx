"use client";

import { Card, CardContent } from "@/components/ui/card";
import { ScrollButtons } from "@/components/ui/scroll-buttons";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { CalendarSyncIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useCreatedDatesData } from "../hooks/useCreatedDatesData";
import { CreatedDatesHeader } from "./CreatedDatesHeader";
import { CreatedDatesPreviewReports } from "./CreatedDatesPreviewReports";
import { CreatedDatesStats } from "./CreatedDatesStats";
import { CreatedDatesTable } from "./CreatedDatesTable";

export const CreatedDatesModules = () => {
  const {
    query,
    rows,
    dateRange,
    setDateRange,
    selectedClusters,
    setSelectedClusters,
    clusters,
    isLoadingClusters,
    hasSearched,
    handleSearch,
    stats,
  } = useCreatedDatesData();

  return (
    <div className="space-y-4">
      <CreatedDatesHeader
        query={query}
        dateRange={dateRange}
        setDateRange={setDateRange}
        selectedClusters={selectedClusters}
        setSelectedClusters={setSelectedClusters}
        clusters={clusters}
        isLoadingClusters={isLoadingClusters}
        hasSearched={hasSearched}
        onSearch={handleSearch}
      />

      {!hasSearched ? (
        <Card className="overflow-hidden transition-all bg-linear-to-t from-primary/5 to-card hover:shadow-md">
          <CardContent>
            <div className="grid min-h-64 place-items-center p-4 text-center sm:min-h-80 sm:p-8">
              <div className="max-w-md space-y-3">
                <div
                  className={cn(
                    "mx-auto flex size-12 shrink-0 items-center justify-center",
                    "rounded-xl border border-black/5 bg-neutral-200!",
                    "dark:border-white/5 dark:bg-neutral-800!",
                  )}
                >
                  <HugeiconsIcon icon={CalendarSyncIcon} className="size-6 text-foreground" />
                </div>
                <h3 className="text-base font-bold sm:text-lg">
                  Pilih Cluster dan Rentang Tanggal Terlebih Dahulu
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Data created dates tidak dimuat otomatis saat awal masuk. Silakan tentukan cluster
                  dan rentang tanggal pada pilihan di atas, kemudian klik tombol{" "}
                  <strong className="text-foreground">Cari Data</strong> untuk menampilkan work
                  orders.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          <CreatedDatesStats
            stats={stats}
            selectedClusters={selectedClusters}
            isLoading={query.isLoading}
          />
          <Separator className="my-6" />
          <CreatedDatesTable
            rows={rows}
            query={query}
            dateRange={dateRange}
            selectedClusters={selectedClusters}
            onSelectedClustersChange={setSelectedClusters}
          />
          <Separator className="my-6" />
          <CreatedDatesPreviewReports
            rows={rows}
            selectedClusters={selectedClusters}
            dateRange={dateRange}
          />
        </>
      )}

      <ScrollButtons bottom="bottom-6" right="right-6" />
    </div>
  );
};

export const CreatedTodayModules = CreatedDatesModules;
export default CreatedDatesModules;
