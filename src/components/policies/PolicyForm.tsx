"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import type { FormState } from "@/server/policies/actions";
import { Button, Input, Label, Select, Textarea } from "@/components/ui";

type Category = { id: string; name: string };

export function PolicyForm({
  action,
  categories,
  defaults,
  submitLabel,
  showVersionNotice,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  categories: Category[];
  defaults?: { title?: string; body?: string; categoryId?: string | null };
  submitLabel: string;
  showVersionNotice?: boolean;
}) {
  const t = useTranslations("policies.form");
  const tErrors = useTranslations("errors");
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    action,
    {},
  );

  return (
    <form action={formAction} className="space-y-5">
      <div>
        <Label htmlFor="title">{t("titleLabel")}</Label>
        <Input
          id="title"
          name="title"
          required
          defaultValue={defaults?.title ?? ""}
          className="mt-1"
        />
      </div>

      <div>
        <Label htmlFor="categoryId">{t("categoryLabel")}</Label>
        <Select
          id="categoryId"
          name="categoryId"
          defaultValue={defaults?.categoryId ?? ""}
          className="mt-1"
        >
          <option value="">{t("noCategory")}</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
      </div>

      <div>
        <Label htmlFor="body">{t("bodyLabel")}</Label>
        <Textarea
          id="body"
          name="body"
          required
          rows={16}
          defaultValue={defaults?.body ?? ""}
          className="mt-1"
        />
        <p className="mt-1 text-xs text-gray-500">{t("bodyHint")}</p>
      </div>

      {showVersionNotice && (
        <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">
          {t("newVersionNotice")}
        </p>
      )}

      {state.error && (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {tErrors("validation")}
        </p>
      )}

      <div className="flex gap-3">
        <Button type="submit" disabled={pending}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
