"use client";

import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/components/ui";

type NavItem = { href: string; label: string };

export function Nav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();

  return (
    <nav className="flex flex-col gap-1">
      {items.map((item) => {
        const active =
          pathname === item.href || pathname.startsWith(item.href + "/");
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "rounded-md px-3 py-2 text-sm font-medium transition-colors",
              active
                ? "bg-indigo-50 text-indigo-700"
                : "text-gray-700 hover:bg-gray-100",
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
