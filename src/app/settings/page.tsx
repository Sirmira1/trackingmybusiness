import { getSettings } from "@/lib/db";
import { SettingsView } from "./settings-view";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const settings = await getSettings();

  return (
    <SettingsView
      settings={{
        ownerName: settings.ownerName,
        businessName: settings.businessName,
        email: settings.email,
        phone: settings.phone,
        website: settings.website,
        address: settings.address,
        logoUrl: settings.logoUrl ?? "",
        businessNumber: settings.businessNumber,
        currency: settings.currency,
        locale: settings.locale,
        defaultHourlyRate: settings.defaultHourlyRate,
        taxEnabled: settings.taxEnabled,
        taxName: settings.taxName,
        taxRate: settings.taxRate,
        invoicePrefix: settings.invoicePrefix,
        invoiceNextNumber: settings.invoiceNextNumber,
        invoicePadding: settings.invoicePadding,
        invoiceDueDays: settings.invoiceDueDays,
        invoiceNotes: settings.invoiceNotes,
        paymentInstructions: settings.paymentInstructions,
        quotePrefix: settings.quotePrefix,
        quoteNextNumber: settings.quoteNextNumber,
        quotePadding: settings.quotePadding,
        quoteValidDays: settings.quoteValidDays,
        quoteTerms: settings.quoteTerms,
        defaultProjectStatus: settings.defaultProjectStatus,
        defaultTaskStatus: settings.defaultTaskStatus,
      }}
    />
  );
}
