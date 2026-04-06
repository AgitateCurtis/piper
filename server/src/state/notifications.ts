import type { NotificationItem } from "../types.js";

export const mockNotifications: NotificationItem[] = [
  {
    id: "1",
    priority: "decision",
    title: "Client X invoice approval",
    detail: "£2,400 — matches quote. Send?",
    actions: ["Approve", "Reject"],
    timestamp: Date.now(),
  },
  {
    id: "2",
    priority: "review",
    title: "PR #142 — Contact form",
    detail: "Client Y WordPress site. Tests passing.",
    actions: ["View", "Approve"],
    timestamp: Date.now(),
  },
  {
    id: "3",
    priority: "fyi",
    title: "Email triage complete",
    detail: "14 processed, 3 Monday items created",
    actions: [],
    timestamp: Date.now(),
  },
];

export function getNotifications(): NotificationItem[] {
  return [...mockNotifications];
}
