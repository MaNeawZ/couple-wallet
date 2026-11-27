"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { signOut } from "next-auth/react";
import { useTheme } from "next-themes";
import {
  Heart,
  LayoutDashboard,
  ArrowRightLeft,
  Wallet,
  Users,
  ChartPie,
  Target,
  Repeat,
  ChartNoAxesCombined,
  CalendarDays,
  Bell,
  Settings,
  Plus,
  Search,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  TrendingDown,
  Ellipsis,
  Sun,
  Moon,
  LogOut,
  Menu,
  X,
  Tag,
  Download,
  Check,
  Trash2,
  RotateCcw,
  Copy,
  Star,
  Paperclip,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { api, baht, dateLabel, typeLabels, auditLabels } from "@/lib/client";
import { bangkokDate, decimal, satang, occurrences } from "@/lib/domain";
import { drafts, clearLocalData, type Draft } from "@/lib/drafts";
import { readSharedImages, clearSharedImages } from "@/lib/share-inbox";
import { TransactionForm } from "./transaction-form";
import { DatePresets } from "./date-presets";
import { ReportInsights } from "./report-insights";
import { ResourceIcon, iconChoices } from "./resource-icon";
import { useModalFocus } from "./use-modal-focus";
import type { Actor } from "@/modules/finance/service";
const Chart = dynamic(() => import("./charts"), {
  ssr: false,
  loading: () => <div className="skeleton" />,
});
const nav = [
  { id: "dashboard", label: "ภาพรวม", icon: LayoutDashboard },
  { id: "transactions", label: "รายการทั้งหมด", icon: ArrowRightLeft },
  { id: "wallets", label: "กระเป๋าเงิน", icon: Wallet },
  { id: "shared", label: "พื้นที่ของเรา", icon: Users },
  { id: "budgets", label: "งบประมาณ", icon: ChartPie },
  { id: "savings", label: "เป้าหมายการออม", icon: Target },
  { id: "recurring", label: "ค่าใช้จ่ายประจำ", icon: Repeat },
  { id: "reports", label: "รายงาน", icon: ChartNoAxesCombined },
  { id: "calendar", label: "ปฏิทินการเงิน", icon: CalendarDays },
  { id: "categories", label: "หมวดหมู่", icon: Tag },
  { id: "wishlist", label: "สิ่งที่อยากมี", icon: Heart },
];
type Modal = { kind: string; item?: any } | null;
export function Workspace({
  actor,
  section,
}: {
  actor: Actor;
  section: string;
}) {
  const [data, setData] = useState<any>(null),
    [report, setReport] = useState<any>(null),
    [list, setList] = useState<any>({ rows: [], count: 0, page: 1 }),
    [debt, setDebt] = useState<any>(null),
    [view, setView] = useState(section === "shared" ? "SHARED" : "PERSONAL"),
    [range, setRange] = useState({ from: "", to: "" }),
    [query, setQuery] = useState(""),
    [debounced, setDebounced] = useState(""),
    [page, setPage] = useState(1),
    [trash, setTrash] = useState(false),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(true),
    [modal, setModal] = useState<Modal>(null),
    [menu, setMenu] = useState(false),
    [localDrafts, setLocalDrafts] = useState<Draft[]>([]),
    [notices, setNotices] = useState<any[]>([]),
    [storage, setStorage] = useState<any>(null),
    [devices, setDevices] = useState<any[]>([]),
    [calendarMonth, setCalendarMonth] = useState(bangkokDate().slice(0, 7));
  const { theme, setTheme } = useTheme();
  const router = useRouter();
  const [now] = useState(() => Date.now());
  const [cycleHistory, setCycleHistory] = useState<any[]>([]);
  const [sharedSummary, setSharedSummary] = useState<any[]>([]);
  const [filters, setFilters] = useState({
    wallet: "",
    category: "",
    type: "",
    favorite: "",
  });
  const exportParams = new URLSearchParams({
    view,
    from: range.from || data?.period.start || bangkokDate(),
    to: range.to || data?.period.end || bangkokDate(),
    q: debounced,
    ...filters,
  });
  const exportUrl = `/api/export?${exportParams}`;
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebounced(query);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);
  const load = useCallback(async () => {
    setError("");
    try {
      const b = await api(`bootstrap?view=${view}`);
      setData(b);
      const from = range.from || b.period.start,
        to = range.to || b.period.end;
      const qs = new URLSearchParams({
        view,
        from,
        to,
        q: debounced,
        page: String(page),
        trash: String(trash),
      });
      const category = new URLSearchParams(location.search).get("category");
      if (category) qs.set("category", category);
      const walletQuery = new URLSearchParams(location.search).get("wallet");
      if (walletQuery) qs.set("wallet", walletQuery);
      for (const [k, v] of Object.entries(filters)) if (v) qs.set(k, v);
      const [r, l, d] = await Promise.all([
        api(`report?${qs}`),
        api(`transactions?${qs}`),
        api("debt"),
      ]);
      setReport(r);
      setList(l);
      setDebt(d);
      if (view === "SHARED")
        setSharedSummary(await api(`shared-summary?${qs}`));
      setLocalDrafts(
        await drafts.drafts.where("userId").equals(actor.id).toArray(),
      );
      if (section === "notifications") setNotices(await api("notifications"));
      if (section === "settings") {
        setStorage(await api("storage"));
        setDevices(await api("devices"));
        setCycleHistory(await api("cycles"));
      }
      const previous = localStorage.getItem("couple-wallet-user");
      if (previous && previous !== actor.id) await clearLocalData();
      localStorage.setItem("couple-wallet-user", actor.id);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [
    view,
    range.from,
    range.to,
    debounced,
    page,
    trash,
    actor.id,
    section,
    filters,
  ]);
  useEffect(() => {
    void load();
  }, [load]);
  useEffect(() => {
    if (!data) return;
    const params = new URLSearchParams(location.search);
    if (params.get("share") === "unsupported") {
      toast.info("อุปกรณ์ยังรับรูปผ่านการแชร์ไม่ได้ กรุณาเลือกรูปจากแกลเลอรี");
      history.replaceState(null, "", location.pathname);
    } else if (params.get("share") === "received") {
      void readSharedImages(actor.id).then(async (images) => {
        if (images.length) {
          setModal({
            kind: "transaction",
            item: { files: images.map((i) => i.file) },
          });
          await clearSharedImages();
        }
        history.replaceState(null, "", location.pathname);
      });
    }
  }, [data, actor.id]);
  async function mutate(path: string, body: unknown) {
    try {
      await api(path, body);
      toast.success("บันทึกเรียบร้อย");
      await load();
    } catch (e) {
      toast.error((e as Error).message);
    }
  }
  async function logout() {
    try {
      const subscription = await navigator.serviceWorker
        ?.getRegistration()
        .then((r) => r?.pushManager.getSubscription());
      if (subscription)
        await api("push", { remove: true, endpoint: subscription.endpoint });
      await subscription?.unsubscribe();
      await clearLocalData();
      await signOut({ callbackUrl: "/login" });
    } catch {
      toast.error("ออกจากระบบไม่สำเร็จ กรุณาลองอีกครั้ง");
    }
  }
  const title =
    nav.find((n) => n.id === section)?.label ||
    (
      { settings: "ตั้งค่า", notifications: "การแจ้งเตือน" } as Record<
        string,
        string
      >
    )[section];
  const plans =
    data?.plans.filter((p: any) => !p.archived && p.visibility === view) || [];
  const personalWallets =
    data?.wallets.filter(
      (w: any) =>
        w.owner_id === actor.id && w.type !== "SHARED_FUND" && !w.archived,
    ) || [];
  const totalBalance = personalWallets.reduce(
    (sum: bigint, w: any) => sum + satang(w.balance),
    0n,
  );
  const fundBalance = (data?.wallets || [])
    .filter((w: any) => w.type === "SHARED_FUND" && !w.archived)
    .reduce((sum: bigint, w: any) => sum + satang(w.balance), 0n);
  const heading = (
    <div className="page-heading">
      <div>
        <span className="eyebrow">
          {new Intl.DateTimeFormat("th-TH", {
            timeZone: "Asia/Bangkok",
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric",
          }).format(new Date())}
        </span>
        <h1>
          {section === "dashboard"
            ? `สวัสดี, ${data?.profile?.nickname || actor.name.split(" ")[0]}`
            : title}
          {section === "dashboard" && <span className="greeting-dot">✦</span>}
        </h1>
        <p className="muted">
          {section === "dashboard"
            ? "ค่อย ๆ ดูแลวันนี้ เพื่อวันข้างหน้าของเรา"
            : section === "shared"
              ? "แบ่งปันค่าใช้จ่าย และเติบโตไปด้วยกัน"
              : "ทุกเรื่องการเงิน อยู่ในพื้นที่ที่คุณเลือก"}
        </p>
      </div>
      <button
        className="button"
        onClick={() => setModal({ kind: "transaction" })}
      >
        <Plus size={18} />
        เพิ่มรายการ
      </button>
    </div>
  );
  function planCard(p: any) {
    const current = p.kind === "BUDGET" ? p.spent : p.saved;
    const ratio = Math.max(
      0,
      Math.min(100, (Number(current) / Number(p.amount)) * 100),
    );
    return (
      <article className="plan-card" key={p.id}>
        <div className="row">
          <span className="round-icon">
            {p.kind === "SAVING" ? (
              <Target size={20} />
            ) : p.kind === "RECURRING" ? (
              <Repeat size={20} />
            ) : (
              <ChartPie size={20} />
            )}
          </span>
          <span className="badge">
            {p.visibility === "SHARED" ? "ร่วมกัน" : "ส่วนตัว"}
          </span>
        </div>
        <h3 className="row">
          <ResourceIcon name={p.icon} />
          {p.name}
        </h3>
        {p.kind === "BUDGET" && (
          <button
            className="text-button"
            onClick={() =>
              setModal({
                kind: "plan",
                item: {
                  ...p,
                  id: undefined,
                  start_date: data.period.start,
                  end_date: data.period.end,
                },
              })
            }
          >
            คัดลอกงบมาใช้รอบนี้
          </button>
        )}
        {p.kind === "RECURRING" && (
          <details>
            <summary>ประวัติรอบที่ผ่านมา ({p.occurrences?.length || 0})</summary>
            {p.occurrences?.map((o: any) => (
              <p key={o.due_date}>
                {dateLabel(o.due_date)} ·{" "}
                {o.status === "PAID"
                  ? "ชำระแล้ว"
                  : o.status === "SKIPPED"
                    ? "ข้ามแล้ว"
                    : "ยกเลิก"}
              </p>
            ))}
          </details>
        )}
        {p.kind === "RECURRING" ? (
          <>
            <strong className="plan-amount">{baht(p.amount)}</strong>
            <p className="muted">
              รอบถัดไป {dateLabel(p.next_due)}{" "}
              {p.next_due < bangkokDate() ? "· เกินกำหนด" : ""}
            </p>
            <div className="row">
              <button
                className="button small"
                disabled={p.owner_id !== actor.id || p.paused}
                onClick={() =>
                  setModal({ kind: "transaction", item: { recurring: p } })
                }
              >
                ยืนยันชำระ
              </button>
              <button
                className="text-button"
                disabled={p.owner_id !== actor.id || p.paused}
                onClick={() =>
                  void mutate(`plans/${p.id}/confirm`, {
                    dueDate: p.next_due,
                    skip: true,
                  })
                }
              >
                ข้ามรอบ
              </button>
              <button
                className="text-button"
                disabled={p.owner_id !== actor.id}
                onClick={() =>
                  void mutate(`plans/${p.id}`, { paused: !p.paused })
                }
              >
                {p.paused ? "ทำต่อ" : "พัก"}
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="row">
              <strong>{baht(current || 0)}</strong>
              <small className="muted">จาก {baht(p.amount)}</small>
            </div>
            <div className={`progress ${ratio >= 100 ? "full" : ""}`}>
              <span style={{ width: `${ratio}%` }} />
            </div>
            <p className="muted">
              {p.kind === "BUDGET"
                ? `เหลือ ${baht(decimal(satang(p.amount) - satang(current || "0")))}`
                : `อีก ${baht(Math.max(0, Number(p.amount) - Number(current)))} ถึงเป้าหมาย`}
              {p.end_date ? ` · ${dateLabel(p.end_date)}` : ""}
            </p>
            {p.kind === "SAVING" && (
              <>
                <button
                  className="button secondary small"
                  onClick={() => setModal({ kind: "allocation", item: p })}
                >
                  <Plus size={15} />
                  จัดสรร / ถอนเงิน
                </button>
                <button
                  className="text-button"
                  onClick={async () =>
                    setModal({
                      kind: "history",
                      item: await api(`saving-history/${p.id}`),
                    })
                  }
                >
                  ประวัติ
                </button>
              </>
            )}
            {p.end_date && (
              <small className="muted">
                {p.kind === "BUDGET" ? "งบคงเหลือต่อวัน" : "ยอดที่ต้องเก็บเฉลี่ยต่อวัน"}{" "}
                {baht(
                  Math.max(0, Number(p.amount) - Number(current || 0)) /
                    Math.max(
                      1,
                      Math.ceil(
                        (+new Date(p.end_date + "T23:59:59+07:00") - now) /
                          86400000,
                      ),
                    ),
                )}{" "}
                บาท
              </small>
            )}
          </>
        )}
        {p.owner_id === actor.id && (
          <button
            className="text-button muted"
            onClick={() => void mutate(`plans/${p.id}`, { archived: true })}
          >
            เก็บแผนเข้าคลัง
          </button>
        )}
      </article>
    );
  }
  function transactionRows(rows: any[]) {
    return rows.length ? (
      <div className="transaction-list">
        {rows.map((t) => (
          <div className="transaction-row" key={t.id}>
            <div
              className={`transaction-icon ${t.type === "INCOME" ? "positive" : ""}`}
            >
              {t.type === "INCOME" ? (
                <TrendingUp size={19} />
              ) : t.type === "EXPENSE" ? (
                <TrendingDown size={19} />
              ) : (
                <ArrowRightLeft size={19} />
              )}
            </div>
            <div className="transaction-main">
              <strong>
                {t.merchant || t.description || typeLabels[t.type]}
              </strong>
              <small>
                {t.category_name || typeLabels[t.type]} ·{" "}
                {dateLabel(t.transaction_date)}
                <span className="desktop-only"> · {t.wallet_name}</span>
              </small>
            </div>
            <div className="transaction-amount">
              <strong
                className={
                  t.type === "INCOME" || t.type === "REFUND"
                    ? "positive-text"
                    : ""
                }
              >
                {t.type === "INCOME" || t.type === "REFUND" ? "+" : ""}
                {baht(t.amount)}
              </strong>
              <small>{t.visibility === "SHARED" ? "ร่วมกัน" : "ส่วนตัว"}</small>
            </div>
            <button
              className="icon-button"
              aria-label="รายละเอียดรายการ"
              onClick={() => setModal({ kind: "detail", item: t })}
            >
              <Ellipsis size={19} />
            </button>
          </div>
        ))}
      </div>
    ) : (
      <Empty
        icon={ArrowRightLeft}
        title="ยังไม่มีรายการในช่วงนี้"
        description="เริ่มจากบันทึกเรื่องเล็ก ๆ ของวันนี้ เช่น กาแฟแก้วโปรด"
        action={() => setModal({ kind: "transaction" })}
        label="บันทึกรายการแรก"
      />
    );
  }
  return (
    <div className="app-shell">
      <aside className={`sidebar ${menu ? "open" : ""}`}>
        <Link href="/" className="brand">
          <span className="brand-icon">
            <Heart size={23} />
          </span>
          <span>
            couple wallet<small>เก็บวันนี้ เพื่ออนาคตของเรา</small>
          </span>
        </Link>
        <button
          className="icon-button sidebar-close"
          onClick={() => setMenu(false)}
          aria-label="ปิดเมนู"
        >
          <X />
        </button>
        <div className="household">
          <span className="couple-avatars">
            {data?.members.map((m: any, i: number) => (
              <span
                key={m.id}
                style={{ background: i ? "#e4b3a0" : "#267b67" }}
              >
                {(m.nickname || m.name).slice(0, 1)}
              </span>
            ))}
          </span>
          <div>
            <strong>{data?.profile?.household_name || "พื้นที่ของเรา"}</strong>
            <small>เติบโตไปด้วยกัน</small>
          </div>
          <Heart size={15} />
        </div>
        <span className="nav-label">พื้นที่การเงิน</span>
        <nav>
          {nav.map((n) => (
            <Link
              key={n.id}
              href={n.id === "dashboard" ? "/" : `/${n.id}`}
              className={section === n.id ? "active" : ""}
              onClick={() => setMenu(false)}
            >
              <n.icon size={19} />
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <p>
            <ShieldCheck size={16} />
            พื้นที่ส่วนตัวของคุณสองคน
          </p>
          <Link
            href="/settings"
            className={section === "settings" ? "active" : ""}
          >
            <Settings size={18} />
            ตั้งค่า
          </Link>
          <button onClick={logout}>
            <LogOut size={18} />
            ออกจากระบบ
          </button>
          <span className="version">Couple Wallet · สร้างด้วยความใส่ใจ</span>
        </div>
      </aside>
      {menu && <div className="menu-overlay" onClick={() => setMenu(false)} />}
      <div className="main-shell">
        <header className="topbar">
          <div className="breadcrumb">
            <button
              className="icon-button mobile-only"
              aria-label="เปิดเมนู"
              onClick={() => setMenu(true)}
            >
              <Menu />
            </button>
            <Heart size={15} />
            <span>พื้นที่ของเรา</span>
            <span className="muted">/</span>
            <strong>{title}</strong>
          </div>
          <div className="topbar-actions">
            <span className="private-chip">
              <ShieldCheck size={14} />
              เป็นส่วนตัวเสมอ
            </span>
            <button
              className="icon-button"
              aria-label="สลับธีม"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            >
              {theme === "dark" ? <Sun size={19} /> : <Moon size={19} />}
            </button>
            <Link
              className="icon-button notification-bell"
              href="/notifications"
              aria-label="การแจ้งเตือน"
            >
              <Bell size={20} />
              {data?.unread > 0 && <span className="unread-dot" />}
            </Link>
            <span
              className="avatar"
              style={{ background: data?.profile?.color || "#267b67" }}
            >
              {actor.image ? (
                <img src={actor.image} alt="รูปโปรไฟล์ของคุณ" />
              ) : (
                (data?.profile?.nickname || actor.name).slice(0, 1)
              )}
            </span>
          </div>
        </header>
        <main className="content">
          {heading}
          {error && (
            <div className="error-banner" role="alert">
              {error}
              <button className="text-button" onClick={() => void load()}>
                ลองอีกครั้ง
              </button>
            </div>
          )}
          {localDrafts.length > 0 && (
            <div className="notice">
              มีร่างบนเครื่อง {localDrafts.length} รายการ · ยังไม่ถูกบันทึกเข้าระบบ
              <button
                className="text-button"
                onClick={() => setModal({ kind: "drafts" })}
              >
                ตรวจสอบและยืนยันส่ง
              </button>
            </div>
          )}
          <div className="toolbar">
            <div className="segmented">
              <button
                className={view === "PERSONAL" ? "selected" : ""}
                onClick={() => {
                  setView("PERSONAL");
                  setPage(1);
                }}
              >
                <Wallet size={16} />
                การเงินของฉัน
              </button>
              <button
                className={view === "SHARED" ? "selected" : ""}
                onClick={() => {
                  setView("SHARED");
                  setPage(1);
                }}
              >
                <Users size={16} />
                การเงินของเรา
              </button>
            </div>
            <div className="date-filter">
              <DatePresets
                data={data}
                onChange={(r) => {
                  setRange(r);
                  setPage(1);
                }}
              />
              <CalendarDays size={16} />
              <input
                aria-label="วันที่เริ่มต้น"
                type="date"
                value={range.from || data?.period?.start || ""}
                onChange={(e) => {
                  setRange((r) => ({ ...r, from: e.target.value }));
                  setPage(1);
                }}
              />
              <span>ถึง</span>
              <input
                aria-label="วันที่สิ้นสุด"
                type="date"
                value={range.to || data?.period?.end || ""}
                onChange={(e) => {
                  setRange((r) => ({ ...r, to: e.target.value }));
                  setPage(1);
                }}
              />
            </div>
          </div>
          {section === "transactions" && data && (
            <div className="list-filters">
              <select
                aria-label="กรองกระเป๋า"
                value={filters.wallet}
                onChange={(e) => {
                  setFilters((f) => ({ ...f, wallet: e.target.value }));
                  setPage(1);
                }}
              >
                <option value="">ทุกกระเป๋า</option>
                {data.wallets.map((w: any) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
              <select
                aria-label="กรองหมวดหมู่"
                value={filters.category}
                onChange={(e) => {
                  setFilters((f) => ({ ...f, category: e.target.value }));
                  setPage(1);
                }}
              >
                <option value="">ทุกหมวดหมู่</option>
                {data.categories.map((c: any) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <select
                aria-label="กรองประเภท"
                value={filters.type}
                onChange={(e) => {
                  setFilters((f) => ({ ...f, type: e.target.value }));
                  setPage(1);
                }}
              >
                <option value="">ทุกประเภท</option>
                {Object.entries(typeLabels).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={!!filters.favorite}
                  onChange={(e) => {
                    setFilters((f) => ({
                      ...f,
                      favorite: e.target.checked ? "true" : "",
                    }));
                    setPage(1);
                  }}
                />
                รายการโปรด
              </label>
            </div>
          )}
          {loading && !data ? (
            <div className="loading-grid">
              {[0, 1, 2].map((i) => (
                <div className="skeleton" key={i} />
              ))}
            </div>
          ) : (
            data && (
              <>
                {(section === "dashboard" || section === "shared") && (
                  <>
                    <div className="summary-grid">
                      <article className="balance-card">
                        <div className="row">
                          <span>
                            {view === "SHARED"
                              ? "ยอดเงินกองกลาง"
                              : "สินทรัพย์สุทธิของฉัน"}
                          </span>
                          <Wallet size={21} />
                        </div>
                        <h2>
                          {baht(
                            decimal(
                              view === "SHARED" ? fundBalance : totalBalance,
                            ),
                          )}
                        </h2>
                        <div className="balance-card-bottom">
                          <span>
                            {view === "SHARED"
                              ? "เงินที่เราดูแลด้วยกัน"
                              : "ยอดทุกกระเป๋า หักหนี้บัตรเครดิต"}
                          </span>
                          <span className="balance-flower">✦</span>
                        </div>
                      </article>
                      <article className="stat-card">
                        <span className="stat-icon income">
                          <TrendingUp size={20} />
                        </span>
                        <p>รายรับในช่วงที่เลือก</p>
                        <h2>{baht(report?.totals.income || 0)}</h2>
                        <small className="muted">ไม่รวมเงินโอนและเงินคืน</small>
                      </article>
                      <article className="stat-card">
                        <span className="stat-icon expense">
                          <TrendingDown size={20} />
                        </span>
                        <p>
                          {view === "SHARED"
                            ? "รายจ่ายร่วมกัน"
                            : "รายจ่ายที่ฉันรับผิดชอบ"}
                        </p>
                        <h2>{baht(report?.totals.expense || 0)}</h2>
                        <small className="muted">
                          {view === "SHARED"
                            ? "ยอดเต็มของค่าใช้จ่ายร่วมกัน"
                            : "ส่วนตัว + ส่วนที่หารไว้ หักเงินคืน"}
                        </small>
                      </article>
                    </div>
                    {view === "SHARED" && (
                      <div className="debt-banner">
                        <div>
                          <Users size={24} />
                          <span>
                            <strong>
                              {Number(debt?.net) > 0
                                ? `คุณต้องชำระคืน ${baht(debt.owedByMe)}`
                                : Number(debt?.net) < 0
                                  ? `คุณจะได้รับคืน ${baht(debt.owedToMe)}`
                                  : "เราเคลียร์กันครบแล้ว"}
                            </strong>
                            <small>
                              ยอดคงค้างสะสมทุกช่วงเวลา การชำระคืนไม่ใช่รายจ่ายใหม่
                            </small>
                          </span>
                        </div>
                        <button
                          className="button secondary"
                          disabled={!Number(debt?.owedByMe)}
                          onClick={() =>
                            setModal({
                              kind: "transaction",
                              item: {
                                initial: {
                                  type: "SETTLEMENT",
                                  amount: debt.owedByMe,
                                  visibility: "SHARED",
                                },
                              },
                            })
                          }
                        >
                          บันทึกชำระคืน
                        </button>
                      </div>
                    )}
                    {view === "SHARED" && (
                      <section className="panel shared-summary">
                        <h2>เงินที่เราดูแลร่วมกันในช่วงนี้</h2>
                        {data.members.map((m: any) => {
                          const row = sharedSummary.find(
                            (s) => s.created_by === m.id,
                          );
                          return (
                            <div className="report-row" key={m.id}>
                              <span>{m.nickname || m.name}</span>
                              <span>
                                สมทบ {baht(row?.contribution || 0)} · ถอน{" "}
                                {baht(row?.withdrawal || 0)} · จ่ายร่วมจากส่วนตัว{" "}
                                {baht(row?.personal_spend || 0)}
                              </span>
                            </div>
                          );
                        })}
                        <p className="muted">
                          รายจ่ายจากกองกลาง{" "}
                          {baht(
                            sharedSummary.reduce(
                              (sum: number, r: any) =>
                                sum + Number(r.fund_spend),
                              0,
                            ),
                          )}{" "}
                          · ดูประวัติเต็มได้ที่รายการทั้งหมดในมุมมองร่วมกัน
                        </p>
                      </section>
                    )}
                    {view === "PERSONAL" && (
                      <p className="notice">
                        สินทรัพย์ในกระเป๋า{" "}
                        {baht(
                          decimal(
                            personalWallets.reduce(
                              (sum: bigint, w: any) =>
                                sum +
                                (satang(w.balance) > 0n
                                  ? satang(w.balance)
                                  : 0n),
                              0n,
                            ),
                          ),
                        )}{" "}
                        · หนี้สิน{" "}
                        {baht(
                          decimal(
                            personalWallets.reduce(
                              (sum: bigint, w: any) =>
                                sum +
                                (satang(w.balance) < 0n
                                  ? -satang(w.balance)
                                  : 0n),
                              0n,
                            ),
                          ),
                        )}
                      </p>
                    )}
                    <div className="dashboard-grid">
                      <section className="panel">
                        <div className="panel-header">
                          <div>
                            <span className="eyebrow">มองเห็นทุกการใช้จ่าย</span>
                            <h2>เงินของเราไปไหนบ้าง</h2>
                          </div>
                          <Link href="/reports" className="text-button">
                            ดูรายงาน
                          </Link>
                        </div>
                        {report?.categories.length ? (
                          <div className="category-breakdown">
                            <div
                              className="donut"
                              style={{
                                background: `conic-gradient(${report.categories
                                  .map((c: any, i: number, arr: any[]) => {
                                    const sum =
                                      arr.reduce(
                                        (s: number, x: any) =>
                                          s + Math.max(0, Number(x.amount)),
                                        0,
                                      ) || 1;
                                    const prev =
                                      (arr
                                        .slice(0, i)
                                        .reduce(
                                          (s: number, x: any) =>
                                            s + Math.max(0, Number(x.amount)),
                                          0,
                                        ) /
                                        sum) *
                                      100;
                                    return `${c.color} ${prev}% ${prev + (Math.max(0, Number(c.amount)) / sum) * 100}%`;
                                  })
                                  .join(",")})`,
                              }}
                            >
                              <div>
                                <small>รายจ่ายรวม</small>
                                <strong>{baht(report.totals.expense)}</strong>
                              </div>
                            </div>
                            <div className="category-legend">
                              {report.categories.slice(0, 5).map((c: any) => (
                                <button
                                  key={c.category_id || "none"}
                                  onClick={() => {
                                    router.push(
                                      `/transactions?category=${c.category_id || ""}`,
                                    );
                                  }}
                                >
                                  <span style={{ background: c.color }} />
                                  <span>{c.name}</span>
                                  <strong>{baht(c.amount)}</strong>
                                </button>
                              ))}
                            </div>
                          </div>
                        ) : (
                          <Empty
                            icon={ChartPie}
                            title="ทุกแผนเริ่มจากรายการแรก"
                            description="เมื่อมีรายจ่าย คุณจะเห็นสัดส่วนการใช้เงินที่นี่"
                          />
                        )}
                      </section>
                      <section className="panel soft-panel">
                        <div className="panel-header">
                          <div>
                            <span className="eyebrow">อนาคตที่ค่อย ๆ สร้าง</span>
                            <h2>เป้าหมายเล็ก ๆ ของเรา</h2>
                          </div>
                          <Target size={23} />
                        </div>
                        {plans
                          .filter((p: any) => p.kind === "SAVING")
                          .slice(0, 2)
                          .map(planCard)}
                        {!plans.some((p: any) => p.kind === "SAVING") && (
                          <Empty
                            icon={Target}
                            title="ฝันถึงอะไรอยู่หรือเปล่า"
                            description="ทริปครั้งหน้า บ้านหลังแรก หรือเงินสำรอง เริ่มเก็บไปด้วยกัน"
                            action={() =>
                              setModal({
                                kind: "plan",
                                item: { kind: "SAVING" },
                              })
                            }
                            label="สร้างเป้าหมาย"
                          />
                        )}
                      </section>
                    </div>
                    <div className="dashboard-grid">
                      <section className="panel">
                        <div className="panel-header">
                          <h2>รายการล่าสุด</h2>
                          <Link href="/transactions" className="text-button">
                            ดูทั้งหมด
                          </Link>
                        </div>
                        {transactionRows(list.rows.slice(0, 5))}
                      </section>
                      <section className="panel">
                        <div className="panel-header">
                          <h2>งบประมาณของคุณ</h2>
                          <Link href="/budgets" className="text-button">
                            จัดการ
                          </Link>
                        </div>
                        {plans
                          .filter((p: any) => p.kind === "BUDGET")
                          .slice(0, 2)
                          .map(planCard)}
                        {!plans.some((p: any) => p.kind === "BUDGET") && (
                          <Empty
                            icon={ChartPie}
                            title="ให้ทุกบาทมีที่ไป"
                            description="ตั้งงบที่สบายใจ แล้วค่อย ๆ ปรับให้เข้ากับชีวิต"
                            action={() =>
                              setModal({
                                kind: "plan",
                                item: { kind: "BUDGET" },
                              })
                            }
                            label="ตั้งงบประมาณ"
                          />
                        )}
                      </section>
                    </div>
                  </>
                )}
                {section === "transactions" && (
                  <section className="panel">
                    <div className="panel-header">
                      <div className="search-box">
                        <Search size={18} />
                        <input
                          placeholder="ค้นหาร้านค้า หรือรายละเอียด"
                          value={query}
                          onChange={(e) => setQuery(e.target.value)}
                        />
                      </div>
                      <div className="row">
                        <button
                          className="text-button"
                          onClick={() => {
                            setTrash(!trash);
                            setPage(1);
                          }}
                        >
                          <Trash2 size={16} />
                          {trash ? "กลับไปรายการ" : "ถังขยะ"}
                        </button>
                        <a
                          className="button secondary small"
                          href={`${exportUrl}&format=csv`}
                        >
                          <Download size={15} />
                          CSV
                        </a>
                      </div>
                    </div>
                    {transactionRows(list.rows)}
                    <div className="pagination">
                      <span className="muted">
                        {list.count} รายการ · หน้า {page}
                      </span>
                      <button
                        className="icon-button"
                        disabled={page <= 1}
                        aria-label="หน้าก่อนหน้า"
                        onClick={() => setPage((p) => p - 1)}
                      >
                        <ChevronLeft />
                      </button>
                      <button
                        className="icon-button"
                        disabled={page * 50 >= list.count}
                        aria-label="หน้าถัดไป"
                        onClick={() => setPage((p) => p + 1)}
                      >
                        <ChevronRight />
                      </button>
                    </div>
                  </section>
                )}
                {section === "wallets" && (
                  <>
                    <div className="section-heading">
                      <h2>กระเป๋าที่คุณดูแล</h2>
                      <button
                        className="button secondary"
                        onClick={() => setModal({ kind: "wallet" })}
                      >
                        <Plus size={16} />
                        สร้างกระเป๋า
                      </button>
                    </div>
                    <div className="cards-grid">
                      {data.wallets
                        .filter((w: any) =>
                          view === "SHARED"
                            ? w.type === "SHARED_FUND"
                            : w.owner_id === actor.id &&
                              w.type !== "SHARED_FUND",
                        )
                        .map((w: any) => (
                          <article
                            className="wallet-card"
                            key={w.id}
                            style={{ borderTopColor: w.color }}
                          >
                            <div className="row">
                              <Wallet size={26} />
                              <span className="badge">
                                {w.archived
                                  ? "เก็บเข้าคลังแล้ว"
                                  : w.type === "CREDIT_CARD"
                                    ? "บัตรเครดิต"
                                    : w.type === "SHARED_FUND"
                                      ? "กองกลาง"
                                      : "ส่วนตัว"}
                              </span>
                            </div>
                            <h3 className="row">
                              <ResourceIcon name={w.icon} />
                              {w.name}
                            </h3>
                            <h2>{baht(w.balance)}</h2>
                            <button
                              className="text-button"
                              onClick={() =>
                                router.push(`/transactions?wallet=${w.id}`)
                              }
                            >
                              ดูรายการเคลื่อนไหว
                            </button>
                            {w.owner_id === actor.id && !w.archived && (
                              <button
                                className="text-button"
                                onClick={() =>
                                  setModal({ kind: "reconcile", item: w })
                                }
                              >
                                ปรับให้ตรงกับยอดจริง
                              </button>
                            )}
                            {w.type === "CREDIT_CARD" && w.credit_limit && (
                              <p className="muted">
                                วงเงิน {baht(w.credit_limit)} · ใช้ได้อีก{" "}
                                {baht(
                                  Number(w.credit_limit) +
                                    Math.min(0, Number(w.balance)),
                                )}
                              </p>
                            )}
                            <p className="muted">
                              {w.bank || ""}
                              {w.type === "CREDIT_CARD"
                                ? ` · หนี้ ${baht(Math.max(0, -Number(w.balance)))} · ครบกำหนดวันที่ ${w.due_day || "ยังไม่ตั้ง"}`
                                : "คำนวณจากยอดเริ่มต้นและ ledger"}
                            </p>
                            {w.owner_id === actor.id && (
                              <button
                                className="text-button"
                                onClick={() =>
                                  void mutate(`wallets/${w.id}`, {
                                    archived: !w.archived,
                                  })
                                }
                              >
                                {w.archived ? "นำกลับมาใช้" : "เก็บเข้าคลัง"}
                              </button>
                            )}
                          </article>
                        ))}
                    </div>
                    {!data.wallets.length && (
                      <Empty
                        icon={Wallet}
                        title="เริ่มจากกระเป๋าใบแรก"
                        description="เพิ่มบัญชีธนาคาร เงินสด หรือบัตรเครดิตที่คุณใช้อยู่"
                        action={() => setModal({ kind: "wallet" })}
                        label="สร้างกระเป๋าเงิน"
                      />
                    )}
                  </>
                )}
                {["budgets", "savings", "recurring", "wishlist"].includes(
                  section,
                ) && (
                  <>
                    <div className="section-heading">
                      <h2>{title}</h2>
                      <button
                        className="button secondary"
                        onClick={() =>
                          setModal({
                            kind: "plan",
                            item: {
                              kind: (
                                {
                                  budgets: "BUDGET",
                                  savings: "SAVING",
                                  recurring: "RECURRING",
                                  wishlist: "WISHLIST",
                                } as Record<string, string>
                              )[section],
                            },
                          })
                        }
                      >
                        <Plus size={16} />
                        สร้างใหม่
                      </button>
                    </div>
                    {section === "savings" && (
                      <p className="notice">
                        การจัดสรรเป้าหมายเป็นการกันเงินในบัญชีเดิม
                        ไม่ใช่รายจ่ายและไม่เพิ่มสินทรัพย์
                        หากย้ายเงินจริงให้บันทึกโอนระหว่างกระเป๋าแยกต่างหาก
                      </p>
                    )}
                    {section === "recurring" && (
                      <p className="notice">
                        ครบกำหนดแล้วระบบจะแจ้งเตือนเท่านั้น
                        คุณต้องยืนยันยอดจริงก่อนสร้างรายจ่าย
                      </p>
                    )}
                    <div className="cards-grid">
                      {plans
                        .filter(
                          (p: any) =>
                            p.kind ===
                            (
                              {
                                budgets: "BUDGET",
                                savings: "SAVING",
                                recurring: "RECURRING",
                                wishlist: "WISHLIST",
                              } as Record<string, string>
                            )[section],
                        )
                        .map(planCard)}
                    </div>
                    {!plans.some(
                      (p: any) =>
                        p.kind ===
                        (
                          {
                            budgets: "BUDGET",
                            savings: "SAVING",
                            recurring: "RECURRING",
                            wishlist: "WISHLIST",
                          } as Record<string, string>
                        )[section],
                    ) && (
                      <Empty
                        icon={Target}
                        title="ยังไม่มีแผนในมุมมองนี้"
                        description="สร้างแผนที่เหมาะกับชีวิตของคุณได้เลย"
                      />
                    )}
                  </>
                )}
                {section === "reports" && (
                  <>
                    <div className="section-heading">
                      <h2>รายรับและรายจ่าย</h2>
                      <div className="row">
                        <a
                          className="button secondary small"
                          href={`${exportUrl}&format=csv`}
                        >
                          <Download size={16} />
                          CSV
                        </a>
                        <a
                          className="button secondary small"
                          href={`${exportUrl}&format=xlsx`}
                        >
                          <Download size={16} />
                          Excel
                        </a>
                      </div>
                    </div>
                    <div className="panel">
                      <Chart daily={report?.daily || []} />
                    </div>
                    <div className="dashboard-grid">
                      <section className="panel">
                        <h2>ตามหมวดหมู่</h2>
                        {report?.categories.map((c: any) => (
                          <div className="report-row" key={c.name}>
                            <span>{c.name}</span>
                            <strong>{baht(c.amount)}</strong>
                          </div>
                        ))}
                      </section>
                      <section className="panel">
                        <h2>สรุปช่วงเวลาที่เลือก</h2>
                        <div className="report-row">
                          <span>รายรับ</span>
                          <strong>{baht(report?.totals.income || 0)}</strong>
                        </div>
                        <div className="report-row">
                          <span>รายจ่ายสุทธิหลังคืนเงิน</span>
                          <strong>{baht(report?.totals.expense || 0)}</strong>
                        </div>
                        <div className="report-row">
                          <span>รายรับหักรายจ่าย</span>
                          <strong>
                            {baht(
                              Number(report?.totals.income || 0) -
                                Number(report?.totals.expense || 0),
                            )}
                          </strong>
                        </div>
                        <p className="notice">
                          ประมาณการรายจ่ายสิ้นรอบ{" "}
                          {baht(
                            (Number(report?.totals.expense || 0) /
                              Math.max(
                                1,
                                Math.ceil(
                                  (now -
                                    new Date(
                                      (range.from || data.period.start) +
                                        "T00:00:00+07:00",
                                    ).getTime()) /
                                    86400000,
                                ),
                              )) *
                              Math.ceil(
                                (new Date(
                                  (range.to || data.period.end) +
                                    "T23:59:59+07:00",
                                ).getTime() -
                                  new Date(
                                    (range.from || data.period.start) +
                                      "T00:00:00+07:00",
                                  ).getTime()) /
                                  86400000,
                              ),
                          )}{" "}
                          · เป็นค่าประมาณจากค่าเฉลี่ย ไม่ใช่ยอดที่จะเกิดขึ้นจริง
                        </p>
                      </section>
                    </div>
                  </>
                )}
                {section === "reports" && report && (
                  <ReportInsights report={report} />
                )}
                {section === "calendar" && (
                  <CalendarPanel
                    plans={plans.filter(
                      (p: any) => p.kind === "RECURRING" && !p.paused,
                    )}
                    wallets={view === "PERSONAL" ? personalWallets : []}
                    month={calendarMonth}
                    setMonth={(m) => {
                      setCalendarMonth(m);
                      const last = new Date(
                        Number(m.slice(0, 4)),
                        Number(m.slice(5)),
                        0,
                      ).getDate();
                      setRange({ from: m + "-01", to: m + "-" + last });
                    }}
                    daily={report?.daily || []}
                    onDate={(date) => {
                      setRange({ from: date, to: date });
                      setModal({ kind: "day", item: date });
                    }}
                  />
                )}
                {section === "notifications" && (
                  <section className="panel">
                    <div className="panel-header">
                      <h2>เรื่องที่ควรรู้</h2>
                      <button
                        className="text-button"
                        onClick={() => void mutate("notifications", {})}
                      >
                        <Check size={16} />
                        อ่านทั้งหมด
                      </button>
                    </div>
                    {notices.map((n) => (
                      <div className="notification-row" key={n.id}>
                        <Bell size={18} />
                        <div>
                          <Link href={n.href}>{n.title}</Link>
                          <small className="muted">
                            {dateLabel(n.created_at)}
                          </small>
                        </div>
                        {!n.read && (
                          <button
                            className="text-button"
                            onClick={() =>
                              void mutate(`notifications/${n.id}`, {})
                            }
                          >
                            อ่านแล้ว
                          </button>
                        )}
                      </div>
                    ))}
                    {!notices.length && (
                      <Empty
                        icon={Bell}
                        title="ยังไม่มีการแจ้งเตือน"
                        description="เรื่องสำคัญเกี่ยวกับแผนการเงินจะอยู่ที่นี่"
                      />
                    )}
                  </section>
                )}
                {section === "categories" && (
                  <section className="panel">
                    <div className="panel-header">
                      <h2>หมวดหมู่ของคุณ</h2>
                      <button
                        className="button secondary small"
                        onClick={() => setModal({ kind: "category" })}
                      >
                        <Plus size={16} />
                        เพิ่มหมวดหมู่
                      </button>
                    </div>
                    {data.categories.map((c: any) => (
                      <div className="report-row" key={c.id}>
                        <span className="row">
                          <span
                            className="color-dot"
                            style={{ background: c.color }}
                          />
                          {c.name}
                          <small className="muted">
                            {c.visibility === "SHARED" ? "ร่วมกัน" : "ส่วนตัว"}{" "}
                            {c.archived ? "· เก็บเข้าคลัง" : ""}
                            {` · ใช้ ${c.usage_count || 0} ครั้ง`}
                          </small>
                        </span>
                        {c.owner_id === actor.id && (
                          <button
                            className="text-button"
                            onClick={() =>
                              setModal({ kind: "category", item: c })
                            }
                          >
                            แก้ไข
                          </button>
                        )}
                        {c.owner_id === actor.id && (
                          <button
                            className="text-button"
                            onClick={() =>
                              void mutate(`categories/${c.id}`, {
                                name: c.name,
                                kind: c.kind,
                                visibility: c.visibility,
                                color: c.color,
                                archived: !c.archived,
                                icon: c.icon,
                                parentId: c.parent_id || undefined,
                                sortOrder: c.sort_order,
                              })
                            }
                          >
                            {c.archived ? "นำกลับมาใช้" : "เก็บเข้าคลัง"}
                          </button>
                        )}
                      </div>
                    ))}
                  </section>
                )}
                {section === "settings" && (
                  <SettingsPanel
                    data={data}
                    storage={storage}
                    devices={devices}
                    mutate={mutate}
                    onReload={load}
                    cycles={cycleHistory}
                    onLogout={logout}
                  />
                )}
              </>
            )
          )}
          <footer className="page-footer">
            <Heart size={13} />
            <span>เรื่องเงินที่เบาใจ ในพื้นที่ของเราสองคน</span>
            <span>THB · Asia/Bangkok</span>
          </footer>
        </main>
      </div>
      <nav className="bottom-nav">
        {nav.slice(0, 4).map((n) => (
          <Link
            key={n.id}
            className={section === n.id ? "active" : ""}
            href={n.id === "dashboard" ? "/" : `/${n.id}`}
          >
            <n.icon size={21} />
            <span>{n.id === "transactions" ? "รายการ" : n.label}</span>
          </Link>
        ))}
      </nav>
      {modal?.kind === "transaction" && data && (
        <TransactionForm
          data={data}
          initial={modal.item?.initial}
          recurring={modal.item?.recurring}
          initialFiles={modal.item?.files}
          onClose={() => setModal(null)}
          onSaved={() => void load()}
        />
      )}
      {modal &&
        ["wallet", "plan", "category", "allocation", "reconcile"].includes(
          modal.kind,
        ) && (
          <ResourceForm
            modal={modal}
            data={data}
            view={view}
            onClose={() => setModal(null)}
            onSaved={() => void load()}
          />
        )}
      {modal?.kind === "detail" && (
        <TransactionDetail
          t={modal.item}
          actor={actor}
          onClose={() => setModal(null)}
          onMutate={mutate}
          onCopy={() =>
            setModal({
              kind: "transaction",
              item: { initial: { ...modal.item, id: undefined } },
            })
          }
          onEdit={() =>
            setModal({ kind: "transaction", item: { initial: modal.item } })
          }
          onReceive={() =>
            setModal({
              kind: "transaction",
              item: {
                initial: {
                  type: "SETTLEMENT",
                  amount: modal.item.amount,
                  original_id: modal.item.id,
                  visibility: "SHARED",
                },
              },
            })
          }
        />
      )}
      {modal?.kind === "history" && (
        <SimpleModal title="ประวัติการจัดสรร" onClose={() => setModal(null)}>
          {modal.item.map((h: any) => (
            <div className="report-row" key={h.id}>
              <span>{dateLabel(h.created_at)}</span>
              <strong>{baht(h.amount)}</strong>
            </div>
          ))}
        </SimpleModal>
      )}
      {modal?.kind === "day" && (
        <SimpleModal
          title={`รายการวันที่ ${dateLabel(modal.item)}`}
          onClose={() => setModal(null)}
        >
          {transactionRows(list.rows)}
          <button
            className="button"
            onClick={() =>
              setModal({
                kind: "transaction",
                item: { initial: { date: modal.item + "T12:00" } },
              })
            }
          >
            <Plus size={16} />
            เพิ่มรายการวันนี้
          </button>
        </SimpleModal>
      )}
      {modal?.kind === "drafts" && (
        <SimpleModal title="ร่างบนอุปกรณ์นี้" onClose={() => setModal(null)}>
          {localDrafts.map((d) => (
            <div className="draft-row" key={d.id}>
              <p>
                {String(
                  d.payload.description || d.payload.merchant || "รายการร่าง",
                )}{" "}
                · {baht(String(d.payload.amount))}
              </p>
              <button
                className="button small"
                onClick={async () => {
                  try {
                    await api("transactions", d.payload);
                    await drafts.drafts.delete(d.id);
                    toast.success("ยืนยันส่งร่างแล้ว");
                    await load();
                    setModal(null);
                  } catch (e) {
                    toast.error((e as Error).message);
                  }
                }}
              >
                ยืนยันส่ง
              </button>
              <button
                className="text-button"
                onClick={async () => {
                  await drafts.drafts.delete(d.id);
                  await load();
                }}
              >
                ลบร่าง
              </button>
            </div>
          ))}
        </SimpleModal>
      )}
    </div>
  );
}
function Empty({
  icon: Icon,
  title,
  description,
  action,
  label,
}: {
  icon: React.ElementType;
  title: string;
  description: string;
  action?: () => void;
  label?: string;
}) {
  return (
    <div className="empty">
      <span className="empty-icon">
        <Icon size={27} strokeWidth={1.5} />
      </span>
      <h3>{title}</h3>
      <p>{description}</p>
      {action && (
        <button className="text-button" onClick={action}>
          <Plus size={15} />
          {label}
        </button>
      )}
    </div>
  );
}
function SimpleModal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const modalFocus = useModalFocus();
  useEffect(() => {
    const handle = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handle);
    return () => document.removeEventListener("keydown", handle);
  }, [onClose]);
  return (
    <div className="modal-backdrop">
      <section
        ref={modalFocus}
        className="modal compact"
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <header>
          <h2>{title}</h2>
          <button className="icon-button" aria-label="ปิด" onClick={onClose}>
            <X />
          </button>
        </header>
        {children}
      </section>
    </div>
  );
}
function ResourceForm({
  modal,
  data,
  view,
  onClose,
  onSaved,
}: {
  modal: NonNullable<Modal>;
  data: any;
  view: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const kind = modal.kind;
  const planKind = modal.item?.kind;
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const d = Object.fromEntries(form.entries()) as Record<string, any>;
    setBusy(true);
    try {
      if (kind === "wallet") {
        for (const k of ["closingDay", "dueDay"])
          if (d[k]) d[k] = Number(d[k]);
          else delete d[k];
        if (!d.creditLimit) delete d.creditLimit;
        await api("wallets", d);
      }
      if (kind === "plan") {
        d.kind = planKind;
        for (const k of ["walletId", "categoryId", "endDate", "frequency"])
          if (!d[k]) delete d[k];
        await api("plans", d);
      }
      if (kind === "category") {
        if (!d.parentId) delete d.parentId;
        d.sortOrder = Number(d.sortOrder || 0);
        await api(
          modal.item?.id ? `categories/${modal.item.id}` : "categories",
          d,
        );
      }
      if (kind === "reconcile")
        await api(`wallets/${modal.item.id}/reconcile`, {
          ...d,
          idempotencyKey: crypto.randomUUID(),
        });
      if (kind === "allocation")
        await api(`plans/${modal.item.id}/contribute`, {
          amount: d.withdraw === "yes" ? "-" + d.amount : d.amount,
          idempotencyKey: crypto.randomUUID(),
        });
      toast.success("บันทึกเรียบร้อย");
      onSaved();
      onClose();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <SimpleModal
      title={
        kind === "wallet"
          ? "สร้างกระเป๋าเงิน"
          : kind === "category"
            ? "เพิ่มหมวดหมู่"
            : kind === "allocation"
              ? "จัดสรรเงินให้เป้าหมาย"
              : "สร้างแผนใหม่"
      }
      onClose={onClose}
    >
      <form onSubmit={submit}>
        {kind === "reconcile" && (
          <>
            <p className="notice">
              ยอดปัจจุบัน {baht(modal.item.balance)} · ระบบจะบันทึกส่วนต่างเป็น ledger
              และ audit โดยไม่แก้ยอดเริ่มต้น
            </p>
            <label>
              ยอดเงินจริงที่ต้องการให้ตรง
              <input
                name="target"
                required
                inputMode="decimal"
                defaultValue={modal.item.balance}
              />
            </label>
            <label>
              เหตุผล
              <textarea name="note" required minLength={3} maxLength={2000} />
            </label>
          </>
        )}
        {!["allocation", "reconcile"].includes(kind) && (
          <label>
            ชื่อ
            <input
              name="name"
              defaultValue={modal.item?.name}
              required
              maxLength={100}
              autoFocus
            />
          </label>
        )}
        {kind === "wallet" && (
          <>
            <label>
              ประเภท
              <select name="type">
                <option value="CASH">เงินสด</option>
                <option value="BANK_ACCOUNT">บัญชีธนาคาร</option>
                <option value="E_WALLET">อีวอลเล็ต</option>
                <option value="CREDIT_CARD">บัตรเครดิต</option>
                <option value="SHARED_FUND">เงินกองกลาง · แชร์ทั้งสองคน</option>
              </select>
            </label>
            <label>
              ยอดเริ่มต้น (หนี้บัตรใช้ค่าติดลบ)
              <input
                name="openingBalance"
                defaultValue="0"
                inputMode="decimal"
                required
              />
            </label>
            <label>
              ธนาคาร
              <input name="bank" />
            </label>
            <div className="form-grid">
              <label>
                วงเงินบัตร (ถ้ามี)
                <input name="creditLimit" inputMode="decimal" />
              </label>
              <label>
                ยอดขั้นต่ำกองกลาง
                <input
                  name="minimumBalance"
                  defaultValue="0"
                  inputMode="decimal"
                />
              </label>
            </div>
            <div className="form-grid">
              <label>
                วันตัดรอบบัตร
                <input name="closingDay" type="number" min="1" max="31" />
              </label>
              <label>
                วันครบกำหนดบัตร
                <input name="dueDay" type="number" min="1" max="31" />
              </label>
            </div>
          </>
        )}
        {["plan", "category"].includes(kind) && (
          <label>
            การมองเห็น
            <select
              name="visibility"
              defaultValue={modal.item?.visibility || view}
            >
              <option value="PERSONAL">ส่วนตัว</option>
              <option value="SHARED">ร่วมกัน</option>
            </select>
          </label>
        )}
        {kind === "category" && (
          <>
            <label>
              ใช้กับ
              <select name="kind" defaultValue={modal.item?.kind}>
                <option value="EXPENSE">รายจ่าย</option>
                <option value="INCOME">รายรับ</option>
              </select>
            </label>
            <label>
              หมวดหมู่แม่ (ถ้ามี)
              <select
                name="parentId"
                defaultValue={modal.item?.parent_id || ""}
              >
                <option value="">ไม่มี</option>
                {data.categories.map((c: any) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          </>
        )}
        {kind === "category" && (
          <>
            <label>
              ไอคอน
              <select name="icon" defaultValue={modal.item?.icon || "tag"}>
                {[
                  ["tag", "ป้ายหมวดหมู่"],
                  ["coffee", "กาแฟ"],
                  ["car", "รถ"],
                  ["home", "บ้าน"],
                  ["shopping-bag", "ถุงช้อปปิ้ง"],
                  ["heart", "หัวใจ"],
                  ["gift", "ของขวัญ"],
                  ["briefcase", "งาน"],
                ].map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            <label>
              ลำดับแสดง
              <input
                name="sortOrder"
                type="number"
                min="0"
                defaultValue={modal.item?.sort_order || 0}
              />
            </label>
          </>
        )}
        {["wallet", "plan"].includes(kind) && (
          <label>
            ไอคอน
            <select
              name="icon"
              defaultValue={
                modal.item?.icon || (kind === "wallet" ? "wallet" : "target")
              }
            >
              {iconChoices.map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
        )}
        {["wallet", "category"].includes(kind) && (
          <label>
            สี
            <input
              type="color"
              name="color"
              defaultValue={modal.item?.color || "#267b67"}
            />
          </label>
        )}
        {["plan", "allocation"].includes(kind) && (
          <label>
            {kind === "allocation"
              ? "จำนวนเงินจัดสรร / ถอน"
              : "จำนวนเงินเป้าหมาย / งบ (บาท)"}
            <input
              name="amount"
              defaultValue={modal.item?.amount}
              required
              inputMode="decimal"
              pattern="[0-9]+([.][0-9]{1,2})?"
            />
          </label>
        )}
        {kind === "allocation" && (
          <>
            <label>
              การดำเนินการ
              <select name="withdraw">
                <option value="no">จัดสรรเพิ่ม</option>
                <option value="yes">ถอนการจัดสรร</option>
              </select>
            </label>
            <p className="notice">บันทึกการจัดสรรเท่านั้น ยอดเงินจริงในกระเป๋าไม่เปลี่ยน</p>
          </>
        )}
        {kind === "plan" && (
          <>
            <div className="form-grid">
              <label>
                วันที่เริ่ม
                <input
                  type="date"
                  name="startDate"
                  defaultValue={modal.item?.start_date || bangkokDate()}
                  required
                />
              </label>
              <label>
                วันที่สิ้นสุด / เป้าหมาย
                <input
                  type="date"
                  name="endDate"
                  defaultValue={modal.item?.end_date}
                />
              </label>
            </div>
            <label>
              กระเป๋าที่เกี่ยวข้อง
              <select name="walletId">
                <option value="">ไม่ระบุ</option>
                {data.wallets
                  .filter((w: any) => !w.archived)
                  .map((w: any) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
              </select>
            </label>
            <label>
              หมวดหมู่
              <select name="categoryId">
                <option value="">ทุกหมวดหมู่ / ไม่ระบุ</option>
                {data.categories
                  .filter((c: any) => !c.archived)
                  .map((c: any) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
            </label>
            {planKind === "RECURRING" && (
              <label>
                ความถี่
                <select name="frequency">
                  <option value="MONTHLY">ทุกเดือน</option>
                  <option value="WEEKLY">ทุกสัปดาห์</option>
                  <option value="DAILY">ทุกวัน</option>
                  <option value="YEARLY">ทุกปี</option>
                </select>
              </label>
            )}
          </>
        )}
        <footer>
          <button className="button secondary" type="button" onClick={onClose}>
            ยกเลิก
          </button>
          <button className="button" disabled={busy}>
            {busy ? "กำลังบันทึก…" : "บันทึก"}
          </button>
        </footer>
      </form>
    </SimpleModal>
  );
}
function TransactionDetail({
  t,
  actor,
  onClose,
  onMutate,
  onCopy,
  onEdit,
  onReceive,
}: {
  t: any;
  actor: Actor;
  onClose: () => void;
  onMutate: (p: string, b: unknown) => Promise<void>;
  onCopy: () => void;
  onEdit: () => void;
  onReceive: () => void;
}) {
  const [files, setFiles] = useState<any[]>([]),
    [history, setHistory] = useState<any[]>([]),
    [message, setMessage] = useState("");
  useEffect(() => {
    fetch(`/api/files/${t.id}`)
      .then((r) => r.json())
      .then((r) => setFiles(r.data || []))
      .catch(() => {});
    if (t.created_by === actor.id)
      api(`audit/${t.id}`)
        .then(setHistory)
        .catch(() => {});
  }, [t.id, t.created_by, actor.id]);
  async function uploadEvidence(file: File, redacted = false) {
    const f = new FormData();
    f.set("file", file);
    if (redacted) f.set("redactedCopy", "true");
    const r = await fetch(`/api/attachments/${t.id}`, {
      method: "POST",
      body: f,
    });
    if (r.ok) {
      toast.success("แนบแล้ว");
      onClose();
    } else toast.error("แนบไฟล์ไม่สำเร็จ");
  }
  return (
    <SimpleModal title="รายละเอียดรายการ" onClose={onClose}>
      <h2 className="detail-amount">{baht(t.amount)}</h2>
      <p>
        {typeLabels[t.type]} · {t.visibility === "SHARED" ? "ร่วมกัน" : "ส่วนตัว"} ·{" "}
        {dateLabel(t.transaction_date)}
      </p>
      <p>
        {t.merchant} {t.description}
      </p>
      <p className="muted">{t.note}</p>
      <small className="muted">รหัส {t.id}</small>
      <div className="detail-actions">
        <button className="button secondary small" onClick={onCopy}>
          <Copy size={15} />
          คัดลอกรายการ
        </button>
        {t.created_by === actor.id && (
          <>
            <button className="button secondary small" onClick={onEdit}>
              แก้ไขยอด / รายการ
            </button>
            <button
              className="button secondary small"
              onClick={async () => {
                await onMutate(`transactions/${t.id}/favorite`, {
                  version: t.version,
                });
                onClose();
              }}
            >
              <Star size={15} />
              {t.favorite ? "เอาออกจากรายการโปรด" : "เก็บเป็นรายการโปรด"}
            </button>
            <button
              className="button secondary small"
              onClick={async () => {
                await onMutate(
                  `transactions/${t.id}/${t.deleted_at ? "restore" : "delete"}`,
                  { version: t.version },
                );
                onClose();
              }}
            >
              {t.deleted_at ? <RotateCcw size={15} /> : <Trash2 size={15} />}{" "}
              {t.deleted_at ? "กู้คืน" : "ย้ายไปถังขยะ"}
            </button>
          </>
        )}
      </div>
      {t.created_by === actor.id && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            await onMutate(`transactions/${t.id}/edit`, {
              version: t.version,
              merchant: f.get("merchant"),
              description: f.get("description"),
              note: f.get("note"),
            });
            onClose();
          }}
        >
          <label>
            ร้านค้า
            <input name="merchant" defaultValue={t.merchant} />
          </label>
          <label>
            รายละเอียด
            <input name="description" defaultValue={t.description} />
          </label>
          <label>
            บันทึก
            <textarea name="note" defaultValue={t.note} />
          </label>
          <button className="button small">แก้ไขรายละเอียด</button>
          <p className="muted">
            ใช้ปุ่มแก้ไขยอด / รายการ เพื่อเปลี่ยนจำนวนเงินและ ledger โดยเก็บประวัติเดิม
          </p>
        </form>
      )}
      {t.type === "SETTLEMENT" &&
        !t.original_id &&
        t.created_by !== actor.id && (
          <button className="button small" onClick={onReceive}>
            ยืนยันรับคืนเข้าบัญชีของฉัน
          </button>
        )}
      <h3>หลักฐานที่คุณมีสิทธิ์ดู</h3>
      {files.map((f) => (
        <a
          className="file-link"
          key={f.id}
          href={`/api/attachments/${f.id}`}
          target="_blank"
          rel="noreferrer"
        >
          <img
            className="evidence-thumb"
            src={`/api/attachments/${f.id}?thumbnail=1`}
            alt="ภาพย่อหลักฐาน"
          />
          <Paperclip size={15} />
          {f.original_filename}
          {f.shared ? " · แชร์สำเนาแล้ว" : ""}
        </a>
      ))}
      {!files.length && <p className="muted">ไม่มีไฟล์ที่เปิดดูได้</p>}
      {t.created_by === actor.id && (
        <label className="upload-label">
          <Paperclip size={18} />
          แนบหลักฐานเพิ่มเติม
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              const f = new FormData();
              f.set("file", file);
              const r = await fetch(`/api/attachments/${t.id}`, {
                method: "POST",
                body: f,
              });
              if (r.ok) {
                toast.success("แนบแล้ว");
                onClose();
              } else toast.error("แนบไฟล์ไม่สำเร็จ");
            }}
          />
        </label>
      )}
      {t.created_by === actor.id && t.visibility === "SHARED" && (
        <label className="upload-label">
          แนบสำเนาที่ปิดบังข้อมูลแล้วเพื่อให้เห็นทั้งสองคน
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void uploadEvidence(f, true);
            }}
          />
        </label>
      )}
      {t.created_by !== actor.id && t.visibility === "SHARED" && (
        <>
          <label>
            ขอให้เจ้าของตรวจสอบ
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
          </label>
          <button
            className="button small"
            disabled={!message.trim()}
            onClick={async () => {
              await onMutate("change-request", {
                transactionId: t.id,
                message,
              });
              onClose();
            }}
          >
            ส่งคำขอ
          </button>
        </>
      )}
      {history.length > 0 && (
        <details>
          <summary>ประวัติการเปลี่ยนแปลง ({history.length})</summary>
          {history.map((h, i) => (
            <p key={i} className="muted">
              {dateLabel(h.created_at)} ·{" "}
              {auditLabels[h.action] || "ปรับปรุงข้อมูล"}
            </p>
          ))}
        </details>
      )}
    </SimpleModal>
  );
}
function CalendarPanel({
  month,
  setMonth,
  daily,
  onDate,
  plans,
  wallets,
}: {
  month: string;
  setMonth: (v: string) => void;
  daily: any[];
  onDate: (d: string) => void;
  plans: any[];
  wallets: any[];
}) {
  const first = new Date(month + "-01T00:00:00Z");
  const count = new Date(
    Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0),
  ).getUTCDate();
  return (
    <section className="panel">
      <div className="panel-header">
        <h2>ปฏิทินการใช้เงิน</h2>
        <input
          type="month"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
        />
      </div>
      <div className="calendar-grid">
        {["อา.", "จ.", "อ.", "พ.", "พฤ.", "ศ.", "ส."].map((d) => (
          <strong key={d}>{d}</strong>
        ))}
        {Array.from({ length: first.getUTCDay() }, (_, i) => (
          <span key={`space-${i}`} />
        ))}
        {Array.from({ length: count }, (_, i) => {
          const date = `${month}-${String(i + 1).padStart(2, "0")}`;
          const day = daily.find((d) => d.day === date);
          const due = plans.filter(
            (p) =>
              occurrences(p.start_date, p.frequency, date, 2000).includes(
                date,
              ) &&
              !p.occurrences?.some((o: any) => o.due_date === date) &&
              (!p.end_date || date <= p.end_date),
          );
          const cardDue = wallets.some(
            (w) =>
              w.type === "CREDIT_CARD" &&
              Number(w.balance) < 0 &&
              Math.min(w.due_day || 0, count) === i + 1,
          );
          return (
            <button
              className={date === bangkokDate() ? "today" : ""}
              key={date}
              onClick={() => onDate(date)}
            >
              <span>{i + 1}</span>
              {day ? (
                <small>{baht(day.expense)}</small>
              ) : (
                <small className="muted">
                  {date <= bangkokDate() ? "ไม่มีรายจ่าย" : ""}
                </small>
              )}
              {Number(day?.income) > 0 && (
                <small className="positive-text">+{baht(day.income)}</small>
              )}
              {(due.length > 0 || cardDue) && (
                <small className="due-label">
                  ครบกำหนด {due.length + (cardDue ? 1 : 0)} รายการ
                </small>
              )}
            </button>
          );
        })}
      </div>
      <p className="muted">
        เลือกวันเพื่อเพิ่มรายการ · เลือกช่วงวันที่ด้านบนให้ครอบคลุมเดือนที่ต้องการดู
      </p>
    </section>
  );
}
function SettingsPanel({
  data,
  storage,
  devices,
  mutate,
  onReload,
  onLogout,
  cycles,
}: {
  data: any;
  storage: any;
  devices: any[];
  mutate: (p: string, b: unknown) => Promise<void>;
  onReload: () => Promise<void>;
  onLogout: () => Promise<void>;
  cycles: any[];
}) {
  const { theme, setTheme } = useTheme();

  const pref = data.profile?.preferences || {};
  async function enablePush() {
    try {
      if (!("Notification" in window) || !("serviceWorker" in navigator))
        throw new Error("อุปกรณ์นี้ไม่รองรับ push บน iOS ให้ติดตั้งบนหน้าจอโฮมก่อน");
      if ((await Notification.requestPermission()) !== "granted")
        throw new Error("ยังไม่ได้อนุญาตการแจ้งเตือน");
      const key = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      if (!key) throw new Error("ยังไม่ได้ตั้งค่า VAPID");
      const registration = await navigator.serviceWorker.ready;
      const base64 = key.replace(/-/g, "+").replace(/_/g, "/");
      const bytes = Uint8Array.from(
        atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "=")),
        (c) => c.charCodeAt(0),
      );
      const sub = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: bytes,
      });
      await api("push", sub.toJSON());
      await mutate("preferences", { ...pref, pushEnabled: true });
      toast.success("ลงทะเบียนอุปกรณ์แล้ว");
    } catch (e) {
      toast.error((e as Error).message);
    }
  }
  return (
    <div className="settings-grid">
      <section className="panel">
        <h2>พื้นที่ของคุณ</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void mutate(
              "profile",
              Object.fromEntries(new FormData(e.currentTarget)),
            );
          }}
        >
          <label>
            ชื่อเล่น
            <input
              name="nickname"
              defaultValue={data.profile.nickname || data.actor.name}
              required
            />
          </label>
          <label>
            สีประจำตัว
            <input
              name="color"
              type="color"
              defaultValue={data.profile.color}
            />
          </label>
          <label>
            ชื่อพื้นที่ของเรา
            <input
              name="householdName"
              defaultValue={data.profile.household_name}
              required
            />
          </label>
          <button className="button small">บันทึกโปรไฟล์</button>
        </form>
        <label>
          ธีม
          <select value={theme} onChange={(e) => setTheme(e.target.value)}>
            <option value="system">ตามอุปกรณ์</option>
            <option value="light">สว่าง</option>
            <option value="dark">มืด</option>
          </select>
        </label>
      </section>
      <section className="panel">
        <h2>รอบการเงิน</h2>
        <details>
          <summary>ประวัติการตั้งค่ารอบ ({cycles.length})</summary>
          {cycles.map((c) => (
            <p key={c.id}>
              เริ่มวันที่ {c.start_day} ·{" "}
              {c.visibility === "SHARED" ? "ร่วมกัน" : "ส่วนตัว"} · มีผล{" "}
              {dateLabel(c.effective_date)}
            </p>
          ))}
        </details>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const d = Object.fromEntries(new FormData(e.currentTarget));
            void mutate("cycle", { ...d, startDay: Number(d.startDay) });
          }}
        >
          <label>
            วันเริ่มรอบ
            <input
              name="startDay"
              type="number"
              min="1"
              max="31"
              defaultValue="1"
              required
            />
          </label>
          <label>
            มุมมอง
            <select name="visibility">
              <option value="PERSONAL">ส่วนตัว</option>
              <option value="SHARED">ร่วมกัน</option>
            </select>
          </label>
          <label>
            วันที่มีผล
            <input
              name="effectiveDate"
              type="date"
              defaultValue={bangkokDate()}
              min={bangkokDate()}
              required
            />
          </label>
          <p className="muted">
            เดือนที่ไม่มีวันที่เลือก ใช้วันสุดท้ายของเดือน ประวัติการตั้งค่าเดิมจะยังถูกเก็บไว้
          </p>
          <button className="button small">บันทึกรอบใหม่</button>
        </form>
      </section>
      <section className="panel">
        <h2>การแจ้งเตือน</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            void mutate("defaults", {
              defaultSplit: [Number(f.get("splitA")), Number(f.get("splitB"))],
            });
          }}
        >
          <h3>สัดส่วนการหารเริ่มต้น</h3>
          <div className="form-grid">
            {["splitA", "splitB"].map((key, i) => (
              <label key={key}>
                {data.members[i]?.nickname ||
                  data.members[i]?.name ||
                  `คนที่ ${i + 1}`}{" "}
                (%)
                <input
                  name={key}
                  type="number"
                  min="0"
                  max="100"
                  required
                  defaultValue={pref.defaultSplit?.[i] ?? 50}
                />
              </label>
            ))}
          </div>
          <button className="button secondary small">บันทึกสัดส่วน</button>
        </form>
        <button className="button secondary small" onClick={enablePush}>
          <Bell size={16} />
          เปิด push บนอุปกรณ์นี้
        </button>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            void mutate("preferences", {
              quietStart: Number(f.get("quietStart")),
              quietEnd: Number(f.get("quietEnd")),
              pushEnabled: f.get("pushEnabled") === "on",
              disabledTypes: f.getAll("disabledTypes"),
            });
          }}
        >
          <label className="checkbox-label">
            <input
              name="pushEnabled"
              type="checkbox"
              defaultChecked={pref.pushEnabled}
            />
            อนุญาต push
          </label>
          <div className="form-grid">
            <label>
              งดแจ้งเตือนตั้งแต่ (ชั่วโมง)
              <input
                name="quietStart"
                type="number"
                min="0"
                max="23"
                defaultValue={pref.quietStart ?? 22}
              />
            </label>
            <label>
              ถึง (ชั่วโมง)
              <input
                name="quietEnd"
                type="number"
                min="0"
                max="23"
                defaultValue={pref.quietEnd ?? 7}
              />
            </label>
          </div>
          <p className="muted">เลือกประเภทที่ต้องการปิด</p>
          {[
            ["BUDGET", "งบประมาณ"],
            ["RECURRING", "ค่าใช้จ่ายประจำ"],
            ["LOW_FUND", "เงินกองกลาง"],
            ["SPLIT_CHANGED", "การหารเงินเปลี่ยนแปลง"],
            ["SETTLEMENT", "การชำระคืน"],
            ["CREDIT_CARD", "บัตรเครดิต"],
            ["GOAL_REACHED", "เป้าหมายสำเร็จ"],
          ].map(([v, label]) => (
            <label className="checkbox-label" key={v}>
              <input
                name="disabledTypes"
                type="checkbox"
                value={v}
                defaultChecked={pref.disabledTypes?.includes(v)}
              />
              {label}
            </label>
          ))}
          <button className="button small">บันทึกการแจ้งเตือน</button>
        </form>
        <button
          className="text-button"
          onClick={async () => {
            await mutate("push-test", {});
            toast.info("เพิ่มเข้าคิวแล้ว จะส่งเมื่อ cron ทำงานและพ้นช่วงเงียบ");
          }}
        >
          ทดสอบการแจ้งเตือน
        </button>
        <p className="muted">
          อุปกรณ์ที่ลงทะเบียน {devices.length} เครื่อง · push ซ่อนรายละเอียดการเงินเสมอ
        </p>
        {devices.map((device, i) => (
          <div className="report-row" key={device.id}>
            <span>
              อุปกรณ์ {i + 1} · {dateLabel(device.created_at)}
            </span>
            <button
              className="text-button"
              onClick={() => void mutate("push", { deviceId: device.id })}
            >
              ยกเลิกอุปกรณ์นี้
            </button>
          </div>
        ))}
        <button
          className="text-button"
          onClick={async () => {
            await api("push", { remove: true });
            await onReload();
          }}
        >
          ยกเลิกทุกอุปกรณ์
        </button>
      </section>
      <section className="panel">
        <h2>ข้อมูลและความเป็นส่วนตัว</h2>
        <p>
          สลิปของคุณ {storage?.files || 0} ไฟล์ ·{" "}
          {(Number(storage?.bytes || 0) / 1024 / 1024).toFixed(2)} MB
        </p>
        <p className="muted">
          เพดานรับไฟล์รวมที่ตั้งไว้{" "}
          {(Number(storage?.quota || 900000000) / 1024 / 1024).toFixed(0)} MB ·
          เป็นเพดานของแอป ไม่ใช่ตัววัดโควตาผู้ให้บริการ
        </p>
        {storage?.nearLimit && (
          <p className="notice">
            พื้นที่เก็บหลักฐานรวมใกล้ถึงเพดานที่ตั้งไว้แล้ว ระบบจะไม่ลบไฟล์เก่าอัตโนมัติ
          </p>
        )}
        <p className="muted">ระบบหยุดรับไฟล์เมื่อถึงเพดานที่ตั้งไว้ และไม่ลบสลิปเก่าอัตโนมัติ</p>
        <a
          download
          className="button secondary small"
          href="/api/export?format=xlsx"
        >
          <Download size={16} />
          ส่งออกข้อมูลที่มีสิทธิ์
        </a>
        <p className="notice">
          ออกจากระบบจะลบร่างออฟไลน์และข้อมูลส่วนตัวที่เก็บบนอุปกรณ์นี้
        </p>
        <button className="button secondary small" onClick={onLogout}>
          <LogOut size={16} />
          ออกจากระบบ
        </button>
      </section>
    </div>
  );
}
