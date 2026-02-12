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

function inventoryLabel(count: number): "IN_STOCK" | "LOW" | "OUT" {
  if (count > 5) return "IN_STOCK";
  if (count >= 1) return "LOW";
  return "OUT";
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

    const url = new URL(req.url);
    const itemId = url.searchParams.get("id");
    if (!itemId) {
      return jsonResponse({ error: "Missing required query parameter: id" }, 400);
    }

    const env = Deno.env.get("SQUARE_ENVIRONMENT") || "sandbox";
    const baseUrl =
      env === "production"
        ? "https://connect.squareup.com"
        : "https://connect.squareupsandbox.com";

    const headers = {
      Authorization: `Bearer ${accessToken}`,
      "Square-Version": "2024-01-18",
      "Content-Type": "application/json",
    };

    const catalogRes = await fetch(
      `${baseUrl}/v2/catalog/object/${encodeURIComponent(itemId)}?include_related_objects=true`,
      { headers }
    );

    if (!catalogRes.ok) {
      const body = await catalogRes.text();
      if (catalogRes.status === 404) {
        return jsonResponse({ error: "Item not found" }, 404);
      }
      throw new Error(`Square Catalog API error ${catalogRes.status}: ${body}`);
    }

    const catalogData = await catalogRes.json();
    const item = catalogData.object;

    if (!item || item.type !== "ITEM" || item.is_deleted) {
      return jsonResponse({ error: "Item not found" }, 404);
    }

    const relatedObjects: Array<{
      type: string;
      id: string;
      image_data?: { url?: string };
      category_data?: { name?: string };
    }> = catalogData.related_objects || [];

    const imageMap = new Map<string, string>();
    const categoryMap = new Map<string, string>();

    for (const obj of relatedObjects) {
      if (obj.type === "IMAGE" && obj.image_data?.url) {
        imageMap.set(obj.id, obj.image_data.url);
      }
      if (obj.type === "CATEGORY" && obj.category_data?.name) {
        categoryMap.set(obj.id, obj.category_data.name);
      }
    }

    const data = item.item_data;

    const images: string[] = (data.image_ids || [])
      .map((imgId: string) => imageMap.get(imgId))
      .filter((u: string | undefined): u is string => Boolean(u));

    const categoryNames: string[] = (data.categories || [])
      .map((c: { id: string }) => categoryMap.get(c.id))
      .filter((n: string | undefined): n is string => Boolean(n));

    const variationIds: string[] = (data.variations || []).map(
      (v: { id: string }) => v.id
    );

    let inventoryCounts = new Map<string, number>();
    if (variationIds.length > 0) {
      try {
        const invRes = await fetch(
          `${baseUrl}/v2/inventory/counts/batch-retrieve`,
          {
            method: "POST",
            headers,
            body: JSON.stringify({
              catalog_object_ids: variationIds,
              location_ids: [],
            }),
          }
        );

        if (invRes.ok) {
          const invData = await invRes.json();
          for (const count of invData.counts || []) {
            const existing = inventoryCounts.get(count.catalog_object_id) || 0;
            inventoryCounts.set(
              count.catalog_object_id,
              existing + parseFloat(count.quantity || "0")
            );
          }
        }
      } catch {
        // Inventory fetch is best-effort; default to IN_STOCK below
      }
    }

    const variations = (data.variations || []).map(
      (v: {
        id: string;
        item_variation_data?: {
          name?: string;
          price_money?: { amount?: number; currency?: string };
        };
      }) => {
        const vd = v.item_variation_data;
        const qty = inventoryCounts.get(v.id);
        return {
          variationId: v.id,
          variationName: vd?.name || "",
          price: {
            amount: (vd?.price_money?.amount || 0) / 100,
            currency: vd?.price_money?.currency || "USD",
          },
          inventoryStatus:
            qty !== undefined ? inventoryLabel(qty) : ("IN_STOCK" as const),
          inventoryCount: qty !== undefined ? Math.floor(qty) : undefined,
        };
      }
    );

    return jsonResponse({
      id: item.id,
      name: data.name || "",
      description: data.description || "",
      categories: categoryNames,
      images,
      variations,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return jsonResponse(
      { error: "Failed to fetch item", detail: message },
      500
    );
  }
});
