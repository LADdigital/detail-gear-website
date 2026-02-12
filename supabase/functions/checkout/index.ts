import "jsr:@supabase/functions-js/edge-runtime.d.ts";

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

interface CheckoutPayload {
  items: CheckoutItem[];
  buyerName?: string;
}

interface SquarePaymentLinkRequest {
  idempotency_key: string;
  quick_pay: {
    name: string;
    price_money: {
      amount: number;
      currency: string;
    };
    location_id: string;
  };
  checkout_options: {
    redirect_url: string;
    ask_for_shipping_address: boolean;
  };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const accessToken = Deno.env.get("SQUARE_ACCESS_TOKEN");
    const locationId = Deno.env.get("SQUARE_LOCATION_ID");
    const siteUrl = Deno.env.get("SITE_URL");

    if (!accessToken || !locationId) {
      return jsonResponse(
        { error: "Square API credentials not configured" },
        503
      );
    }

    if (req.method !== "POST") {
      return jsonResponse({ error: "Method not allowed" }, 405);
    }

    const body: CheckoutPayload = await req.json();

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

    const redirectUrl = siteUrl
      ? `${siteUrl.replace(/\/$/, "")}/order/complete`
      : `${req.headers.get("origin") || ""}/order/complete`;

    const env = Deno.env.get("SQUARE_ENVIRONMENT") || "production";
    const baseUrl =
      env === "sandbox"
        ? "https://connect.squareupsandbox.com"
        : "https://connect.squareup.com";

    const totalCents = body.items.reduce(
      (sum, item) => sum + item.priceCents * item.quantity,
      0
    );

    if (totalCents <= 0) {
      return jsonResponse({ error: "Invalid cart total" }, 400);
    }

    const paymentLinkPayload: SquarePaymentLinkRequest = {
      idempotency_key: crypto.randomUUID(),
      quick_pay: {
        name: "Detail Gear Order",
        price_money: {
          amount: totalCents,
          currency: "USD",
        },
        location_id: locationId,
      },
      checkout_options: {
        redirect_url: redirectUrl,
        ask_for_shipping_address: false,
      },
    };

    const paymentLinkRes = await fetch(
      `${baseUrl}/v2/online-checkout/payment-links`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Square-Version": "2024-01-18",
          "Content-Type": "application/json",
        },
        body: JSON.stringify(paymentLinkPayload),
      }
    );

    if (!paymentLinkRes.ok) {
      const errBody = await paymentLinkRes.json().catch(() => null);
      console.error("Square Payment Link API error:", errBody);
      return jsonResponse(
        { error: "Failed to create payment link", detail: errBody },
        paymentLinkRes.status
      );
    }

    const paymentLinkData = await paymentLinkRes.json();
    const paymentUrl = paymentLinkData.payment_link?.url;

    if (!paymentUrl) {
      throw new Error("No payment URL returned from Square");
    }

    return jsonResponse({ checkoutUrl: paymentUrl });
  } catch (err) {
    console.error("Checkout error:", err);
    const message = err instanceof Error ? err.message : "Unknown error";
    return jsonResponse(
      { error: "Checkout failed", detail: message },
      500
    );
  }
});
