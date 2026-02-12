import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Authorization, X-Client-Info, Apikey",
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

interface CheckoutItem {
  name: string;
  quantity: number;
  priceCents: number;
}

interface CreateCheckoutPayload {
  items: CheckoutItem[];
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  pickupTime: string;
  notes: string;
}

interface SquareLineItem {
  name: string;
  quantity: string;
  base_price_money: {
    amount: number;
    currency: string;
  };
}

interface SquarePaymentLinkRequest {
  idempotency_key: string;
  order: {
    location_id: string;
    line_items: SquareLineItem[];
  };
  checkout_options: {
    redirect_url: string;
  };
}

interface PickupOrderData {
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  pickup_time: string;
  notes: string;
  line_items: CheckoutItem[];
  total_amount: number;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const locationId = Deno.env.get("SQUARE_LOCATION_ID");
    const siteUrl = Deno.env.get("SITE_URL");
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseServiceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!locationId || !supabaseUrl || !supabaseServiceRoleKey) {
      return jsonResponse(
        { error: "Missing required environment variables" },
        503
      );
    }

    if (req.method !== "POST") {
      return jsonResponse({ error: "Method not allowed" }, 405);
    }

    const body: CreateCheckoutPayload = await req.json();

    if (
      !body.items ||
      !Array.isArray(body.items) ||
      body.items.length === 0
    ) {
      return jsonResponse({ error: "Cart is empty" }, 400);
    }

    if (body.items.length > 100) {
      return jsonResponse({ error: "Cart too large" }, 400);
    }

    if (!body.customerName || !body.customerEmail || !body.customerPhone) {
      return jsonResponse({ error: "Missing customer information" }, 400);
    }

    const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);

    const totalAmount = body.items.reduce(
      (sum, item) => sum + item.priceCents * item.quantity,
      0
    );

    // Store pickup order data in database
    const { data: pickupOrder, error: orderError } = await supabase
      .from("pickup_orders")
      .insert({
        customer_name: body.customerName,
        customer_email: body.customerEmail,
        customer_phone: body.customerPhone,
        pickup_time: body.pickupTime,
        notes: body.notes || "",
        line_items: body.items,
        total_amount: totalAmount,
        status: "pending",
      } as PickupOrderData)
      .select()
      .single();

    if (orderError || !pickupOrder) {
      return jsonResponse(
        { error: "Failed to create pickup order", detail: orderError },
        500
      );
    }

    const redirectUrl = siteUrl
      ? `${siteUrl.replace(/\/$/, "")}/order/complete`
      : `${req.headers.get("origin") || ""}/order/complete`;

    const env = Deno.env.get("SQUARE_ENVIRONMENT") || "production";
    const baseUrl =
      env === "sandbox"
        ? "https://connect.squareupsandbox.com"
        : "https://connect.squareup.com";

    console.log("\n=== CREATE_CHECKOUT DEBUG ===");
    console.log(`[CHECKOUT] Customer: ${body.customerName} (${body.customerEmail})`);
    console.log(`[CHECKOUT] Location ID: ${locationId}`);
    console.log(`[CHECKOUT] Items in cart: ${body.items.length}`);
    body.items.forEach((item, idx) => {
      console.log(`[CHECKOUT] Item ${idx + 1}:`);
      console.log(`[CHECKOUT]   Name: "${item.name}"`);
      console.log(`[CHECKOUT]   Quantity: ${item.quantity}`);
      console.log(`[CHECKOUT]   Price: ${item.priceCents}¢`);
    });

    // Build custom line items (no catalog resolution needed)
    console.log(`\n[CHECKOUT] Building custom line items for Square Payment Link...`);
    const paymentLinkItems: SquareLineItem[] = body.items.map((item) => {
      console.log(`[CHECKOUT] ✓ Added item: "${item.name}" (qty: ${item.quantity}, price: ${item.priceCents}¢)`);
      return {
        name: item.name,
        quantity: String(item.quantity),
        base_price_money: {
          amount: item.priceCents,
          currency: "USD",
        },
      };
    });

    console.log(`[CHECKOUT] Successfully built ${paymentLinkItems.length} line item(s)`);
    console.log(`[CHECKOUT] Ready to create Square Payment Link`);

    const accessToken = Deno.env.get("SQUARE_ACCESS_TOKEN");
    if (!accessToken) {
      return jsonResponse(
        { error: "Square API credentials not configured" },
        503
      );
    }

    const createPaymentLinkPayload: SquarePaymentLinkRequest = {
      idempotency_key: crypto.randomUUID(),
      order: {
        location_id: locationId,
        line_items: paymentLinkItems,
      },
      checkout_options: {
        redirect_url: redirectUrl,
      },
    };

    console.log(`\n[CHECKOUT] Creating Square Payment Link...`);
    console.log(`[CHECKOUT] Endpoint: POST ${baseUrl}/v2/online-checkout/payment-links`);

    console.log(`\n[CHECKOUT] Payment Link Payload (sent to Square):`);
    console.log(`[CHECKOUT]   Idempotency Key: ${createPaymentLinkPayload.idempotency_key}`);
    console.log(`[CHECKOUT]   Location ID: ${createPaymentLinkPayload.order.location_id}`);
    console.log(`[CHECKOUT]   Items: ${createPaymentLinkPayload.order.line_items.length}`);
    paymentLinkItems.forEach((item, idx) => {
      console.log(`[CHECKOUT]     Item ${idx + 1}: name="${item.name}", qty=${item.quantity}, amount=${item.base_price_money.amount}¢`);
    });
    console.log(`[CHECKOUT]   Redirect URL: ${createPaymentLinkPayload.checkout_options.redirect_url}`);
    console.log(`[CHECKOUT]   Note: Using custom line items (no catalog_object_id)`);
    console.log(`[CHECKOUT]   Note: No fulfillment/pickup data sent to Square`);
    console.log(`[CHECKOUT]   Note: Fulfillment handled on Bolt side only`);

    const createPaymentLinkRes = await fetch(
      `${baseUrl}/v2/online-checkout/payment-links`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Square-Version": "2024-01-18",
          "Content-Type": "application/json",
        },
        body: JSON.stringify(createPaymentLinkPayload),
      }
    );

    console.log(`\n[CHECKOUT] Square Response Status: ${createPaymentLinkRes.status}`);

    if (!createPaymentLinkRes.ok) {
      const errBody = await createPaymentLinkRes.json().catch(() => null);
      console.error(`[CHECKOUT] ✗ Payment Link Creation FAILED`);
      console.error(`[CHECKOUT] Response:`, JSON.stringify(errBody, null, 2));
      console.log("=== END CREATE_CHECKOUT ===\n");
      return jsonResponse(
        { error: "Failed to create payment link", detail: errBody },
        createPaymentLinkRes.status
      );
    }

    const paymentLinkData = await createPaymentLinkRes.json();
    const paymentLinkUrl = paymentLinkData.payment_link?.url;

    console.log(`[CHECKOUT] ✓ Payment Link Created Successfully`);
    console.log(`[CHECKOUT] Payment Link URL:`, paymentLinkUrl);
    console.log("=== END CREATE_CHECKOUT ===\n");

    if (!paymentLinkUrl) {
      throw new Error("No payment link URL returned from Square");
    }

    return jsonResponse({ checkoutUrl: paymentLinkUrl });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("Checkout error:", message);
    return jsonResponse(
      { error: "Checkout failed", detail: message },
      500
    );
  }
});
