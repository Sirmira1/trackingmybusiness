"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CHART_COLORS } from "@/lib/constants";
import { money, moneyShort } from "@/lib/format";

const axisStyle = { fontSize: 11, fill: "var(--text-faint)" };
/** `width` here is the text box recharts wraps within — keep labels on one line. */
const categoryTick = { ...axisStyle, width: 400 };

/** Long project and client names get one line, not three. */
const truncate = (value: string) =>
  value.length > 20 ? `${value.slice(0, 19)}…` : value;
const gridStroke = "var(--border)";

function ChartTooltip({
  active,
  payload,
  label,
  formatter,
}: {
  active?: boolean;
  payload?: { name: string; value: number; color: string; dataKey: string }[];
  label?: string;
  formatter?: (value: number, key: string) => string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-2 shadow-[var(--shadow)]">
      {label && (
        <div className="mb-1 text-[0.7rem] font-semibold text-[var(--text)]">{label}</div>
      )}
      {payload.map((entry) => (
        <div
          key={entry.dataKey ?? entry.name}
          className="flex items-center gap-2 text-[0.72rem]"
        >
          <span
            className="h-2 w-2 rounded-sm"
            style={{ background: entry.color }}
          />
          <span className="text-[var(--text-muted)]">{entry.name}</span>
          <span className="tnum ml-auto font-medium text-[var(--text)]">
            {formatter
              ? formatter(entry.value, entry.dataKey ?? entry.name)
              : entry.value}
          </span>
        </div>
      ))}
    </div>
  );
}

