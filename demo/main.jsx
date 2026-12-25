import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "../src/style.css";
import "./demo.css";
import { EN, LangSwitch, tr } from "./i18n.jsx";
import { DeliveryStatus, ShipmentCard, CarrierBadge, CARRIERS, detectCarrier, parseNumbers } from "../src/index.js";
import { mockTrack } from "./mock.js";
import { Tester } from "./tester.jsx";

const NPM = "https://www.npmjs.com/package/@inverz/delivery-status";
const HOME = tr("https://inverz-npm-package.web.app/", "https://inverz-npm-package.web.app/en/");
const INSTALL = "npm i @inverz/delivery-status";

const CopyButton = ({ text }) => {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="copy"
      onClick={() => {
        navigator.clipboard?.writeText(text).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        });
      }}
    >
      {copied ? tr("คัดลอกแล้ว", "Copied") : tr("คัดลอก", "Copy")}
    </button>
  );
};

// the JavaScript / TypeScript choice is shared by every code block on the page and remembered
const LANG_KEY = "inverz-demo-code-lang";
let codeLang = (() => {
  try {
    return localStorage.getItem(LANG_KEY) === "ts" ? "ts" : "js";
  } catch {
    return "js";
  }
})();
const langListeners = new Set();
const useCodeLang = () => {
  const [lang, setLang] = useState(codeLang);
  useEffect(() => {
    langListeners.add(setLang);
    return () => langListeners.delete(setLang);
  }, []);
  const choose = (next) => {
    codeLang = next;
    try {
      localStorage.setItem(LANG_KEY, next);
    } catch {}
    langListeners.forEach((fn) => fn(next));
  };
  return [lang, choose];
};


// each example is written twice; `both(js, ts)` registers the TypeScript version of a JS block
const TS = new Map();
const both = (js, ts) => {
  TS.set(js, ts);
  return js;
};


const autoTs = (code) => code;
const toTs = (code) => TS.get(code) ?? autoTs(code);

