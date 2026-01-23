import { useEffect, useRef } from "react";
import { useDebounceCallback, useEventListener } from "usehooks-ts";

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
  anchor: HTMLAnchorElement;
  target: HTMLElement;
  pathStart: number;
  pathEnd: number;
}

export function Foo({ items = defaultItems }: FooProps) {
  const tocRef = useRef<HTMLElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const tocItemsRef = useRef<TocItemWithPath[]>([]);
  const pathLengthRef = useRef<number>(0);
  const lastPathStartRef = useRef<number | undefined>(undefined);
  const lastPathEndRef = useRef<number | undefined>(undefined);
  const rafIdRef = useRef<number | undefined>(undefined);
  const observerRef = useRef<IntersectionObserver | undefined>(undefined);
  const visibleSectionsRef = useRef<Set<string>>(new Set());

  // Factor of screen size that the element must cross
  // before it's considered visible
  const TOP_MARGIN = 0.1;
  const BOTTOM_MARGIN = 0.2;

  const drawPath = () => {
    if (!tocRef.current || !pathRef.current) return;

    const tocPath = pathRef.current;
    const anchors = tocRef.current.querySelectorAll("a");

    // Build tocItems array
    tocItemsRef.current = Array.from(anchors)
      .map((anchor) => {
        const href = anchor.getAttribute("href");
        if (!href) return null;
        const target = document.getElementById(href.slice(1));

        return target
          ? {
              anchor: anchor as HTMLAnchorElement,
              target,
              pathStart: 0,
              pathEnd: 0,
            }
          : null;
      })
      .filter((item): item is TocItemWithPath => item !== null);

    // Check if getTotalLength is available (not available in jsdom)
    if (typeof tocPath.getTotalLength !== "function") {
      return;
    }

    // Compute path
    const path: (string | number)[] = [];
    let pathIndent: number | undefined;

    tocItemsRef.current.forEach((tocItem, i) => {
      const x = tocItem.anchor.offsetLeft - 5;
      const y = tocItem.anchor.offsetTop;
      const height = tocItem.anchor.offsetHeight;

      if (i === 0) {
        path.push("M", x, y, "L", x, y + height);
        tocItem.pathStart = 0;
      } else {
        // Draw an additional line when there's a change in indent levels
        if (pathIndent !== x) path.push("L", pathIndent!, y);

        path.push("L", x, y);

        // Set the current path so that we can measure it
        tocPath.setAttribute("d", path.join(" "));
        tocItem.pathStart = tocPath.getTotalLength() || 0;

        path.push("L", x, y + height);
      }

      pathIndent = x;

      tocPath.setAttribute("d", path.join(" "));
      tocItem.pathEnd = tocPath.getTotalLength();
    });

    pathLengthRef.current = tocPath.getTotalLength();

    sync();
  };

  const sync = () => {
    // Cancel any pending animation frame
    if (rafIdRef.current !== undefined) {
      return;
    }

    // Use requestAnimationFrame to sync updates with browser refresh
    rafIdRef.current = requestAnimationFrame(() => {
      rafIdRef.current = undefined;

      if (!pathRef.current) return;

      const tocPath = pathRef.current;

      let pathStart = pathLengthRef.current;
      let pathEnd = 0;

      let visibleItems = 0;

      // Use IntersectionObserver data instead of getBoundingClientRect
      tocItemsRef.current.forEach((tocItem) => {
        const isVisible = visibleSectionsRef.current.has(tocItem.target.id);

        if (isVisible) {
          pathStart = Math.min(tocItem.pathStart, pathStart);
          pathEnd = Math.max(tocItem.pathEnd, pathEnd);

          visibleItems += 1;
          tocItem.anchor.classList.add("visible");
        } else {
          tocItem.anchor.classList.remove("visible");
        }
      });

      // Specify the visible path or hide the path altogether
      // if there are no visible items
      if (visibleItems > 0 && pathStart < pathEnd) {
        if (
          pathStart !== lastPathStartRef.current ||
          pathEnd !== lastPathEndRef.current
        ) {
          tocPath.setAttribute("stroke-dashoffset", "1");
          tocPath.setAttribute(
            "stroke-dasharray",
            `1,${pathStart},${pathEnd - pathStart},${pathLengthRef.current}`,
          );
          tocPath.setAttribute("opacity", "1");
        }
      } else {
        tocPath.setAttribute("opacity", "0");
      }

      lastPathStartRef.current = pathStart;
      lastPathEndRef.current = pathEnd;
    });
  };

  // Debounced resize handler using usehooks-ts for better performance
  const debouncedResize = useDebounceCallback(() => {
    drawPath();
  }, 150);

  // Use useEventListener hook for cleaner event handling
  useEventListener("resize", debouncedResize);

  useEffect(() => {
    // Set up Intersection Observer for better performance
    const setupIntersectionObserver = () => {
      // Calculate root margins based on TOP_MARGIN and BOTTOM_MARGIN
      const rootMarginTop = `-${TOP_MARGIN * 100}%`;
      const rootMarginBottom = `-${BOTTOM_MARGIN * 100}%`;

      observerRef.current = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              visibleSectionsRef.current.add(entry.target.id);
            } else {
              visibleSectionsRef.current.delete(entry.target.id);
            }
          });
          // Trigger sync when visibility changes
          sync();
        },
        {
          rootMargin: `${rootMarginTop} 0px ${rootMarginBottom} 0px`,
          threshold: [0, 0.1, 0.5, 1.0], // Multiple thresholds for smooth transitions
        },
      );

      // Observe all target elements
      tocItemsRef.current.forEach((tocItem) => {
        if (observerRef.current) {
          observerRef.current.observe(tocItem.target);
        }
      });
    };

    // Initial draw and observer setup
    drawPath();
    setupIntersectionObserver();

    return () => {
      // Clean up intersection observer
      if (observerRef.current) {
        observerRef.current.disconnect();
      }

      // Clean up animation frame
      if (rafIdRef.current !== undefined) {
        cancelAnimationFrame(rafIdRef.current);
      }
    };
  }, [items]);

  const renderTocItems = (items: TocItem[], isNested = false) => {
    return (
      <ul className={isNested ? "pl-8 list-none p-0 m-0" : "list-none p-0 m-0"}>
        {items.map((item) => (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              className="block text-[#aaa] transition-all duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] [&.visible]:text-[#111] [&.visible]:translate-x-[5px]"
            >
              {item.label}
            </a>
            {item.children && renderTocItems(item.children, true)}
          </li>
        ))}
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
