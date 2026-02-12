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

interface PaymentLinkItem {
  variationId?: string;
  name: string;
  quantity: number;
  priceCents: number;
}

interface CustomerInfo {
  fullName: string;
  email: string;
  phone: string | null;
}

interface CreatePaymentLinkPayload {
  items: PaymentLinkItem[];
  customer?: CustomerInfo;
  customerName?: string | null;
  customerEmail?: string | null;
  customerPhone?: string | null;
  notes?: string;
}

const getSquareConfig = () => {
  const accessToken = Deno.env.get("SQUARE_ACCESS_TOKEN");
  const env = Deno.env.get("SQUARE_ENVIRONMENT") || "production";
  const baseUrl =
    env === "sandbox"
      ? "https://connect.squareupsandbox.com"
      : "https://connect.squareup.com";
  return { accessToken, baseUrl };
};

async function searchSquareCustomerByEmail(
  email: string
): Promise<string | null> {
  const { accessToken, baseUrl } = getSquareConfig();
  if (!accessToken) return null;

  try {
    const res = await fetch(`${baseUrl}/v2/customers/search`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Square-Version": "2024-01-18",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        query: {
          filter: {
            email_address: { exact: email.toLowerCase() },
          },
        },
        limit: 1,
      }),
    });

    if (!res.ok) return null;
    const data = await res.json();
    return data.customers?.[0]?.id || null;
  } catch {
    return null;
  }
}

async function createSquareCustomer(
  name: string,
  email: string,
  phone?: string | null
): Promise<string | null> {
  const { accessToken, baseUrl } = getSquareConfig();
  if (!accessToken) return null;

  try {
    const nameParts = name.split(" ");
    const givenName = nameParts[0] || name;
    const familyName = nameParts.slice(1).join(" ") || "";

    const res = await fetch(`${baseUrl}/v2/customers`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Square-Version": "2024-01-18",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        idempotency_key: crypto.randomUUID(),
        given_name: givenName,
        family_name: familyName,
        email_address: email.toLowerCase(),
        phone_number: phone || undefined,
      }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => null);
      console.error("[CUSTOMER] Failed to create Square customer:", err);
      return null;
    }

    const data = await res.json();
    return data.customer?.id || null;
  } catch (err) {
    console.error("[CUSTOMER] Error creating Square customer:", err);
    return null;
  }
}

interface ResolvedCustomer {
  squareCustomerId: string | null;
}

async function resolveSquareCustomer(
  supabase: ReturnType<typeof createClient>,
  userId: string | null,
  name: string,
  email: string,
  phone?: string | null
): Promise<ResolvedCustomer> {
  if (userId) {
    const { data: profile } = await supabase
      .from("user_profiles")
      .select("square_customer_id")
      .eq("id", userId)
      .maybeSingle();

    if (profile?.square_customer_id) {
      console.log(
        `[CUSTOMER] Found stored Square customer: ${profile.square_customer_id}`
      );
      return { squareCustomerId: profile.square_customer_id };
    }
  }

  let squareCustomerId = await searchSquareCustomerByEmail(email);
  if (squareCustomerId) {
    console.log(
      `[CUSTOMER] Found existing Square customer by email: ${squareCustomerId}`
    );
  } else {
    squareCustomerId = await createSquareCustomer(name, email, phone);
    if (squareCustomerId) {
      console.log(`[CUSTOMER] Created new Square customer: ${squareCustomerId}`);
    }
  }

  if (squareCustomerId && userId) {
    await supabase
      .from("user_profiles")
      .update({ square_customer_id: squareCustomerId })
      .eq("id", userId);
  }

  return { squareCustomerId };
}

