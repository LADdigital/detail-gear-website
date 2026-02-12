import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface SquareCatalogObject {
  type: string;
  id: string;
  is_deleted?: boolean;
  image_data?: { url?: string };
  category_data?: { name?: string };
  item_data?: {
    name?: string;
    description?: string;
    image_ids?: string[];
    categories?: { id: string }[];
    variations?: {
      id: string;
      item_variation_data?: {
        name?: string;
        price_money?: { amount?: number; currency?: string };
      };
    }[];
  };
}

async function fetchAllCatalog(
  accessToken: string,
  baseUrl: string
): Promise<SquareCatalogObject[]> {
  const allObjects: SquareCatalogObject[] = [];
  let cursor: string | undefined;

  do {
    const url = new URL(`${baseUrl}/v2/catalog/list`);
    url.searchParams.set("types", "ITEM,CATEGORY,IMAGE");
    if (cursor) url.searchParams.set("cursor", cursor);

    const res = await fetch(url.toString(), {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Square-Version": "2024-01-18",
        "Content-Type": "application/json",
      },
    });

    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Square API error ${res.status}: ${body}`);
    }

    const data = await res.json();
    if (data.objects) allObjects.push(...data.objects);
    cursor = data.cursor;
  } while (cursor);

  return allObjects;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const accessToken = Deno.env.get("SQUARE_ACCESS_TOKEN");
    if (!accessToken) {
      return new Response(
        JSON.stringify({ error: "Square API credentials not configured" }),
        {
          status: 503,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const env = Deno.env.get("SQUARE_ENVIRONMENT") || "sandbox";
    const baseUrl =
      env === "production"
        ? "https://connect.squareup.com"
        : "https://connect.squareupsandbox.com";

    const objects = await fetchAllCatalog(accessToken, baseUrl);

    const imageMap = new Map<string, string>();
    const categoryMap = new Map<string, string>();

    for (const obj of objects) {
      if (obj.type === "IMAGE" && obj.image_data?.url) {
        imageMap.set(obj.id, obj.image_data.url);
      }
      if (obj.type === "CATEGORY" && obj.category_data?.name) {
        categoryMap.set(obj.id, obj.category_data.name);
      }
    }

    const allVariationIds: string[] = [];
    const variationIdToItemId = new Map<string, string>();

    for (const obj of objects) {
      if (obj.type === "ITEM" && !obj.is_deleted) {
        const itemData = obj.item_data;
        if (itemData?.variations) {
          for (const v of itemData.variations) {
            allVariationIds.push(v.id);
            variationIdToItemId.set(v.id, obj.id);
          }
        }
      }
    }

    let inventoryCounts = new Map<string, number>();
    if (allVariationIds.length > 0) {
      try {
        const invRes = await fetch(
          `${baseUrl}/v2/inventory/counts/batch-retrieve`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${accessToken}`,
              "Square-Version": "2024-01-18",
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              catalog_object_ids: allVariationIds,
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
        // Inventory fetch is best-effort
      }
    }

    const items = objects
      .filter((obj) => obj.type === "ITEM" && !obj.is_deleted)
      .map((obj) => {
        const data = obj.item_data!;
        const imageId = data.image_ids?.[0];
        const imageUrl = imageId ? imageMap.get(imageId) || null : null;

        const categoryNames = (data.categories || [])
          .map((c) => categoryMap.get(c.id))
          .filter((name): name is string => Boolean(name));

        const variations = (data.variations || []).map((v) => {
          const qty = inventoryCounts.get(v.id) ?? 0;
          return {
            id: v.id,
            name: v.item_variation_data?.name || "",
            price:
              (v.item_variation_data?.price_money?.amount || 0) / 100,
            inventoryQuantity: Math.floor(qty),
          };
        });

        const lowestPrice =
          variations.length > 0
            ? Math.min(...variations.map((v) => v.price))
            : 0;

        const totalInventory = variations.reduce(
          (sum, v) => sum + v.inventoryQuantity,
          0
        );

        return {
          id: obj.id,
          name: data.name || "",
          description: data.description || "",
          imageUrl,
          categories: categoryNames,
          price: lowestPrice,
          variations,
          totalInventory,
        };
      });

    const categories = Array.from(categoryMap.entries()).map(([id, name]) => ({
      id,
      name,
    }));

    return new Response(JSON.stringify({ items, categories }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return new Response(
      JSON.stringify({ error: "Failed to fetch catalog", detail: message }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
