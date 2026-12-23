import { request } from "./engine";

/** Asks the phone for permission and tells the gateway where to ring. */
export async function turnOnNotifications() {
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) throw new Error("This browser cannot show notifications. On iPhone, first add 0.5 to the home screen.");
  if (await Notification.requestPermission() !== "granted") throw new Error("Notifications are blocked. Allow them for this site in the browser settings.");
  await navigator.serviceWorker.register("/sw.js");
  const worker = await navigator.serviceWorker.ready;
  const { key } = await request<{ key: string }>("GET", "/push/key");
  const bytes = Uint8Array.from(atob(key.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
  const phone = await worker.pushManager.getSubscription() ?? await worker.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes });
  await request("POST", "/push/subscribe", { endpoint: phone.endpoint });
}
