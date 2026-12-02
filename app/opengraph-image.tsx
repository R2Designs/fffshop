import { ImageResponse } from "next/og";
import { logoMarkDataUri } from "@/lib/brandImage";

export const alt = "Vista: search everything you can buy";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background:
            "radial-gradient(circle at 15% 10%, #F6D6D6 0%, rgba(246,214,214,0) 45%), radial-gradient(circle at 85% 30%, #DCD3F0 0%, rgba(220,211,240,0) 45%), radial-gradient(circle at 50% 110%, #CFE1F2 0%, rgba(207,225,242,0) 55%), #FBF7F1",
          color: "#2E2A33",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logoMarkDataUri()} width={150} height={200} alt="" />
        <div style={{ fontSize: 120, fontStyle: "italic", letterSpacing: 8, marginTop: 16 }}>Vista</div>
        <div style={{ fontSize: 36, marginTop: 8 }}>Tout ce que vous désirez, en un regard.</div>
        <div style={{ fontSize: 26, marginTop: 6, color: "#685F72" }}>Everything you desire, at a glance.</div>
      </div>
    ),
    size,
  );
}
