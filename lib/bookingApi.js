// Browser se hamare apne /api/bookings ko call karna.
// Error ka message hamesha ek code hota hai (SLOT_FULL, NETWORK_OFFLINE...), jise bookingErrorMessage() samajhta hai.
export async function bookingApi(path, { method = "GET", body } = {}) {
  let res;
  try {
    res = await fetch(path, {
      method,
      cache: "no-store",
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    // Customer ka internet band / site tak request nahi pahunchi
    throw Object.assign(new Error("NETWORK_OFFLINE"), { code: "NETWORK_OFFLINE" });
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const code = data?.error?.code || (res.status >= 500 ? "SERVER_UNAVAILABLE" : "SERVER_ERROR");
    // Extra fields (retryAfter, attemptsLeft) bhi error ke saath
    throw Object.assign(new Error(data?.error?.message || code), { ...data?.error, code, status: res.status });
  }
  return data;
}
