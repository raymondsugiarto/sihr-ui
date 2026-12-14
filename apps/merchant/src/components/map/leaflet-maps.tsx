"use client";

/**
 * Leaflet + OpenStreetMap maps (no API key). Only imported through `./index` with
 * `next/dynamic({ ssr: false })` because Leaflet needs `window`.
 * Colours come from design tokens via Tailwind classes on the SVG paths / div icons.
 */
import * as React from "react";
import L from "leaflet";
import { Circle, MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";

const OSM_URL = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
const OSM_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

function dotIcon(className: string) {
  return L.divIcon({
    className: "",
    html: `<span class="block size-4 rounded-full border-2 border-white shadow-md ${className}"></span>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8],
  });
}

const centerIcon = dotIcon("bg-primary");
const clockInRangeIcon = dotIcon("bg-success");
const clockOutOfRangeIcon = dotIcon("bg-danger");

export interface LatLng {
  lat: number;
  lng: number;
}

function Recenter({ center }: { center: LatLng }) {
  const map = useMap();
  React.useEffect(() => {
    map.setView([center.lat, center.lng], map.getZoom(), { animate: true });
  }, [map, center.lat, center.lng]);
  return null;
}

function ClickToMove({ onMove }: { onMove: (p: LatLng) => void }) {
  useMapEvents({ click: (e) => onMove({ lat: e.latlng.lat, lng: e.latlng.lng }) });
  return null;
}

export interface GeofenceEditorProps {
  center: LatLng;
  radiusMeters: number;
  /** Called when the user clicks the map or drags the center marker. */
  onCenterChange?: (p: LatLng) => void;
  readOnly?: boolean;
}

/** Geofence editor: center (click / drag) + radius circle (FR-3.2). */
export function GeofenceEditorMap({
  center,
  radiusMeters,
  onCenterChange,
  readOnly,
}: GeofenceEditorProps) {
  const radius = Number.isFinite(radiusMeters) && radiusMeters > 0 ? radiusMeters : 0;
  return (
    <MapContainer
      center={[center.lat, center.lng]}
      zoom={16}
      scrollWheelZoom
      className="isolate z-0 h-80 w-full rounded-lg border"
    >
      <TileLayer url={OSM_URL} attribution={OSM_ATTRIBUTION} />
      <Recenter center={center} />
      {!readOnly && onCenterChange ? <ClickToMove onMove={onCenterChange} /> : null}
      <Circle
        center={[center.lat, center.lng]}
        radius={radius}
        pathOptions={{ className: "stroke-primary fill-primary", fillOpacity: 0.15, weight: 2 }}
      />
      <Marker
        position={[center.lat, center.lng]}
        icon={centerIcon}
        draggable={!readOnly}
        eventHandlers={{
          dragend: (e) => {
            const p = (e.target as L.Marker).getLatLng();
            onCenterChange?.({ lat: p.lat, lng: p.lng });
          },
        }}
      />
    </MapContainer>
  );
}

function FitBounds({ points }: { points: Array<[number, number]> }) {
  const map = useMap();
  const key = points.map((p) => p.join(",")).join(";");
  React.useEffect(() => {
    if (points.length === 0) return;
    if (points.length === 1) map.setView(points[0]!, 17);
    else map.fitBounds(L.latLngBounds(points).pad(0.3));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, key]);
  return null;
}

export interface EventLocationMapProps {
  /** Where the employee clocked (raw coordinates). */
  point: (LatLng & { accuracyMeters?: number | null }) | null;
  /** The geofence the event was checked against. */
  fence: (LatLng & { radiusMeters: number }) | null;
  inRange: boolean;
}

/** Clock location vs. geofence (FR-3.9 map view). */
export function EventLocationMap({ point, fence, inRange }: EventLocationMapProps) {
  const points: Array<[number, number]> = [];
  if (point) points.push([point.lat, point.lng]);
  if (fence) points.push([fence.lat, fence.lng]);
  const start = points[0] ?? [0, 0];
  return (
    <MapContainer
      center={start}
      zoom={16}
      scrollWheelZoom
      className="isolate z-0 h-80 w-full rounded-lg border"
    >
      <TileLayer url={OSM_URL} attribution={OSM_ATTRIBUTION} />
      <FitBounds points={points} />
      {fence ? (
        <>
          <Circle
            center={[fence.lat, fence.lng]}
            radius={fence.radiusMeters}
            pathOptions={{ className: "stroke-primary fill-primary", fillOpacity: 0.12, weight: 2 }}
          />
          <Marker position={[fence.lat, fence.lng]} icon={centerIcon} />
        </>
      ) : null}
      {point ? (
        <>
          {point.accuracyMeters ? (
            <Circle
              center={[point.lat, point.lng]}
              radius={point.accuracyMeters}
              pathOptions={{
                className: inRange ? "stroke-success fill-success" : "stroke-danger fill-danger",
                fillOpacity: 0.1,
                weight: 1,
                dashArray: "4 4",
              }}
            />
          ) : null}
          <Marker
            position={[point.lat, point.lng]}
            icon={inRange ? clockInRangeIcon : clockOutOfRangeIcon}
          />
        </>
      ) : null}
    </MapContainer>
  );
}
