// This module is loaded with a dynamic import() the first time the user switches to the
// Map_View, so Leaflet and its CSS stay out of the main bundle.
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import type { Reading, Severity } from "../adapter/types";
import { localeDirection, type Locale } from "../i18n/locale";
import { severityName, t } from "../i18n/strings";
import { SEVERITY_GLYPHS } from "./GhostMarker";

export const OSM_TILE_URL = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
export const OSM_ATTRIBUTION = "© OpenStreetMap contributors";

export interface MapViewProps {
  /** Only Readings with a coordinate are plotted. */
  readings: Reading[];
  getSeverity: (value: number) => Severity;
  locale: Locale;
  /** Called when a map tile fails to load, so the parent can fall back to the List_View. */
  onTileError?: () => void;
}

/** Ghost_Marker icon: shape glyph plus text label, independent of color. */
function ghostIcon(severity: Severity, locale: Locale): L.DivIcon {
  // Only constant glyphs and catalog strings go into the HTML. Reading data never does.
  const html =
    `<span class="hk-marker" data-severity="${severity}">` +
    `<span class="hk-marker-glyph" aria-hidden="true">${SEVERITY_GLYPHS[severity]}</span> ` +
    `<span class="hk-marker-label">${severityName(locale, severity)}</span></span>`;
  return L.divIcon({ className: "hk-map-marker", html, iconSize: undefined });
}

/** Attribution sits at the inline end of the map, so it moves to the left for RTL. */
function attributionPosition(locale: Locale): L.ControlPosition {
  return localeDirection(locale) === "rtl" ? "bottomleft" : "bottomright";
}

export function MapView({ readings, getSeverity, locale, onTileError }: MapViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.LayerGroup | null>(null);
  const tileErrorRef = useRef(onTileError);
  tileErrorRef.current = onTileError;

  // Create the map once.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const map = L.map(container, { center: [20, 0], zoom: 2 });
    L.tileLayer(OSM_TILE_URL, { attribution: OSM_ATTRIBUTION, maxZoom: 19 })
      .on("tileerror", () => tileErrorRef.current?.())
      .addTo(map);
    markersRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
      markersRef.current = null;
    };
  }, []);

  // Mirror the attribution for RTL.
  useEffect(() => {
    mapRef.current?.attributionControl.setPosition(attributionPosition(locale));
  }, [locale]);

  // One marker per Reading that has a coordinate.
  useEffect(() => {
    const map = mapRef.current;
    const group = markersRef.current;
    if (!map || !group) return;
    group.clearLayers();
    const points: L.LatLngTuple[] = [];
    for (const reading of readings) {
      if (!reading.coordinate) continue;
      const point: L.LatLngTuple = [reading.coordinate.lat, reading.coordinate.lon];
      points.push(point);
      L.marker(point, {
        icon: ghostIcon(getSeverity(reading.value), locale),
        title: `${reading.label}: ${reading.value} ${reading.unit}`,
        alt: reading.label,
      }).addTo(group);
    }
    if (points.length === 0) return;
    const size = map.getSize();
    if (points.length === 1 || size.x === 0 || size.y === 0) {
      map.setView(points[0], points.length === 1 ? 6 : 3);
    } else {
      map.fitBounds(L.latLngBounds(points), { padding: [24, 24] });
    }
  }, [readings, getSeverity, locale]);

  return (
    <div
      ref={containerRef}
      className="hk-map"
      role="region"
      aria-label={t(locale, "viewMap")}
      dir="ltr"
    />
  );
}
