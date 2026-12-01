// This module is loaded with a dynamic import() the first time the user switches to the
// Map_View, so Leaflet and its CSS stay out of the main bundle.
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import type { Reading, Severity } from "../adapter/types";
import { localeDirection, type Locale } from "../i18n/locale";
import { severityName, t } from "../i18n/strings";
import { pickLine, type NarrationPack } from "../narration/narrator";
import { SEVERITY_GLYPHS } from "./GhostMarker";

export const OSM_TILE_URL = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
export const OSM_ATTRIBUTION = "© OpenStreetMap contributors";

export interface MapViewProps {
  /** Only Readings with a coordinate are plotted. */
  readings: Reading[];
  getSeverity: (value: number) => Severity;
  locale: Locale;
  /** Source of the narration line shown in each popup. */
  narrationPack?: NarrationPack;
  /** Called when a map tile fails to load, so the parent can fall back to the List_View. */
  onTileError?: () => void;
}

/** Small colored dot with the severity glyph. The color is set by CSS from data-severity. */
function dotIcon(severity: Severity): L.DivIcon {
  // Only constant glyphs go into the HTML. Reading data never does.
  const html =
    `<span class="hk-dot" data-severity="${severity}">` +
    `<span class="hk-dot-glyph" aria-hidden="true">${SEVERITY_GLYPHS[severity]}</span></span>`;
  return L.divIcon({ className: "hk-map-marker", html, iconSize: [22, 22], iconAnchor: [11, 11] });
}

/** Popup content built from DOM nodes with textContent, so reading data is never parsed as HTML. */
function popupContent(
  reading: Reading,
  severity: Severity,
  locale: Locale,
  line: string | undefined,
): HTMLElement {
  const root = document.createElement("div");
  root.className = "hk-popup";
  root.dir = localeDirection(locale);
  root.dataset.severity = severity;
  const name = document.createElement("strong");
  name.className = "hk-popup-name";
  const nameText = document.createElement("bdi");
  nameText.dir = "ltr";
  nameText.textContent = reading.label;
  name.appendChild(nameText);
  const value = document.createElement("div");
  value.className = "hk-popup-value";
  const valueText = document.createElement("bdi");
  valueText.dir = "ltr";
  valueText.textContent = `${reading.value} ${reading.unit}`;
  value.appendChild(valueText);
  const sev = document.createElement("div");
  sev.className = "hk-popup-severity";
  sev.textContent = `${SEVERITY_GLYPHS[severity]} ${severityName(locale, severity)}`;
  root.append(name, value, sev);
  if (line) {
    const em = document.createElement("em");
    em.className = "hk-popup-line";
    em.textContent = line;
    root.appendChild(em);
  }
  return root;
}
/** Attribution sits at the inline end of the map, so it moves to the left for RTL. */
function attributionPosition(locale: Locale): L.ControlPosition {
  return localeDirection(locale) === "rtl" ? "bottomleft" : "bottomright";
}

export function MapView({ readings, getSeverity, locale, narrationPack, onTileError }: MapViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.LayerGroup | null>(null);
  const fittedRef = useRef(false);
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
    readings.forEach((reading, index) => {
      if (!reading.coordinate) return;
      const point: L.LatLngTuple = [reading.coordinate.lat, reading.coordinate.lon];
      points.push(point);
      const severity = getSeverity(reading.value);
      const line = narrationPack ? pickLine(narrationPack, locale, severity, index) : undefined;
      const marker = L.marker(point, {
        icon: dotIcon(severity),
        title: `${reading.label}: ${reading.value} ${reading.unit}`,
        alt: reading.label,
      }).addTo(group);
      marker.bindPopup(
        L.popup({ offset: [0, -8], className: "hk-leaflet-popup" }).setContent(popupContent(reading, severity, locale, line)),
      );
      // Hover opens the popup; click and Enter open it too. The default click toggle is removed
      // so a click after a hover does not close it again.
      marker.off("click");
      marker.on("mouseover click", () => marker.openPopup());
    });
    // Fit once on first load, so later data refreshes do not move the user's view.
    if (points.length === 0 || fittedRef.current) return;
    fittedRef.current = true;
    const size = map.getSize();
    if (points.length === 1 || size.x === 0 || size.y === 0) {
      map.setView(points[0], points.length === 1 ? 6 : 3);
    } else {
      map.fitBounds(L.latLngBounds(points), { padding: [48, 48], maxZoom: 9 });
    }  }, [readings, getSeverity, locale, narrationPack]);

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
