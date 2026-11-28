import { ImageIcon } from "lucide-react";
import type { OrderReferences } from "../config/types";
import { referencePreview } from "../features/products/referencePreview";

export function ReferencePhoto({ path, slot }: { path: string; slot: number }) {
  const src = referencePreview(path);
  return src ? (
    <img src={src} alt={"Foto de referência " + slot} />
  ) : (
    <span className="reference-photo-fallback">
      <ImageIcon size={24} aria-hidden="true" />
      Foto {slot} anexada
    </span>
  );
}

export function ReferenceSummary({ value }: { value: OrderReferences }) {
  if (!value.text.trim() && !value.photos.length) return null;
  return (
    <div className="reference-summary">
      <p className="reference-summary-title">Referências do produto</p>
      {value.text.trim() && (
        <p className="reference-summary-details">{value.text}</p>
      )}
      {!!value.photos.length && (
        <>
          <p>
            {value.photos.length === 1
              ? "1 foto anexada"
              : value.photos.length + " fotos anexadas"}
          </p>
          <div className="reference-summary-photos">
            {[...value.photos]
              .sort((a, b) => a.slot - b.slot)
              .map((photo) => (
                <ReferencePhoto
                  key={photo.path}
                  path={photo.path}
                  slot={photo.slot}
                />
              ))}
          </div>
        </>
      )}
    </div>
  );
}
