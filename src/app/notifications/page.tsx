import { getAlerts } from "@/lib/queries";
import { getSettings } from "@/lib/db";
import { NotificationsView } from "./notifications-view";

export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  const [alerts, settings] = await Promise.all([getAlerts(), getSettings()]);

  let prefs: Record<string, boolean> = {};
  try {
    prefs = JSON.parse(settings.notificationPrefs || "{}");
  } catch {
    prefs = {};
  }

  return <NotificationsView alerts={alerts} prefs={prefs} />;
}
