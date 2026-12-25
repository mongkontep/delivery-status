// "ลองกับ API จริง": type a provider's keys, enter real tracking numbers and see what comes back.
//   In the browser  for APIs that allow calls from web pages (CORS): the keys go straight to that API
//   Local server    for the rest, through `npm run playground` (/api/track on this machine); the keys
//                   typed here go only to localhost, or leave them empty to use .env.local
// Keys are kept in memory only: nothing is saved, and closing the tab forgets them.
import React, { useEffect, useMemo, useState } from "react";
import { DeliveryStatus } from "../src/index.js";
import { createTracker } from "../src/server.js";
import { ENV_PROVIDERS } from "../src/providers/env.js";
import { getCarrier } from "../src/core.js";
import { tr } from "./i18n.jsx";

const BASE = import.meta.env.BASE_URL;

/** APIs whose CORS headers let a web page call them (checked with a preflight, October 2026). */
const BROWSER_OK = new Set(["thailandPost", "lazada", "trackingMore", "track123", "ship24"]);

/** Provider name for the menu; the English page drops the Thai part of "Thailand Post (ไปรษณีย์ไทย)". */
const titleOf = (p) => tr(p.title, p.title.replace(/\s*\([^)]*[ก-๙][^)]*\)/, ""));

const MARKETPLACES = new Set(["shopee", "lazada", "tiktokShop"]);

const KIND_LABEL = { carrier: tr("API ของขนส่ง", "Carrier API"), marketplace: "Marketplace", post: tr("ไปรษณีย์", "Post"), aggregator: "Aggregator" };

const ERROR_HINTS = {
  not_found: tr("ไม่พบเลขนี้ (เลขผิด ยังไม่เข้าระบบ หรือไม่ใช่พัสดุของบัญชีนี้)", "number not found (wrong number, not in the system yet, or not a parcel of this account)"),
  unsupported: tr("provider นี้ไม่รองรับขนส่งของเลขนี้ ลองเลือกขนส่งที่ป้าย", "this provider does not support this number's carrier. Try picking the carrier on the chip"),
  invalid: tr("รูปแบบเลขไม่ถูกต้อง", "the number format is not valid"),
  provider_error: tr("เรียก API ไม่สำเร็จ ดูรายละเอียดด้านล่าง", "the API call failed. See the details below"),
};

/** The carrier's own API, if the package has one. */
const OWN_API = { "thailand-post": "thailandPost", flash: "flash", ninjavan: "ninjaVan", jt: "jt", "dhl-ecommerce": "dhlEcommerce" };

/** Providers that can track this carrier, cheapest first (marketplaces left out: they need an order id). */
const providersFor = (carrierId) => {
  const c = getCarrier(carrierId);
  if (!c) return [];
  const names = [
    OWN_API[c.id],
    c.eTrackings && "eTrackings",
    c.trackingMore && "trackingMore",
    c.track17 && "track17",
    c.track123 && "track123",
    c.afterShip && "afterShip",
    "ship24",
  ].filter(Boolean);
  return names.map((n) => ENV_PROVIDERS.find((p) => p.name === n));
};

/** "eTrackings ไม่รองรับ ไปรษณีย์ไทย ลองเลือก provider: Thailand Post, …" */
const UnsupportedHint = ({ shipment, provider, onPick }) => {
  const carrier = getCarrier(shipment.carrier);
  const short = provider.title.replace(/\s*\(.*\)$/, "");
  if (!carrier) return <span className="tester-detail">{tr("ไม่รู้ว่าเลขนี้เป็นขนส่งไหน เลือกขนส่งที่ป้ายของเลข แล้วกดตรวจอีกครั้ง", "We cannot tell which carrier this number belongs to. Pick the carrier on the number's chip and track again.")}</span>;
  const others = providersFor(carrier.id).filter((p) => p.name !== provider.name);
  return (
    <span className="tester-detail">
      {tr(
        <>
          เลขนี้เป็นของ {carrier.th} ซึ่ง {short} ไม่รองรับ (ไม่เสียโควตา เพราะไม่ได้ส่งไป)
        </>,
        <>
          This number belongs to {carrier.en}, which {short} does not support. (No quota used, because it was not sent.)
        </>,
      )}
      {others.length > 0 && (
        <>
          {" "}
          {tr("ลองเลือก provider:", "Try another provider:")}{" "}
          {others.map((p, i) => (
            <React.Fragment key={p.name}>
              {i > 0 && ", "}
              <button type="button" className="tester-pick" onClick={() => onPick(p.name)}>
                {p.title.replace(/\s*\(.*\)$/, "")}
              </button>
            </React.Fragment>
          ))}
        </>
      )}
    </span>
  );
};

