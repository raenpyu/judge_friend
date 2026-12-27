// 그로블이 "결제됐어요"라고 알려주는 주소
import { createHmac, timingSafeEqual } from "node:crypto";
import { getStore } from "@netlify/blobs";

const same = (a, b) => a && a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

export default async (request) => {
  const secret = process.env.GROBLE_WEBHOOK_SECRET;
  if (request.method !== "POST" || !secret) return new Response("no", { status: 405 });
  const raw = await request.text();
  const ts = request.headers.get("x-groble-timestamp");
  const sign = createHmac("sha256", secret).update(`${ts}.${raw}`).digest("hex");
  const ok = same(request.headers.get("x-groble-signature"), sign) || same(request.headers.get("x-groble-signature-previous"), sign);
  if (!ok || !(Math.abs(Date.now() / 1000 - Number(ts)) <= 300)) return new Response("bad signature", { status: 401 });

  const event = JSON.parse(raw);
  const ref = event.data?.object?.sellerReference;
  if (event.type === "payment.completed" && ref) await getStore("pay").set(`paid/${ref}`, "1");
  return new Response("ok");
};

export const config = { path: "/api/webhook" };
