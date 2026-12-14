"use client";

import * as React from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { CrosshairIcon, Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import type { WorkLocationOutput } from "@hr/api/merchant";
import { useT } from "@hr/core/i18n";
import { Button } from "@hr/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@hr/ui/components/dialog";
import { FieldError } from "@hr/ui/components/field-error";
import { FormField } from "@hr/ui/components/form-field";
import { Input } from "@hr/ui/components/input";
import { Label } from "@hr/ui/components/label";
import { Switch } from "@hr/ui/components/switch";
import { Textarea } from "@hr/ui/components/textarea";
import { applyApiErrors } from "@hr/ui/lib/form-errors";
import { GeofenceEditorMap } from "@/components/map";
import { api } from "@/lib/api";
import { roundCoord } from "@/lib/geo";
import { workLocationSchema } from "@/lib/schemas";

type Values = z.infer<typeof workLocationSchema>;

/** Monas, Jakarta: a sensible default map center for a new location. */
const DEFAULT_CENTER = { lat: -6.175392, lng: 106.827153 };

interface WorkLocationFormDialogProps {
  location: WorkLocationOutput | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

export function WorkLocationFormDialog({
  location,
  open,
  onOpenChange,
  onSaved,
}: WorkLocationFormDialogProps) {
  const t = useT();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [locating, setLocating] = React.useState(false);
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(workLocationSchema),
    defaultValues: {
      code: "",
      name: "",
      address: "",
      latitude: DEFAULT_CENTER.lat,
      longitude: DEFAULT_CENTER.lng,
      radiusMeters: 100,
      isActive: true,
    },
  });

  React.useEffect(() => {
    if (!open) return;
    reset(
      location
        ? {
            code: location.code,
            name: location.name,
            address: location.address,
            latitude: location.latitude,
            longitude: location.longitude,
            radiusMeters: location.radiusMeters,
            isActive: location.isActive,
          }
        : {
            code: "",
            name: "",
            address: "",
            latitude: DEFAULT_CENTER.lat,
            longitude: DEFAULT_CENTER.lng,
            radiusMeters: 100,
            isActive: true,
          },
    );
    setServerError(null);
  }, [open, location, reset]);

  const lat = watch("latitude");
  const lng = watch("longitude");
  const radius = watch("radiusMeters");
  const center =
    Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180
      ? { lat, lng }
      : DEFAULT_CENTER;

  function moveCenter(p: { lat: number; lng: number }) {
    setValue("latitude", roundCoord(p.lat), { shouldDirty: true, shouldValidate: true });
    setValue("longitude", roundCoord(p.lng), { shouldDirty: true, shouldValidate: true });
  }

  function locateMe() {
    if (!("geolocation" in navigator)) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        moveCenter({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocating(false);
      },
      () => {
        toast.error(t("locations.locateFailed"));
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  }

  async function onSubmit(values: Values) {
    setServerError(null);
    try {
      if (location) await api.workLocations.update(location.id, values);
      else await api.workLocations.create(values);
      toast.success(
        location
          ? t("master.updated", { name: values.name })
          : t("master.created", { name: values.name }),
      );
      onOpenChange(false);
      onSaved();
    } catch (err) {
      setServerError(
        applyApiErrors(err, setError, {
          fields: ["code", "name", "address", "latitude", "longitude", "radiusMeters"],
          conflictField: "code",
          fallback: t("master.saveFailed"),
        }),
      );
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>
            {location
              ? t("master.editTitle", { noun: t("master.workLocation") })
              : t("master.newTitle", { noun: t("master.workLocation") })}
          </DialogTitle>
          <DialogDescription>{t("locations.formDescription")}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4 sm:grid-cols-2">
          <FormField id="wl-code" label={t("master.code")} error={errors.code?.message} required>
            <Input className="font-mono" autoComplete="off" {...register("code")} />
          </FormField>
          <FormField id="wl-name" label={t("common.name")} error={errors.name?.message} required>
            <Input autoComplete="off" {...register("name")} />
          </FormField>
          <FormField
            id="wl-address"
            label={t("company.address")}
            error={errors.address?.message}
            className="sm:col-span-2"
          >
            <Textarea rows={2} {...register("address")} />
          </FormField>

          <div className="space-y-2 sm:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-medium">{t("locations.geofence")}</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-10"
                onClick={locateMe}
                disabled={locating}
              >
                {locating ? (
                  <Loader2Icon aria-hidden className="animate-spin" />
                ) : (
                  <CrosshairIcon aria-hidden />
                )}
                {t("locations.useMyLocation")}
              </Button>
            </div>
            <GeofenceEditorMap center={center} radiusMeters={radius} onCenterChange={moveCenter} />
            <p className="text-caption text-text-muted">{t("locations.mapHint")}</p>
          </div>

          <div className="grid gap-4 sm:col-span-2 sm:grid-cols-3">
            <FormField
              id="wl-lat"
              label={t("locations.latitude")}
              error={errors.latitude?.message}
              required
            >
              <Input
                type="number"
                step="any"
                inputMode="decimal"
                {...register("latitude", { valueAsNumber: true })}
              />
            </FormField>
            <FormField
              id="wl-lng"
              label={t("locations.longitude")}
              error={errors.longitude?.message}
              required
            >
              <Input
                type="number"
                step="any"
                inputMode="decimal"
                {...register("longitude", { valueAsNumber: true })}
              />
            </FormField>
            <FormField
              id="wl-radius"
              label={t("locations.radius")}
              error={errors.radiusMeters?.message}
              hint={t("locations.radiusHint")}
              required
            >
              <Input
                type="number"
                min={10}
                max={100000}
                step={10}
                {...register("radiusMeters", { valueAsNumber: true })}
              />
            </FormField>
          </div>

          <Controller
            control={control}
            name="isActive"
            render={({ field }) => (
              <div className="flex items-center gap-3 sm:col-span-2">
                <Switch id="wl-active" checked={field.value} onCheckedChange={field.onChange} />
                <Label htmlFor="wl-active">{t("locations.active")}</Label>
              </div>
            )}
          />

          <FieldError role="alert" className="sm:col-span-2">
            {serverError}
          </FieldError>
          <DialogFooter className="sm:col-span-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              {t("common.cancel")}
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? <Loader2Icon aria-hidden className="animate-spin" /> : null}
              {t("common.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
