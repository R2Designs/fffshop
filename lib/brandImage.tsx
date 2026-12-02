import { logoMarkSvg } from "@/components/Logo";

/** Data URI of the logo mark, for next/og ImageResponse (Satori renders <img> SVGs). */
export function logoMarkDataUri(): string {
  return `data:image/svg+xml;base64,${Buffer.from(logoMarkSvg("og")).toString("base64")}`;
}

/** A square icon: the arched window on a creme tile. */
export function IconTile({ size }: { size: number }) {
  return (
    <div
      style={{
        width: size,
        height: size,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#FFFFFF",
        borderRadius: size * 0.22,
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={logoMarkDataUri()} width={size * 0.78} height={size * 0.6} alt="" />
    </div>
  );
}
