import type { GlassesTransform } from "../../types/tryon";

interface GlassesOverlayProps {
  image: string;
  name: string;
  transform: GlassesTransform | null;
}

export function GlassesOverlay({
  image,
  name,
  transform,
}: GlassesOverlayProps) {
  if (!transform) {
    return null;
  }

  return (
    <img
      src={image}
      alt={name}
      className="pointer-events-none absolute z-10 object-contain"
      style={{
        left: transform.x,
        top: transform.y,
        width: transform.width,
        height: transform.height,
        transform: `rotate(${transform.rotation}deg)`,
        transformOrigin: "center center",
      }}
    />
  );
}
