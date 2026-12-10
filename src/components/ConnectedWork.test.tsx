// @vitest-environment happy-dom
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { getProjects, getWritings } from "../lib/content";
import ConnectedWork from "./ConnectedWork";

afterEach(cleanup);

function renderConnectedWork() {
  return render(<ConnectedWork projects={getProjects()} writings={getWritings()} />);
}

describe("Connected Work route behavior", () => {
  it("opens on Projects with the truthful project actions and relationship", () => {
    renderConnectedWork();

    expect(screen.getByRole("tab", { name: /Projects/ })).toHaveAttribute("aria-selected", "true");
    const discGolfCard = screen.getByRole("heading", { name: "Disc Golf Labs" }).closest("article");
    expect(discGolfCard).toBeInTheDocument();
    expect(within(discGolfCard!).getByRole("link", { name: "Project Details" })).toHaveAttribute(
      "href",
      "/projects/disc-golf-labs/",
    );
    expect(within(discGolfCard!).getByRole("link", { name: "Source Code" })).toHaveAttribute(
      "href",
      "https://github.com/NMasters52/DiscGolfLabs-Frontend",
    );
    expect(within(discGolfCard!).queryByRole("link", { name: "Live Site" })).not.toBeInTheDocument();
    expect(within(discGolfCard!).getByText("Related Writings").nextElementSibling).toHaveAttribute(
      "href",
      "/writings/small-models-strong-guardrails/",
    );
    expect(within(discGolfCard!).getByRole("link", { name: "Graph Engineering: Stop Thinking in Steps, Start Mapping Dependencies" })).toHaveAttribute(
      "href",
      "/writings/graph-engineering-dependencies/",
    );
  });

  it("switches tabs with conventional keys and renders the writing destinations", async () => {
    const user = userEvent.setup();
    renderConnectedWork();
    const projectsTab = screen.getByRole("tab", { name: /Projects/ });
    projectsTab.focus();

    await user.keyboard("{ArrowRight}");

    const writingsTab = screen.getByRole("tab", { name: /Writings/ });
    expect(writingsTab).toHaveFocus();
    expect(writingsTab).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText(/August 14, 2026 · \d+ min read/)).toBeInTheDocument();
    const writingLinks = screen.getAllByRole("link", { name: "Read writing" });
    expect(writingLinks).toHaveLength(3);
    expect(writingLinks[0]).toHaveAttribute(
      "href",
      "/writings/what-is-context-with-ai-models-and-how-does-it-work/",
    );
    expect(writingLinks[1]).toHaveAttribute(
      "href",
      "/writings/small-models-strong-guardrails/",
    );
    expect(writingLinks[2]).toHaveAttribute(
      "href",
      "/writings/graph-engineering-dependencies/",
    );
    const contextCard = screen.getByRole("heading", { name: "What is context with AI Models, and how does it work?" }).closest("article");
    expect(within(contextCard!).getByText("Engineering note")).toBeInTheDocument();
    expect(within(contextCard!).queryByText(/Related Project/)).not.toBeInTheDocument();
    const firstWritingCard = screen.getByRole("heading", { name: "Small Models, Strong Guardrails" }).closest("article");
    expect(within(firstWritingCard!).getByText("Related Project").nextElementSibling).toHaveAttribute(
      "href",
      "/projects/disc-golf-labs/",
    );

    await user.keyboard("{Home}");
    expect(projectsTab).toHaveFocus();
    await user.keyboard("{End}");
    expect(writingsTab).toHaveFocus();
    await user.keyboard("{ArrowLeft}");
    expect(projectsTab).toHaveFocus();
  });

  it("restores each tab panel horizontal scroll position", async () => {
    renderConnectedWork();
    const panel = screen.getByRole("tabpanel");
    panel.scrollLeft = 240;

    fireEvent.click(screen.getByRole("tab", { name: /Writings/ }));
    await waitFor(() => expect(panel.scrollLeft).toBe(0));
    panel.scrollLeft = 90;

    fireEvent.click(screen.getByRole("tab", { name: /Projects/ }));
    await waitFor(() => expect(panel.scrollLeft).toBe(240));
    fireEvent.click(screen.getByRole("tab", { name: /Writings/ }));
    await waitFor(() => expect(panel.scrollLeft).toBe(90));
  });

  it("shows carousel pills for each card and lets people jump between cards", async () => {
    const user = userEvent.setup();
    renderConnectedWork();

    const pills = screen.getAllByRole("button", { name: /^Show project/ });
    expect(pills).toHaveLength(4);
    expect(pills[0]).toHaveAttribute("aria-current", "true");

    await user.click(pills[2]);

    expect(pills[2]).toHaveAttribute("aria-current", "true");
    expect(pills[0]).not.toHaveAttribute("aria-current");
  });
});