export function RevenueTrend({
  data,
  height = 220,
}: {
  data: { month: string; revenue: number; expenses: number; profit: number }[];
  height?: number;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 5, right: 8, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="gRevenue" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.35} />
            <stop offset="100%" stopColor="var(--accent)" stopOpacity={0.02} />
          </linearGradient>
          <linearGradient id="gProfit" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--green)" stopOpacity={0.25} />
            <stop offset="100%" stopColor="var(--green)" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke={gridStroke} strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="month" tick={axisStyle} tickLine={false} axisLine={false} />
        <YAxis
          tick={axisStyle}
          tickLine={false}
          axisLine={false}
          tickFormatter={moneyShort}
          width={56}
        />
        <Tooltip
          content={<ChartTooltip formatter={(v) => money(v)} />}
          cursor={{ stroke: "var(--border-strong)" }}
        />
        <Area isAnimationActive={false}
          type="monotone"
          dataKey="revenue"
          name="Revenue"
          stroke="var(--accent)"
          strokeWidth={2}
          fill="url(#gRevenue)"
        />
        <Area isAnimationActive={false}
          type="monotone"
          dataKey="profit"
          name="Profit"
          stroke="var(--green)"
          strokeWidth={2}
          fill="url(#gProfit)"
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function ExpenseBars({
  data,
  height = 200,
}: {
  data: { month: string; expenses: number }[];
  height?: number;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 5, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid stroke={gridStroke} strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="month" tick={axisStyle} tickLine={false} axisLine={false} />
        <YAxis
          tick={axisStyle}
          tickLine={false}
          axisLine={false}
          tickFormatter={moneyShort}
          width={56}
        />
        <Tooltip
          content={<ChartTooltip formatter={(v) => money(v)} />}
          cursor={{ fill: "var(--surface-2)" }}
        />
        <Bar isAnimationActive={false} dataKey="expenses" name="Expenses" fill="var(--amber)" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function HoursTrend({
  data,
  height = 200,
  showBillable = false,
}: {
  data: { month: string; hours: number; billable?: number }[];
  height?: number;
  showBillable?: boolean;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 5, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid stroke={gridStroke} strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="month" tick={axisStyle} tickLine={false} axisLine={false} />
        <YAxis
          tick={axisStyle}
          tickLine={false}
          axisLine={false}
          width={44}
          tickFormatter={(v) => `${v}h`}
        />
        <Tooltip
          content={<ChartTooltip formatter={(v) => `${v}h`} />}
          cursor={{ stroke: "var(--border-strong)" }}
        />
        <Line isAnimationActive={false}
          type="monotone"
          dataKey="hours"
          name="Hours"
          stroke="var(--cyan)"
          strokeWidth={2}
          dot={false}
        />
        {showBillable && (
          <Line isAnimationActive={false}
            type="monotone"
            dataKey="billable"
            name="Billable"
            stroke="var(--green)"
            strokeWidth={2}
            strokeDasharray="4 3"
            dot={false}
          />
        )}
      </LineChart>
    </ResponsiveContainer>
  );
}

export function CategoryDonut({
  data,
  height = 250,
  asMoney = true,
}: {
  data: { name: string; value: number }[];
  height?: number;
  asMoney?: boolean;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <PieChart>
        <Pie isAnimationActive={false}
          data={data}
          dataKey="value"
          nameKey="name"
          innerRadius="46%"
          outerRadius="70%"
          paddingAngle={2}
          stroke="var(--surface)"
          strokeWidth={2}
        >
          {data.map((entry, index) => (
            <Cell key={entry.name} fill={CHART_COLORS[index % CHART_COLORS.length]} />
          ))}
        </Pie>
        <Tooltip
          content={
            <ChartTooltip formatter={(v) => (asMoney ? money(v) : String(v))} />
          }
        />
        <Legend
          verticalAlign="bottom"
          height={54}
          iconType="circle"
          iconSize={7}
          formatter={(value) => (
            <span style={{ color: "var(--text-muted)", fontSize: 11 }}>
              {truncate(String(value))}
            </span>
          )}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function HorizontalBars({
  data,
  height = 220,
  color = "var(--accent)",
  asMoney = true,
}: {
  data: { name: string; value: number }[];
  height?: number;
  color?: string;
  asMoney?: boolean;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart
        data={data}
        layout="vertical"
        margin={{ top: 4, right: 12, left: 4, bottom: 0 }}
      >
        <CartesianGrid stroke={gridStroke} strokeDasharray="3 3" horizontal={false} />
        <XAxis
          type="number"
          tick={axisStyle}
          tickLine={false}
          axisLine={false}
          tickFormatter={asMoney ? moneyShort : undefined}
        />
        <YAxis
          type="category"
          dataKey="name"
          tick={categoryTick}
          tickLine={false}
          axisLine={false}
          width={136}
          interval={0}
          tickFormatter={truncate}
        />
        <Tooltip
          content={
            <ChartTooltip formatter={(v) => (asMoney ? money(v) : String(v))} />
          }
          cursor={{ fill: "var(--surface-2)" }}
        />
        <Bar isAnimationActive={false} dataKey="value" name="Total" fill={color} radius={[0, 4, 4, 0]} barSize={14} />
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Estimated vs actual hours — the "did I underestimate?" chart. */
export function EstimateVsActual({
  data,
  height = 240,
}: {
  data: { name: string; estimated: number; actual: number }[];
  height?: number;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart
        data={data}
        layout="vertical"
        margin={{ top: 4, right: 12, left: 4, bottom: 0 }}
      >
        <CartesianGrid stroke={gridStroke} strokeDasharray="3 3" horizontal={false} />
        <XAxis
          type="number"
          tick={axisStyle}
          tickLine={false}
          axisLine={false}
          tickFormatter={(v) => `${v}h`}
        />
        <YAxis
          type="category"
          dataKey="name"
          tick={categoryTick}
          tickLine={false}
          axisLine={false}
          width={136}
          interval={0}
          tickFormatter={truncate}
        />
        <Tooltip
          content={<ChartTooltip formatter={(v) => `${v}h`} />}
          cursor={{ fill: "var(--surface-2)" }}
        />
        <Legend
          iconType="circle"
          iconSize={7}
          formatter={(value) => (
            <span style={{ color: "var(--text-muted)", fontSize: 11 }}>{value}</span>
          )}
        />
        <Bar isAnimationActive={false} dataKey="estimated" name="Estimated" fill="var(--blue)" radius={[0, 3, 3, 0]} barSize={9} />
        <Bar isAnimationActive={false} dataKey="actual" name="Actual" fill="var(--violet)" radius={[0, 3, 3, 0]} barSize={9} />
      </BarChart>
    </ResponsiveContainer>
  );
}
