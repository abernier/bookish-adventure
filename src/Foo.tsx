import { useEffect, useRef, useMemo } from "react";
import { useDebounceCallback, useEventListener } from "usehooks-ts";
import { useTocObserver } from "./useTocObserver";

interface TocItem {
  id: string;
  label: string;
  children?: TocItem[];
}

interface FooProps {
  items?: TocItem[];
}

const defaultItems: TocItem[] = [
  { id: "intro", label: "Intro" },
  {
    id: "dev",
    label: "Developer Mode",
    children: [
      { id: "dev-edit-html", label: "Edit HTML" },
      { id: "dev-element-classes", label: "Element Classes" },
      { id: "dev-slide-classes", label: "Slide Classes" },
      { id: "dev-export-html", label: "Export HTML" },
    ],
  },
  {
    id: "css",
    label: "CSS Editor",
    children: [
      { id: "css-fonts", label: "Custom Fonts" },
      { id: "css-developer-mode", label: "Developer Mode" },
      { id: "css-examples", label: "Examples" },
    ],
  },
];

interface TocItemWithPath {
  id: string;
  pathStart: number;
  pathEnd: number;
}

export function Foo({ items = defaultItems }: FooProps) {
  const tocRef = useRef<HTMLElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const itemsRefMapRef = useRef<Map<string, HTMLAnchorElement>>(new Map());
  const pathItemsRef = useRef<TocItemWithPath[]>([]);
  const pathLengthRef = useRef<number>(0);

  // Store last active range to prevent line from disappearing between sections
  const lastActiveRangeRef = useRef<{ start: number; end: number } | null>(
    null,
  );

  // Factor of screen size that the element must cross
  // before it's considered visible
  const TOP_MARGIN = 0.1;
  const BOTTOM_MARGIN = 0.2;

  // Extract all IDs from items (including nested)
  const allIds = useMemo(() => {
    const extractIds = (items: TocItem[]): string[] => {
      return items.flatMap((item) => [
        item.id,
        ...(item.children ? extractIds(item.children) : []),
      ]);
    };
    return extractIds(items);
  }, [items]);

  // Use the custom hook to track visible sections declaratively
  const activeIds = useTocObserver(allIds, {
    topMargin: TOP_MARGIN,
    bottomMargin: BOTTOM_MARGIN,
  });

  const drawPath = () => {
    if (!tocRef.current || !pathRef.current) return;

    const tocPath = pathRef.current;
    const anchors = tocRef.current.querySelectorAll("a");

    // Build refs map and path items
    itemsRefMapRef.current.clear();
    pathItemsRef.current = [];

    Array.from(anchors).forEach((anchor) => {
      const href = anchor.getAttribute("href");
      if (!href) return;
      const id = href.slice(1);
      const target = document.getElementById(id);

      if (target) {
        // Store reference in map for quick access
        itemsRefMapRef.current.set(id, anchor as HTMLAnchorElement);
      }
    });

    // Check if getTotalLength is available
    // This method is not available in jsdom (used in tests), so we check before using it
    // to avoid runtime errors in test environments
    if (typeof tocPath.getTotalLength !== "function") {
      return;
    }

    // Compute path
    const path: (string | number)[] = [];
    let pathIndent: number | undefined;

    Array.from(anchors).forEach((anchor, i) => {
      const href = anchor.getAttribute("href");
      if (!href) return;
      const id = href.slice(1);

      const x = anchor.offsetLeft - 5;
      const y = anchor.offsetTop;
      const height = anchor.offsetHeight;

      let pathStart = 0;
      let pathEnd = 0;

      if (i === 0) {
        path.push("M", x, y, "L", x, y + height);
        pathStart = 0;
      } else {
        // Draw an additional line when there's a change in indent levels
        if (pathIndent !== undefined && pathIndent !== x) {
          path.push("L", pathIndent, y);
        }

        path.push("L", x, y);

        // Set the current path so that we can measure it
        tocPath.setAttribute("d", path.join(" "));
        pathStart = tocPath.getTotalLength() || 0;

        path.push("L", x, y + height);
      }

      pathIndent = x;

      tocPath.setAttribute("d", path.join(" "));
      pathEnd = tocPath.getTotalLength();

      pathItemsRef.current.push({ id, pathStart, pathEnd });
    });

    pathLengthRef.current = tocPath.getTotalLength();
  };

  // Update SVG path based on activeIds changes
  useEffect(() => {
    if (!pathRef.current) return;

    const tocPath = pathRef.current;

    let pathStart = pathLengthRef.current;
    let pathEnd = 0;
    let visibleItems = 0;

    // Calculate the range of the path based on active IDs
    pathItemsRef.current.forEach((pathItem) => {
      if (activeIds.has(pathItem.id)) {
        pathStart = Math.min(pathItem.pathStart, pathStart);
        pathEnd = Math.max(pathItem.pathEnd, pathEnd);
        visibleItems += 1;
      }
    });

    // Update SVG path attributes with sticky behavior
    if (visibleItems > 0 && pathStart < pathEnd) {
      // Case 1: Active items visible - draw and save position
      tocPath.setAttribute("stroke-dashoffset", "1");
      tocPath.setAttribute(
        "stroke-dasharray",
        `1,${pathStart},${pathEnd - pathStart},${pathLengthRef.current}`,
      );
      tocPath.setAttribute("opacity", "1");

      // Save this position as the last known active range
      lastActiveRangeRef.current = { start: pathStart, end: pathEnd };
    } else if (lastActiveRangeRef.current) {
      // Case 2: No active items (in margin), but we have a previous position
      // Keep the line at the last position instead of hiding it
      const { start, end } = lastActiveRangeRef.current;
      tocPath.setAttribute(
        "stroke-dasharray",
        `1,${start},${end - start},${pathLengthRef.current}`,
      );
      // Keep opacity at 1 to maintain visibility
      tocPath.setAttribute("opacity", "1");
    } else {
      // Case 3: Nothing to show (beginning of page)
      tocPath.setAttribute("opacity", "0");
    }
  }, [activeIds]);

  // Debounced resize handler using usehooks-ts for better performance
  const debouncedResize = useDebounceCallback(() => {
    drawPath();
  }, 150);

  // Use useEventListener hook for cleaner event handling
  useEventListener("resize", debouncedResize);

  // NEW: Observe internal size changes and font loading
  useEffect(() => {
    // A. Handle font loading
    // Redraw the path once fonts are ready
    document.fonts.ready
      .then(() => {
        drawPath();
      })
      .catch((error) => {
        // Fonts API error should not break the component
        console.warn("Font loading detection failed:", error);
      });

    // B. ResizeObserver on the TOC container
    // Useful if the TOC is in a flex/grid layout that changes dynamically
    const resizeObserver = new ResizeObserver(() => {
      // Use the debounced version to avoid spamming
      debouncedResize();
    });

    if (tocRef.current) {
      resizeObserver.observe(tocRef.current);
    }

    return () => {
      resizeObserver.disconnect();
    };
  }, []); // [] because we only want to set up observers on mount

  useEffect(() => {
    // Initial draw
    drawPath();
  }, [items]);

  const renderTocItems = (items: TocItem[], isNested = false) => {
    return (
      <ul className={isNested ? "pl-8 list-none p-0 m-0" : "list-none p-0 m-0"}>
        {items.map((item) => {
          const isActive = activeIds.has(item.id);
          return (
            <li key={item.id}>
              <a
                href={`#${item.id}`}
                aria-current={isActive ? "location" : undefined}
                className={`block text-[#aaa] transition-all duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                  isActive ? "visible text-[#111] translate-x-[5px]" : ""
                }`}
              >
                {item.label}
              </a>
              {item.children && renderTocItems(item.children, true)}
            </li>
          );
        })}
      </ul>
    );
  };

  return (
    <nav className="toc relative" ref={tocRef}>
      {renderTocItems(items)}
      <svg
        className="toc-marker absolute top-0 left-0 w-full h-full -z-10 [&_path]:transition-[stroke-dasharray] [&_path]:duration-300 [&_path]:ease-in-out"
        width="200"
        height="200"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          ref={pathRef}
          stroke="#444"
          strokeWidth="3"
          fill="transparent"
          strokeDasharray="0, 0, 0, 1000"
          strokeLinecap="round"
          strokeLinejoin="round"
          transform="translate(-0.5, -0.5)"
        />
      </svg>
    </nav>
  );
}
