import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { SkeletonCard, SkeletonTable } from "@/components/shared/SkeletonLoaders";
import { PageSkeleton, TabSkeleton } from "@/components/shared/PageSkeleton";
import NetworkStatusBanner from "@/components/shared/NetworkStatusBanner";
import ResponsiveTable from "@/components/shared/ResponsiveTable";

describe("SkeletonCard", () => {
  it("renders with default lines", () => {
    const { container } = render(<SkeletonCard />);
    expect(container.querySelector(".animate-pulse")).toBeTruthy();
  });

  it("renders custom line count", () => {
    const { container } = render(<SkeletonCard lines={5} />);
    // 1 header row + 1 value row + (lines-1) text rows
    const muted = container.querySelectorAll(".bg-muted");
    expect(muted.length).toBeGreaterThanOrEqual(4);
  });
});

describe("SkeletonTable", () => {
  it("renders correct rows and cols", () => {
    const { container } = render(<SkeletonTable rows={3} cols={2} />);
    // Header row + 3 data rows = 4 flex rows
    const rows = container.querySelectorAll(".flex.gap-4");
    expect(rows.length).toBe(4);
  });
});

describe("PageSkeleton", () => {
  it("renders stat card skeletons + table skeleton", () => {
    const { container } = render(<PageSkeleton />);
    const pulseElements = container.querySelectorAll(".animate-pulse");
    expect(pulseElements.length).toBeGreaterThan(3);
  });
});

describe("TabSkeleton", () => {
  it("renders compact skeleton", () => {
    const { container } = render(<TabSkeleton />);
    expect(container.querySelector(".animate-pulse")).toBeTruthy();
  });
});

describe("ResponsiveTable", () => {
  it("wraps children in scroll container", () => {
    const { container } = render(
      <ResponsiveTable>
        <table><tbody><tr><td>Cell</td></tr></tbody></table>
      </ResponsiveTable>
    );
    expect(container.querySelector(".overflow-x-auto")).toBeTruthy();
    expect(screen.getByText("Cell")).toBeInTheDocument();
  });
});

describe("NetworkStatusBanner", () => {
  it("does not render when online", () => {
    const { container } = render(<NetworkStatusBanner />);
    expect(container.textContent).toBe("");
  });
});
