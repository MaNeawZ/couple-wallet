"use client";
import { useEffect, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import {
  X,
  Upload,
  ScanLine,
  LoaderCircle,
  Camera,
  ShieldCheck,
} from "lucide-react";
import { api, typeLabels } from "@/lib/client";
import { drafts } from "@/lib/drafts";
import { toast } from "sonner";
import type { SlipResult } from "@/modules/ocr/parser";
import { useModalFocus } from "./use-modal-focus";
type Fields = {
  type: string;
  amount: string;
  adjustmentDirection: string;
  walletId: string;
  destinationWalletId: string;
  categoryId: string;
  visibility: string;
  merchant: string;
  description: string;
  note: string;
  transactionDate: string;
  splitA: string;
  splitB: string;
  splitMode: string;
  originalId: string;
};
export function TransactionForm({
  data,
  onClose,
  onSaved,
  initial = {},
  recurring,
  initialFiles = [],
}: {
  data: any;
  onClose: () => void;
  onSaved: () => void;
  initial?: Record<string, any>;
  recurring?: any;
  initialFiles?: File[];
}) {
  const modalFocus = useModalFocus();
  const [busy, setBusy] = useState(false),
    [progress, setProgress] = useState<number | null>(null),
    [files, setFiles] = useState<File[]>(initialFiles.slice(0, 1)),
    [queue, setQueue] = useState<File[]>(initialFiles.slice(1)),
    [ocr, setOcr] = useState<SlipResult | null>(null),
    [preview, setPreview] = useState(""),
    [savedId, setSavedId] = useState("");
  const [createdAt] = useState(() => Date.now());
  const [suggestion, setSuggestion] = useState<any>(null),
    [potential, setPotential] = useState(false),
    [accepted, setAccepted] = useState(false);
  const abort = useRef<AbortController | null>(null);
  const key = useRef(crypto.randomUUID());
  const {
    register,
    control,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<Fields>({
    defaultValues: {
      type: recurring ? "EXPENSE" : initial.type || "EXPENSE",
      amount: initial.amount || recurring?.amount || "",
      adjustmentDirection: initial.adjustment_direction || "INCREASE",
      walletId:
        initial.wallet_id ||
        recurring?.wallet_id ||
        data.wallets.find(
          (w: any) => !w.archived && w.owner_id === data.actor.id,
        )?.id ||
        "",
      destinationWalletId: initial.destination_wallet_id || "",
      categoryId: initial.category_id || recurring?.category_id || "",
      visibility: initial.visibility || recurring?.visibility || "PERSONAL",
      merchant: initial.merchant || "",
      description: initial.description || recurring?.name || "",
      note: initial.note || "",
      transactionDate:
        initial.date ||
        (initial.transaction_date
          ? new Date(new Date(initial.transaction_date).getTime() + 7 * 3600000)
              .toISOString()
              .slice(0, 16)
          : null) ||
        new Date(createdAt + 7 * 3600000).toISOString().slice(0, 16),
      splitA:
        initial.split_amounts?.[data.members[0]?.id] ||
        String(data.profile?.preferences?.defaultSplit?.[0] ?? 50),
      splitB:
        initial.split_amounts?.[data.members[1]?.id] ||
        String(data.profile?.preferences?.defaultSplit?.[1] ?? 50),
      splitMode:
        initial.split_amounts && Object.keys(initial.split_amounts).length
          ? "AMOUNT"
          : "PERCENT",
      originalId: initial.original_id || "",
    },
  });
  const [type, visibility, walletId, splitMode, merchant, destinationWalletId] =
    useWatch({
      control,
      name: [
        "type",
        "visibility",
        "walletId",
        "splitMode",
        "merchant",
        "destinationWalletId",
      ],
    });
  const forceShared =
    data.wallets.some(
      (w: any) =>
        (w.id === walletId || w.id === destinationWalletId) &&
        w.type === "SHARED_FUND",
    ) || ["CONTRIBUTION", "FUND_WITHDRAWAL", "SETTLEMENT"].includes(type);
  useEffect(() => {
    if (forceShared) setValue("visibility", "SHARED");
  }, [forceShared, setValue]);
  useEffect(() => {
    if (!merchant.trim()) {
      setSuggestion(null);
      return;
    }
    const timer = setTimeout(() => {
      void api(
        `suggestions?merchant=${encodeURIComponent(merchant)}&view=${visibility}`,
      )
        .then(setSuggestion)
        .catch(() => {});
    }, 400);
    return () => clearTimeout(timer);
  }, [merchant, visibility]);
  const transfer = [
    "TRANSFER",
    "CONTRIBUTION",
    "FUND_WITHDRAWAL",
    "CREDIT_CARD_PAYMENT",
  ].includes(type);
  useEffect(() => {
    if (!files[0]) return;
    const url = URL.createObjectURL(files[0]);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [files]);
  useEffect(
    () => () => {
      abort.current?.abort();
    },
    [],
  );
  useEffect(() => {
    const keydown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) onClose();
    };
    document.addEventListener("keydown", keydown);
    return () => document.removeEventListener("keydown", keydown);
  }, [onClose, busy]);
  async function readSlip() {
    if (!files[0] || progress !== null) return;
    const controller = new AbortController();
    abort.current = controller;
    setProgress(0);
    try {
      const { browserOcr } = await import("@/modules/ocr/browser");
      const result = await browserOcr.read(
        files[0],
        setProgress,
        controller.signal,
      );
      setOcr(result);
      if (result.amount) setValue("amount", result.amount);
      if (result.recipient) setValue("merchant", result.recipient);
      if (result.date) setValue("transactionDate", result.date.slice(0, 16));
      toast.info("ตรวจสอบจำนวนเงิน วันเวลา และผู้รับก่อนบันทึกทุกครั้ง");
    } catch (e) {
      if ((e as Error).name !== "AbortError")
        toast.error("อ่านสลิปไม่ได้ คุณยังกรอกข้อมูลเองได้");
    } finally {
      setProgress(null);
    }
  }
  async function submit(values: Fields) {
    setBusy(true);
    try {
      const { sha256 } = await import("@/modules/ocr/browser");
      const payload: Record<string, unknown> = {
        type: values.type,
        amount: values.amount,
        adjustmentDirection: values.adjustmentDirection,
        walletId: values.walletId,
        visibility: values.visibility,
        merchant: values.merchant,
        description: values.description,
        note: values.note,
        transactionDate: new Date(
          values.transactionDate + ":00+07:00",
        ).toISOString(),
        idempotencyKey: key.current,
        splitWeights: [Number(values.splitA), Number(values.splitB)],
      };
      if (values.categoryId) payload.categoryId = values.categoryId;
      if (transfer) payload.destinationWalletId = values.destinationWalletId;
      if (values.originalId) payload.originalId = values.originalId;
      if (values.splitMode === "AMOUNT")
        payload.splitAmounts = [values.splitA, values.splitB];
      if (files[0]) payload.imageHash = await sha256(files[0]);
      if (ocr?.bankCode) payload.bankCode = ocr.bankCode;
      if (ocr?.reference) payload.reference = ocr.reference;
      if (ocr?.qrPayload) payload.qrHash = await sha256(ocr.qrPayload);
      if (!navigator.onLine) {
        if (files.length)
          throw new Error("กรุณาบันทึกร่างโดยยังไม่แนบไฟล์ แล้วแนบสลิปเมื่อออนไลน์");
        await drafts.drafts.put({
          id: key.current,
          userId: data.actor.id,
          payload,
          createdAt: Date.now(),
        });
        toast.success("บันทึกร่างบนอุปกรณ์นี้แล้ว ยังไม่ได้ส่งเข้าระบบ");
        onClose();
        return;
      }
      if (!savedId) {
        const dup = await api("duplicate", {
          imageHash: payload.imageHash,
          qrHash: payload.qrHash,
          reference: payload.reference,
          bankCode: payload.bankCode,
          amount: payload.amount,
          date: values.transactionDate.slice(0, 10),
          merchant: values.merchant,
          excludeId: initial.id,
        });
        if (dup.duplicate) throw new Error(dup.message);
        if (dup.potential && !accepted) {
          setPotential(true);
          throw new Error(
            "มีรายการจำนวนเงิน วัน และร้านค้าตรงกัน กรุณาตรวจสอบและยืนยันด้านล่าง",
          );
        }
      }
      const result = savedId
        ? { id: savedId }
        : await api(
            recurring
              ? `plans/${recurring.id}/confirm`
              : initial.id
                ? `transactions/${initial.id}/replace`
                : "transactions",
            recurring
              ? { ...payload, dueDate: recurring.next_due }
              : initial.id
                ? { ...payload, version: initial.version }
                : payload,
          );
      const id = result.transaction_id || result.id;
      setSavedId(id);
      for (const file of files) {
        const form = new FormData();
        form.set("file", file);
        const response = await fetch(`/api/attachments/${id}`, {
          method: "POST",
          body: form,
        });
        if (!response.ok) {
          const r = await response.json();
          throw new Error(
            `บันทึกรายการแล้ว แต่แนบสลิปไม่สำเร็จ: ${r.error?.message || "ลองแนบอีกครั้ง"}`,
          );
        }
      }
      toast.success("บันทึกรายการเรียบร้อย");
      onSaved();
      if (queue.length) {
        setFiles(queue.slice(0, 1));
        setQueue(queue.slice(1));
        setSavedId("");
        setPotential(false);
        setAccepted(false);
        key.current = crypto.randomUUID();
        setOcr(null);
        setValue("amount", "");
        setValue("merchant", "");
        setValue("description", "");
        toast.info("ตรวจสอบสลิปใบถัดไปก่อนบันทึก");
      } else onClose();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="modal-backdrop">
      <section
        ref={modalFocus}
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="transaction-title"
      >
        <header>
          <div>
            <span className="eyebrow">เก็บเรื่องราวการใช้จ่าย</span>
            <h2 id="transaction-title">
              {recurring ? "ยืนยันค่าใช้จ่ายประจำ" : "เพิ่มรายการใหม่"}
            </h2>
          </div>
          <button
            className="icon-button"
            aria-label="ปิด"
            disabled={busy}
            onClick={onClose}
          >
            <X />
          </button>
        </header>
        <form
          onSubmit={(e) => {
            void handleSubmit(submit)(e);
          }}
        >
          <div className="form-grid">
            <label>
              ประเภทรายการ
              <select {...register("type")}>
                {Object.entries(typeLabels).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            <label>
              การมองเห็น
              <select {...register("visibility")} disabled={forceShared}>
                <option value="PERSONAL">ส่วนตัว · ฉันเห็นคนเดียว</option>
                <option value="SHARED">ร่วมกัน · เห็นทั้งสองคน</option>
              </select>
            </label>
          </div>
          {visibility === "SHARED" && (
            <p className="notice">
              <ShieldCheck size={16} />
              รายละเอียดรายการจะเห็นทั้งสองคน รูปสลิปต้นฉบับยังเห็นเฉพาะคุณ
            </p>
          )}
          {type === "ADJUSTMENT" && (
            <label>
              ปรับยอด
              <select {...register("adjustmentDirection")}>
                <option value="INCREASE">เพิ่มยอดคงเหลือ</option>
                <option value="DECREASE">ลดยอดคงเหลือ</option>
              </select>
            </label>
          )}
          <label className="amount-field">
            จำนวนเงิน (บาท)
            <input
              autoFocus
              className={ocr && ocr.confidence < 85 ? "low-confidence" : ""}
              inputMode="decimal"
              placeholder="0.00"
              {...register("amount", {
                required: true,
                pattern: /^\d+(\.\d{1,2})?$/,
              })}
            />
            {errors.amount && (
              <small className="error">กรอกจำนวนเงินที่ถูกต้อง</small>
            )}
          </label>
          <div className="form-grid">
            <label>
              กระเป๋า{transfer ? "ต้นทาง" : "ที่ใช้"}
              <select {...register("walletId", { required: true })}>
                <option value="">เลือกกระเป๋า</option>
                {data.wallets
                  .filter((w: any) => !w.archived)
                  .map((w: any) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
              </select>
            </label>
            {transfer ? (
              <label>
                กระเป๋าปลายทาง
                <select
                  {...register("destinationWalletId", { required: transfer })}
                >
                  <option value="">เลือกกระเป๋า</option>
                  {data.wallets
                    .filter((w: any) => !w.archived && w.id !== walletId)
                    .map((w: any) => (
                      <option key={w.id} value={w.id}>
                        {w.name}
                      </option>
                    ))}
                </select>
              </label>
            ) : (
              <label>
                หมวดหมู่
                <select {...register("categoryId")}>
                  <option value="">ไม่ระบุหมวดหมู่</option>
                  {data.categories
                    .filter(
                      (c: any) =>
                        !c.archived &&
                        (visibility !== "SHARED" || c.visibility === "SHARED"),
                    )
                    .map((c: any) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                </select>
              </label>
            )}
          </div>
          <div className="form-grid">
            <label>
              ร้านค้า / ผู้รับ
              <input
                className={ocr && ocr.confidence < 85 ? "low-confidence" : ""}
                {...register("merchant")}
                maxLength={200}
              />
            </label>
            <label>
              วันเวลา (ไทย)
              <input
                type="datetime-local"
                className={ocr && ocr.confidence < 85 ? "low-confidence" : ""}
                {...register("transactionDate", { required: true })}
              />
            </label>
          </div>
          {suggestion && (
            <div className="notice">
              ร้านค้านี้เคยใช้หมวดหมู่และกระเป๋านี้
              <button
                type="button"
                className="text-button"
                onClick={() => {
                  if (suggestion.category_id)
                    setValue("categoryId", suggestion.category_id);
                  setValue("walletId", suggestion.wallet_id);
                }}
              >
                ใช้คำแนะนำ
              </button>
            </div>
          )}
          <label>
            รายละเอียด
            <input {...register("description")} maxLength={500} />
          </label>
          <label>
            บันทึกเพิ่มเติม
            <textarea {...register("note")} maxLength={2000} rows={2} />
          </label>
          {(type === "REFUND" ||
            (type === "SETTLEMENT" && initial.original_id)) && (
            <label>
              รหัสรายจ่ายต้นทาง
              <input
                {...register("originalId", { required: true })}
                placeholder="รหัส UUID ของรายจ่ายที่ต้องการคืนเงิน"
              />
            </label>
          )}
          {type === "EXPENSE" &&
            visibility === "SHARED" &&
            data.wallets.find((w: any) => w.id === walletId)?.type !==
              "SHARED_FUND" && (
              <fieldset>
                <legend>แบ่งความรับผิดชอบ</legend>
                <label>
                  รูปแบบ
                  <select {...register("splitMode")}>
                    <option value="PERCENT">สัดส่วน · 50:50 หรือกำหนดเอง</option>
                    <option value="AMOUNT">จำนวนเงิน (บาท)</option>
                  </select>
                </label>
                <div className="form-grid">
                  {["splitA", "splitB"].map((field, i) => (
                    <label key={field}>
                      {data.members[i]?.nickname ||
                        data.members[i]?.name ||
                        `คนที่ ${i + 1}`}{" "}
                      ({splitMode === "AMOUNT" ? "บาท" : "ส่วน"})
                      <input
                        type="number"
                        min="0"
                        step={splitMode === "AMOUNT" ? "0.01" : "1"}
                        {...register(field as "splitA" | "splitB", {
                          required: true,
                        })}
                      />
                    </label>
                  ))}
                </div>
                <small className="muted">
                  เศษสตางค์ที่หารไม่ลงตัวจัดให้คนที่สองตามลำดับบัญชี
                </small>
              </fieldset>
            )}
          <div className="slip-upload">
            <label className="upload-label">
              <Upload size={20} />
              <span>
                แนบสลิป / เลือกหลายรูป
                <small>
                  JPEG, PNG, WebP ไม่เกิน 3 MB ต่อรูป · ตรวจและบันทึกแยกทีละใบ
                </small>
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple={!initial.id && !recurring}
                disabled={progress !== null || busy}
                onChange={(e) => {
                  const selected = Array.from(e.target.files || []).slice(
                    0,
                    initial.id || recurring ? 1 : 10,
                  );
                  setFiles(selected.slice(0, 1));
                  setQueue(selected.slice(1));
                  setOcr(null);
                }}
              />
            </label>
            <label className="camera-button">
              <Camera size={18} />
              <span>ถ่ายรูป</span>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={(e) => {
                  setFiles(Array.from(e.target.files || []));
                  setQueue([]);
                  setOcr(null);
                }}
              />
            </label>
            {preview && (
              <div className="slip-preview">
                <img src={preview} alt="สลิปที่เลือก" />
                <div>
                  <p>
                    {queue.length
                      ? `เหลืออีก ${queue.length} ใบหลังจากใบนี้`
                      : "ตรวจสอบสลิปก่อนบันทึก"}
                  </p>
                  <button
                    type="button"
                    className="button secondary"
                    disabled={progress !== null}
                    onClick={readSlip}
                  >
                    <ScanLine size={16} />
                    {progress !== null
                      ? `กำลังอ่าน ${Math.round(progress * 100)}%`
                      : "อ่านข้อมูลจากสลิป"}
                  </button>
                  {progress !== null && (
                    <button
                      type="button"
                      className="text-button"
                      onClick={() => abort.current?.abort()}
                    >
                      ยกเลิกการอ่าน
                    </button>
                  )}
                </div>
              </div>
            )}
            {ocr && (
              <p className="notice">
                ความมั่นใจ OCR {Math.round(ocr.confidence)}% ·{" "}
                {ocr.confidence < 85
                  ? "ควรตรวจทุกช่องเป็นพิเศษ"
                  : "ตรวจสอบข้อมูลก่อนยืนยัน"}{" "}
                · การอ่านสลิปไม่ยืนยันความแท้จริง
              </p>
            )}
          </div>
          {potential && (
            <label className="checkbox-label notice">
              <input
                type="checkbox"
                checked={accepted}
                onChange={(e) => setAccepted(e.target.checked)}
              />
              ตรวจสอบแล้ว นี่เป็นคนละรายการกับที่เคยบันทึก
            </label>
          )}
          <footer>
            <button
              type="button"
              className="button secondary"
              onClick={onClose}
              disabled={busy}
            >
              ยกเลิก
            </button>
            <button className="button" disabled={busy || progress !== null}>
              {busy ? <LoaderCircle className="spin" size={18} /> : null}
              {savedId
                ? "ลองแนบสลิปอีกครั้ง"
                : navigator.onLine
                  ? "ยืนยันบันทึกรายการ"
                  : "บันทึกร่างออฟไลน์"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}
