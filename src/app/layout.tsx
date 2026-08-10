import type { Metadata, Viewport } from "next";
import "./globals.css";
import { prisma, getSettings } from "@/lib/db";
import { getAlerts, getPickerOptions } from "@/lib/queries";
import { configureFormatting } from "@/lib/format";
import { timerSeconds } from "@/lib/calc";
import { Providers } from "@/components/providers";
import { AppShell } from "@/components/app-shell";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "DevBiz — Freelance Business OS",
  description:
    "Clients, projects, time, quotes, invoices and profitability for independent software developers.",
};

export const viewport: Viewport = {
  themeColor: "#08090d",
  width: "device-width",
  initialScale: 1,
};

/** Applies the saved theme before first paint so there is no flash. */
const themeScript = `
(function () {
  try {
    var stored = localStorage.getItem('devbiz-theme');
    document.documentElement.dataset.theme = stored === 'light' ? 'light' : 'dark';
  } catch (e) {
    document.documentElement.dataset.theme = 'dark';
  }
})();
`;

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const settings = await getSettings();
  configureFormatting(settings.currency, settings.locale);

  const [options, alerts, running] = await Promise.all([
    getPickerOptions(),
    getAlerts(),
    prisma.timeEntry.findFirst({
      where: { running: true },
      include: { project: { select: { name: true } } },
    }),
  ]);

  return (
    // The inline script rewrites data-theme before hydration, so React must be
    // told not to complain about the attribute it finds.
    <html
      lang="en"
      data-theme={settings.theme === "light" ? "light" : "dark"}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <Providers
          options={options}
          settings={{
            currency: settings.currency,
            locale: settings.locale,
            defaultHourlyRate: settings.defaultHourlyRate,
            taxRate: settings.taxRate,
            taxEnabled: settings.taxEnabled,
            taxName: settings.taxName,
            theme: settings.theme,
            businessName: settings.businessName,
          }}
        >
          <AppShell
            alerts={alerts}
            businessName={settings.businessName}
            timer={
              running
                ? {
                    id: running.id,
                    seconds: timerSeconds(running),
                    description: running.description,
                    projectName: running.project?.name ?? null,
                  }
                : null
            }
          >
            {children}
          </AppShell>
        </Providers>
      </body>
    </html>
  );
}
