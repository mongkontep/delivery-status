// Made-up tracking answers for the demo page (the demo has no server and no API keys).
// The same number always gives the same story, so the page looks stable between visits.
import { detectCarrier, trackingUrl } from "../src/core.js";
import { tr } from "./i18n.jsx";

const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

const PLACES = [tr("หลักสี่ กรุงเทพมหานคร", "Lak Si, Bangkok"), tr("ศูนย์คัดแยกบางนา", "Bang Na sorting centre"), tr("ศูนย์กระจายสินค้า วังน้อย", "Wang Noi distribution centre"), tr("ศูนย์คัดแยกนครสวรรค์", "Nakhon Sawan sorting centre"), tr("สาขาเมืองเชียงใหม่", "Mueang Chiang Mai branch")];

const STORIES = [
  // [status, text, place index] from first to last
  [
    ["info_received", tr("ผู้ส่งแจ้งข้อมูลพัสดุแล้ว", "Shipment information received from the sender"), null],
    ["accepted", tr("รับพัสดุเข้าระบบ", "Parcel accepted"), 0],
    ["in_transit", tr("พัสดุออกจากศูนย์คัดแยก", "Left the sorting centre"), 1],
    ["in_transit", tr("พัสดุถึงศูนย์กระจายสินค้า", "Arrived at the distribution centre"), 2],
    ["in_transit", tr("พัสดุถึงศูนย์คัดแยกปลายทาง", "Arrived at the destination sorting centre"), 3],
    ["out_for_delivery", tr("อยู่ระหว่างการนำจ่าย", "Out for delivery"), 4],
    ["delivered", tr("นำจ่ายสำเร็จ ผู้รับได้รับเรียบร้อย", "Delivered to the recipient"), 4],
  ],
  [
    ["accepted", tr("รับฝาก", "Accepted at the counter"), 0],
    ["in_transit", tr("อยู่ระหว่างการขนส่ง", "In transit"), 1],
    ["in_transit", tr("รับเข้า ณ ศูนย์คัดแยก", "Received at the sorting centre"), 2],
  ],
  [
    ["accepted", tr("รับพัสดุเข้าระบบ", "Parcel accepted"), 0],
    ["in_transit", tr("พัสดุถึงศูนย์คัดแยกปลายทาง", "Arrived at the destination sorting centre"), 3],
    ["out_for_delivery", tr("อยู่ระหว่างการนำจ่าย", "Out for delivery"), 4],
  ],
  [
    ["accepted", tr("รับฝาก", "Accepted at the counter"), 0],
    ["in_transit", tr("อยู่ระหว่างการขนส่ง", "In transit"), 2],
    ["out_for_delivery", tr("อยู่ระหว่างการนำจ่าย", "Out for delivery"), 4],
    ["failed_attempt", tr("นำจ่ายไม่สำเร็จ ติดต่อผู้รับไม่ได้ จะนำจ่ายใหม่วันถัดไป", "Delivery failed: could not reach the recipient. Will try again the next day"), 4],
  ],
];

const RECEIVERS = ["สมชาย ใจดี", "สุดา รักไทย", "ณัฐพล มั่นคง"];

/** Same signature as a real `track`: [{ number, carrier }] → Shipment[] */
export const mockTrack = async (items) => {
  await new Promise((r) => setTimeout(r, 650));
  const now = Date.now();
  return items.map(({ number, carrier, carriers }) => {
    const h = hash(number);
    // like the server: with no carrier picked, the parcel turns up at one of the carriers its format fits
    const fits = detectCarrier(number, { carriers });
    const c = carrier ?? fits[h % Math.max(1, fits.length)]?.id ?? null;
    if (h % 9 === 0) return { number, carrier: c, status: "not_found", error: "not_found", events: [], delivered: false, url: trackingUrl(c, number) };
    const story = STORIES[h % STORIES.length];
    // spread the steps over the last few days, ending a few hours ago
    const end = now - ((h % 5) + 1) * 3600e3;
    const events = story
      .map(([status, text, place], i) => ({
        time: new Date(end - (story.length - 1 - i) * (9 + (h % 7)) * 3600e3).toISOString(),
        status,
        text,
        location: place === null ? "" : PLACES[place],
      }))
      .reverse();
    const status = events[0].status;
    return {
      number,
      carrier: c,
      status,
      statusText: events[0].text,
      updatedAt: events[0].time,
      delivered: status === "delivered",
      receiver: status === "delivered" ? RECEIVERS[h % RECEIVERS.length] : null,
      events,
      url: trackingUrl(c, number),
    };
  });
};
