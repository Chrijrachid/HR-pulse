"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import {
  createCategory,
  deleteCategory,
  type FormState,
} from "@/server/policies/actions";
import { Button, Card, EmptyState, Input } from "@/components/ui";

type Category = { id: string; name: string; policyCount: number };

export function CategoryManager({ categories }: { categories: Category[] }) {
  const t = useTranslations("categories");
  const tCommon = useTranslations("common");
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    createCategory,
    {},
  );

  return (
    <div className="space-y-6">
      <Card>
        <form action={formAction} className="flex items-end gap-3">
          <div className="flex-1">
            <label
              htmlFor="name"
              className="block text-sm font-medium text-gray-900"
            >
              {t("name")}
            </label>
            <Input
              id="name"
              name="name"
              required
              placeholder={t("namePlaceholder")}
              className="mt-1"
            />
          </div>
          <Button type="submit" disabled={pending}>
            {t("add")}
          </Button>
        </form>
        {state.fieldErrors?.name && (
          <p className="mt-2 text-sm text-red-700">{state.fieldErrors.name}</p>
        )}
      </Card>

      {categories.length === 0 ? (
        <EmptyState>{t("empty")}</EmptyState>
      ) : (
        <ul className="divide-y divide-gray-200 overflow-hidden rounded-xl border border-gray-200 bg-white">
          {categories.map((c) => (
            <li
              key={c.id}
              className="flex items-center justify-between gap-4 px-5 py-3"
            >
              <div>
                <p className="font-medium text-gray-900">{c.name}</p>
                <p className="text-xs text-gray-500">
                  {t("policyCount", { count: c.policyCount })}
                </p>
              </div>
              <form action={deleteCategory}>
                <input type="hidden" name="id" value={c.id} />
                <Button type="submit" variant="ghost">
                  {tCommon("delete")}
                </Button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
