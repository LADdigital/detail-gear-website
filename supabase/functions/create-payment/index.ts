import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface PaymentItem {
  name: string;
  quantity: number;
  priceCents: number;
}

interface CreatePaymentPayload {
  sourceId: string;
  items: PaymentItem[];
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  pickupTime: string;
  notes?: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    if (req.method !== "POST") {
      return new Response(
        JSON.stringify({ error: "Method not allowed" }),
        { status: 405, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const accessToken = Deno.env.get("SQUARE_ACCESS_TOKEN");
    const locationId = Deno.env.get("SQUARE_LOCATION_ID");
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseServiceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!accessToken || !locationId || !supabaseUrl || !supabaseServiceRoleKey) {
      return new Response(
        JSON.stringify({ error: "Payment system configuration missing" }),
        { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const body: CreatePaymentPayload = await req.json();

    if (!body.sourceId || !body.items || body.items.length === 0) {
      return new Response(
        JSON.stringify({ error: "Invalid payment request" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!body.customerName || !body.customerEmail || !body.customerPhone) {
      return new Response(
        JSON.stringify({ error: "Customer information required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const totalAmount = body.items.reduce((sum, item) => sum + item.priceCents * item.quantity, 0);

    console.log("\n=== CREATE_PAYMENT ===");
    console.log(`[PAYMENT] Customer: ${body.customerName} (${body.customerEmail})`);
    console.log(`[PAYMENT] Items: ${body.items.length}`);
    console.log(`[PAYMENT] Total: ${totalAmount}¢ ($${(totalAmount / 100).toFixed(2)})`);

    const env = Deno.env.get("SQUARE_ENVIRONMENT") || "production";
    const baseUrl = env === "sandbox"
      ? "https://connect.squareupsandbox.com"
      : "https://connect.squareup.com";

    const lineItems = body.items.map((item) => ({
      name: item.name,
      quantity: String(item.quantity),
      base_price_money: {
        amount: item.priceCents,
        currency: "USD",
      },
    }));

    const orderPayload = {
      idempotency_key: crypto.randomUUID(),
      order: {
        location_id: locationId,
        line_items: lineItems,
      },
    };

    console.log(`[PAYMENT] Creating Square Order...`);

    const orderResponse = await fetch(`${baseUrl}/v2/orders`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Square-Version": "2024-01-18",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(orderPayload),
    });

    if (!orderResponse.ok) {
      const errBody = await orderResponse.json().catch(() => null);
      console.error(`[PAYMENT] ✗ Order creation failed:`, errBody);
      return new Response(
        JSON.stringify({ error: "Failed to create order" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const orderData = await orderResponse.json();
    const orderId = orderData.order?.id;
    const orderTotal = orderData.order?.total_money?.amount || totalAmount;

    console.log(`[PAYMENT] ✓ Order created: ${orderId}`);
    console.log(`[PAYMENT] Processing payment...`);

    const paymentPayload = {
      idempotency_key: crypto.randomUUID(),
      source_id: body.sourceId,
      amount_money: {
        amount: orderTotal,
        currency: "USD",
      },
      location_id: locationId,
      order_id: orderId,
    };

    const paymentResponse = await fetch(`${baseUrl}/v2/payments`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Square-Version": "2024-01-18",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(paymentPayload),
    });

    if (!paymentResponse.ok) {
      const errBody = await paymentResponse.json().catch(() => null);
      console.error(`[PAYMENT] ✗ Payment failed:`, errBody);
      return new Response(
        JSON.stringify({ error: "Payment processing failed" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const paymentData = await paymentResponse.json();
    const paymentId = paymentData.payment?.id;

    console.log(`[PAYMENT] ✓ Payment successful: ${paymentId}`);

    const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);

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
        status: "paid",
        square_order_id: orderId,
        square_payment_id: paymentId,
      })
      .select()
      .single();

    if (orderError || !pickupOrder) {
      console.error(`[PAYMENT] ✗ Failed to save order:`, orderError);
    } else {
      console.log(`[PAYMENT] ✓ Order saved to database: ${pickupOrder.id}`);
    }

    console.log("=== END CREATE_PAYMENT ===\n");

    return new Response(
      JSON.stringify({
        success: true,
        orderId,
        paymentId,
        pickupOrderId: pickupOrder?.id,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("[PAYMENT] Error:", message);
    return new Response(
      JSON.stringify({ error: "Payment processing failed", detail: message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
