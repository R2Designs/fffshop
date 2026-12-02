import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What fffshop stores, where, and why. Short version: very little, and only on your device.",
};

const contactEmail = process.env.NEXT_PUBLIC_CONTACT_EMAIL;

export default function PrivacyPage() {
  return (
    <>
      <h1>Privacy</h1>
      <p>
        The short version: fffshop has no accounts, and the little it remembers stays in your own browser.
      </p>

      <h2>What we keep on your device</h2>
      <p>fffshop uses your browser’s localStorage (not cookies) to remember:</p>
      <ul>
        <li>
          <strong>Your last 20 searches</strong>, shown as “Recent searches” on the home page.
        </li>
        <li>
          <strong>The products you click</strong> (product, store, price tier and time). fffshop uses these to
          pick which tab to open first, for example “Budget” if you mostly choose bargains.
        </li>
        <li>
          <strong>Products you save</strong> with the heart button.
        </li>
        <li>
          <strong>Your music settings</strong>: on or off, and volume.
        </li>
        <li>
          <strong>Your pincode</strong>, only if you add one.
        </li>
      </ul>
      <p>
        None of this is sent to our servers as a profile. You can remove it at any time by clearing this
        site’s data in your browser settings, or with “Clear” next to Recent searches.
      </p>

      <h2>Location (optional)</h2>
      <p>
        fffshop never asks for your location on its own. If you tap <em>Use my location</em> in the “Deliver
        to” chip, your browser asks for permission. If you allow it, we send your approximate coordinates
        (rounded to about 100 metres) once to our server, which looks up the pincode with OpenStreetMap’s
        Nominatim service. We keep only the pincode, on your device. The coordinates are not stored or logged.
        You can also type a pincode instead, or remove it any time.
      </p>
      <p>
        Your pincode is sent with searches so that stores can, in future, show what delivers to you. Today it
        only adds a “Near you” badge to quick-commerce results.
      </p>

      <h2>When you click a product</h2>
      <p>
        Clicks go through a short fffshop link (<code>/go/…</code>) that records an anonymous count (which
        product and store, not who you are), then sends you to the store. That link may add an affiliate tag
        so the store knows fffshop referred you. From then on, the store’s own privacy policy applies.
      </p>

      <h2>Server logs</h2>
      <p>
        Like most websites, our hosting provider keeps short-lived technical logs (such as IP address and
        pages requested) for security and reliability.
      </p>

      <h2>Contact</h2>
      <p>
        {contactEmail ? (
          <>
            Questions about privacy? Email <a href={`mailto:${contactEmail}`}>{contactEmail}</a>.
          </>
        ) : (
          <>Questions about privacy? Contact details will be published here before launch.</>
        )}
      </p>
      <p className="text-muted-ink text-sm">Last updated: 2 December 2026.</p>
    </>
  );
}
