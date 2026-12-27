// 결제 확인(GET)과 1회 사용 처리(POST)
import { getStore } from "@netlify/blobs";

export default async (request) => {
  const ref = new URL(request.url).searchParams.get("ref") || "";
  if (!/^[A-Za-z0-9-]{20,64}$/.test(ref)) return Response.json({ paid: false }, { status: 400 });
  const store = getStore({ name: "pay", consistency: "strong" });
  const paid = (await store.get(`paid/${ref}`)) !== null && (await store.get(`used/${ref}`)) === null;
  if (request.method !== "POST") return Response.json({ paid });
  if (!paid) return Response.json({ ok: false });
  const r = await store.set(`used/${ref}`, "1", { onlyIfNew: true });
  return Response.json({ ok: r.modified });
};

export const config = { path: "/api/pay" };
