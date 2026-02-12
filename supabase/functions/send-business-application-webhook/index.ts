import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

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

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    if (req.method !== "POST") {
      return jsonResponse({ error: "Method not allowed" }, 405);
    }

    const { application_id, pdf_base64, pdf_file_name } = await req.json();

    if (!application_id) {
      return jsonResponse({ error: "Missing application_id" }, 400);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { data: app, error: fetchError } = await supabase
      .from("business_applications")
      .select("*")
      .eq("id", application_id)
      .maybeSingle();

    if (fetchError || !app) {
      return jsonResponse(
        { error: "Application not found", detail: fetchError },
        404
      );
    }

    const webhookPayload: Record<string, unknown> = {
      application_id: app.id,
      submitted_at: app.created_at,
      business_legal_name: app.business_name,
      dba_name: app.dba_name || "",
      business_type: app.business_type,
      first_name: app.contact_first_name || "",
      last_name: app.contact_last_name || "",
      full_name: app.contact_full_name || "",
      email: app.email,
      phone: app.phone,
      tax_id: app.tax_id || "",
      business_street_address: app.address || "",
      city: app.city || "",
      state_province: app.state || "",
      zip_postal_code: app.zip || "",
      country: app.country || "",
      years_in_business: app.years_in_business,
      estimated_monthly_volume: app.monthly_volume || "",
      has_existing_detail_gear_account:
        app.has_existing_detail_gear_account || false,
      existing_account_email: app.existing_account_email || "",
      permit_file_name: app.permit_file_name || pdf_file_name || "",
      domain: "detailgearofyakima.com",
    };

    if (pdf_base64) {
      webhookPayload.pdf_base64 = pdf_base64;
      webhookPayload.pdf_file_name = pdf_file_name || "document.pdf";
    }

    const webhookUrl =
      "https://hook.us2.make.com/qa5ckdd8h4mxxce32uvdqxs6bfymsd4x";

    const webhookResponse = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(webhookPayload),
    });

    const responseText = await webhookResponse.text();

    if (!webhookResponse.ok) {
      const errorMessage = `Webhook failed with status ${webhookResponse.status}: ${responseText}`;

      await supabase
        .from("business_applications")
        .update({
          webhook_last_error: errorMessage,
          updated_at: new Date().toISOString(),
        })
        .eq("id", application_id);

      return jsonResponse(
        { success: false, error: "Webhook delivery failed", detail: errorMessage },
        500
      );
    }

    await supabase
      .from("business_applications")
      .update({
        webhook_sent_at: new Date().toISOString(),
        webhook_last_response: responseText,
        webhook_last_error: null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", application_id);

    return jsonResponse({
      success: true,
      message: "Webhook sent successfully",
      response: responseText,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return jsonResponse(
      { error: "Webhook processing failed", detail: message },
      500
    );
  }
});
