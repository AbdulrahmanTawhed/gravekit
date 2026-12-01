import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import type { Adapter, Reading } from "../adapter/types";
import { validateNarrationPack } from "../narration/narrator";
import samplePack from "../sample/samplePack.json";
import { sampleAdapter } from "../sample/sampleAdapter";
import { sampleTheme } from "../theme";
import { Dashboard } from "./Dashboard";

const pack = validateNarrationPack(samplePack);
const source = { name: "Example Open Data", url: "https://example.org/" };

function stub(fetchImpl: () => Promise<Reading[]>): Adapter<Reading[]> {
  return {
    sourceName: "Stub App",
    valueRange: { min: -Infinity, max: Infinity },
    fetch: fetchImpl,
    normalize: (raw) => raw,
    hauntRules: sampleAdapter.hauntRules,
  };
}

const reading: Reading = { id: "a", label: "Alpha", value: 1, unit: "u", location: { lat: 0, lon: 0 }, timestamp: "2024-01-01T00:00:00.000Z" } as Reading;

describe("Dashboard dataSource", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  test("shows the skeleton while loading, then links dataSource in status and footer", async () => {
    const { container } = render(
      <Dashboard adapter={stub(() => Promise.resolve([reading]))} theme={sampleTheme} narrationPack={pack} locale="en" dataSource={source} />,
    );
    expect(container.querySelector(".hk-skeleton-list")).not.toBeNull();
    await waitFor(() => expect(container.querySelector(".hk-status-live")).not.toBeNull());
    const links = screen.getAllByRole("link", { name: source.name });
    expect(links).toHaveLength(2);
    for (const a of links) expect(a.getAttribute("href")).toBe(source.url);
    expect(container.querySelector(".hk-status-live")?.textContent).not.toContain("Stub App");
    expect(container.querySelector(".hk-footer")?.textContent).not.toContain("Stub App");
  });

  test("falls back to the adapter name without a link when dataSource is omitted", async () => {
    const { container } = render(
      <Dashboard adapter={stub(() => Promise.resolve([reading]))} theme={sampleTheme} narrationPack={pack} locale="en" />,
    );
    await waitFor(() => expect(container.querySelector(".hk-status-live")).not.toBeNull());
    expect(screen.queryAllByRole("link")).toHaveLength(0);
    expect(container.querySelector(".hk-footer")?.textContent).toContain("Stub App");
  });

  test("shows the error state when the fetch fails", async () => {
    const { container } = render(
      <Dashboard adapter={stub(() => Promise.reject(new Error("boom")))} theme={sampleTheme} narrationPack={pack} locale="en" dataSource={source} />,
    );
    await waitFor(() => expect(container.querySelector(".hk-error")).not.toBeNull());
    expect(container.querySelector(".hk-skeleton-list")).toBeNull();
  });
});
