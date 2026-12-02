import { ImageResponse } from "next/og";
import { IconTile } from "@/lib/brandImage";

// 32px PNG favicon (the SVG favicon lives in app/icon.svg).
export const size = { width: 32, height: 32 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(<IconTile size={32} />, size);
}
