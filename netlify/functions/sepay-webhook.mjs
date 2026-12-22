import { getStore } from "@netlify/blobs";
import nodemailer from "nodemailer";

export default async (req) => {
  if (req.method !== "POST") {
    return Response.json({ error: "Method not allowed" }, { status: 405 });
  }

  // Verify SePay webhook API key if configured
  const expectedKey = Netlify.env.get("SEPAY_WEBHOOK_KEY") || "";
  if (expectedKey) {
    const authHeader = req.headers.get("authorization") || "";
    const normalized = authHeader.replace(/^Apikey\s+/i, "").trim();
    if (normalized !== expectedKey) {
      return Response.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
  }

  try {
    const payload = await req.json();

    // Only process incoming money transfers
    if (payload.transferType && payload.transferType !== "in") {
      return Response.json({ success: true, ignored: "outgoing" });
    }

    const content = String(payload.content || payload.description || "").toUpperCase();
    const transferAmount = Number(payload.transferAmount || 0);

    // Extract order code formatted as LQ + 6 alphanumeric characters
    const match = content.match(/LQ[A-Z0-9]{6}/);
    if (!match) {
      return Response.json({ success: true, ignored: "no_order_code" });
    }

    const orderCode = match[0];
    const store = getStore("orders");
    const order = await store.get(orderCode, { type: "json" });

    if (!order) {
      return Response.json({ success: true, ignored: "order_not_found" });
    }

    if (order.status === "paid") {
      return Response.json({ success: true, alreadyPaid: true });
    }

    if (transferAmount < order.amount) {
      return Response.json({
        success: true,
        ignored: "insufficient_amount",
        expected: order.amount,
        received: transferAmount,
      });
    }

    await store.setJSON(orderCode, {
      ...order,
      status: "paid",
      paidAt: new Date().toISOString(),
      sepayId: payload.id || null,
      receivedAmount: transferAmount,
    });

    // Send backup email with permanent link & QR via Gmail App Password (0đ, sends to any customer)
    const gmailUser = Netlify.env.get("GMAIL_USER") || "";
    const gmailPass = Netlify.env.get("GMAIL_APP_PASSWORD") || "";
    if (gmailUser && gmailPass && order.email) {
      const baseOrigin = order.siteOrigin || new URL(req.url).origin;
      const cardUrl = `${baseOrigin}/card.html?id=${orderCode}`;
      const qrImg = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(cardUrl)}`;
      const toName = order.cardData?.to || "người thương";

      try {
        const transporter = nodemailer.createTransport({
          service: "gmail",
          auth: {
            user: gmailUser,
            pass: gmailPass.replace(/\s+/g, ""),
          },
        });

        await transporter.sendMail({
          from: `"LinkQuà" <${gmailUser}>`,
          to: order.email,
          subject: `Link thiệp quà tặng gửi ${toName} (Mã đơn ${orderCode})`,
          html: `
            <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#0f172a;">
              <h2 style="color:#e11d48;margin-bottom:8px;">Thanh toán thành công!</h2>
              <p>Cảm ơn bạn đã tạo thiệp trên <strong>LinkQuà</strong>. Dưới đây là đường link vĩnh viễn và mã QR để bạn gửi cho <strong>${toName}</strong>:</p>
              <p style="background:#f8fafc;border:1px solid #e2e8f0;padding:12px;border-radius:8px;word-break:break-all;">
                <a href="${cardUrl}" style="color:#e11d48;font-weight:bold;">${cardUrl}</a>
              </p>
              <div style="text-align:center;margin:20px 0;">
                <img src="${qrImg}" alt="QR Code" width="180" height="180" style="border:1px solid #e2e8f0;border-radius:10px;padding:6px;" />
              </div>
              <p style="font-size:12px;color:#64748b;">Mã đơn hàng: <strong>${orderCode}</strong>. Hãy lưu lại email này để mở lại link bất cứ lúc nào.</p>
            </div>
          `,
        });
      } catch (mailErr) {
        console.warn("Failed to send Gmail backup email:", mailErr);
      }
    }

    return Response.json({ success: true, orderCode, status: "paid" });
  } catch (err) {
    return Response.json({ success: false, error: "Invalid payload" }, { status: 400 });
  }
};

export const config = {
  path: "/api/sepay-webhook",
};
