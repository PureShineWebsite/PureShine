import { inquiryTopics } from "@/lib/site";
import { apiError, createSupabasePublicClient } from "@/lib/supabase/public-server";

export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "no-store" };
const text = (value, max) => (typeof value === "string" ? value.trim().slice(0, max) : "");

// POST /api/inquiries  ->  { ok: true }   (contact page ka sawal; rules database ka create_inquiry() check karta hai)
export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: { code: "BAD_REQUEST", message: "BAD_REQUEST" } }, { status: 400, headers: noStore });
  }

  // Honeypot: ye field insaan ko dikhta nahi, bot bhar deta hai. Bot ko "ho gaya" bolkar chupchap chhod dete hain.
  if (text(body?.website, 200)) return Response.json({ ok: true }, { status: 201, headers: noStore });

  try {
    const { error } = await createSupabasePublicClient().rpc("create_inquiry", {
      p_full_name: text(body?.name, 80),
      p_phone_number: text(body?.phone, 20),
      p_email: text(body?.email, 120),
      // List ke bahar ka topic -> default ("General question")
      p_topic: inquiryTopics.includes(body?.topic) ? body.topic : "",
      p_message: text(body?.message, 1000),
    });
    if (error) return apiError(error, "Could not save inquiry");
    return Response.json({ ok: true }, { status: 201, headers: noStore });
  } catch (error) {
    return apiError(error, "Could not save inquiry");
  }
}
