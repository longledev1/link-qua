import { getStore } from "@netlify/blobs";

const CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function generateOrderCode() {
  let code = "LQ";
  for (let i = 0; i < 6; i++) {
    code += CHARS[Math.floor(Math.random() * CHARS.length)];
  }
  return code;
}

export default async (req) => {
  if (req.method !== "POST") {
    return Response.json({ error: "Method not allowed" }, { status: 405 });
  }

  try {
    const body = await req.json();
    const allowedThemes = ["newyear2027", "love", "birthday", "christmas", "tet2027", "thankyou"];
    const theme = allowedThemes.includes(body.theme) ? body.theme : "newyear2027";
    const allowedStyles = ["classic", "luxury", "cute", "neon"];
    const style = allowedStyles.includes(body.style) ? body.style : "classic";
    const plan = body.plan === "memory" ? "memory" : "basic";

    const isSafeDataImg = (val, maxLen) =>
      typeof val === "string" &&
      val.length <= maxLen &&
      /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(val);

    const rawBg = String(body.bg || "").trim();
    let bg = "";
    if (rawBg === "none" || /^assets\/[a-z0-9\-]+\.jpg$/i.test(rawBg)) {
      bg = rawBg;
    } else if (plan === "memory" && isSafeDataImg(rawBg, 450000)) {
      bg = rawBg;
    }
    const music = ["wewish", "jingle", "romantic", "birthday", "none"].includes(body.music)
      ? body.music
      : "wewish";
    const to = String(body.to || "").trim().slice(0, 60);
    const from = String(body.from || "").trim().slice(0, 60);
    const title = String(body.title || "").trim().slice(0, 100);
    const date = String(body.date || "").trim().slice(0, 30);
    const message = String(body.message || "").trim().slice(0, 1500);
    const rawEmail = String(body.email || "").trim().slice(0, 120);
    const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail) ? rawEmail : "";
    const siteOrigin = new URL(req.url).origin;

    if (!to || !from || !message) {
      return Response.json(
        { error: "Vui lòng nhập đầy đủ tên người nhận, người gửi và lời chúc." },
        { status: 400 }
      );
    }

    const rawPhotos = plan === "memory" && Array.isArray(body.photos) ? body.photos : [];
    const photos = rawPhotos
      .filter((p) => {
        if (!p || typeof p.url !== "string") return false;
        const u = p.url.trim();
        return /^https?:\/\//i.test(u) || isSafeDataImg(u, 320000);
      })
      .slice(0, 4)
      .map((p) => ({
        url: p.url.trim(),
        caption: String(p.caption || "").trim().slice(0, 80),
      }));

    // Pricing: 39,000 VND basic, 59,000 VND memory pack
    const priceBasic = Number(Netlify.env.get("PRICE_BASIC") || 39000);
    const pricePro = Number(Netlify.env.get("PRICE_PRO") || 59000);
    const amount = plan === "memory" || photos.length > 0 ? pricePro : priceBasic;

    const bankAcc = Netlify.env.get("BANK_ACCOUNT") || "";
    const bankName = Netlify.env.get("BANK_NAME") || "MB";
    const bankOwner = Netlify.env.get("BANK_OWNER") || "";

    if (!bankAcc) {
      return Response.json(
        { error: "Shop chưa cấu hình tài khoản ngân hàng (BANK_ACCOUNT) trên Netlify." },
        { status: 500 }
      );
    }

    const orderCode = generateOrderCode();
    const store = getStore("orders");

    await store.setJSON(orderCode, {
      orderCode,
      status: "pending",
      amount,
      email,
      siteOrigin,
      createdAt: new Date().toISOString(),
      paidAt: null,
      cardData: {
        theme,
        style,
        bg,
        music,
        to,
        from,
        title,
        date,
        message,
        photos,
      },
    });

    const qrUrl = `https://qr.sepay.vn/img?acc=${encodeURIComponent(
      bankAcc
    )}&bank=${encodeURIComponent(bankName)}&amount=${amount}&des=${encodeURIComponent(
      orderCode
    )}`;

    return Response.json({
      orderCode,
      amount,
      bankAcc,
      bankName,
      bankOwner,
      qrUrl,
    });
  } catch (err) {
    return Response.json(
      { error: "Không thể tạo đơn hàng. Vui lòng thử lại." },
      { status: 500 }
    );
  }
};

export const config = {
  path: "/api/create-order",
};
