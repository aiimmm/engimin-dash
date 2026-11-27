"use client";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { apiClient } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { ArrowRightIcon, ChevronDownIcon, LoaderCircleIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

const TIME_PRESETS = [
  "09:30:00",
  "10:00:00",
  "10:30:00",
  "11:00:00",
  "11:30:00",
  "12:00:00",
  "12:30:00",
  "13:00:00",
  "13:30:00",
  "14:00:00",
  "14:30:00",
  "15:00:00",
  "15:30:00",
  "16:00:00",
  "16:30:00",
  "17:00:00",
  "17:30:00",
  "18:00:00",
];

function parseLocalDate(isoStr) {
  if (!isoStr) return undefined;
  const m = String(isoStr)
    .trim()
    .match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return undefined;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

function normalizeTimeWithSeconds(timeStr) {
  const clean = String(timeStr || "").trim();
  if (/^\d{2}:\d{2}:\d{2}$/.test(clean)) return clean;
  if (/^\d{2}:\d{2}$/.test(clean)) return `${clean}:00`;
  return "00:00:00";
}

export function RescheduleTaskDialog({ open, onOpenChange, selectedTasks = [], onSuccess }) {
  const [datePopoverOpen, setDatePopoverOpen] = useState(false);
  const [date, setDate] = useState(
    () => parseLocalDate(selectedTasks[0]?.rawRow?.action_date) || new Date(),
  );
  const [time, setTime] = useState(() => {
    const firstActionDate = String(selectedTasks[0]?.rawRow?.action_date || "").trim();
    const tPart = firstActionDate.length >= 19 ? firstActionDate.slice(11, 19) : "00:00:00";
    return normalizeTimeWithSeconds(tPart);
  });
  const [submitting, setSubmitting] = useState(false);

  const handleOpenChange = (nextOpen) => {
    onOpenChange(nextOpen);
  };

  const formattedNewActionDate = date
    ? `${format(date, "yyyy-MM-dd")} ${normalizeTimeWithSeconds(time)}`
    : null;

  const handleConfirm = async () => {
    if (!date) {
      toast.warning("Pilih tanggal baru terlebih dahulu.");
      return;
    }

    const listAllocation = selectedTasks
      .map((task) => {
        const raw = task.rawRow || {};
        const actionDateStr = String(raw.action_date || "").trim();
        const oldActionDate = actionDateStr.slice(0, 10);
        const oldActionTime = actionDateStr.length >= 16 ? actionDateStr.slice(11, 16) : "00:00";
        return {
          action: "WO",
          id: Number(raw.id),
          oldActionDate,
          oldActionTime,
          woStatus: Number(raw.workorderstatuses_id ?? 1),
          woNo: String(task.woNo || raw.wo_no || ""),
        };
      })
      .filter((item) => Number.isFinite(item.id) && item.id > 0);

    if (listAllocation.length === 0) {
      toast.error("Tidak ada task valid yang dipilih.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiClient.post("/allocation/reschedule", {
        listAllocation,
        newActionDate: formattedNewActionDate,
      });

      if (res.data?.success) {
        toast.success(
          `${listAllocation.length} task berhasil di-reschedule ke ${formattedNewActionDate}.`,
        );
        handleOpenChange(false);
        if (onSuccess) onSuccess();
      } else {
        toast.error(res.data?.message || "Gagal melakukan reschedule task.");
      }
    } catch (error) {
      toast.error(
        error?.response?.data?.message || error?.message || "Gagal melakukan reschedule task.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="flex max-h-[90dvh] w-full flex-col gap-0 overflow-hidden rounded-2xl p-0 sm:max-w-lg">
        {/* Header: polos & ringan */}
        <DialogHeader className="shrink-0 space-y-1 px-5 pb-3 pt-5 pr-12 text-left">
          <DialogTitle className="text-base font-semibold tracking-tight">
            Reschedule Task
          </DialogTitle>
          <DialogDescription className="text-xs">
            Atur ulang tanggal dan jam untuk {selectedTasks.length} work order.
          </DialogDescription>
        </DialogHeader>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 pb-4">
          {/* Ringkasan WO: dilipat supaya dialog tidak penuh */}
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
              {selectedTasks.map((task, idx) => {
                const rawDate = String(task.rawRow?.action_date || "").trim();
                const oldDate = rawDate.slice(0, 10) || "—";
                const oldTime = rawDate.length >= 16 ? rawDate.slice(11, 16) : "00:00";
                return (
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
                    <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                      {oldDate} {oldTime}
                    </span>
                  </li>
                );
              })}
            </ul>
          </details>

          {/* Jadwal baru */}
          <div className="space-y-3">
            <p className="text-xs font-medium text-foreground">Jadwal baru</p>

            <FieldGroup className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="reschedule-date-picker" className="text-xs">
                  Tanggal
                </FieldLabel>
                <Popover open={datePopoverOpen} onOpenChange={setDatePopoverOpen}>
                  <PopoverTrigger
                    render={
                      <Button
                        type="button"
                        variant="outline"
                        id="reschedule-date-picker"
                        className="w-full justify-between font-normal"
                      >
                        <span className="truncate">
                          {date ? format(date, "PPP") : "Pilih tanggal"}
                        </span>
                        <ChevronDownIcon
                          data-icon="inline-end"
                          className="size-4 shrink-0 opacity-60"
                        />
                      </Button>
                    }
                  />
                  <PopoverContent className="w-auto overflow-hidden p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={date}
                      captionLayout="dropdown"
                      defaultMonth={date}
                      onSelect={(nextDate) => {
                        setDate(nextDate);
                        setDatePopoverOpen(false);
                      }}
                    />
                  </PopoverContent>
                </Popover>
              </Field>

              <Field>
                <FieldLabel htmlFor="reschedule-time-picker" className="text-xs">
                  Jam
                </FieldLabel>
                <Input
                  type="time"
                  id="reschedule-time-picker"
                  step="1"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="appearance-none bg-background font-mono [&::-webkit-calendar-picker-indicator]:hidden [&::-webkit-calendar-picker-indicator]:appearance-none"
                />
              </Field>
            </FieldGroup>

            {/* Preset jam: scroll horizontal di mobile, grid di desktop */}
            <div className="space-y-1.5">
              <p className="text-[11px] text-muted-foreground">Pilih cepat</p>
              <div className="-mx-5 flex gap-1.5 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-6 sm:overflow-visible sm:px-0 sm:pb-0 [&::-webkit-scrollbar]:hidden">
                {TIME_PRESETS.map((preset) => {
                  const isActive = normalizeTimeWithSeconds(time) === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setTime(preset)}
                      aria-pressed={isActive}
                      className={cn(
                        "shrink-0 rounded-full px-3 py-1.5 text-center font-mono text-[11px] font-medium transition-colors sm:px-0",
                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                        isActive
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {preset.slice(0, 5)}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <DialogFooter className="shrink-0 flex-col gap-3 border-t px-5 py-3 sm:flex-row sm:items-center sm:justify-between sm:space-x-0">
          <p className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
            {formattedNewActionDate ? (
              <>
                <span className="shrink-0 font-medium text-foreground">
                  {selectedTasks.length} WO
                </span>
                <ArrowRightIcon className="size-3.5 shrink-0" />
                <span className="truncate font-mono font-medium text-primary">
                  {formattedNewActionDate}
                </span>
              </>
            ) : (
              "Pilih tanggal & jam"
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
            <Button type="button" onClick={handleConfirm} disabled={submitting || !date}>
              {submitting && <LoaderCircleIcon className="size-4 animate-spin" />}
              Reschedule
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
