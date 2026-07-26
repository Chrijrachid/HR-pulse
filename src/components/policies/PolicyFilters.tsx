"use client";

import { useTransition } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { Input, Select } from "@/components/ui";
import type { PolicyStatus } from "@prisma/client";

type Category = { id: string; name: string };

export function PolicyFilters({
  categories,
  showStatus,
}: {
  categories: Category[];
  showStatus: boolean;
}) {
  const t = useTranslations("policies");
  const tStatus = useTranslations("policyStatus");
  const tCommon = useTranslations("common");
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();

  function update(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    startTransition(() => {
      router.replace(`${pathname}?${params.toString()}`);
    });
  }

  const statuses: PolicyStatus[] = ["PUBLISHED", "DRAFT", "ARCHIVED"];

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <div className="flex-1">
        <Input
          type="search"
          placeholder={t("searchPlaceholder")}
          defaultValue={searchParams.get("q") ?? ""}
          onChange={(e) => update("q", e.target.value)}
          aria-label={tCommon("search")}
        />
      </div>
      <div className="sm:w-56">
        <Select
          defaultValue={searchParams.get("category") ?? ""}
          onChange={(e) => update("category", e.target.value)}
          aria-label={t("category")}
        >
          <option value="">{tCommon("all")}</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
      </div>
      {showStatus && (
        <div className="sm:w-44">
          <Select
            defaultValue={searchParams.get("status") ?? ""}
            onChange={(e) => update("status", e.target.value)}
            aria-label={t("status")}
          >
            <option value="">{tCommon("all")}</option>
            {statuses.map((s) => (
              <option key={s} value={s}>
                {tStatus(s)}
              </option>
            ))}
          </Select>
        </div>
      )}
    </div>
  );
}
