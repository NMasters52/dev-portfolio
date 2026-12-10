import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from "react";
import type { Project, Writing } from "../lib/content";
import { Icon } from "./Icon";

type WorkView = "projects" | "writings";

interface Props {
  projects: Project[];
  writings: Writing[];
}

const views: WorkView[] = ["projects", "writings"];
const DRAG_THRESHOLD_PX = 6;
const SCROLL_EPSILON_PX = 4;
const END_SNAP_TOLERANCE_PX = 24;

function prefersReducedMotion() {
  return (
    typeof window !== "undefined"
    && typeof window.matchMedia === "function"
    && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export default function ConnectedWork({ projects, writings }: Props) {
  const [activeView, setActiveView] = useState<WorkView>("projects");
  const [activeCardIndex, setActiveCardIndex] = useState(0);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(projects.length > 1);
  const [isDragging, setIsDragging] = useState(false);

  const scrollPositions = useRef<Record<WorkView, number>>({ projects: 0, writings: 0 });
  const savedCardIndices = useRef<Record<WorkView, number>>({ projects: 0, writings: 0 });
  const selectedEndIndex = useRef<number | null>(null);
  const suppressNextClick = useRef(false);
  const dragState = useRef<{
    pointerId: number | null;
    startX: number;
    startScrollLeft: number;
    dragged: boolean;
  }>({
    pointerId: null,
    startX: 0,
    startScrollLeft: 0,
    dragged: false,
  });

  const panel = useRef<HTMLDivElement>(null);
  const tabs = useRef<Record<WorkView, HTMLButtonElement | null>>({ projects: null, writings: null });

  const itemCount = activeView === "projects" ? projects.length : writings.length;
  const itemLabel = activeView === "projects" ? "project" : "writing";
  const viewLabel = activeView === "projects" ? "Projects" : "Writings";

  const getScrollMetrics = useCallback((currentPanel: HTMLDivElement) => {
    const cards = Array.from(currentPanel.querySelectorAll<HTMLElement>(".card"));
    const maxScrollLeft = Math.max(0, currentPanel.scrollWidth - currentPanel.clientWidth);
    const isMeasured = currentPanel.clientWidth > 0;
    const panelBounds = currentPanel.getBoundingClientRect();
    const paddingLeft = parseFloat(getComputedStyle(currentPanel).paddingLeft) || 0;

    const targets = cards.map((card, index) => {
      if (!isMeasured || maxScrollLeft <= 0) return 0;
      if (index === cards.length - 1) return maxScrollLeft;
      const raw = card.getBoundingClientRect().left - panelBounds.left + currentPanel.scrollLeft - paddingLeft;
      const clamped = Math.max(0, Math.min(maxScrollLeft, Math.round(raw)));
      return maxScrollLeft - clamped <= END_SNAP_TOLERANCE_PX ? maxScrollLeft : clamped;
    });

    return { cards, maxScrollLeft, isMeasured, targets };
  }, []);

  const updateScrollState = useCallback(() => {
    const currentPanel = panel.current;
    if (!currentPanel) return;

    const { cards, maxScrollLeft, isMeasured, targets } = getScrollMetrics(currentPanel);
    if (cards.length === 0) {
      setCanScrollLeft(false);
      setCanScrollRight(false);
      setActiveCardIndex(0);
      return;
    }

    if (!isMeasured) {
      setActiveCardIndex((current) => {
        const clamped = Math.max(0, Math.min(cards.length - 1, current));
        setCanScrollLeft(clamped > 0);
        setCanScrollRight(clamped < cards.length - 1);
        return clamped;
      });
      return;
    }

    const scrollLeft = currentPanel.scrollLeft;
    const nextCanScrollLeft = scrollLeft > SCROLL_EPSILON_PX;
    const nextCanScrollRight = maxScrollLeft > SCROLL_EPSILON_PX && scrollLeft < maxScrollLeft - SCROLL_EPSILON_PX;
    setCanScrollLeft(nextCanScrollLeft);
    setCanScrollRight(nextCanScrollRight);

    let nextIndex = 0;
    if (maxScrollLeft > SCROLL_EPSILON_PX && scrollLeft >= maxScrollLeft - SCROLL_EPSILON_PX) {
      const preferred = selectedEndIndex.current;
      nextIndex = preferred !== null && targets[preferred] === maxScrollLeft
        ? preferred
        : cards.length - 1;
    } else {
      selectedEndIndex.current = null;
      nextIndex = targets.reduce((closestIndex, target, index) => (
        Math.abs(target - scrollLeft) < Math.abs(targets[closestIndex] - scrollLeft)
          ? index
          : closestIndex
      ), 0);
    }

    savedCardIndices.current[activeView] = nextIndex;
    setActiveCardIndex(nextIndex);
  }, [activeView, getScrollMetrics]);

  const scrollToCard = useCallback((index: number) => {
    const currentPanel = panel.current;
    if (!currentPanel) return;

    const { cards, maxScrollLeft, isMeasured, targets } = getScrollMetrics(currentPanel);
    if (cards.length === 0) return;

    const clampedIndex = Math.max(0, Math.min(cards.length - 1, index));
    savedCardIndices.current[activeView] = clampedIndex;
    setActiveCardIndex(clampedIndex);

    if (!isMeasured) {
      setCanScrollLeft(clampedIndex > 0);
      setCanScrollRight(clampedIndex < cards.length - 1);
      return;
    }

    const target = targets[clampedIndex] ?? 0;
    selectedEndIndex.current = maxScrollLeft > SCROLL_EPSILON_PX && target === maxScrollLeft
      ? clampedIndex
      : null;

    const behavior: ScrollBehavior = prefersReducedMotion() ? "auto" : "smooth";
    if (typeof currentPanel.scrollTo === "function") {
      currentPanel.scrollTo({ left: target, behavior });
    } else {
      currentPanel.scrollLeft = target;
    }
  }, [activeView, getScrollMetrics]);

  const stepCarousel = useCallback((direction: -1 | 1) => {
    const currentPanel = panel.current;
    if (!currentPanel) return;

    const { cards, maxScrollLeft, isMeasured, targets } = getScrollMetrics(currentPanel);
    if (cards.length === 0) return;

    if (!isMeasured || maxScrollLeft <= SCROLL_EPSILON_PX) {
      scrollToCard(activeCardIndex + direction);
      return;
    }

    const currentScroll = currentPanel.scrollLeft;
    if (direction === 1) {
      const nextTargetIndex = targets.findIndex((target) => target > currentScroll + 8);
      if (nextTargetIndex === -1) return;
      const targetIndex = targets[nextTargetIndex] === maxScrollLeft
        ? cards.length - 1
        : nextTargetIndex;
      scrollToCard(targetIndex);
    } else {
      let prevTargetIndex = -1;
      for (let i = targets.length - 1; i >= 0; i -= 1) {
        if (targets[i] < currentScroll - 8) {
          prevTargetIndex = i;
          break;
        }
      }
      if (prevTargetIndex === -1) return;
      scrollToCard(prevTargetIndex);
    }
  }, [activeCardIndex, getScrollMetrics, scrollToCard]);

  useEffect(() => {
    const frame = requestAnimationFrame(updateScrollState);
    const handleResize = () => updateScrollState();
    window.addEventListener("resize", handleResize);

    let observer: ResizeObserver | undefined;
    if (typeof ResizeObserver !== "undefined" && panel.current) {
      observer = new ResizeObserver(handleResize);
      observer.observe(panel.current);
    }

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", handleResize);
      observer?.disconnect();
    };
  }, [activeView, updateScrollState]);

  function selectView(view: WorkView, moveFocus = false) {
    if (view === activeView) return;
    if (panel.current) scrollPositions.current[activeView] = panel.current.scrollLeft;
    savedCardIndices.current[activeView] = activeCardIndex;
    selectedEndIndex.current = null;
    setActiveView(view);
    setActiveCardIndex(savedCardIndices.current[view]);
    requestAnimationFrame(() => {
      if (panel.current) panel.current.scrollLeft = scrollPositions.current[view];
      updateScrollState();
      if (moveFocus) tabs.current[view]?.focus();
    });
  }

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, view: WorkView) {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const index = views.indexOf(view);
    const nextView = event.key === "Home"
      ? views[0]
      : event.key === "End"
        ? views.at(-1)!
        : views[(index + (event.key === "ArrowRight" ? 1 : -1) + views.length) % views.length];
    selectView(nextView, true);
  }

  function handlePanelKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      stepCarousel(1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      stepCarousel(-1);
    } else if (event.key === "Home") {
      event.preventDefault();
      scrollToCard(0);
    } else if (event.key === "End") {
      event.preventDefault();
      scrollToCard(itemCount - 1);
    }
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest("a, button")) return;
    const currentPanel = panel.current;
    if (!currentPanel) return;

    selectedEndIndex.current = null;
    dragState.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startScrollLeft: currentPanel.scrollLeft,
      dragged: false,
    };
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    const state = dragState.current;
    const currentPanel = panel.current;
    if (!currentPanel || state.pointerId !== event.pointerId) return;

    const deltaX = event.clientX - state.startX;
    if (!state.dragged && Math.abs(deltaX) > DRAG_THRESHOLD_PX) {
      state.dragged = true;
      setIsDragging(true);
      currentPanel.setPointerCapture?.(event.pointerId);
    }

    if (state.dragged) {
      currentPanel.scrollLeft = state.startScrollLeft - deltaX;
    }
  }

  function endDrag(event: PointerEvent<HTMLDivElement>) {
    const state = dragState.current;
    const currentPanel = panel.current;
    if (state.pointerId !== event.pointerId) return;

    if (state.dragged) {
      suppressNextClick.current = true;
      window.setTimeout(() => {
        suppressNextClick.current = false;
      }, 0);
      currentPanel?.releasePointerCapture?.(event.pointerId);
      setIsDragging(false);
    }

    dragState.current = {
      pointerId: null,
      startX: 0,
      startScrollLeft: 0,
      dragged: false,
    };
  }

  function handleClickCapture(event: MouseEvent<HTMLDivElement>) {
    if (!suppressNextClick.current) return;
    suppressNextClick.current = false;
    event.preventDefault();
    event.stopPropagation();
  }

  return (
    <div className="work-shell">
      <div className="work-tabs" role="tablist" aria-label="Connected Work views">
        {views.map((view) => {
          const active = activeView === view;
          const count = view === "projects" ? projects.length : writings.length;
          const label = view === "projects" ? "Projects" : "Writings";
          return (
            <button
              aria-controls="connected-work-panel"
              aria-selected={active}
              className="work-tab"
              id={`${view}-tab`}
              key={view}
              onClick={() => selectView(view)}
              onKeyDown={(event) => handleTabKeyDown(event, view)}
              ref={(element) => { tabs.current[view] = element; }}
              role="tab"
              tabIndex={active ? 0 : -1}
              type="button"
            >
              {label} <span aria-label={`${count} ${label.toLowerCase()}`}>{count}</span>
            </button>
          );
        })}
      </div>

      <div className="work-controls">
        <div className="work-controls-progress">
          <div className="work-pagination" role="group" aria-label={`${viewLabel} carousel`}>
            {Array.from({ length: itemCount }, (_, index) => (
              <button
                aria-current={activeCardIndex === index ? "true" : undefined}
                aria-label={`Show ${itemLabel} ${index + 1}`}
                className="work-pagination-pill"
                key={index}
                onClick={() => scrollToCard(index)}
                type="button"
              />
            ))}
          </div>
          <span className="work-counter" aria-live="polite">
            {activeCardIndex + 1} / {itemCount}
          </span>
        </div>

        <div className="work-nav" role="group" aria-label={`Browse ${viewLabel.toLowerCase()}`}>
          <button
            aria-label={`Previous ${itemLabel}`}
            className="work-nav-button"
            disabled={!canScrollLeft}
            onClick={() => stepCarousel(-1)}
            type="button"
          >
            <Icon name="arrow-left" size={16} strokeWidth={1.8} />
            <span className="work-nav-label">Prev</span>
          </button>
          <button
            aria-label={`Next ${itemLabel}`}
            className="work-nav-button"
            disabled={!canScrollRight}
            onClick={() => stepCarousel(1)}
            type="button"
          >
            <span className="work-nav-label">Next</span>
            <Icon name="arrow-right" size={16} strokeWidth={1.8} />
          </button>
        </div>
      </div>

      <div className="work-panel-wrap">
        <div
          aria-labelledby={`${activeView}-tab`}
          className={`work-panel${isDragging ? " is-dragging" : ""}`}
          id="connected-work-panel"
          onClickCapture={handleClickCapture}
          onKeyDown={handlePanelKeyDown}
          onPointerCancel={endDrag}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={endDrag}
          onScroll={updateScrollState}
          onWheel={() => { selectedEndIndex.current = null; }}
          ref={panel}
          role="tabpanel"
          tabIndex={0}
        >
          <div className="card-grid">
            {activeView === "projects"
              ? projects.map((project) => <ProjectCard key={project.slug} project={project} />)
              : writings.map((writing) => (
                <WritingCard key={writing.slug} projects={projects} writing={writing} />
              ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function ProjectCard({ project }: { project: Project }) {
  const visibleTags = project.tags.slice(0, 3);
  const remainingTags = project.tags.length - visibleTags.length;

  return (
    <article className="card">
      <p className="card-record"><span>{project.statusLabel}</span></p>
      <h3><a href={`/projects/${project.slug}/`}>{project.title}</a></h3>
      <p>{project.summary}</p>
      <ul className="tags" aria-label="Technologies">
        {visibleTags.map((tag) => <li key={tag}>{tag}</li>)}
        {remainingTags > 0 && <li aria-label={`${remainingTags} more technologies`}>+{remainingTags}</li>}
      </ul>
      <div className="links">
        <a href={`/projects/${project.slug}/`}>Project Details</a>
        <a href={project.repositoryUrl}>Source Code</a>
        {project.liveUrl && <a href={project.liveUrl}>Live Site</a>}
      </div>
      {project.relatedWritings.length > 0 && <div className="card-footer">
        <div className="related">
          <span>{project.relatedWritings.length === 1 ? "Related Writing" : "Related Writings"}</span>
          {project.relatedWritings.map((writing) => (
            <a href={`/writings/${writing.slug}/`} key={writing.slug}>{writing.title}</a>
          ))}
        </div>
      </div>}
    </article>
  );
}

function WritingCard({ writing, projects }: { writing: Writing; projects: Project[] }) {
  const relatedProjects = writing.relatedProjects.map((slug) => projects.find((project) => project.slug === slug)!);

  return (
    <article className="card">
      <p className="card-record"><span>Writing</span><span>{relatedProjects.length ? "Connected note" : "Engineering note"}</span></p>
      <h3><a href={`/writings/${writing.slug}/`}>{writing.title}</a></h3>
      <p>{writing.summary}</p>
      <ul className="tags" aria-label="Topics">{writing.tags.map((tag) => <li key={tag}>{tag}</li>)}</ul>
      <div className="links"><a href={`/writings/${writing.slug}/`}>Read writing</a></div>
      <div className="card-footer">
        {relatedProjects.length > 0 && <div className="related">
          <span>{relatedProjects.length === 1 ? "Related Project" : "Related Projects"}</span>
          {relatedProjects.map((project) => (
            <a href={`/projects/${project.slug}/`} key={project.slug}>{project.title}</a>
          ))}
        </div>}
        <p className="card-support">Published {writing.formattedPublishedAt} · {writing.readingTimeMinutes} min read</p>
      </div>
    </article>
  );
}
