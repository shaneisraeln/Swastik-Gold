"use client";

import { startTransition, useActionState, useState } from "react";
import { saveCategory, type FormState } from "@/lib/admin/actions";
import type { CategoryRow } from "@/lib/catalog-db";
import { slugify } from "@/lib/catalog-types";
import { Check, Field, Panel } from "./Fields";
import { SingleImageField } from "./ImageUpload";

export default function CategoryForm({ category, justCreated }: { category: CategoryRow | null; justCreated?: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveCategory, {});
  const [name, setName] = useState(category?.name ?? "");
  const [slug, setSlug] = useState(category?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(category));
  const fe = state.fieldErrors ?? {};
  const folder = `categories/${category?.id ?? "new"}`;

  return (
    <form
      // Submit by hand rather than via the action prop: React resets the form after an action,
      // which would wipe the owner's edits when a save fails validation.
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => action(fd));
      }}
      className="space-y-8"
    >
      {category && <input type="hidden" name="id" value={category.id} />}

      <Panel title="Category">
        <Field label="Name" name="name" error={fe.name} hint="Shown in the menu, on its home section and as the page title.">
          <input
            id="f-name"
            name="name"
            className="field"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (!slugTouched) setSlug(slugify(e.target.value));
            }}
            required
          />
        </Field>
        <Field label="URL name" name="slug" error={fe.slug} hint={`Shop address: /${slug || "…"}. Changing it changes the address of every piece in it.`}>
          <input
            id="f-slug"
            name="slug"
            className="field font-ui text-base"
            value={slug}
            onChange={(e) => {
              setSlugTouched(true);
              setSlug(e.target.value.toLowerCase());
            }}
          />
        </Field>
        <Field label="One-line intro" name="intro" hint="Under the name on the home section and the banner.">
          <input id="f-intro" name="intro" className="field" defaultValue={category?.intro ?? ""} />
        </Field>
        <Field label="Catalogue opening paragraph" name="catalogue_intro" hint="Opens the catalogue with a gold drop cap.">
          <textarea id="f-catalogue_intro" name="catalogue_intro" rows={4} className="field" defaultValue={category?.catalogue_intro ?? ""} />
        </Field>
        <Check name="published" label="Show in the shop" defaultChecked={category?.published ?? true} hint="Hidden categories disappear from the menu, home page and catalogue, with all their pieces." />
      </Panel>

      <Panel title="Photos">
        <SingleImageField
          name="home_mobile"
          label="Home section, phones"
          hint="Tall 9:16 crop, 1080 × 1920 or larger. Keep the piece in the middle: the name and button sit over it."
          ratio="9 / 16"
          folder={folder}
          initial={category?.home_mobile ?? null}
          defaultAlt={name}
        />
        <SingleImageField
          name="home_desktop"
          label="Home section, larger screens"
          hint="Wide 16:9 crop, 2400 × 1350 or larger. Both crops are needed before the photo replaces the placeholder."
          ratio="16 / 9"
          folder={folder}
          initial={category?.home_desktop ?? null}
          defaultAlt={name}
        />
        <SingleImageField
          name="banner"
          label="Category page banner"
          hint="Wide 16:9, 2400 × 1350 or larger."
          ratio="16 / 9"
          folder={folder}
          initial={category?.banner ?? null}
          defaultAlt={`${name} banner`}
        />
      </Panel>

      <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center gap-4 border-t border-gold bg-parchment px-4 py-4 [background-image:var(--grain)] sm:mx-0">
        <button type="submit" className="btn-solid" disabled={pending}>
          {pending ? "Saving…" : category ? "Save changes" : "Create category"}
        </button>
        <span aria-live="polite" className="text-base italic">
          {state.error ? <span className="text-oxblood not-italic">{state.error}</span> : state.saved || justCreated ? "Saved. The shop is updated." : ""}
        </span>
      </div>
    </form>
  );
}
