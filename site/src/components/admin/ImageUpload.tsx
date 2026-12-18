"use client";

import { useRef, useState } from "react";
import type { ImageRef } from "@/lib/catalog-types";
import { browserClient } from "@/lib/supabase/browser";
import { PHOTO_BUCKET } from "@/lib/supabase/config";
import PlaceholderImage from "@/components/PlaceholderImage";

const MAX_MB = 15; // bucket limit, after shrinking
const TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];
const MAX_EDGE = 2400; // px; larger than any slot on the site needs
/** `accept` for file inputs: any image, so phones offer the camera; unreadable formats are caught below. */
export const PHOTO_ACCEPT = "image/*";

/**
 * Shrinks large photos in the browser before upload: phone photos are often 4000+ px and
 * 5–10 MB. Re-encodes to WebP (JPEG where the browser cannot write WebP). Small files that
 * are already a web format are uploaded untouched.
 */
async function preparePhoto(file: File): Promise<Blob> {
  const webSafe = TYPES.includes(file.type);
  if (webSafe && file.size < 1.5 * 1024 * 1024) return file;
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    if (webSafe) return file;
    throw new Error(`“${file.name}” is not a photo this browser can read. Use JPG or PNG.`);
  }
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const encode = (type: string) => new Promise<Blob | null>((res) => canvas.toBlob(res, type, 0.86));
  const out = (await encode("image/webp")) ?? (await encode("image/jpeg"));
  if (!out) return file;
  // Keep the original if re-encoding did not help (already small and efficient).
  return webSafe && out.size >= file.size ? file : out;
}

/** Shrinks and uploads one photo straight to Supabase Storage (the admin's session authorises it); returns its public URL. */
export async function uploadPhoto(file: File, folder: string): Promise<string> {
  if (!file.type.startsWith("image/") && !/\.(jpe?g|png|webp|avif|heic|heif)$/i.test(file.name)) {
    throw new Error(`“${file.name}” is not a photo.`);
  }
  const blob = await preparePhoto(file);
  if (blob.size > MAX_MB * 1024 * 1024) throw new Error(`“${file.name}” is still over ${MAX_MB} MB after shrinking.`);
  const type = blob.type || file.type;
  const ext = type === "image/webp" ? "webp" : type === "image/png" ? "png" : type === "image/avif" ? "avif" : "jpg";
  const path = `${folder}/${crypto.randomUUID()}.${ext}`;
  const db = browserClient();
  const { error } = await db.storage.from(PHOTO_BUCKET).upload(path, blob, { cacheControl: "31536000", upsert: false, contentType: type });
  if (error) throw new Error(error.message);
  return db.storage.from(PHOTO_BUCKET).getPublicUrl(path).data.publicUrl;
}

/** Image files from a drop event or file input, in name order (photo-1, photo-2, ...). */
export function imageFiles(list: FileList | null | undefined): File[] {
  return Array.from(list ?? [])
    .filter((f) => f.type.startsWith("image/") || /\.(heic|heif)$/i.test(f.name))
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
}

function useUploader(folder: string) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const run = async (files: File[], onDone: (urls: string[]) => void) => {
    setBusy(true);
    setError("");
    try {
      const urls: string[] = [];
      for (const f of files) urls.push(await uploadPhoto(f, folder));
      onDone(urls);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, run };
}

/** A single photo slot (banner, home crops, feature photo). Value is posted as JSON in a hidden input. */
export function SingleImageField({
  name,
  label,
  hint,
  ratio,
  folder,
  initial,
  defaultAlt,
}: {
  name: string;
  label: string;
  hint: string;
  ratio: string;
  folder: string;
  initial: ImageRef | null;
  defaultAlt: string;
}) {
  const [image, setImage] = useState<ImageRef>(initial ?? { src: null, alt: "" });
  const input = useRef<HTMLInputElement>(null);
  const { busy, error, run } = useUploader(folder);

  return (
    <div>
      <p className="label-caps mb-2">{label}</p>
      <input type="hidden" name={name} value={JSON.stringify(image)} />
      {busy && <input type="hidden" name="uploading" value="1" />}
      <div className="grid gap-4 sm:grid-cols-[12rem_1fr]">
        <div className="w-48 max-w-full">
          <PlaceholderImage image={{ src: image.src, alt: image.alt || defaultAlt }} ratio={ratio} label={ratio.replace(" / ", ":")} sizes="192px" />
        </div>
        <div className="space-y-3">
          <p className="font-ui text-xs text-ink-soft">{hint}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-gold px-4 text-ink" disabled={busy} onClick={() => input.current?.click()}>
              {busy ? "Uploading…" : image.src ? "Replace photo" : "Upload photo"}
            </button>
            {image.src && (
              <button type="button" className="label-caps link-quiet px-2 text-oxblood" onClick={() => setImage({ ...image, src: null })}>
                Remove
              </button>
            )}
          </div>
          <input
            ref={input}
            type="file"
            accept={PHOTO_ACCEPT}
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) run([f], ([url]) => setImage((im) => ({ ...im, src: url })));
            }}
          />
          <label className="block">
            <span className="font-ui text-xs text-ink-soft">Description for screen readers (alt text)</span>
            <input className="field mt-1" value={image.alt} placeholder={defaultAlt} onChange={(e) => setImage({ ...image, alt: e.target.value })} />
          </label>
          {error && <p className="font-ui text-xs text-oxblood" role="alert">{error}</p>}
        </div>
      </div>
    </div>
  );
}

