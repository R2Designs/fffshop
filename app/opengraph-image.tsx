import { ImageResponse } from "next/og";
import { logoMarkDataUri } from "@/lib/brandImage";

export const alt = "Vista: search everything you can buy";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
  return new ImageResponse(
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
      {}
      <img src={logoMarkDataUri()} width={260} height={200} alt="" />
      <div style={{ fontSize: 130, fontWeight: 700, letterSpacing: -4, marginTop: 8 }}>vista</div>
      <div style={{ fontSize: 40, marginTop: 8, color: "#444" }}>Everything you desire, at a glance.</div>
    </div>,
    size,
  );
}
