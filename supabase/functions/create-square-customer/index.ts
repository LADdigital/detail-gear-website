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

interface CreateCustomerPayload {
  given_name: string;
  family_name: string;
  email_address: string;
  phone_number?: string;
  user_id: string;
}

interface SquareCreateCustomerRequest {
  idempotency_key: string;
  given_name: string;
  family_name: string;
  email_address: string;
  phone_number?: string;
  reference_id: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const accessToken = Deno.env.get("SQUARE_ACCESS_TOKEN");

    if (!accessToken) {
      return jsonResponse(
        { error: "Square API credentials not configured" },
        503
      );
    }

    if (req.method !== "POST") {
      return jsonResponse({ error: "Method not allowed" }, 405);
    }

    const body: CreateCustomerPayload = await req.json();

    if (!body.given_name || !body.family_name || !body.email_address) {
      return jsonResponse(
        {
          error:
            "Missing required fields: given_name, family_name, email_address",
        },
        400
      );
    }

    if (!body.user_id) {
      return jsonResponse({ error: "Missing user_id" }, 400);
    }

    const env = Deno.env.get("SQUARE_ENVIRONMENT") || "production";
    const baseUrl =
      env === "sandbox"
        ? "https://connect.squareupsandbox.com"
        : "https://connect.squareup.com";

    const createCustomerPayload: SquareCreateCustomerRequest = {
      idempotency_key: crypto.randomUUID(),
      given_name: body.given_name,
      family_name: body.family_name,
      email_address: body.email_address,
      reference_id: body.user_id,
    };

    if (body.phone_number) {
      createCustomerPayload.phone_number = body.phone_number;
    }

    const createCustomerRes = await fetch(`${baseUrl}/v2/customers`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Square-Version": "2026-01-22",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(createCustomerPayload),
    });

    if (!createCustomerRes.ok) {
      const errBody = await createCustomerRes.json().catch(() => null);
      return jsonResponse(
        { error: "Failed to create Square customer", detail: errBody },
        createCustomerRes.status
      );
    }

    const customerData = await createCustomerRes.json();
    const squareCustomerId = customerData.customer?.id;

    if (!squareCustomerId) {
      throw new Error("No customer ID returned from Square");
    }

    return jsonResponse({ square_customer_id: squareCustomerId });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return jsonResponse(
      { error: "Customer creation failed", detail: message },
      500
    );
  }
});
