import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Authorization, X-Client-Info, Apikey",
};

const WEBHOOK_URL =
  "https://hook.us2.make.com/2muiufltbgejsu22rod5mlmfsdls05wv";
const TIMEOUT_MS = 25000;

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const message = body.message;
    const conversationId = body.conversationId;

    if (!message || typeof message !== "string") {
      return new Response(
        JSON.stringify({ error: "Message is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

    const webhookRes = await fetch(WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, conversationId }),
      signal: controller.signal,
    });
    clearTimeout(timeout);

    const contentType = webhookRes.headers.get("content-type") || "";
    let reply: string;

    if (contentType.includes("application/json")) {
      const data = await webhookRes.json();
      reply =
        typeof data === "string"
          ? data
          : data.reply || data.message || data.text || data.response || JSON.stringify(data);
    } else {
      reply = await webhookRes.text();
    }

    if (!reply || !reply.trim()) {
      reply = "Thanks for your message! We'll get back to you shortly.";
    }

    return new Response(
      JSON.stringify({ reply }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    const isTimeout = err instanceof DOMException && err.name === "AbortError";
    return new Response(
      JSON.stringify({
        error: isTimeout ? "Request timed out" : "Failed to reach webhook",
      }),
      {
        status: isTimeout ? 504 : 502,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
