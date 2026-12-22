import { getStore } from "@netlify/blobs";

export default async (req) => {
  const url = new URL(req.url);
  const code = (url.searchParams.get("code") || "").trim().toUpperCase();

  if (!/^LQ[A-Z0-9]{6}$/.test(code)) {
    return Response.json({ error: "Mã đơn không hợp lệ." }, { status: 400 });
  }

  const store = getStore("orders");
  const order = await store.get(code, { type: "json" });

  if (!order) {
    return Response.json({ error: "Không tìm thấy đơn hàng." }, { status: 404 });
  }

  return Response.json({
    orderCode: order.orderCode,
    status: order.status,
    amount: order.amount,
    paidAt: order.paidAt,
  });
};

export const config = {
  path: "/api/order-status",
};
