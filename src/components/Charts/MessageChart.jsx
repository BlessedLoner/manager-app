// src/components/Charts/MessageChart.jsx
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { format, parseISO, isValid } from "date-fns";
import { EmptyState } from "../ui";

// Brand series colours (the Dashboard legend uses the same values)
const SERIES = [
  { key: "sent", name: "Sent Messages", color: "#8b4b6b" },
  { key: "responses", name: "Responses", color: "#d4a574" },
  { key: "reported", name: "Reported", color: "#dc2626" },
];

const formatDay = (value, pattern) => {
  const date = parseISO(String(value));
  return isValid(date) ? format(date, pattern) : value;
};

// Custom tooltip
const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="rounded-xl border border-plum-100 bg-white/95 p-3 shadow-pop backdrop-blur">
        <p className="mb-2 text-xs font-semibold text-gray-900">
          {formatDay(label, "EEE, MMM d yyyy")}
        </p>
        {payload.map((entry, index) => (
          <div key={index} className="flex items-center gap-2 text-xs">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: entry.color }}
            />
            <span className="text-gray-500">{entry.name}</span>
            <span className="ml-auto pl-4 font-semibold text-gray-900 tabular-nums">
              {Number(entry.value).toLocaleString()}
            </span>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

export default function MessageChart({
  labels,
  sentData,
  responseData,
  reportedData,
}) {
  const chartData = labels.map((label, index) => ({
    date: label,
    sent: sentData[index] || 0,
    responses: responseData[index] || 0,
    reported: reportedData[index] || 0,
  }));

  if (!chartData.length) {
    return (
      <div className="flex h-80 items-center justify-center">
        <EmptyState
          icon="activity"
          title="No data for this period"
          description="Try a longer date range or another country."
        />
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={340}>
      <AreaChart
        data={chartData}
        margin={{ top: 10, right: 12, left: -8, bottom: 0 }}
      >
        <defs>
          {SERIES.map((s) => (
            <linearGradient
              key={s.key}
              id={`fill-${s.key}`}
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              <stop offset="0%" stopColor={s.color} stopOpacity={0.28} />
              <stop offset="100%" stopColor={s.color} stopOpacity={0} />
            </linearGradient>
          ))}
        </defs>
        <CartesianGrid
          strokeDasharray="3 3"
          stroke="#f1e4ea"
          vertical={false}
        />
        <XAxis
          dataKey="date"
          tickFormatter={(v) => formatDay(v, "MMM d")}
          tick={{ fontSize: 11, fill: "#8a7a82" }}
          tickLine={false}
          axisLine={{ stroke: "#ead0dc" }}
          minTickGap={16}
        />
        <YAxis
          tick={{ fontSize: 11, fill: "#8a7a82" }}
          tickLine={false}
          axisLine={false}
          allowDecimals={false}
          width={48}
        />
        <Tooltip
          content={<CustomTooltip />}
          cursor={{ stroke: "#d6a9bd", strokeDasharray: "4 4" }}
        />
        {SERIES.map((s) => (
          <Area
            key={s.key}
            type="monotone"
            dataKey={s.key}
            name={s.name}
            stroke={s.color}
            strokeWidth={2.25}
            fill={`url(#fill-${s.key})`}
            dot={false}
            activeDot={{ r: 5, strokeWidth: 2, stroke: "#fff" }}
          />
        ))}
      </AreaChart>
    </ResponsiveContainer>
  );
}
