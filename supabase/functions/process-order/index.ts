import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface OrderPayload {
  orderTotal: number;
  orderId: string;
  lineItems: Array<{
    name: string;
    quantity: number;
    price: number;
  }>;
  customerEmail?: string;
  customerName?: string;
  customerPhone?: string;
}

interface SquareCustomer {
  id: string;
  given_name?: string;
  family_name?: string;
  email_address?: string;
  phone_number?: string;
}

async function createSquareCustomer(
  email: string,
  name: string,
  phone?: string
): Promise<string | null> {
  try {
    const accessToken = Deno.env.get("SQUARE_ACCESS_TOKEN");
    const env = Deno.env.get("SQUARE_ENVIRONMENT") || "production";
    const baseUrl =
      env === "sandbox"
        ? "https://connect.squareupsandbox.com"
        : "https://connect.squareup.com";

    if (!accessToken) {
      console.error("Square access token not configured");
      return null;
    }

    const nameParts = name.split(" ");
    const givenName = nameParts[0] || name;
    const familyName = nameParts.slice(1).join(" ") || "";

    const payload = {
      idempotency_key: crypto.randomUUID(),
      given_name: givenName,
      family_name: familyName,
      email_address: email,
      phone_number: phone || "",
    };

    const response = await fetch(`${baseUrl}/v2/customers`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Square-Version": "2024-01-18",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => null);
      console.error("Failed to create Square customer:", error);
      return null;
    }

    const data = await response.json();
    return data.customer?.id || null;
  } catch (err) {
    console.error("Error creating Square customer:", err);
    return null;
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !supabaseServiceKey) {
      return new Response(
        JSON.stringify({ error: "Supabase configuration missing" }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Missing authorization header" }),
        {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const token = authHeader.replace("Bearer ", "");
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    if (req.method !== "POST") {
      return new Response(
        JSON.stringify({ error: "Method not allowed" }),
        {
          status: 405,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const body: OrderPayload = await req.json();

    if (!body.orderTotal || body.orderTotal <= 0) {
      return new Response(
        JSON.stringify({ error: "Invalid order total" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const { data: userProfile } = await supabase
      .from("users")
      .select("email")
      .eq("id", user.id)
      .maybeSingle();

    const userEmail = userProfile?.email || user.email || "";
    const userName = body.customerName || "Customer";
    const userPhone = body.customerPhone;

    let { data: stats } = await supabase
      .from("customer_stats")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!stats) {
      const { data: newStats, error: insertError } = await supabase
        .from("customer_stats")
        .insert({
          user_id: user.id,
          lifetime_spend: 0,
          total_orders: 0,
        })
        .select()
        .single();

      if (insertError) {
        console.error("Failed to create customer stats:", insertError);
        return new Response(
          JSON.stringify({ error: "Failed to initialize customer stats" }),
          {
            status: 500,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      stats = newStats;
    }

    let squareCustomerId = stats.square_customer_id;

    if (!squareCustomerId && userEmail) {
      squareCustomerId = await createSquareCustomer(
        userEmail,
        userName,
        userPhone
      );

      if (squareCustomerId) {
        await supabase
          .from("customer_stats")
          .update({ square_customer_id: squareCustomerId })
          .eq("user_id", user.id);
      }
    }

    const newLifetimeSpend = (parseFloat(stats.lifetime_spend) || 0) + body.orderTotal;
    const newTotalOrders = (stats.total_orders || 0) + 1;

    const { error: updateError } = await supabase
      .from("customer_stats")
      .update({
        lifetime_spend: newLifetimeSpend,
        total_orders: newTotalOrders,
        last_order_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", user.id);

    if (updateError) {
      console.error("Failed to update customer stats:", updateError);
      return new Response(
        JSON.stringify({ error: "Failed to update customer stats" }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const { error: orderError } = await supabase.from("orders").insert({
      customer_email: userEmail,
      customer_name: userName,
      customer_phone: userPhone || "",
      total_amount: Math.round(body.orderTotal * 100),
      line_items: body.lineItems,
      status: "paid",
      fulfillment_type: "pickup",
      square_order_id: body.orderId,
    });

    if (orderError) {
      console.error("Failed to create order record:", orderError);
    }

    return new Response(
      JSON.stringify({
        success: true,
        lifetime_spend: newLifetimeSpend,
        total_orders: newTotalOrders,
        square_customer_id: squareCustomerId,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (err) {
    console.error("Error processing order:", err);
    const message = err instanceof Error ? err.message : "Unknown error";
    return new Response(
      JSON.stringify({ error: "Failed to process order", detail: message }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
