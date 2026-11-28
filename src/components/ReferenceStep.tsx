import { ReferencePhoto } from "./ReferenceSummary";
import { rememberReferencePreview } from "../features/products/referencePreview";
import { ImagePlus } from "lucide-react";
import { useState } from "react";
import type { OrderReferences } from "../config/types";
import { storeAction } from "../features/platform/api";
import { uploadOrderReference } from "../features/products/catalogApi";

export function ReferenceStep({
  value,
  onChange,
  onBusy,
}: {
  value: OrderReferences;
  onChange: (next: OrderReferences) => void;
  onBusy: (busy: boolean) => void;
}) {
  const [errors, setErrors] = useState<Record<number, string>>({});
  const [busy, setBusy] = useState(0);

  async function upload(slot: number, file: File) {
    setErrors((current) => ({ ...current, [slot]: "" }));
    if (
      !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
      file.size < 1 ||
      file.size > 2097152
    ) {
      setErrors((current) => ({
        ...current,
        [slot]: "Use JPEG, PNG ou WebP de até 2 MiB.",
      }));
      return;
    }
    setBusy(slot);
    onBusy(true);
    try {
      const permit = await storeAction<{
        path: string;
        uploadToken: string;
        proof: string;
      }>("reference.permit", {
        draft: value.draft,
        slot,
        mime: file.type,
        size: file.size,
      });
      await uploadOrderReference(permit.path, permit.uploadToken, file);
      await rememberReferencePreview(permit.path, file);
      onChange({
        ...value,
        photos: [
          ...value.photos.filter((photo) => photo.slot !== slot),
          { slot, path: permit.path, proof: permit.proof },
        ],
      });
    } catch (cause) {
      setErrors((current) => ({
        ...current,
        [slot]:
          cause instanceof Error
            ? cause.message
            : "Não foi possível enviar. Pode continuar sem a foto.",
      }));
    } finally {
      setBusy(0);
      onBusy(false);
    }
  }

  return (
    <div className="reference-step">
      <div className="reference-photo-step">
        <p>
          Enviar foto <span>(opcional)</span>
        </p>
        <div className="reference-photo-slots">
          {[1, 2].map((slot) => {
            const photo = value.photos.find((photo) => photo.slot === slot);
            const attached = !!photo;
            return (
              <div key={slot} className="reference-photo-slot">
                <label
                  className="reference-photo-picker"
                  data-attached={attached}
                >
                  {photo ? (
                    <ReferencePhoto path={photo.path} slot={slot} />
                  ) : (
                    <ImagePlus
                      size={32}
                      strokeWidth={1.25}
                      aria-hidden="true"
                    />
                  )}
                  <span className="sr-only">
                    {attached ? "Substituir foto " : "Adicionar foto "}
                    {slot}
                  </span>
                  <input
                    className="sr-only"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={!!busy}
                    onChange={(e) => {
                      const file = e.currentTarget.files?.[0];
                      e.currentTarget.value = "";
                      if (file) void upload(slot, file);
                    }}
                  />
                </label>
                {busy === slot && <p role="status">A enviar…</p>}
                {errors[slot] && (
                  <p role="alert" className="module-error">
                    {errors[slot]}
                  </p>
                )}
                {attached && (
                  <button
                    type="button"
                    className="ui-quiet-action"
                    disabled={!!busy}
                    onClick={() =>
                      onChange({
                        ...value,
                        photos: value.photos.filter(
                          (photo) => photo.slot !== slot,
                        ),
                      })
                    }
                  >
                    Remover foto {slot}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
      <label className="reference-details-label">
        Detalhes da referência <span>(opcional)</span>
        <textarea
          rows={3}
          maxLength={300}
          value={value.text}
          disabled={!!busy}
          placeholder="Tema, cores e outros detalhes para o seu produto"
          onChange={(event) =>
            onChange({ ...value, text: event.currentTarget.value })
          }
        />
      </label>
    </div>
  );
}