const Code = ({ children }) => {
  const [lang, setLang] = useCodeLang();
  const ts = toTs(children);
  // every JS/JSX block gets both tabs; TS is the same code when no types are needed. CSS stays as is.
  // CSS and .env blocks are not code in either language, so they get no tabs
  const hasTs = !/^\s*(:root|\.[\w-]+\s*\{|@media|#|[A-Z_]+=)/.test(children);
  const shown = hasTs && lang === "ts" ? ts : children;
  return (
    <div className={hasTs ? "code code--tabs" : "code"}>
      {hasTs && (
        <div className="code-tabs" role="group" aria-label={tr("ภาษา", "Language")}>
          {[
            ["js", "JavaScript"],
            ["ts", "TypeScript"],
          ].map(([key, label]) => (
            <button key={key} type="button" aria-pressed={lang === key} onClick={() => setLang(key)}>
              {label}
            </button>
          ))}
        </div>
      )}
      <pre>
        <code>{shown}</code>
      </pre>
      <CopyButton text={shown} />
    </div>
  );
};

const MANAGERS = [
  ["npm", "npm i"],
  ["yarn", "yarn add"],
  ["pnpm", "pnpm add"],
  ["bun", "bun add"],
];

const InstallBox = ({ packages }) => {
  const [pm, setPm] = useState(() => {
    try {
      return localStorage.getItem("inverz-demo-pm") || "npm";
    } catch {
      return "npm";
    }
  });
  const command = `${MANAGERS.find(([k]) => k === pm)[1]} ${packages}`;
  return (
    <div className="install-wrap">
      <div className="pm-tabs" role="group" aria-label={tr("ตัวจัดการแพ็กเกจ", "Package manager")}>
        {MANAGERS.map(([key]) => (
          <button
            key={key}
            type="button"
            aria-pressed={pm === key}
            onClick={() => {
              setPm(key);
              try {
                localStorage.setItem("inverz-demo-pm", key);
              } catch {}
            }}
          >
            {key}
          </button>
        ))}
      </div>
      <div className="install">
        <code>{command}</code>
        <CopyButton text={command} />
      </div>
    </div>
  );
};


const Example = ({ id, title, description, code, children }) => (
  <section className="example" id={id}>
    <div className="example-head">
      <h2>{title}</h2>
      {description && <p>{description}</p>}
    </div>
    <div className="example-body">
      {children && <div className="preview">{children}</div>}
      <Code>{code}</Code>
    </div>
  </section>
);


const SAMPLES = ["EF582568151TH", "KEX20898721369", "TH0915EKX18T2D", "820112345678", "880011223344", "TH012345678912A", "NVTH12345678", "1Z999AA10123456784"];

const BasicExample = () => (
  <Example
    id="basic"
    title={tr("กรอกหลายเลขพร้อมกัน", "Track several numbers at once")}
    description={tr("วางเลขพัสดุทีละหลายเลข คั่นด้วยเว้นวรรค จุลภาค หรือขึ้นบรรทัดใหม่ ส่งไปที่ endpoint ของคุณครั้งเดียวทุกเลข เลขที่รูปแบบตรงกับหลายขนส่ง server ถามทุกเจ้าพร้อมกัน แล้วใช้เจ้าที่มีข้อมูลพัสดุ ป้ายจะเปลี่ยนเป็นขนส่งนั้นเอง (ลอง 880011223344 ป้ายขึ้น J&T แต่เจอที่ FedEx) หรือเลือกขนส่งเองที่ป้ายก็ได้", "Paste several tracking numbers separated by spaces, commas or new lines. They all go to your endpoint in one request. When a number fits more than one carrier, the server asks them all at once and uses the one that has the parcel, and the chip changes to that carrier (try 880011223344: the chip says J&T but the parcel is found at FedEx). You can also pick the carrier on the chip.")}
    code={both(
      `<DeliveryStatus endpoint="/api/track"${EN ? ' locale="en"' : ""} />`,
      `import type { Shipment } from "@inverz/delivery-status";

<DeliveryStatus
  endpoint="/api/track"
  onResult={(shipments: Shipment[]) => console.log(shipments)}${EN ? '\n  locale="en"' : ""}
/>`,
    )}
  >
    <DeliveryStatus className="fill" track={mockTrack} locale={tr("th", "en")} defaultValue={SAMPLES.slice(0, 3)} />
    <div className="chips">
      {SAMPLES.map((n) => (
        <button key={n} type="button" onClick={() => navigator.clipboard?.writeText(n)} title={tr("คัดลอก", "Copy")}>
          {n}
        </button>
      ))}
    </div>
    <p className="note hint-note">{tr("กดเลขตัวอย่างเพื่อคัดลอก แล้ววางในช่องด้านบน", "Click a sample number to copy it, then paste it in the field above")}</p>
  </Example>
);

const DetectExample = () => {
  const [text, setText] = useState("EF582568151TH 820112345678 NVTH12345678");
  const numbers = parseNumbers(text);
  return (
    <Example
      id="detect"
      title={tr("เดาขนส่งจากเลขพัสดุ", "Guess the carrier from the number")}
      description={tr("detectCarrier คืนรายชื่อขนส่งที่รูปแบบเลขตรง เรียงจากน่าจะใช่ที่สุด ไปรษณีย์ไทยตรวจ check digit ตามมาตรฐาน S10 จึงแม่นยำ ส่วนขนส่งเอกชนเป็นการเดาจากรูปแบบที่พบบ่อย เช่นเลข 12 หลักอาจเป็น J&T หรือ FedEx กรณีนี้ server ถามทั้งคู่แล้วใช้เจ้าที่มีข้อมูล", "detectCarrier returns the carriers whose number format matches, most likely first. Thailand Post is reliable because the S10 check digit is verified. Private carriers are guessed from common formats: a 12-digit number could be J&T or FedEx, so the server asks both and uses the one that has the parcel.")}
      code={both(
        `import { detectCarrier, parseNumbers } from "@inverz/delivery-status/core";

parseNumbers("ef582568151th, 820112345678");
// ["EF582568151TH", "820112345678"]

detectCarrier("EF582568151TH").map((c) => c.id); // ["thailand-post"]
detectCarrier("820112345678").map((c) => c.id);  // ["jt", "fedex"]`,
        `import { detectCarrier, parseNumbers } from "@inverz/delivery-status/core";
import type { Carrier } from "@inverz/delivery-status/core";

const numbers: string[] = parseNumbers("ef582568151th, 820112345678");
// ["EF582568151TH", "820112345678"]

const tp: Carrier[] = detectCarrier("EF582568151TH"); // [thailand-post]
const jt: Carrier[] = detectCarrier("820112345678");  // [jt, fedex]`,
      )}
    >
      <textarea className="text-input payload-input" rows={3} value={text} onChange={(e) => setText(e.target.value)} aria-label={tr("เลขพัสดุ", "Tracking numbers")} />
      <dl className="formats compact">
        {numbers.length ? (
          numbers.map((n) => {
            const found = detectCarrier(n);
            return (
              <div key={n}>
                <dt>{n}</dt>
                <dd className="detect-row">
                  {found.length ? found.map((c) => <CarrierBadge key={c.id} carrier={c.id} locale={tr("th", "en")} />) : <span className="note">{tr("ไม่ทราบ (เลือกเองได้)", "Unknown (you can pick one)")}</span>}
                </dd>
              </div>
            );
          })
        ) : (
          <div>
            <dt>—</dt>
            <dd>{tr("พิมพ์เลขพัสดุ", "Type a tracking number")}</dd>
          </div>
        )}
      </dl>
    </Example>
  );
};

const OWN_API = {
  "thailand-post": tr("API ไปรษณีย์ไทย (ฟรี)", "Thailand Post API (free)"),
  kerry: "eTrackings, aggregator",
  best: "eTrackings, aggregator",
  nim: "eTrackings",
  flash: tr("API ของ Flash, aggregator", "Flash API, aggregator"),
  jt: tr("API ของ J&T, aggregator", "J&T API, aggregator"),
  ninjavan: tr("API ของ Ninja Van, aggregator", "Ninja Van API, aggregator"),
  "dhl-ecommerce": tr("API ของ DHL eCommerce, aggregator", "DHL eCommerce API, aggregator"),
  spx: "Shopee Open Platform, aggregator",
  lex: "Lazada Open Platform, aggregator",
};

const CarriersTable = () => (
  <section className="example" id="carriers">
    <div className="example-head">
      <h2>{tr("ขนส่งที่รองรับ", "Supported carriers")}</h2>
      <p>
        {tr(
          "ไปรษณีย์ไทยใช้ API ของไปรษณีย์ไทยเอง (ขอ token ฟรี) Flash, J&T, Ninja Van และ DHL eCommerce ใช้ API ร้านค้าของขนส่ง (ต้องมีบัญชีร้านค้า) Shopee / Lazada / TikTok Shop ใช้ API ของ marketplace ขนส่งที่เหลือผ่าน aggregator (เสียเงิน) หรือ provider ที่เขียนเอง ขนส่งที่ไม่ได้ตั้งค่า มีปุ่มเปิดหน้าติดตามของขนส่งให้ลูกค้ากดดูเอง",
          "Thailand Post uses its own API (the token is free). Flash, J&T, Ninja Van and DHL eCommerce use the carrier's merchant API (you need a merchant account). Shopee, Lazada and TikTok Shop use the marketplace's API. The rest go through an aggregator (a paid service that covers many carriers) or a provider you write. For carriers you have not set up, customers get a button that opens the carrier's tracking page.",
        )}
      </p>
    </div>
    <div className="table-wrap">
      <table className="carriers">
        <thead>
          <tr>
            <th>{tr("ขนส่ง", "Carrier")}</th>
            <th>id</th>
            <th>{tr("ดึงสถานะผ่าน", "Status from")}</th>
            <th>{tr("เดาจากเลข", "Guessed from number")}</th>
          </tr>
        </thead>
        <tbody>
          {CARRIERS.map((c) => (
            <tr key={c.id}>
              <td>
                <CarrierBadge carrier={c.id} locale={tr("th", "en")} />
              </td>
              <td>
                <code>{c.id}</code>
              </td>
              <td>{OWN_API[c.id] ?? (c.trackingMore || c.track17 || c.track123 || c.afterShip ? "aggregator" : tr("provider ของคุณ", "your own provider"))}</td>
              <td>{c.patterns.length ? "✓" : tr("เลือกเอง", "pick by hand")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </section>
);

const CardExample = () => {
  const [shipment, setShipment] = useState(null);
  useEffect(() => {
    mockTrack([{ number: "TH012345678912A", carrier: "spx" }]).then(([s]) => setShipment(s));
  }, []);
  return (
    <Example
      id="card"
      title={tr("ทำหน้าตาเอง: useTracking และ ShipmentCard", "Build your own UI: useTracking and ShipmentCard")}
      description={tr("ใช้ hook useTracking เรียก endpoint แล้ววาดเอง หรือใช้ ShipmentCard แสดงผลพัสดุทีละชิ้น เช่นในหน้ารายละเอียดคำสั่งซื้อที่รู้เลขพัสดุอยู่แล้ว", "Use the useTracking hook to call the endpoint and render the result yourself, or use ShipmentCard to show one parcel, for example on an order page that already knows the tracking number.")}
      code={both(
        `import { useTracking, ShipmentCard } from "@inverz/delivery-status";

const OrderTracking = ({ number, carrier }) => {
  const { shipments, loading, run } = useTracking({ endpoint: "/api/track" });
  useEffect(() => { run([{ number, carrier }]); }, [number]);
  if (loading) return <p>${tr("กำลังโหลด…", "Loading…")}</p>;
  return shipments.map((s) => <ShipmentCard key={s.number} shipment={s}${EN ? ' locale="en"' : ""} />);
};`,
        `import { useEffect } from "react";
import { useTracking, ShipmentCard } from "@inverz/delivery-status";
import type { CarrierId } from "@inverz/delivery-status";

type Props = { number: string; carrier?: CarrierId };

const OrderTracking = ({ number, carrier }: Props) => {
  const { shipments, loading, run } = useTracking({ endpoint: "/api/track" });
  useEffect(() => { run([{ number, carrier }]); }, [number]);
  if (loading) return <p>${tr("กำลังโหลด…", "Loading…")}</p>;
  return <>{shipments.map((s) => <ShipmentCard key={s.number} shipment={s}${EN ? ' locale="en"' : ""} />)}</>;
};`,
      )}
    >
      <div className="tds fill">{shipment ? <ShipmentCard shipment={shipment} locale={tr("th", "en")} /> : <p className="note">{tr("กำลังโหลด…", "Loading…")}</p>}</div>
    </Example>
  );
};

const EnglishExample = () => (
  <Example
    id="english"
    title={tr("ภาษาอังกฤษ และจำกัดขนส่ง", "English, and limiting the carriers")}
    description={tr("locale=\"en\" เปลี่ยนข้อความทั้งหมด carriers จำกัดรายชื่อขนส่งที่เลือกได้และใช้เดา autoTrack ตรวจเลขใน defaultValue ทันทีที่เปิดหน้า", "locale=\"en\" changes all the component's text (the default is Thai). carriers limits which carriers can be picked and guessed. autoTrack looks up the numbers in defaultValue as soon as the page opens.")}
    code={both(
      `<DeliveryStatus
  endpoint="/api/track"
  locale="en"
  carriers={["thailand-post", "kerry", "flash"]}
  defaultValue="KEX20898721369"
  autoTrack
/>`,
      `import type { CarrierId } from "@inverz/delivery-status";

const carriers: CarrierId[] = ["thailand-post", "kerry", "flash"];

<DeliveryStatus
  endpoint="/api/track"
  locale="en"
  carriers={carriers}
  defaultValue="KEX20898721369"
  autoTrack
/>`,
    )}
  >
    <DeliveryStatus className="fill" track={mockTrack} locale="en" carriers={["thailand-post", "kerry", "flash"]} defaultValue="KEX20898721369" autoTrack eventsShown={3} />
  </Example>
);

const SERVER_ENV = `# .env ${tr("ฝั่ง server เท่านั้น ใส่เฉพาะ provider ที่ใช้ ใส่ครบตัวไหน ตัวนั้นเปิดเอง", "on the server only. Set just the providers you use; each turns on once all its keys are set")}
# ${tr("ตัวอย่างครบทุกตัว:", "Example with every provider:")} cp node_modules/@inverz/delivery-status/.env.example .env

# ${tr("API ของขนส่งเอง (บัญชีร้านค้า)", "The carriers' own APIs (merchant account)")}
FLASH_MCH_ID=...
FLASH_API_KEY=...
NINJAVAN_CLIENT_ID=...
NINJAVAN_CLIENT_SECRET=...
JT_API_ACCOUNT=...
JT_PRIVATE_KEY=...
DHL_ECOMMERCE_CLIENT_ID=...
DHL_ECOMMERCE_PASSWORD=...

# Marketplace ${tr("(ต้องส่ง hooks findOrder, getAccessToken ในโค้ดด้วย)", "(also pass the hooks findOrder and getAccessToken in code)")}
SHOPEE_PARTNER_ID=...
SHOPEE_PARTNER_KEY=...
LAZADA_APP_KEY=...
LAZADA_APP_SECRET=...
TIKTOK_SHOP_APP_KEY=...
TIKTOK_SHOP_APP_SECRET=...

# ${tr("ไปรษณีย์ไทย (ฟรี)", "Thailand Post (free)")}
THAILAND_POST_TOKEN=...

# Aggregator ${tr("(เสียเงิน ถามเป็นลำดับสุดท้าย)", "(paid, asked last)")}
ETRACKINGS_API_KEY=...       # ${tr("ของไทย: Kerry, Flash, J&T, SPX, BEST, นิ่ม", "Thai service: Kerry, Flash, J&T, SPX, BEST, Nim")}
ETRACKINGS_KEY_SECRET=...
TRACKINGMORE_API_KEY=...
TRACK17_API_KEY=...
TRACK123_API_SECRET=...
AFTERSHIP_API_KEY=...
SHIP24_API_KEY=...`;

const ServerSection = () => (
  <>
    <Example
      id="server"
      title={tr("ฝั่ง server", "On the server")}
      description={tr("ตั้งค่าใน .env อย่างเดียว createTrackerFromEnv เปิด provider ที่ใส่ key ครบ แล้วถามตามลำดับ API ของขนส่ง → marketplace → ไปรษณีย์ไทย → aggregator จนเจอข้อมูล ของฟรีจึงถูกใช้ก่อนเสมอ ไม่ใส่อะไรเลยก็ยังได้ชื่อขนส่งและปุ่มเปิดเว็บขนส่ง ส่วนอื่น: เลขที่รูปแบบตรงหลายขนส่งถามทุกเจ้าพร้อมกัน (สูงสุด 3) แล้วใช้เจ้าที่มีข้อมูล เลขไปรษณีย์ไทยไป API ไปรษณีย์ไทย (รวมทีละไม่เกิน 100 เลขต่อครั้ง ต่ออายุ token ให้เอง) เลขอื่นถามตามลำดับข้างต้น ผลลัพธ์ทุกขนส่งเป็นรูปแบบเดียวกัน จำผลไว้ 5 นาทีเพื่อประหยัดโควตา และไม่ throw ทั้งชุดเพราะเลขเดียวมีปัญหา", "All settings live in .env. createTrackerFromEnv turns on every provider whose keys are complete, then asks in this order until the parcel is found: carrier APIs → marketplaces → Thailand Post → aggregators, so free sources are always used first. With no keys at all you still get the carrier name and a button to the carrier's site. Also: a number that fits several carriers is sent to all of them at once (up to 3) and the one that has the parcel is used. Thailand Post numbers go to the Thailand Post API (up to 100 numbers per call, with the token renewed for you), and other numbers follow the order above. Every carrier's result has the same shape, results are cached for 5 minutes to save quota, and one bad number does not make the whole batch throw.")}
      code={SERVER_ENV}
    />
    <Example
      id="nextjs"
      title="Next.js (app router)"
      code={both(
        `// app/api/track/route.js
import { createTrackerFromEnv } from "@inverz/delivery-status/server";

const tracker = createTrackerFromEnv(); // ${tr("อ่าน process.env", "reads process.env")}

export const POST = (request) => tracker.handleRequest(request);`,
        `// app/api/track/route.ts
import { createTrackerFromEnv } from "@inverz/delivery-status/server";

const tracker = createTrackerFromEnv(); // ${tr("อ่าน process.env", "reads process.env")}

export const POST = (request: Request): Promise<Response> => tracker.handleRequest(request);`,
      )}
    />
    <Example
      id="express"
      title="Express / Firebase Functions"
      code={both(
        `const express = require("express");
const { createTrackerFromEnv } = require("@inverz/delivery-status/server");

const tracker = createTrackerFromEnv();

const app = express();
app.post("/api/track", express.json(), tracker.expressHandler);

// ${tr("หรือเรียกเองจากโค้ดฝั่ง server", "or call it from your own server code")}
const shipments = await tracker.track(["EF582568151TH"]);`,
        `import express from "express";
import { createTrackerFromEnv } from "@inverz/delivery-status/server";
import type { Shipment } from "@inverz/delivery-status/server";

const tracker = createTrackerFromEnv();

const app = express();
app.post("/api/track", express.json(), tracker.expressHandler);

// ${tr("หรือเรียกเองจากโค้ดฝั่ง server", "or call it from your own server code")}
const shipments: Shipment[] = await tracker.track(["EF582568151TH"]);`,
      )}
    />
    <Example
      id="provider"
      title={tr("ต่อ API ของขนส่งเอง", "Connect a carrier's API yourself")}
      description={tr("มีสัญญากับขนส่งและได้ API ของร้านค้าอยู่แล้ว เขียน provider ใส่ใน providers ได้เลย provider ที่ใส่เองถูกเลือกก่อนตัวในแพ็กเกจ แปลงสถานะของขนส่งด้วย statusFromText ได้ถ้าขนส่งให้มาแค่ข้อความ", "If you have a contract with a carrier and access to its merchant API, write a provider and add it to providers. Your own providers are chosen before the built-in ones. If the carrier only gives text, statusFromText turns it into a status.")}
      code={both(
        `import { createTracker, statusFromText } from "@inverz/delivery-status/server";

const kerryApi = {
  carriers: ["kerry"],
  async track(items) {
    const rows = await myKerryClient.lookup(items.map((i) => i.number));
    return rows.map((r) => ({
      number: r.con_no,
      carrier: "kerry",
      events: r.history.map((h) => ({
        time: new Date(h.at).toISOString(),
        status: statusFromText(h.desc) ?? "in_transit",
        text: h.desc,
        location: h.branch,
      })),
    }));
  },
};

const tracker = createTracker({ providers: [kerryApi] });`,
        `import { createTracker, statusFromText } from "@inverz/delivery-status/server";
import type { Provider } from "@inverz/delivery-status/server";

const kerryApi: Provider = {
  carriers: ["kerry"],
  async track(items) {
    const rows = await myKerryClient.lookup(items.map((i) => i.number));
    return rows.map((r) => ({
      number: r.con_no,
      carrier: "kerry",
      events: r.history.map((h) => ({
        time: new Date(h.at).toISOString(),
        status: statusFromText(h.desc) ?? "in_transit",
        text: h.desc,
        location: h.branch,
      })),
    }));
  },
};

const tracker = createTracker({ providers: [kerryApi] });`,
      )}
    />
    <Example
      id="shape"
      title={tr("ข้อมูลที่ได้", "The data you get")}
      description={tr("ทุกขนส่งได้รูปแบบเดียวกัน events เรียงใหม่ไปเก่า เวลาเป็น ISO 8601 (ไปรษณีย์ไทยส่งปี พ.ศ. มา แปลงให้แล้ว)", "Every carrier gives the same shape. events run from newest to oldest and times are ISO 8601. (Thailand Post sends Buddhist Era years, where 2026 is 2569; they are already converted.) statusText is the carrier's own wording, here Thai for “delivered”.")}
      code={both(
        `{
  number: "EF582568151TH",
  carrier: "thailand-post",
  status: "delivered",        // pending | info_received | accepted | in_transit
                              // out_for_delivery | delivered | failed_attempt
                              // returned | exception | not_found
  statusText: "นำจ่ายสำเร็จ",
  updatedAt: "2026-09-26T06:30:00.000Z",
  delivered: true,
  receiver: "สมชาย",
  events: [{ time, status, text, location }],
  url: "https://track.thailandpost.co.th/?trackNumber=EF582568151TH",
  error: undefined            // not_found | unsupported | invalid | provider_error
}`,
        `import type { Shipment } from "@inverz/delivery-status";

const shipment: Shipment = {
  number: "EF582568151TH",
  carrier: "thailand-post",
  status: "delivered",
  statusText: "นำจ่ายสำเร็จ",
  updatedAt: "2026-09-26T06:30:00.000Z",
  delivered: true,
  receiver: "สมชาย",
  events: [],
  url: "https://track.thailandpost.co.th/?trackNumber=EF582568151TH",
};`,
      )}
    />
  </>
);

const HeroDemo = () => (
  <div className="hero-demo hero-form ds-hero">
    <DeliveryStatus track={mockTrack} locale={tr("th", "en")} defaultValue="TH012345678912A" autoTrack eventsShown={2} />
  </div>
);

const App = () => (
  <>
    <nav className="topbar" aria-label={tr("เมนู", "Menu")}>
      <div className="wrap topbar-inner">
        <a className="topbar-home" href={HOME}>
          <span aria-hidden="true">←</span> {tr("หน้าแรก", "Home")}
        </a>
        <div className="topbar-end">
          <span className="topbar-pkg">@inverz/delivery-status</span>
          <LangSwitch />
        </div>
      </div>
    </nav>
    <header className="hero">
      <div className="wrap hero-grid ds-hero-grid">
        <div>
          <p className="eyebrow">{tr("React · ไปรษณีย์ไทย / Kerry / Flash / J&T / SPX / Lazada / Ninja Van และอื่น ๆ", "React · Thailand Post / Kerry / Flash / J&T / SPX / Lazada / Ninja Van and more")}</p>
          <h1>
            Delivery Status <span className="be">{tr("ติดตามพัสดุ", "parcel tracking")}</span>
          </h1>
          <p className="lead">
            {tr(
              "ช่องกรอกเลขพัสดุ ใส่ได้หลายเลขพร้อมกันและหลายขนส่งปนกัน เดาขนส่งจากรูปแบบเลขให้ แสดงสถานะเป็นภาษาไทยพร้อมไทม์ไลน์ ฝั่ง server ต่อ API ของไปรษณีย์ไทย ขนส่ง marketplace และ aggregator เช่น TrackingMore ให้ ผลลัพธ์ทุกขนส่งเป็นรูปแบบเดียวกัน",
              "A tracking number field for carriers used in Thailand. Enter several numbers at once, from different carriers. It guesses the carrier from the number format and shows the status in Thai or English with a timeline. The server side connects to the APIs of Thailand Post, other carriers, marketplaces and aggregators such as TrackingMore, and every carrier's result has the same shape.",
            )}
          </p>
          <InstallBox packages={INSTALL.replace(/^npm i /, "")} />
          <nav className="links">
            <a href={NPM} target="_blank" rel="noreferrer">npm</a>
            <a href={HOME}>{tr("แพ็กเกจอื่น", "Other packages")}</a>
          </nav>
        </div>
        <HeroDemo />
      </div>
    </header>

    <main className="wrap">
      <p className="callout">
        {tr(
          <>
            ตัวอย่างในหน้านี้ใช้<b>ข้อมูลจำลอง</b> ยกเว้นหัวข้อ <a href="#tester">ลองกับ API จริง</a> ที่ใส่ key ของผู้ให้บริการ เช่น ไปรษณีย์ไทย แล้วดูสถานะจริงได้
            ปุ่ม “ดูที่เว็บขนส่ง” เปิดหน้าจริงของขนส่ง
          </>,
          <>
            The examples on this page use <b>made-up data</b>, except <a href="#tester">Try it with a real API</a>, where you can enter the
            keys of a provider such as Thailand Post and see real statuses. The “Open on carrier site” button opens the carrier's real page. Event text is shown as the carrier sends it, so
            real results can be in Thai even with locale="en".
          </>,
        )}
      </p>
      <Example
        id="setup"
        title={tr("เริ่มต้น", "Get started")}
        description={tr("import ธีมแล้วใช้ component ได้เลย ฝั่งหน้าเว็บไม่มี API key ทุกอย่างผ่าน endpoint ของคุณ", "Import the theme and use the component. The web page holds no API keys: everything goes through your endpoint.")}
        code={both(
          `import "@inverz/delivery-status/style.css";
import { DeliveryStatus } from "@inverz/delivery-status";`,
          `import "@inverz/delivery-status/style.css";
import { DeliveryStatus } from "@inverz/delivery-status";
import type { Shipment, DeliveryStatusProps } from "@inverz/delivery-status";`,
        )}
      />
      <Tester />
      <BasicExample />
      <DetectExample />
      <CarriersTable />
      <EnglishExample />
      <CardExample />
      <ServerSection />
    </main>

    <footer className="wrap footer">MIT License © 2026 Inverz Solutions Co.,Ltd. · {tr("ชื่อขนส่งเป็นเครื่องหมายการค้าของเจ้าของ แพ็กเกจนี้ไม่ได้เป็นของขนส่งรายใด", "Carrier names are trademarks of their owners. This package is not affiliated with any carrier.")}</footer>
  </>
);

createRoot(document.getElementById("root")).render(<App />);