function extractUserIdFromToken(authHeader: string | null): string | null {
  if (!authHeader) return null;
  const token = authHeader.replace("Bearer ", "");
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const payload = JSON.parse(atob(parts[1]));
    if (payload.role === "anon" || !payload.sub) return null;
    return payload.sub;
  } catch {
    return null;
  }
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

    const body: CreatePaymentLinkPayload = await req.json();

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

    const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);

    const customerName =
      body.customer?.fullName || body.customerName || "Guest";
    const customerEmail =
      body.customer?.email || body.customerEmail || "";
    const customerPhone =
      body.customer?.phone || body.customerPhone || "";

    const totalAmount = body.items.reduce(
      (sum, item) => sum + item.priceCents * item.quantity,
      0
    );

    if (isNaN(totalAmount) || totalAmount < 0) {
      return jsonResponse({ error: "Invalid order total" }, 400);
    }

    console.log("\n=== CREATE_SQUARE_PAYMENT_LINK ===");
    console.log(
      `[PAYMENT] Customer: ${customerName} (${customerEmail || "No email"})`
    );
    console.log(`[PAYMENT] Items: ${body.items.length}`);
    console.log(
      `[PAYMENT] Total: ${totalAmount}c ($${(totalAmount / 100).toFixed(2)})`
    );

    const { data: pickupOrder, error: orderError } = await supabase
      .from("pickup_orders")
      .insert({
        customer_name: customerName,
        customer_email: customerEmail,
        customer_phone: customerPhone,
        notes: body.notes || "",
        line_items: body.items,
        total_amount: totalAmount,
        status: "pending",
      })
      .select()
      .single();

    if (orderError || !pickupOrder) {
      console.error(`[PAYMENT] Failed to create pickup order:`, orderError);
      return jsonResponse(
        { error: "Failed to create pickup order", detail: orderError },
        500
      );
    }

    console.log(`[PAYMENT] Pickup order created: ${pickupOrder.id}`);

    const userId = extractUserIdFromToken(req.headers.get("Authorization"));
    let squareCustomerId: string | null = null;

    if (customerEmail) {
      const resolved = await resolveSquareCustomer(
        supabase,
        userId,
        customerName,
        customerEmail,
        customerPhone
      );
      squareCustomerId = resolved.squareCustomerId;
    }

    const redirectUrl = siteUrl
      ? `${siteUrl.replace(/\/$/, "")}/order/complete`
      : `${req.headers.get("origin") || ""}/order/complete`;

    const { accessToken, baseUrl } = getSquareConfig();
    if (!accessToken) {
      return jsonResponse(
        { error: "Square API credentials not configured" },
        503
      );
    }

    const hasCatalogIds = body.items.some((item) => item.variationId);

    const buildAdHocLineItems = () =>
      body.items.map((item) => ({
        name: item.name,
        quantity: String(item.quantity),
        base_price_money: {
          amount: item.priceCents,
          currency: "USD",
        },
      }));

    const buildCatalogLineItems = () =>
      body.items.map((item) => {
        if (item.variationId) {
          return {
            catalog_object_id: item.variationId,
            quantity: String(item.quantity),
          };
        }
        return {
          name: item.name,
          quantity: String(item.quantity),
          base_price_money: {
            amount: item.priceCents,
            currency: "USD",
          },
        };
      });

    const buildOrderPayload = (lineItems: unknown[]) => {
      const recipientData: Record<string, unknown> = {
        display_name: customerName,
      };

      if (customerPhone) {
        recipientData.phone_number = customerPhone;
      }

      if (!squareCustomerId && customerEmail) {
        recipientData.email_address = customerEmail;
      }

      const order: Record<string, unknown> = {
        location_id: locationId,
        line_items: lineItems,
        fulfillments: [
          {
            type: "PICKUP",
            pickup_details: {
              recipient: recipientData,
              note: body.notes || "",
              schedule_type: "ASAP",
            },
          },
        ],
      };

      if (squareCustomerId) {
        order.customer_id = squareCustomerId;
      }

      return order;
    };

    const buildPayload = (lineItems: unknown[]) => {
      const payload: Record<string, unknown> = {
        idempotency_key: crypto.randomUUID(),
        order: buildOrderPayload(lineItems),
        checkout_options: {
          redirect_url: redirectUrl,
        },
      };

      return payload;
    };

    const callSquarePaymentLink = async (lineItems: unknown[]) => {
      const payload = buildPayload(lineItems);
      console.log(`[PAYMENT] Creating Square Payment Link...`);

      const res = await fetch(
        `${baseUrl}/v2/online-checkout/payment-links`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Square-Version": "2024-01-18",
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );

      console.log(`[PAYMENT] Square Response: ${res.status}`);
      return res;
    };

    let createPaymentLinkRes = await callSquarePaymentLink(
      hasCatalogIds ? buildCatalogLineItems() : buildAdHocLineItems()
    );

    if (!createPaymentLinkRes.ok && hasCatalogIds) {
      const errBody = await createPaymentLinkRes.json().catch(() => null);
      console.warn(
        `[PAYMENT] Catalog ID request failed, retrying with ad-hoc items:`,
        JSON.stringify(errBody, null, 2)
      );
      createPaymentLinkRes = await callSquarePaymentLink(
        buildAdHocLineItems()
      );
    }

    if (!createPaymentLinkRes.ok) {
      const errBody = await createPaymentLinkRes.json().catch(() => null);
      console.error(`[PAYMENT] Payment Link Creation FAILED`);
      console.error(
        `[PAYMENT] Square Response:`,
        JSON.stringify(errBody, null, 2)
      );
      console.log("=== END CREATE_SQUARE_PAYMENT_LINK ===\n");
      return jsonResponse(
        {
          error:
            "Payment system temporarily unavailable. Please try again.",
        },
        500
      );
    }

    const paymentLinkData = await createPaymentLinkRes.json();
    console.log(
      `[PAYMENT] Square Response Data:`,
      JSON.stringify(paymentLinkData, null, 2)
    );

    const paymentLinkUrl =
      paymentLinkData.payment_link?.url || paymentLinkData.url;

    if (!paymentLinkUrl) {
      console.error(`[PAYMENT] No URL found in response:`, paymentLinkData);
      throw new Error("No payment link URL returned from Square");
    }

    const squareOrderId =
      paymentLinkData.payment_link?.order_id ||
      paymentLinkData.related_resources?.orders?.[0]?.id;

    if (squareOrderId) {
      await supabase
        .from("pickup_orders")
        .update({ square_order_id: squareOrderId })
        .eq("id", pickupOrder.id);
      console.log(`[PAYMENT] Stored Square order ID: ${squareOrderId}`);
    }

    console.log(`[PAYMENT] Payment Link URL: ${paymentLinkUrl}`);
    if (squareCustomerId) {
      console.log(`[PAYMENT] Square Customer ID: ${squareCustomerId}`);
    }
    console.log("=== END CREATE_SQUARE_PAYMENT_LINK ===\n");

    return jsonResponse({ checkoutUrl: paymentLinkUrl });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("Payment link creation error:", message);
    return jsonResponse(
      { error: "Payment link creation failed", detail: message },
      500
    );
  }
});
