import { getStore } from "@netlify/blobs";

export default async (req) => {
  const url = new URL(req.url);
  const id = (url.searchParams.get("id") || "").trim().toUpperCase();

  if (!/^LQ[A-Z0-9]{6}$/.test(id)) {
    return Response.json({ error: "Mã thiệp không hợp lệ." }, { status: 400 });
  }

  const store = getStore("orders");
  const order = await store.get(id, { type: "json" });

  if (!order) {
    return Response.json({ error: "Không tìm thấy thiệp này." }, { status: 404 });
  }

  if (order.status !== "paid") {
    return Response.json(
      { error: "Thiệp này chưa được kích hoạt thanh toán." },
      { status: 402 }
    );
  }

  return Response.json(order.cardData, {
    headers: {
      "Cache-Control": "public, max-age=300",
    },
  });
};

export const config = {
  path: "/api/get-card",
};