/** What came back, per number: enough to tell whether the keys work. */
const Raw = ({ result, provider, onPick }) => {
  if (!result) return null;
  if (result.error) {
    return (
      <div className="tester-raw tester-raw--bad">
        <b>{tr("เรียกไม่สำเร็จ", "The call failed")}</b>
        <pre className="json">{result.error}</pre>
      </div>
    );
  }
  return (
    <div className="tester-raw">
      <dl className="formats compact">
        {result.shipments.map((s) => (
          <div key={s.number}>
            <dt>{s.number}</dt>
            <dd>
              {s.error ? (
                <span className="hint bad">
                  {s.error}: {s.error === "unsupported" ? tr("provider นี้ไม่รองรับขนส่งของเลขนี้", "this provider does not support this number's carrier") : ERROR_HINTS[s.error]}
                  {s.error === "unsupported" && <UnsupportedHint shipment={s} provider={provider} onPick={onPick} />}
                  {/rejected the token/.test(s.detail ?? "") && <span className="tester-detail">{tr("token ไม่ถูกต้องหรือถูกยกเลิก ตรวจว่าคัดลอกมาครบ", "The token is wrong or has been revoked. Check that you copied all of it.")}</span>}
                  {/Failed to fetch|NetworkError|Load failed/i.test(s.detail ?? "") && (
                    <span className="tester-detail">{tr("เบราว์เซอร์ส่งไม่ถึง API (ถูกบล็อกหรือเน็ตมีปัญหา) ลองผ่าน server ในเครื่อง", "The browser could not reach the API (blocked, or a network problem). Try the local server.")}</span>
                  )}
                  {s.detail && <code className="tester-detail">{s.detail}</code>}
                </span>
              ) : (
                <span className="hint ok">
                  ✓ {s.status}, {s.events.length} {tr("เหตุการณ์", s.events.length === 1 ? "event" : "events")} ({s.carrier})
                </span>
              )}
            </dd>
          </div>
        ))}
      </dl>
      <details>
        <summary>{tr("ข้อมูลทั้งหมดที่ได้ (JSON)", "Everything returned (JSON)")}</summary>
        <pre className="json">{JSON.stringify(result.shipments, null, 2)}</pre>
      </details>
    </div>
  );
};

const LocalSteps = ({ onRetry }) => (
  <div className="tester-blocked">
    <p className="note">
      {tr(
        "API นี้ไม่ยอมให้หน้าเว็บเรียกตรง (CORS) จึงต้องทดสอบผ่าน server เปิดในเครื่องตัวเองได้ใน 3 คำสั่ง แล้วกลับมาพิมพ์ key ในหน้านี้ได้เลย key จะส่งไปแค่ server ในเครื่องคุณ",
        "This API does not allow calls from web pages (CORS), so it has to be tested through a server. Start one on your own machine with 3 commands, then type your keys on this page. They are sent only to the server on your machine.",
      )}
    </p>
    <ol className="tester-steps">
      <li>
        <code>git clone https://github.com/mongkontep/delivery-status</code>
      </li>
      <li>
        <code>cd delivery-status && npm install</code>
      </li>
      <li>
        <code>npm run playground</code> {tr("หน้านี้จะเปิดขึ้นในเครื่อง (localhost) แล้วฟอร์มนี้ใช้ได้ทุก provider", "opens this page on your machine (localhost), where this form works with every provider")}
      </li>
    </ol>
    <button type="button" className="try" onClick={onRetry}>
      {tr("เปิด server แล้ว ลองหาอีกครั้ง", "The server is running, check again")}
    </button>
  </div>
);

