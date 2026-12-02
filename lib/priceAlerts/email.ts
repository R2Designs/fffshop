import { getRetailer } from "../retailers";
import { SITE_URL } from "../site";
import type { Watch } from "./store";
import { signUnsubscribe } from "./token";

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const formatINR = (n: number) => inr.format(n);

export interface DropItem {
  watch: Watch;
  price: number;
  dropAmount: number;
  dropPct: number;
}

export interface AlertEmail {
  to: string;
  subject: string;
  html: string;
  text: string;
  unsubscribeUrl: string;
}

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const absolute = (path: string) => (/^https?:\/\//.test(path) ? path : `${SITE_URL}${path}`);

/** Outbound link through /go so affiliate tagging still applies. */
const goUrl = (p: Watch["product"]) =>
  `${SITE_URL}/go/${encodeURIComponent(p.id)}?u=${encodeURIComponent(p.productUrl)}&utm_source=price-alert`;

/** One digest email per shopper per run, listing every saved item that got cheaper. */
export function renderAlertEmail(items: DropItem[]): AlertEmail {
  const first = items[0]!.watch;
  const unsubscribeUrl = `${SITE_URL}/api/alerts/unsubscribe?t=${signUnsubscribe(first.userId, "*")}`;
  const subject =
    items.length === 1
      ? `Price drop: ${first.product.title} is now ${formatINR(items[0]!.price)}`
      : `${items.length} things you saved just got cheaper`;

  const rows = items
    .map(({ watch: w, price, dropAmount, dropPct }) => {
      const store = getRetailer(w.product.retailerId)?.name ?? "the store";
      const stopUrl = `${SITE_URL}/api/alerts/unsubscribe?t=${signUnsubscribe(w.userId, w.product.id)}`;
      return `
      <tr><td style="padding:16px 0;border-bottom:1px solid #F1ECE6">
        <table role="presentation" cellpadding="0" cellspacing="0" width="100%"><tr>
          <td width="96" valign="top"><img src="${esc(absolute(w.product.imageUrl))}" width="88" height="88" alt="" style="border-radius:14px;display:block;object-fit:cover;background:#F7F3EE"></td>
          <td valign="top" style="padding-left:14px;font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:#2B2523">
            <div style="font-size:15px;font-weight:600;line-height:1.35">${esc(w.product.title)}</div>
            <div style="font-size:13px;color:#7A706B;margin-top:2px">${esc(store)}</div>
            <div style="margin-top:8px;font-size:16px"><b>${formatINR(price)}</b>
              <s style="color:#7A706B;font-size:13px;margin-left:6px">${formatINR(w.baselinePrice)}</s>
              <span style="color:#2F7A4B;font-size:13px;font-weight:600;margin-left:6px">${formatINR(dropAmount)} less (${dropPct}%)</span></div>
            <div style="margin-top:10px"><a href="${esc(goUrl(w.product))}" style="display:inline-block;background:#2B2523;color:#fff;text-decoration:none;border-radius:999px;padding:8px 16px;font-size:13px;font-weight:600">View at ${esc(store)}</a>
              <a href="${esc(stopUrl)}" style="color:#7A706B;font-size:12px;margin-left:10px">Stop alerts for this</a></div>
          </td></tr></table>
      </td></tr>`;
    })
    .join("");

  const firstName = first.userName?.trim().split(/\s+/)[0];
  const greeting = firstName ? `Hi ${firstName},` : "Hi,";
  const intro =
    items.length === 1 ? "something you saved is cheaper now." : "a few things you saved are cheaper now.";
  const html = `<!doctype html><html><body style="margin:0;background:#FBF8F4">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:28px 16px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fff;border-radius:24px;padding:28px">
    <tr><td style="font-family:Georgia,serif;font-size:26px;color:#2B2523">goshopp</td></tr>
    <tr><td style="font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:#2B2523;font-size:15px;padding-top:14px">
      ${esc(greeting)} ${intro}
      <span style="color:#7A706B">Prices can change quickly, so check the store before you buy.</span></td></tr>
    ${rows}
    <tr><td style="font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:#7A706B;font-size:12px;padding-top:18px;line-height:1.5">
      You get these because you turned on price alerts for items in your goshopp wishlist.
      <a href="${esc(unsubscribeUrl)}" style="color:#7A706B">Stop all price alerts</a>.
      goshopp may earn a commission when you buy through these links.</td></tr>
  </table></td></tr></table></body></html>`;

  const text = [
    `${greeting} ${intro}`,
    "",
    ...items.map(
      ({ watch: w, price, dropAmount, dropPct }) =>
        `${w.product.title}\n${formatINR(price)} (was ${formatINR(w.baselinePrice)}, ${formatINR(dropAmount)} / ${dropPct}% less)\n${goUrl(w.product)}\n`,
    ),
    `Stop all price alerts: ${unsubscribeUrl}`,
  ].join("\n");

  return { to: first.email, subject, html, text, unsubscribeUrl };
}

/**
 * Send through Resend's HTTP API (no SDK needed). Without RESEND_API_KEY the
 * email is only logged, which keeps local runs and previews safe.
 */
export async function sendEmail(mail: AlertEmail, signal?: AbortSignal): Promise<"sent" | "logged"> {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.info(`[price-alerts] (dry run, no RESEND_API_KEY) to=${mail.to} subject="${mail.subject}"`);
    return "logged";
  }
  // Resend's shared test sender only delivers to the Resend account owner; set a verified domain for real use.
  const from = process.env.ALERTS_FROM_EMAIL || "goshopp <onboarding@resend.dev>";
  // Optional: where replies go (e.g. a personal inbox), since the sender domain may have no mailbox.
  const replyTo = process.env.ALERTS_REPLY_TO?.trim();
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    signal,
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from,
      to: [mail.to],
      ...(replyTo ? { reply_to: replyTo } : {}),
      subject: mail.subject,
      html: mail.html,
      text: mail.text,
      headers: {
        "List-Unsubscribe": `<${mail.unsubscribeUrl}>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      },
    }),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return "sent";
}
