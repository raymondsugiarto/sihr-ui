"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@hr/ui/components/skeleton";

function MapSkeleton() {
  return <Skeleton className="h-80 w-full rounded-lg" />;
}

/** Client-only (Leaflet touches `window`). */
export const GeofenceEditorMap = dynamic(
  () => import("./leaflet-maps").then((m) => m.GeofenceEditorMap),
  { ssr: false, loading: MapSkeleton },
);

export const EventLocationMap = dynamic(
  () => import("./leaflet-maps").then((m) => m.EventLocationMap),
  { ssr: false, loading: MapSkeleton },
);

export type { EventLocationMapProps, GeofenceEditorProps, LatLng } from "./leaflet-maps";
