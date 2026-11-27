"use client";
import { baht, dateLabel } from "@/lib/client";
export function ReportInsights({ report }: { report: any }) {
  const days = Math.max(
    1,
    Math.round((+new Date(report.to) - +new Date(report.from)) / 86400000) + 1,
  );
  return (
    <>
      <div className="dashboard-grid">
        <section className="panel">
          <h2>เทียบกับช่วงก่อนหน้า</h2>
          <p className="muted">
            {dateLabel(report.previousFrom)} ถึง {dateLabel(report.previousTo)}
          </p>
          <div className="report-row">
            <span>รายจ่ายช่วงก่อน</span>
            <strong>{baht(report.previous?.totals.expense || 0)}</strong>
          </div>
          <div className="report-row">
            <span>รายจ่ายเปลี่ยนแปลง</span>
            <strong>
              {baht(
                Number(report.totals.expense) -
                  Number(report.previous?.totals.expense || 0),
              )}
            </strong>
          </div>
          <div className="report-row">
            <span>เฉลี่ยต่อวัน</span>
            <strong>{baht(Number(report.totals.expense) / days)}</strong>
          </div>
          {report.categories
            .filter((c: any) => {
              const prior = report.previous?.categories.find(
                (p: any) => p.category_id === c.category_id,
              );
              return (
                prior &&
                Number(prior.amount) > 0 &&
                Number(c.amount) > Number(prior.amount) * 1.5
              );
            })
            .map((c: any) => (
              <p className="notice" key={c.category_id}>
                {c.name} เพิ่มขึ้นมากกว่า 50% จากช่วงก่อนหน้า ลองทบทวนรายการในหมวดนี้
              </p>
            ))}
        </section>
        <section className="panel">
          <h2>รายจ่ายแยกตามกระเป๋า</h2>
          {report.byWallet.map((w: any) => (
            <div className="report-row" key={w.name}>
              <span>{w.name}</span>
              <strong>{baht(w.amount)}</strong>
            </div>
          ))}
        </section>
      </div>
      <div className="dashboard-grid">
        <section className="panel">
          <h2>รายจ่ายสูงสุด 10 รายการ</h2>
          {report.top.map((t: any) => (
            <div className="report-row" key={t.id}>
              <span>
                {t.merchant || t.description || "รายจ่าย"}
                <small className="muted">
                  {" "}
                  · {dateLabel(t.transaction_date)}
                </small>
              </span>
              <strong>{baht(t.amount)}</strong>
            </div>
          ))}
        </section>
        <section className="panel">
          <h2>ร้านค้าที่ใช้จ่าย</h2>
          {report.merchants.map((m: any) => (
            <div className="report-row" key={m.merchant}>
              <span>
                {m.merchant}
                <small className="muted"> · {m.count} ครั้ง</small>
              </span>
              <strong>{baht(m.amount)}</strong>
            </div>
          ))}
        </section>
      </div>
      <section className="panel">
        <h2>แนวโน้มสินทรัพย์สุทธิสิ้นเดือน</h2>
        <p className="muted">
          ยอดตามรายการที่มีผลปัจจุบัน รวมกระเป๋าที่เก็บเข้าคลัง ไม่รวมเงินออมจัดสรรซ้ำ
        </p>
        {report.netWorth.map((d: any) => (
          <div className="report-row" key={d.day}>
            <span>{dateLabel(d.day)}</span>
            <strong>{baht(d.balance)}</strong>
          </div>
        ))}
      </section>
    </>
  );
}
