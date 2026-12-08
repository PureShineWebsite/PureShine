"use client";

import { useEffect, useSyncExternalStore } from "react";
import { bookingApi } from "@/lib/bookingApi";

// Signed-in customer ki jaankari poori site mein ek hi jagah (header, booking form, account).
// JWT httpOnly cookie mein hai (JavaScript use padh nahi sakti), isliye /api/auth/me se poochte hain.
// status: "loading" | "guest" | "customer"

let state = { status: "loading", customer: null };
let request = null;
const listeners = new Set();

function emit(next) {
  state = next;
  listeners.forEach((listener) => listener());
}

export function setCustomer(customer) {
  request = null;
  emit(customer ? { status: "customer", customer } : { status: "guest", customer: null });
}

export function loadCustomer({ force = false } = {}) {
  if (request && !force) return request;
  request = bookingApi("/api/auth/me")
    .then((data) => emit({ status: "customer", customer: data.customer }))
    .catch((error) => {
      // Server tak na pahunche to "guest" nahi maante (warna login wala bhi bahar dikhega)
      if (error?.status === 401) emit({ status: "guest", customer: null });
      else {
        console.warn("Could not load account:", error?.code ?? error?.message);
        emit({ status: state.customer ? "customer" : "guest", customer: state.customer });
        request = null;
      }
    });
  return request;
}

export async function signOut() {
  try {
    await bookingApi("/api/auth/logout", { method: "POST" });
  } finally {
    setCustomer(null);
  }
}

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const serverState = { status: "loading", customer: null };

export default function useCustomer() {
  const snapshot = useSyncExternalStore(subscribe, () => state, () => serverState);
  useEffect(() => {
    void loadCustomer();
  }, []);
  return snapshot;
}
