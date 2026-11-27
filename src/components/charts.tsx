"use client";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { baht } from "@/lib/client";
export default function CashflowChart({ daily }: { daily: any[] }) {
  return (
    <div className="chart">
      <ResponsiveContainer width="100%" height={220}>
        <BarChart
          data={daily.map((d) => ({
            ...d,
            expense: Number(d.expense),
            income: Number(d.income),
            label: d.day.slice(5),
          }))}
        >
          <CartesianGrid vertical={false} stroke="var(--line)" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            fontSize={12}
          />
          <YAxis tickLine={false} axisLine={false} width={50} fontSize={12} />
          <Tooltip
            formatter={(v) => baht(Number(v))}
            contentStyle={{
              background: "var(--card)",
              border: "1px solid var(--line)",
              borderRadius: 12,
            }}
          />
          <Bar
            dataKey="income"
            name="รายรับ"
            fill="#267b67"
            radius={[5, 5, 0, 0]}
          />
          <Bar
            dataKey="expense"
            name="รายจ่าย"
            fill="#e1a392"
            radius={[5, 5, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
