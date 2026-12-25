import { serviceClient, getAuthedUser } from './_userAuth.js';
import { paidAmount, kindOfSlug, type PaidKind } from '../src/lib/kundliReportPrice.js';

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

// Server-decided amounts in smallest currency unit (paise / cents).
// Never trust an amount from the request body.
// One price for everyone. Active subscribers unlock free via monthly credits
// (auto-redeemed in the app); if they have no credits they pay the same amount.
const PRODUCT_AMOUNTS: Record<string, Partial<Record<'INR' | 'USD', number>>> = {
  birthday_report: { INR: 19900, USD: 699 },
  // Dec 2026: Complete Kundli Report. Stored as a birthday_reports row (slug "kr…",
  // report_data.kind = 'kundli_report') so payment, webhook, invoice and credits all
  // reuse the audited report path. Amount comes from krAmount() (launch price by date).
  kundli_report: { INR: 0, USD: 0 },
  match_report: { INR: 0, USD: 0 },
  chat_pack: { INR: 0, USD: 0 },
  chat_pack_mini: { INR: 0, USD: 0 },
  year_report: { INR: 0, USD: 0 },
  bundle: { INR: 0, USD: 0 },
};

async function handler(request: Request): Promise<Response> {
  if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  // Parse and validate inputs BEFORE checking payment credentials
  // so validation errors return proper 400/404 codes even in local dev
  let body: any;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid JSON body' }, 400);
  }

  // The payer is the SIGNED-IN caller (Bearer token), never a body userId. It is
  // baked into the Razorpay order notes so verify-payment / the webhook can bind
  // the payment to exactly this account.
  const { product, report_slug, currency = 'INR',
          buyer_country, buyer_state, buyer_state_code, tax_mode } = body ?? {};

  if (!product || !PRODUCT_AMOUNTS[product]) {
    return json({ error: 'Invalid product' }, 400);
  }
  if (currency !== 'INR' && currency !== 'USD') {
    return json({ error: 'Invalid currency' }, 400);
  }
  if (!report_slug) {
    return json({ error: 'Missing report_slug' }, 400);
  }

  const db = serviceClient();
  const caller = await getAuthedUser(request, db);
  if (!caller) return json({ error: 'Please sign in to continue' }, 401);
  const userId = caller.id;

  // Double-purchase guard: reject if this slug was already paid for
  const { data: report, error: reportErr } = await db
    .from('birthday_reports')
    .select('is_paid, report_data')
    .eq('slug', report_slug)
    .single();

  if (reportErr || !report) {
    return json({ error: 'Report not found' }, 404);
  }
  if (report.is_paid) {
    return json({ error: 'Report already purchased' }, 409);
  }

  const keyId = process.env.VITE_RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    console.error('[create-order] Razorpay credentials not configured');
    return json({ error: 'Payment not configured' }, 500);
  }

  // The Kundli report product and its row must agree (no buying a Blueprint at the Kundli price or vice versa).
  // Dec 2026: Kundli report / Matching report / chat pack rows — the slug prefix, the row's
  // kind and the requested product must all agree.
  const slugKind = kindOfSlug(report_slug);
  const rowKind = (report as any).report_data?.kind as PaidKind | undefined;
  const paidKind: PaidKind | null = slugKind && rowKind === slugKind ? slugKind : null;
  if ((product === 'birthday_report') !== !paidKind || (paidKind && product !== paidKind)) return json({ error: 'Product does not match this report' }, 400);
  const isKr = !!paidKind;

  // Single price for everyone (no member cash rate).
  const amount = paidKind ? paidAmount(paidKind, currency as 'INR' | 'USD') : PRODUCT_AMOUNTS[product][currency as 'INR' | 'USD']!;

  const auth = btoa(`${keyId}:${keySecret}`);
  let order: any;
  try {
    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Basic ${auth}` },
      body: JSON.stringify({
        amount,
        currency,
        // report_slug baked server-side so verify-payment can use it as authoritative.
        // buyer_* carry the GST place-of-supply declared at checkout (used to issue
        // the tax invoice in verify-payment). Razorpay note values must be strings.
        notes: {
          // The webhook / verify-payment path is the audited report path; the kind rides along.
          report_slug, userId, product: 'birthday_report', kind: paidKind ?? 'birthday_report',
          buyer_country: buyer_country ?? '',
          buyer_state: buyer_state ?? '',
          buyer_state_code: buyer_state_code ?? '',
          tax_mode: tax_mode ?? '',
        },
      }),
    });
    order = await rzpRes.json();
    if (!rzpRes.ok) {
      console.error('[create-order] Razorpay error', order);
      return json({ error: 'Failed to create order' }, 502);
    }
  } catch (e) {
    console.error('[create-order] network error', e);
    return json({ error: 'Failed to reach payment provider' }, 502);
  }

  return json({
    order_id: order.id,
    amount: order.amount,
    currency: order.currency,
    report_slug,
  });
}

export const POST = handler;