export const Tester = () => {
  const [name, setName] = useState("thailandPost");
  const [values, setValues] = useState({}); // per provider name: { ENV_KEY: value }
  const [show, setShow] = useState(false);
  const [orders, setOrders] = useState("");
  const [accessToken, setAccessToken] = useState("");
  const [local, setLocal] = useState(null); // the playground server's answer, or null
  const [result, setResult] = useState(null);

  const provider = ENV_PROVIDERS.find((p) => p.name === name);
  const typed = values[name] ?? {};
  const required = provider.env.filter((v) => v.required);
  const filled = required.every((v) => typed[v.key]?.trim());
  const isMarketplace = MARKETPLACES.has(name);

  const checkLocal = () =>
    fetch(`${BASE}api/playground`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setLocal(d?.ok ? d : null))
      .catch(() => setLocal(null));
  useEffect(() => {
    checkLocal();
  }, []);

  // browser where the API allows it, else the local server when it runs
  const route = BROWSER_OK.has(name) ? "browser" : local ? "local" : "blocked";
  const fromEnvFile = route === "local" && !filled && local.enabled.some((p) => p.name === name);

  // "TH123 2410ABC" per line → { TH123: "2410ABC" }, for the marketplaces
  const orderMap = useMemo(
    () =>
      Object.fromEntries(
        orders
          .split("\n")
          .map((l) => l.trim().split(/[\s,=:]+/))
          .filter((p) => p.length >= 2 && p[0] && p[1])
          .map(([n, o]) => [n.toUpperCase(), o]),
      ),
    [orders],
  );

  const env = Object.fromEntries(Object.entries(typed).filter(([, v]) => v?.trim()).map(([k, v]) => [k, v.trim()]));
  const hooks = { findOrder: (n) => (orderMap[n] ? { orderId: orderMap[n] } : null), getAccessToken: () => accessToken.trim() };

  // a fresh tracker for every set of keys, so a wrong key is not cached
  const browserTracker = useMemo(() => {
    if (route !== "browser" || !filled) return null;
    try {
      return createTracker({ providers: [{ ...provider.create(env, undefined, hooks), name }], cacheSeconds: 0 });
    } catch (e) {
      return { error: e.message };
    }
  }, [route, filled, name, JSON.stringify(env), JSON.stringify(orderMap), accessToken]); // eslint-disable-line react-hooks/exhaustive-deps

  const track = async (items) => {
    try {
      let shipments;
      if (route === "browser") {
        shipments = await browserTracker.track(items);
      } else {
        const res = await fetch(`${BASE}api/track`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ items, provider: name, env: fromEnvFile ? null : env, orders: orderMap, accessToken: accessToken.trim() || null }),
        });
        const data = await res.json().catch(() => ({ message: `HTTP ${res.status}` }));
        if (!res.ok) throw new Error(data.message ?? data.error);
        shipments = data.shipments;
      }
      setResult({ shipments });
      return shipments;
    } catch (e) {
      setResult({ error: e.message });
      throw e;
    }
  };

  const set = (key, value) => {
    setValues({ ...values, [name]: { ...typed, [key]: value } });
    setResult(null);
  };

  const ready = route === "browser" ? browserTracker && !browserTracker.error : route === "local" && (filled || fromEnvFile);

  return (
    <section className="example" id="tester">
      <div className="example-head">
        <h2>{tr("ลองกับ API จริง", "Try it with a real API")}</h2>
        <p>{tr("เลือก provider แล้วพิมพ์ key ลงช่องด้านล่าง กรอกเลขพัสดุจริงแล้วกดตรวจสอบ ใต้ช่องกรอกจะบอกผลของแต่ละเลขว่าเจอหรือติดตรงไหน", "Choose a provider and type its keys below, then enter real tracking numbers and press Track. Under the field you will see, for each number, whether it was found or what went wrong.")}</p>
      </div>

      <div className="tester-body">
        <label className="field fill">
          Provider
          <select
            className="text-input"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setResult(null);
            }}
          >
            {Object.entries(KIND_LABEL).map(([kind, label]) => (
              <optgroup key={kind} label={label}>
                {ENV_PROVIDERS.filter((p) => p.kind === kind).map((p) => (
                  <option key={p.name} value={p.name}>
                    {titleOf(p)}
                    {BROWSER_OK.has(p.name) ? "" : tr(" · ต้องใช้ server ในเครื่อง", " · needs the local server")}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>

        <p className={`tester-route tester-route--${route}`}>
          {route === "browser" && tr("ส่งตรงจากเบราว์เซอร์ไปที่ API ของเจ้านี้ ไม่ผ่าน server ของเรา", "Sent straight from your browser to this provider's API, not through our server")}
          {route === "local" && tr("ส่งผ่าน server ในเครื่องคุณ (npm run playground) key ไปแค่ localhost", "Sent through the server on your machine (npm run playground). The keys go only to localhost")}
          {route === "blocked" && tr("เจ้านี้ทดสอบจากหน้าเว็บตรง ๆ ไม่ได้ ต้องใช้ server ในเครื่อง", "This provider cannot be tested directly from a web page. It needs the local server")}
        </p>

        {route === "blocked" ? (
          <LocalSteps onRetry={checkLocal} />
        ) : (
          <>
            <div className="tester-grid">
              {provider.env.map((v) => (
                <label key={v.key} className="field">
                  <span>
                    {v.key}
                    {!v.required && <span className="tester-optional">{tr(" (ไม่บังคับ)", " (optional)")}</span>}
                  </span>
                  <input
                    className="text-input tester-key"
                    type={show || !v.required ? "text" : "password"}
                    autoComplete="off"
                    spellCheck={false}
                    placeholder={v.note}
                    value={typed[v.key] ?? ""}
                    onChange={(e) => set(v.key, e.target.value)}
                  />
                </label>
              ))}
              {isMarketplace && (
                <label className="field">
                  {tr("access token ของร้าน", "Shop access token")}
                  <input
                    className="text-input tester-key"
                    type={show ? "text" : "password"}
                    autoComplete="off"
                    spellCheck={false}
                    value={accessToken}
                    onChange={(e) => setAccessToken(e.target.value)}
                  />
                </label>
              )}
            </div>
            {isMarketplace && (
              <label className="field fill">
                {tr("เลขพัสดุ → เลขคำสั่งซื้อ (marketplace ค้นจากเลขคำสั่งซื้อ บรรทัดละคู่)", "Tracking number → order number (marketplaces look up by order number; one pair per line)")}
                <textarea className="text-input payload-input" rows={2} placeholder="TH012345678912A 241002ABCDEF" value={orders} onChange={(e) => setOrders(e.target.value)} />
              </label>
            )}
            <div className="tester-row">
              <button type="button" className="try" onClick={() => setShow(!show)}>
                {show ? tr("ซ่อน key", "Hide keys") : tr("แสดง key", "Show keys")}
              </button>
              {fromEnvFile && <span className="hint ok">{tr("ไม่ได้พิมพ์ key: ใช้ค่าจาก .env.local", "No keys typed: using the values from .env.local")}</span>}
              {browserTracker?.error && <span className="hint bad">{browserTracker.error}</span>}
            </div>
            <p className="note hint-note">
              {tr("key อยู่ในแท็บนี้เท่านั้น ไม่ถูกบันทึก ปิดแท็บแล้วหายไป", "The keys stay in this tab only. They are not saved, and closing the tab removes them.")}
              {name === "thailandPost" && (
                <>
                  {" "}
                  {tr("ยังไม่มี token?", "No token yet?")}{" "}
                  <a href="https://track.thailandpost.co.th/developerGuide" target="_blank" rel="noreferrer">
                    {tr("สมัครฟรีที่ไปรษณีย์ไทย", "Get one free from Thailand Post")}
                  </a>
                </>
              )}
            </p>
            {ready ? (
              <DeliveryStatus key={name} className="fill" locale={tr("th", "en")} track={track} />
            ) : (
              <p className="tester-empty">{tr("ใส่ key ที่ไม่ได้เขียนว่า (ไม่บังคับ) ให้ครบ แล้วช่องกรอกเลขพัสดุจะขึ้นตรงนี้", "Fill in every key that is not marked (optional), and the tracking number field appears here")}</p>
            )}
            <Raw
              result={result}
              provider={provider}
              onPick={(next) => {
                setName(next);
                setResult(null);
              }}
            />
          </>
        )}
      </div>
    </section>
  );
};
