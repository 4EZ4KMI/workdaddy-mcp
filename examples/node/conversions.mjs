// Передача оплат в WorkDaddy по API (Node.js 18+, без зависимостей).
// WORKDADDY_API_KEY — ключ проекта из кабинета (вкладка «Подключение»). Храните его только на сервере.

const API = "https://api.workdaddy.ru/v1";
const KEY = process.env.WORKDADDY_API_KEY;

async function call(path, body) {
  const res = await fetch(`${API}${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (res.status >= 500) throw new Error(`WorkDaddy ${res.status}`); // повторите позже: запросы идемпотентны
  return { http: res.status, ...data };
}

/**
 * Первая оплата клиента. pkClick — метка из ?pk_click= (или cookie _wd_click), которую вы сохранили при визите.
 * paymentId — номер платежа в платёжке: тот же придёт в её уведомлении, и оплата засчитается один раз.
 */
export function reportPayment({ paymentId, amountKopecks, pkClick, customerId, paidAt }) {
  return call("/conversions", {
    external_id: paymentId,
    event: "sale",
    amount: amountKopecks,
    click_id: pkClick,
    customer_id: customerId,
    occurred_at: paidAt?.toISOString(),
  });
}

/** Продление подписки: только ваш id клиента, без метки. */
export function reportRenewal({ paymentId, amountKopecks, customerId }) {
  return call("/conversions", {
    external_id: paymentId,
    event: "sale",
    amount: amountKopecks,
    customer_id: customerId,
  });
}

/** Возврат всего платежа: начисление партнёра отменяется (пока идёт холд). */
export function reportRefund(paymentId) {
  return call("/conversions/refund", { external_id: paymentId });
}

/** Частичный возврат: начисление уменьшается пропорционально. refundId — ваш id операции возврата. */
export function reportPartialRefund(paymentId, amountKopecks, refundId) {
  return call("/conversions/refund", {
    external_id: paymentId,
    amount: amountKopecks,
    refund_id: refundId,
  });
}

// Пример: node conversions.mjs <pk_click>
if (import.meta.url === `file://${process.argv[1]}`) {
  const r = await reportPayment({
    paymentId: `test-${Date.now()}`,
    amountKopecks: 99000,
    pkClick: process.argv[2],
    customerId: "user_42",
  });
  // до модерации проекта ответ — status: "test_ok"; с меткой тестовой оплаты — status: "test"
  console.log(r);
}
