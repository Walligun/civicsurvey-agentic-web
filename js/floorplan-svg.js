// Interactive Architectural SVG Floor Plan renderer for CivicSurvey.
// Renders building zones, grid axes, live defect severity pins, and selection focus ring.
// Safe under Node StubDocument (gracefully skips SVG namespace calls when running headless tests).

import { SurveyData } from "./survey-data.js";

const SVG_NS = "http://www.w3.org/2000/svg";

export class FloorplanSvg {
  static render(container, defects, selectedId, onSelectDefect, onSelectZone) {
    if (!container || typeof document.createElementNS !== "function") {
      return;
    }
    container.replaceChildren();

    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 760 440");
    svg.setAttribute("class", "floorplan-svg");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", "Harbourview Mansion architectural inspection floor plan showing color-coded MBIS defect pins");

    // Drafting grid background
    const defs = document.createElementNS(SVG_NS, "defs");
    const pattern = document.createElementNS(SVG_NS, "pattern");
    pattern.setAttribute("id", "drafting-grid");
    pattern.setAttribute("width", "20");
    pattern.setAttribute("height", "20");
    pattern.setAttribute("patternUnits", "userSpaceOnUse");
    const gridPath = document.createElementNS(SVG_NS, "path");
    gridPath.setAttribute("d", "M 20 0 L 0 0 0 20");
    gridPath.setAttribute("fill", "none");
    gridPath.setAttribute("stroke", "#d7e0dc");
    gridPath.setAttribute("stroke-width", "0.75");
    pattern.appendChild(gridPath);
    defs.appendChild(pattern);
    svg.appendChild(defs);

    const bg = document.createElementNS(SVG_NS, "rect");
    bg.setAttribute("width", "760");
    bg.setAttribute("height", "440");
    bg.setAttribute("rx", "10");
    bg.setAttribute("fill", "#f8faf8");
    svg.appendChild(bg);

    const gridRect = document.createElementNS(SVG_NS, "rect");
    gridRect.setAttribute("width", "760");
    gridRect.setAttribute("height", "440");
    gridRect.setAttribute("fill", "url(#drafting-grid)");
    svg.appendChild(gridRect);

    // Outer architectural blueprint frame & grid axis markers
    const frame = document.createElementNS(SVG_NS, "rect");
    frame.setAttribute("x", "14");
    frame.setAttribute("y", "14");
    frame.setAttribute("width", "732");
    frame.setAttribute("height", "412");
    frame.setAttribute("rx", "6");
    frame.setAttribute("fill", "none");
    frame.setAttribute("stroke", "#0f3d3e");
    frame.setAttribute("stroke-width", "1.6");
    frame.setAttribute("stroke-dasharray", "6 4");
    svg.appendChild(frame);

    const titleText = document.createElementNS(SVG_NS, "text");
    titleText.setAttribute("x", "28");
    titleText.setAttribute("y", "36");
    titleText.setAttribute("class", "fp-title");
    titleText.textContent = "PLAN VIEW — TYPICAL PODIUM / TRANSFER LEVEL (SCALE 1:200 · SYNTHETIC DEMO)";
    svg.appendChild(titleText);

    const northText = document.createElementNS(SVG_NS, "text");
    northText.setAttribute("x", "732");
    northText.setAttribute("y", "36");
    northText.setAttribute("text-anchor", "end");
    northText.setAttribute("class", "fp-north");
    northText.textContent = "N ↑ · CAP. 123 MBIS";
    svg.appendChild(northText);

    // Count defects per zone for visual highlight
    const zoneDefectCounts = new Map();
    const zoneWorstClass = new Map();
    const rank = { "Class A": 3, "Class B": 2, "Class C": 1 };
    for (const d of defects) {
      zoneDefectCounts.set(d.zoneId, (zoneDefectCounts.get(d.zoneId) || 0) + 1);
      const prev = zoneWorstClass.get(d.zoneId);
      if (!prev || rank[d.severity] > rank[prev]) {
        zoneWorstClass.set(d.zoneId, d.severity);
      }
    }

    // Draw structural zones
    for (const zone of SurveyData.ZONES) {
      const g = document.createElementNS(SVG_NS, "g");
      g.setAttribute("class", "fp-zone");
      g.setAttribute("data-zone-id", zone.id);

      const worst = zoneWorstClass.get(zone.id);
      const fill = worst === "Class A"
        ? "#fef2f2"
        : worst === "Class B"
          ? "#fffbeb"
          : worst === "Class C"
            ? "#f0fdfa"
            : "#ffffff";
      const stroke = worst === "Class A"
        ? "#dc2626"
        : worst === "Class B"
          ? "#d97706"
          : "#0f766e";

      const rect = document.createElementNS(SVG_NS, "rect");
      rect.setAttribute("x", String(zone.svgRect.x));
      rect.setAttribute("y", String(zone.svgRect.y));
      rect.setAttribute("width", String(zone.svgRect.w));
      rect.setAttribute("height", String(zone.svgRect.h));
      rect.setAttribute("rx", "6");
      rect.setAttribute("fill", fill);
      rect.setAttribute("stroke", stroke);
      rect.setAttribute("stroke-width", worst === "Class A" ? "2" : "1.4");
      g.appendChild(rect);

      const label = document.createElementNS(SVG_NS, "text");
      label.setAttribute("x", String(zone.svgRect.x + 10));
      label.setAttribute("y", String(zone.svgRect.y + 20));
      label.setAttribute("class", "fp-zone-label");
      label.textContent = zone.shortName;
      g.appendChild(label);

      const area = document.createElementNS(SVG_NS, "text");
      area.setAttribute("x", String(zone.svgRect.x + 10));
      area.setAttribute("y", String(zone.svgRect.y + 35));
      area.setAttribute("class", "fp-zone-meta");
      const count = zoneDefectCounts.get(zone.id) || 0;
      area.textContent = `${zone.areaSqm} m² · ${count} ${count === 1 ? "defect" : "defects"}`;
      g.appendChild(area);

      g.addEventListener("click", () => {
        if (typeof onSelectZone === "function") {
          onSelectZone(zone.id);
        }
      });
      svg.appendChild(g);
    }

    // Draw interactive defect pins
    for (const defect of defects) {
      const rule = SurveyData.SEVERITY_RULES[defect.severity];
      const isSelected = defect.id === selectedId;
      const g = document.createElementNS(SVG_NS, "g");
      g.setAttribute("class", `fp-pin ${isSelected ? "is-selected" : ""}`);
      g.setAttribute("data-defect-id", defect.id);
      g.setAttribute("tabindex", "0");
      g.setAttribute("role", "button");
      g.setAttribute("aria-label", `${defect.id}: ${defect.title} (${defect.severity})`);

      if (isSelected) {
        const pulse = document.createElementNS(SVG_NS, "circle");
        pulse.setAttribute("cx", String(defect.x));
        pulse.setAttribute("cy", String(defect.y));
        pulse.setAttribute("r", "22");
        pulse.setAttribute("fill", "none");
        pulse.setAttribute("stroke", "#0f3d3e");
        pulse.setAttribute("stroke-width", "2.5");
        pulse.setAttribute("stroke-dasharray", "4 3");
        g.appendChild(pulse);
      }

      const circle = document.createElementNS(SVG_NS, "circle");
      circle.setAttribute("cx", String(defect.x));
      circle.setAttribute("cy", String(defect.y));
      circle.setAttribute("r", isSelected ? "15" : "13");
      circle.setAttribute("fill", rule.color);
      circle.setAttribute("stroke", "#ffffff");
      circle.setAttribute("stroke-width", "2.5");
      g.appendChild(circle);

      const badge = document.createElementNS(SVG_NS, "text");
      badge.setAttribute("x", String(defect.x));
      badge.setAttribute("y", String(defect.y + 4));
      badge.setAttribute("text-anchor", "middle");
      badge.setAttribute("class", "fp-pin-text");
      badge.textContent = defect.id.replace("DEF-", "");
      g.appendChild(badge);

      const tag = document.createElementNS(SVG_NS, "text");
      tag.setAttribute("x", String(defect.x));
      tag.setAttribute("y", String(defect.y + 27));
      tag.setAttribute("text-anchor", "middle");
      tag.setAttribute("class", "fp-pin-sub");
      tag.textContent = defect.remedialStrategy === "low-carbon" ? "ECO" : "STD";
      g.appendChild(tag);

      const handle = (ev) => {
        ev.stopPropagation();
        if (typeof onSelectDefect === "function") {
          onSelectDefect(defect.id);
        }
      };
      g.addEventListener("click", handle);
      g.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          handle(ev);
        }
      });
      svg.appendChild(g);
    }

    // Bottom legend bar inside SVG
    const legend = document.createElementNS(SVG_NS, "text");
    legend.setAttribute("x", "28");
    legend.setAttribute("y", "414");
    legend.setAttribute("class", "fp-legend");
    legend.textContent = "Click any numbered pin to inspect moisture, crack width, HKD BOQ & carbon delta · Click a zone to prefill a new defect pin";
    svg.appendChild(legend);

    container.appendChild(svg);
  }
}
