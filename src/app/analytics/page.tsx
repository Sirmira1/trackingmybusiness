import { getAnalytics, type RangeKey } from "@/lib/queries";
import { AnalyticsView } from "./analytics-view";

export const dynamic = "force-dynamic";

const RANGES: RangeKey[] = ["30d", "90d", "ytd", "12m", "all"];

export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>;
}) {
  const { range } = await searchParams;
  const selected = (RANGES.includes(range as RangeKey) ? range : "12m") as RangeKey;
  const data = await getAnalytics(selected);

  return <AnalyticsView data={data} />;
}
