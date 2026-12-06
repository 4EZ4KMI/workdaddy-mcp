"""Передача оплат в WorkDaddy по API (Python 3.9+, только стандартная библиотека).

WORKDADDY_API_KEY — ключ проекта из кабинета (вкладка «Подключение»). Храните его только на сервере.
"""

from __future__ import annotations

import json
import os
import urllib.error
import urllib.request

API = "https://api.workdaddy.ru/v1"
KEY = os.environ.get("WORKDADDY_API_KEY", "")


def _call(path: str, body: dict) -> dict:
    req = urllib.request.Request(
        API + path,
        data=json.dumps({k: v for k, v in body.items() if v is not None}).encode(),
        headers={"Authorization": f"Bearer {KEY}", "Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=10) as r:
            return {"http": r.status, **json.load(r)}
    except urllib.error.HTTPError as e:  # 400/401/404/409 — ответ с пояснением
        if e.code >= 500:
            raise  # повторите позже: запросы идемпотентны
        return {"http": e.code, **json.load(e)}


def report_payment(payment_id: str, amount_kopecks: int, pk_click: str | None = None,
                   customer_id: str | None = None, paid_at_iso: str | None = None) -> dict:
    """Оплата. payment_id — номер платежа в платёжке (тот же, что в её уведомлении)."""
    return _call("/conversions", {
        "external_id": payment_id,
        "event": "sale",
        "amount": amount_kopecks,
        "click_id": pk_click,
        "customer_id": customer_id,
        "occurred_at": paid_at_iso,
    })


def report_refund(payment_id: str, amount_kopecks: int | None = None, refund_id: str | None = None) -> dict:
    """Возврат: без суммы — весь платёж; с суммой и refund_id — частичный."""
    return _call("/conversions/refund", {
        "external_id": payment_id,
        "amount": amount_kopecks,
        "refund_id": refund_id,
    })


if __name__ == "__main__":
    import sys
    import time

    # до модерации проекта ответ — status: "test_ok"; с меткой тестовой оплаты — status: "test"
    print(report_payment(f"test-{int(time.time())}", 99000,
                         pk_click=sys.argv[1] if len(sys.argv) > 1 else None, customer_id="user_42"))
