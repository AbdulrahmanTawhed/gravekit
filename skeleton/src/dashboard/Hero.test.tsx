import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { cleanup, render, waitFor } from "@testing-library/react";
import { SEVERITIES } from "../adapter/types";
import { validateNarrationPack } from "../narration/narrator";
import samplePack from "../sample/samplePack.json";
import { sampleAdapter } from "../sample/sampleAdapter";
import { sampleTheme } from "../theme";
import { Dashboard } from "./Dashboard";
import { GhostIcon } from "./GhostIcon";

const pack = validateNarrationPack(samplePack);

describe("Dashboard hero and footer", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  test("shows the tagline per locale, live status and footer", async () => {
    const { container } = render(
      <Dashboard
        adapter={sampleAdapter}
        theme={sampleTheme}
        narrationPack={pack}
        locale="ar"
        tagline={{ en: "Hello", ar: "مرحبا" }}
        githubUrl="https://github.com/example/repo"
      />,
    );
    expect(container.querySelector(".hk-tagline")?.textContent).toBe("مرحبا");
    await waitFor(() => expect(container.querySelector(".hk-status-live")).not.toBeNull());
    expect(container.querySelector(".hk-footer a")?.getAttribute("href")).toBe(
      "https://github.com/example/repo",
    );
  });

  test("omits the tagline and GitHub link when not given", () => {
    const { container } = render(
      <Dashboard adapter={sampleAdapter} theme={sampleTheme} narrationPack={pack} locale="en" />,
    );
    expect(container.querySelector(".hk-tagline")).toBeNull();
    expect(container.querySelector(".hk-footer a")).toBeNull();
  });

  test("each severity has a distinct ghost shape", () => {
    const shapes = SEVERITIES.map((s) => {
      const { container, unmount } = render(<GhostIcon severity={s} />);
      const html = container.querySelector("svg")!.innerHTML;
      unmount();
      return html;
    });
    expect(new Set(shapes).size).toBe(SEVERITIES.length);
  });
});
