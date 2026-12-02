/** A line-drawn, empty Parisian shop window. Original artwork. */
function EmptyShopWindow() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 240 200"
      className="text-ink h-44 w-52"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.4}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* awning */}
      <path d="M30 52h180l-8 22H38z" />
      <path d="M38 74q8.5 9 17 0t17 0 17 0 17 0 17 0 17 0 17 0 17 0 17 0 17 0" />
      <path
        d="M55 52v22M72 52v22M89 52v22M106 52v22M123 52v22M140 52v22M157 52v22M174 52v22M191 52v22"
        strokeWidth={0.7}
      />
      {/* shop sign */}
      <rect x="84" y="28" width="72" height="18" rx="3" />
      <path d="M98 37h44" strokeWidth={0.8} strokeDasharray="2 3" />
      {/* frame + arched window */}
      <path d="M36 82v102h168V82" />
      <path d="M52 184v-76a28 28 0 0 1 28-28h0a28 28 0 0 1 28 28v76" />
      <path d="M80 80v104" strokeWidth={0.8} />
      {/* door */}
      <path d="M128 184v-80a20 20 0 0 1 40 0v80" />
      <circle cx="160" cy="146" r="1.6" fill="currentColor" />
      {/* empty shelves */}
      <path d="M58 130h44M58 156h44" strokeWidth={0.9} />
      {/* a single lonely tag */}
      <path d="M64 120l6-6h8v8l-6 6z" strokeWidth={0.9} />
      {/* step */}
      <path d="M24 184h192M30 190h180" />
      {/* plant pot */}
      <path d="M186 184l3-14h12l3 14M195 170c-6-8-4-16 0-20M195 170c6-7 5-14 2-18" strokeWidth={0.9} />
    </svg>
  );
}

export function EmptyState({ query }: { query: string }) {
  return (
    <div className="flex flex-col items-center py-16 text-center">
      <EmptyShopWindow />
      <h2 className="mt-6 text-2xl font-bold">Nothing here yet. Try another word?</h2>
      <p className="text-muted-ink mt-2">
        We couldn’t find “{query}” in the shops we visit. Try something simpler, like “kettle” or “perfume”.
      </p>
    </div>
  );
}

export function ErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center py-16 text-center">
      <h2 className="text-2xl font-bold">Oh là là, the shops aren’t answering.</h2>
      <p className="text-muted-ink mt-2">It’s probably a hiccup on our side. Shall we try again?</p>
      <button
        type="button"
        onClick={onRetry}
        className="vista-button text-ink mt-6 rounded-full px-6 py-2.5 font-medium shadow-[0_8px_22px_-10px_rgba(232,169,169,0.9)] transition-transform hover:-translate-y-0.5"
      >
        Try again
      </button>
    </div>
  );
}
