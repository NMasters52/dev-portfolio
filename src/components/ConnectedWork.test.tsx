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
    expect(screen.getByText("1 / 4")).toBeInTheDocument();

    await user.click(pills[2]);

    expect(pills[2]).toHaveAttribute("aria-current", "true");
    expect(pills[0]).not.toHaveAttribute("aria-current");
    expect(screen.getByText("3 / 4")).toBeInTheDocument();
  });

  it("steps between cards with Previous and Next buttons and updates labels per tab", async () => {
    const user = userEvent.setup();
    renderConnectedWork();

    const prevButton = screen.getByRole("button", { name: "Previous project" });
    const nextButton = screen.getByRole("button", { name: "Next project" });
    expect(prevButton).toBeDisabled();
    expect(nextButton).toBeEnabled();

    await user.click(nextButton);
    expect(screen.getByText("2 / 4")).toBeInTheDocument();
    expect(prevButton).toBeEnabled();

    await user.click(nextButton);
    await user.click(nextButton);
    expect(screen.getByText("4 / 4")).toBeInTheDocument();
    expect(nextButton).toBeDisabled();

    await user.click(prevButton);
    expect(screen.getByText("3 / 4")).toBeInTheDocument();
    expect(nextButton).toBeEnabled();

    await user.click(screen.getByRole("tab", { name: /Writings/ }));
    expect(screen.getByRole("button", { name: "Previous writing" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Next writing" })).toBeEnabled();
    expect(screen.getByText("1 / 3")).toBeInTheDocument();
  });

  it("supports keyboard arrow, Home, and End navigation inside the carousel panel", async () => {
    const user = userEvent.setup();
    renderConnectedWork();

    const panel = screen.getByRole("tabpanel");
    panel.focus();

    await user.keyboard("{ArrowRight}");
    expect(screen.getByText("2 / 4")).toBeInTheDocument();

    await user.keyboard("{End}");
    expect(screen.getByText("4 / 4")).toBeInTheDocument();

    await user.keyboard("{ArrowLeft}");
    expect(screen.getByText("3 / 4")).toBeInTheDocument();

    await user.keyboard("{Home}");
    expect(screen.getByText("1 / 4")).toBeInTheDocument();
  });

  it("scrolls horizontally when dragging with a mouse without hijacking links", () => {
    renderConnectedWork();
    const panel = screen.getByRole("tabpanel");
    panel.scrollLeft = 200;

    fireEvent.pointerDown(panel, { button: 0, clientX: 300, pointerId: 1, pointerType: "mouse" });
    fireEvent.pointerMove(panel, { clientX: 180, pointerId: 1, pointerType: "mouse" });
    expect(panel).toHaveClass("is-dragging");
    expect(panel.scrollLeft).toBe(320);

    fireEvent.pointerUp(panel, { clientX: 180, pointerId: 1, pointerType: "mouse" });
    expect(panel).not.toHaveClass("is-dragging");

    const projectLink = screen.getAllByRole("link", { name: "Project Details" })[0];
    fireEvent.pointerDown(projectLink, { button: 0, clientX: 300, pointerId: 2, pointerType: "mouse" });
    fireEvent.pointerMove(projectLink, { clientX: 180, pointerId: 2, pointerType: "mouse" });
    expect(panel).not.toHaveClass("is-dragging");
    expect(panel.scrollLeft).toBe(320);
  });

  it("stops Next cleanly at max scroll on wide viewports with multiple visible cards", async () => {
    const user = userEvent.setup();
    renderConnectedWork();

    const panel = screen.getByRole("tabpanel") as HTMLDivElement;
    const cards = Array.from(panel.querySelectorAll<HTMLElement>(".card"));
    const cardWidth = 512;
    const gap = 20;
    const paddingLeft = 40;
    const clientWidth = 1116;
    const scrollWidth = 2160; // maxScrollLeft = 1044

    Object.defineProperty(panel, "clientWidth", { configurable: true, value: clientWidth });
    Object.defineProperty(panel, "scrollWidth", { configurable: true, value: scrollWidth });
    panel.style.paddingLeft = `${paddingLeft}px`;
    panel.getBoundingClientRect = () => new DOMRect(0, 0, clientWidth, 500);
    cards.forEach((card, index) => {
      card.getBoundingClientRect = () => new DOMRect(
        paddingLeft + index * (cardWidth + gap) - panel.scrollLeft,
        0,
        cardWidth,
        460,
      );
    });
    panel.scrollTo = ((options?: ScrollToOptions | number) => {
      const left = typeof options === "number" ? options : (options?.left ?? 0);
      panel.scrollLeft = left;
      fireEvent.scroll(panel);
    }) as typeof panel.scrollTo;

    fireEvent.scroll(panel);
    const nextButton = screen.getByRole("button", { name: "Next project" });
    const prevButton = screen.getByRole("button", { name: "Previous project" });

    expect(prevButton).toBeDisabled();
    expect(nextButton).toBeEnabled();

    await user.click(nextButton);
    expect(panel.scrollLeft).toBe(532);
    expect(prevButton).toBeEnabled();
    expect(nextButton).toBeEnabled();

    await user.click(nextButton);
    expect(panel.scrollLeft).toBe(1044);
    expect(nextButton).toBeDisabled();
    expect(screen.getByText("4 / 4")).toBeInTheDocument();

    await user.click(prevButton);
    expect(panel.scrollLeft).toBe(532);
    expect(nextButton).toBeEnabled();
  });
});