/** Ordered list of product photos: upload several, reorder, remove, edit alt text. First is the main photo. */
export function ImageListField({ name, folder, initial, defaultAlt }: { name: string; folder: string; initial: ImageRef[]; defaultAlt: string }) {
  const [images, setImages] = useState<ImageRef[]>(initial);
  const input = useRef<HTMLInputElement>(null);
  const { busy, error, run } = useUploader(folder);

  const move = (i: number, d: -1 | 1) =>
    setImages((list) => {
      const next = list.slice();
      [next[i], next[i + d]] = [next[i + d], next[i]];
      return next;
    });

  return (
    <div>
      <input type="hidden" name={name} value={JSON.stringify(images)} />
      {busy && <input type="hidden" name="uploading" value="1" />}
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {images.map((img, i) => (
          <li key={`${img.src}-${i}`} className="border border-gold/50 p-2">
            <PlaceholderImage image={{ src: img.src, alt: img.alt || defaultAlt }} ratio="4 / 5" label="4:5" sizes="200px" />
            <p className="label-caps mt-2 text-[0.6rem] text-ink-soft">{i === 0 ? "Main photo" : `Photo ${i + 1}`}</p>
            <input
              className="field mt-1 min-h-0 py-1.5 text-base"
              value={img.alt}
              placeholder="Alt text"
              aria-label={`Alt text for photo ${i + 1}`}
              onChange={(e) => setImages((l) => l.map((x, k) => (k === i ? { ...x, alt: e.target.value } : x)))}
            />
            <div className="mt-2 flex items-center justify-between">
              <div className="flex gap-1">
                <button type="button" className="h-8 w-8 border border-ink/30 disabled:opacity-30" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move earlier">‹</button>
                <button type="button" className="h-8 w-8 border border-ink/30 disabled:opacity-30" disabled={i === images.length - 1} onClick={() => move(i, 1)} aria-label="Move later">›</button>
              </div>
              <button type="button" className="label-caps link-quiet text-[0.6rem] text-oxblood" onClick={() => setImages((l) => l.filter((_, k) => k !== i))}>
                Remove
              </button>
            </div>
          </li>
        ))}
        <li>
          <button
            type="button"
            disabled={busy}
            onClick={() => input.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const files = imageFiles(e.dataTransfer.files);
              if (files.length && !busy) run(files, (urls) => setImages((l) => [...l, ...urls.map((src) => ({ src, alt: defaultAlt }))]));
            }}
            className="flex aspect-[4/5] w-full flex-col items-center justify-center gap-2 border border-dashed border-gold bg-placeholder/50 p-4 text-center hover:bg-placeholder"
          >
            <span className="font-display text-4xl text-gold">+</span>
            <span className="label-caps text-[0.62rem]">{busy ? "Uploading…" : "Add photos"}</span>
            <span className="font-ui text-[10px] text-ink-soft">Tap, or drop photos here · 4:5, 1200 × 1500 or larger</span>
          </button>
        </li>
      </ul>
      <input
        ref={input}
        type="file"
        multiple
        accept={PHOTO_ACCEPT}
        className="hidden"
        onChange={(e) => {
          const files = imageFiles(e.target.files);
          e.target.value = "";
          if (files.length) run(files, (urls) => setImages((l) => [...l, ...urls.map((src) => ({ src, alt: defaultAlt }))]));
        }}
      />
      {error && <p className="mt-2 font-ui text-xs text-oxblood" role="alert">{error}</p>}
    </div>
  );
}
