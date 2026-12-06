// Метка партнёра в платеже ЮKassa: WorkDaddy прочитает её из уведомления payment.succeeded.
// Адрес HTTP-уведомлений в кабинете ЮKassa — тот, что выдал WorkDaddy (он перешлёт уведомление вашему обработчику).

import { randomUUID } from "node:crypto";

const SHOP_ID = process.env.YOOKASSA_SHOP_ID;
const SECRET = process.env.YOOKASSA_SECRET_KEY;

/**
 * pkClick — метка из cookie _wd_click (её ставит пиксель WorkDaddy) или сохранённая при регистрации.
 * userId — ваш id клиента: по нему засчитаются продления.
 */
export async function createPayment({ amountRub, description, returnUrl, pkClick, userId }) {
  const res = await fetch("https://api.yookassa.ru/v3/payments", {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${SHOP_ID}:${SECRET}`).toString("base64")}`,
      "Idempotence-Key": randomUUID(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: { value: amountRub.toFixed(2), currency: "RUB" },
      capture: true,
      confirmation: { type: "redirect", return_url: returnUrl },
      description,
      metadata: {
        ...(pkClick ? { pk_click: pkClick } : {}),
        pk_customer: String(userId),
      },
    }),
  });
  return res.json();
}

/** Достать метку из cookie запроса (Express / Node http). */
export function pkClickFromCookie(cookieHeader = "") {
  const m = cookieHeader.match(/(?:^|;\s*)_wd_click=([^;]+)/);
  return m ? decodeURIComponent(m[1]) : undefined;
}
