import type { Metadata } from "next";

export const metadata: Metadata = {
  alternates: { canonical: "/privacy" },
  title: "Privacy",
  description: "What goshopp stores, where, and why. Short version: very little, and only on your device.",
};

const contactEmail = process.env.NEXT_PUBLIC_CONTACT_EMAIL;

export default function PrivacyPage() {
  return (
    <>
      <h1>Privacy</h1>
      <p>
        The short version: you can use goshopp without an account, and then the little it remembers stays in
        your own browser. If you sign in with Google, the same things are kept with your account so they
        follow you across devices.
      </p>

      <h2>What we keep on your device</h2>
      <p>goshopp uses your browser’s localStorage (not cookies) to remember:</p>
      <ul>
        <li>
          <strong>Your last 20 searches</strong>, shown as “Recent searches” on the home page.
        </li>
        <li>
          <strong>The products you click</strong> (product, store, category, brand, price and time).
        </li>
        <li>
          <strong>Products you save</strong> with the heart button (name, brand, price, photo and store).
        </li>
        <li>
          <strong>Your music settings</strong>: on or off, and volume.
        </li>
        <li>
          <strong>Your pincode</strong>, only if you add one.
        </li>
      </ul>
      <p>
        The history itself stays in your browser unless you sign in. To fill “Picked for you” and to order
        results, your browser sends a short summary with the request: up to four favourite categories, up to
        eight brands, whether you lean premium, everyday or budget, and a typical price per category. Our
        server uses it to answer that one request and does not store or log it.
      </p>
      <p>
        You can remove your searches and clicks at any time with “Start fresh” under Picked for you, “Clear”
        next to Recent searches, or by clearing this site’s data in your browser settings.
      </p>

      <h2>If you sign in (optional)</h2>
      <p>
        Signing in with Google is optional. If you do, we receive your name, email address and profile photo
        from Google, and store them with the list above (saved products, recent searches, product clicks and
        pincode) so they sync across your devices. The first time you sign in on a browser, what that browser
        had already saved is added to your account. Signing out clears it from that browser; your account
        keeps it. We never see your Google password.
      </p>

      <h2>Location (optional)</h2>
      <p>
        goshopp never asks for your location on its own. If you tap <em>Use my location</em> in the “Deliver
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
        Clicks go through a short goshopp link (<code>/go/…</code>) that records an anonymous count (which
        product and store, not who you are), then sends you to the store. That link may add an affiliate tag
        so the store knows goshopp referred you. From then on, the store’s own privacy policy applies.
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
