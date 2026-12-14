import type { NotificationOutput } from "@hr/api/merchant";

export function notification(over: Partial<NotificationOutput> = {}): NotificationOutput {
  return {
    id: "n1",
    type: "leave.submitted",
    title: "New leave request",
    body: "Ani asked for 2 days",
    data: { id: "l1" },
    readAt: null,
    createdAt: new Date().toISOString(),
    ...over,
  };
}

export function envelope(data: unknown, status = 200) {
  return new Response(
    JSON.stringify({
      code: status === 200 ? "SUCCESS" : "INTERNAL_ERROR",
      message: "x",
      errors: [],
      data,
      timestamp: "",
    }),
    { status, headers: { "Content-Type": "application/json" } },
  );
}

export function page(items: NotificationOutput[], totalPages = 1) {
  return { items, pagination: { page: 1, pageSize: 20, totalItems: items.length, totalPages } };
}
