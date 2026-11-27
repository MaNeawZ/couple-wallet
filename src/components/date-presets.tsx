"use client";
import { bangkokDate } from "@/lib/domain";
export function DatePresets({
  data,
  onChange,
}: {
  data: any;
  onChange: (range: { from: string; to: string }) => void;
}) {
  function choose(key: string) {
    const today = bangkokDate(),
      d = new Date(today + "T00:00:00Z"),
      year = d.getUTCFullYear(),
      month = d.getUTCMonth();
    const day = (date: Date) => date.toISOString().slice(0, 10);
    if (key === "today") onChange({ from: today, to: today });
    if (key === "week") {
      const start = new Date(+d - ((d.getUTCDay() + 6) % 7) * 86400000);
      onChange({ from: day(start), to: day(new Date(+start + 6 * 86400000)) });
    }
    if (key === "month")
      onChange({
        from: day(new Date(Date.UTC(year, month, 1))),
        to: day(new Date(Date.UTC(year, month + 1, 0))),
      });
    if (key === "year")
      onChange({ from: `${year}-01-01`, to: `${year}-12-31` });
    if (key === "cycle" && data)
      onChange({ from: data.period.start, to: data.period.end });
    if (key === "previous" && data)
      onChange({
        from: data.previousPeriod.start,
        to: data.previousPeriod.end,
      });
  }
  return (
    <select
      className="preset-select"
      aria-label="เลือกช่วงเวลา"
      defaultValue="cycle"
      onChange={(e) => choose(e.target.value)}
    >
      <option value="cycle">รอบการเงินปัจจุบัน</option>
      <option value="previous">รอบการเงินก่อนหน้า</option>
      <option value="today">วันนี้</option>
      <option value="week">สัปดาห์นี้</option>
      <option value="month">เดือนนี้</option>
      <option value="year">ปีนี้</option>
      <option value="custom">กำหนดวันที่เอง</option>
    </select>
  );
}
