"use client";

import { useEffect, useState } from "react";
import { Chip } from "@/components/ui/primitives";
import type { Category } from "@/lib/types";

/** Chips de categoria: rolam até a seção e acompanham a rolagem. */
export function CategoryFilter({ categories }: { categories: Category[] }) {
  const [active, setActive] = useState(categories[0]?.slug);
  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: "-45% 0px -50% 0px" },
    );
    categories.forEach((c) => {
      const el = document.getElementById(c.slug);
      if (el) obs.observe(el);
    });
    return () => obs.disconnect();
  }, [categories]);

  return (
    <div className="sticky top-20 z-20 border-y border-line bg-pearl/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1240px] gap-2 overflow-x-auto px-6 py-3 [scrollbar-width:none] md:px-10">
        {categories.map((c) => (
          <Chip
            key={c.id}
            active={active === c.slug}
            onClick={() => document.getElementById(c.slug)?.scrollIntoView({ behavior: "smooth" })}
          >
            {c.name}
          </Chip>
        ))}
      </div>
    </div>
  );
}
