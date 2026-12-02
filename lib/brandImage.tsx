/** Square app icon: a white "v" on a black tile (used by the PNG favicon and Apple icon). */
export function IconTile({ size }: { size: number }) {
  return (
    <div
      style={{
        width: size,
        height: size,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#111111",
        borderRadius: size * 0.24,
      }}
    >
      <svg width={size * 0.56} height={size * 0.56} viewBox="0 0 24 24">
        <path
          d="M5 6.5 12 18l7-11.5"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth={3.6}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}
