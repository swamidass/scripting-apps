"""Private temperature relay for a Pit Boss grill. No appliance control routes."""
import asyncio
import os
import secrets
import time
from aiohttp import web
from pytboss import HttpConnection, PitBoss, WebSocketConnection


def readings(state, model, count, now):
    if state.get("moduleIsOn") is False or "isFahrenheit" not in state:
        return []
    unit = "F" if state["isFahrenheit"] else "C"
    result = []
    keys = [("grill", "Chamber", "grillTemp", "grillSetTemp")]
    if state.get("grillTemp") is None:
        keys = [("smoker", "Chamber", "smokerActTemp", "grillSetTemp")]
    for i in range(1, min(count, 4) + 1):
        if not state.get(f"err{i}"):
            keys.append((f"probe{i}", f"Probe {i}", f"p{i}Temp", f"p{i}Target"))
    for key, label, field, target in keys:
        value = state.get(field)
        if type(value) not in (int, float) or value == 960:
            continue
        row = dict(id=f"{model}/{key}", name=f"{model} · {label}",
                   unit=unit, value=value, at=now)
        goal = state.get(target)
        if type(goal) in (int, float) and 0 < goal < 960:
            row["target"] = goal
        result.append(row)
    return result


def make_app(token, factory, model):
    if len(token) < 32 or not token.isascii():
        raise ValueError("Set a random COOKHUB_TOKEN with at least 32 ASCII characters")
    app = web.Application(client_max_size=1024)
    lock = asyncio.Lock()
    boss = None
    cache, checked = None, None

    async def stop():
        nonlocal boss
        old, boss = boss, None
        if old is not None:
            try:
                await asyncio.wait_for(old.stop(), timeout=2)
            except Exception:
                pass

    async def read(request):
        nonlocal boss, cache, checked
        auth = request.headers.get("Authorization", "")
        if not secrets.compare_digest(auth.encode(), ("Bearer " + token).encode()):
            raise web.HTTPUnauthorized()
        async with lock:
            if checked is None or time.monotonic() - checked >= 15:
                try:
                    async with asyncio.timeout(11):
                        if boss is None:
                            boss = factory()
                            await boss.start()
                        state = await boss.get_state()
                        if not state:
                            raise RuntimeError("Empty response")
                        cache = readings(state, model, boss.spec.meat_probes, int(time.time()))
                        checked = time.monotonic()
                except Exception as exc:
                    print("Grill unavailable:", type(exc).__name__, flush=True)
                    await stop()
                    raise web.HTTPServiceUnavailable() from None
            return web.json_response({"readings": cache}, headers={"Cache-Control": "no-store"})

    async def shutdown(_):
        await stop()

    app.router.add_get("/v1/readings", read, allow_head=False)
    app.on_cleanup.append(shutdown)
    return app


if __name__ == "__main__":
    model = os.environ["PITBOSS_MODEL"].strip()
    host = os.getenv("PITBOSS_HOST", "").strip()
    device = os.getenv("PITBOSS_ID", "").strip()
    if bool(host) == bool(device):
        raise ValueError("Set exactly one of PITBOSS_HOST or PITBOSS_ID")

    def factory():
        connection = HttpConnection(host) if host else WebSocketConnection(device)
        return PitBoss(connection, model, password=os.getenv("PITBOSS_PASSWORD", ""))

    web.run_app(make_app(os.environ["COOKHUB_TOKEN"], factory, model),
                host="0.0.0.0", port=8080, access_log=None)
