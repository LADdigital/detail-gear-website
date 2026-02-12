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

interface ResolveVariationRequest {
  itemName: string;
  locationId: string;
}

interface SquareCatalogObject {
  type: string;
  id: string;
  is_deleted?: boolean;
  is_archived?: boolean;
  item_variation_data?: {
    name?: string;
    present_at_location_ids?: string[];
    sellable?: boolean;
  };
}

interface VariationValidationResult {
  isValid: boolean;
  variationId?: string;
  reason?: string;
}

async function searchCatalogByName(
  accessToken: string,
  baseUrl: string,
  itemName: string,
  locationId: string
): Promise<VariationValidationResult> {
  const url = new URL(`${baseUrl}/v2/catalog/search`);

  const requestBody = {
    object_types: ["ITEM_VARIATION"],
    query: {
      sorted_attribute_query: {
        attribute_name: "name",
        initial_attribute_value: itemName,
        sort_order: "ASC",
      },
    },
    limit: 100,
  };

  console.log("=== RESOLVE_VARIATIONS DEBUG ===");
  console.log(`[SEARCH] Searching for item: "${itemName}"`);
  console.log(`[SEARCH] Location ID: ${locationId}`);

  const res = await fetch(url.toString(), {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Square-Version": "2024-01-18",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(requestBody),
  });

  console.log(`[SEARCH] Response status: ${res.status}`);

  if (!res.ok) {
    const errBody = await res.text();
    console.error(`[SEARCH] Search failed: ${res.status} - ${errBody}`);
    return {
      isValid: false,
      reason: "Item not found in catalog",
    };
  }

  const data = await res.json();
  const results = data.results || [];

  console.log(`[SEARCH] Found ${results.length} results`);

  let variationCount = 0;
  let skippedCount = 0;

  for (const result of results) {
    const variation = result.object as SquareCatalogObject;

    if (!variation) {
      console.log(`[SEARCH] Skipped result with no object`);
      continue;
    }

    if (variation.type !== "ITEM_VARIATION") {
      console.log(`[SEARCH] Skipped non-ITEM_VARIATION type: ${variation.type}`);
      continue;
    }

    variationCount++;
    console.log(`[SEARCH] Result #${variationCount}: ${variation.id}`);
    console.log(`[SEARCH]   Name: ${variation.item_variation_data?.name || "N/A"}`);
    console.log(`[SEARCH]   Deleted: ${variation.is_deleted || false}`);
    console.log(`[SEARCH]   Archived: ${variation.is_archived || false}`);
    console.log(`[SEARCH]   Sellable: ${variation.item_variation_data?.sellable ?? "N/A"}`);

    if (variation.is_deleted) {
      console.log(`[SEARCH]   SKIPPED - Item is deleted`);
      skippedCount++;
      continue;
    }

    if (variation.is_archived) {
      console.log(`[SEARCH]   SKIPPED - Item is archived`);
      skippedCount++;
      continue;
    }

    const variationData = variation.item_variation_data || {};
    const presentAtLocations = variationData.present_at_location_ids || [];

    console.log(`[SEARCH]   Present at locations: ${JSON.stringify(presentAtLocations)}`);
    console.log(`[SEARCH]   Required location: ${locationId}`);
    console.log(`[SEARCH]   Location match: ${presentAtLocations.includes(locationId)}`);

    if (!presentAtLocations.includes(locationId)) {
      console.log(`[SEARCH]   SKIPPED - Not available at this location`);
      skippedCount++;
      continue;
    }

    const isSellable = variationData.sellable === true;
    console.log(`[SEARCH]   Sellable for checkout: ${isSellable}`);

    if (!isSellable) {
      console.log(`[SEARCH]   SKIPPED - Not enabled for online checkout`);
      skippedCount++;
      continue;
    }

    console.log(`[SEARCH] ✓ SELECTED variation ID: ${variation.id}`);
    console.log("=== END RESOLVE_VARIATIONS ===\n");
    return {
      isValid: true,
      variationId: variation.id,
    };
  }

  console.log(`[SEARCH] No valid variations found`);
  console.log(`[SEARCH]   Total checked: ${variationCount}`);
  console.log(`[SEARCH]   Total skipped: ${skippedCount}`);

  if (variationCount === 0) {
    console.log("=== END RESOLVE_VARIATIONS ===\n");
    return {
      isValid: false,
      reason: "Item not found in catalog",
    };
  }

  if (skippedCount === variationCount) {
    console.log("=== END RESOLVE_VARIATIONS ===\n");
    return {
      isValid: false,
      reason: "Item not available at this location or not enabled for online checkout",
    };
  }

  console.log("=== END RESOLVE_VARIATIONS ===\n");
  return {
    isValid: false,
    reason: "Item not available",
  };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const accessToken = Deno.env.get("SQUARE_ACCESS_TOKEN");
    const env = Deno.env.get("SQUARE_ENVIRONMENT") || "production";

    if (!accessToken) {
      return jsonResponse(
        { error: "Square API credentials not configured" },
        503
      );
    }

    if (req.method !== "POST") {
      return jsonResponse({ error: "Method not allowed" }, 405);
    }

    const body: ResolveVariationRequest = await req.json();

    if (!body.itemName || !body.locationId) {
      return jsonResponse(
        { error: "Missing itemName or locationId" },
        400
      );
    }

    const baseUrl =
      env === "production"
        ? "https://connect.squareup.com"
        : "https://connect.squareupsandbox.com";

    const result = await searchCatalogByName(
      accessToken,
      baseUrl,
      body.itemName,
      body.locationId
    );

    if (!result.isValid) {
      return jsonResponse(
        { error: result.reason || "Item not available" },
        404
      );
    }

    return jsonResponse({ variationId: result.variationId });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("Error resolving variation:", message);
    return jsonResponse(
      { error: "Failed to resolve variation", detail: message },
      500
    );
  }
});
