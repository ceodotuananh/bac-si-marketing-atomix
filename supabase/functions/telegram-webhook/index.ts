// MONEVO: nhận tin biến động số dư từ Telegram bot.
// Người dùng chia sẻ thủ công tin Zalo của TPBank vào bot. Bot chỉ nhận tin từ tài khoản đã liên kết,
// bỏ qua tin có OTP hoặc mật khẩu, rồi ghi vào bank_events để MONEVO xử lý như email.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const CODE_RE = /MV[A-HJKMNP-Z2-9]{6}/g;

type Item = {
  provider: string;
  id: string;
  direction: "in" | "out";
  amount: number;
  date: string;
  content: string; // nội dung để hiển thị
  search?: string; // văn bản để dò mã chuyển khoản (mặc định là content)
  balance?: number | null; // số dư sau giao dịch, nếu ngân hàng báo
};

const reply = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

// Ngày hiện tại theo giờ Việt Nam, dùng khi dịch vụ không gửi kèm ngày
const today = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
const dateOf = (v: unknown) => {
  const m = String(v ?? "").match(/^(\d{4}-\d{2}-\d{2})/);
  return m ? m[1] : today();
};

// <parse-email>
// Đọc email thông báo biến động số dư. Mỗi ngân hàng viết một kiểu nên đây là bộ đọc chung:
// dựa vào dấu +/-, các từ như "giảm", "tăng", "ghi nợ", "ghi có", và chữ "Số dư".
const UNIT = "(?:VND|VNĐ|VNd|đ|₫)";
const num = (s: string) => Number(s.replace(/[.,]\d{1,2}$/, "").replace(/\D/g, "")) || 0;

function parseEmail(b: any): { item?: Item; reason?: string } {
  const text = `${b.subject ?? ""}\n${b.body ?? ""}`.replace(/ /g, " ").replace(/[ \t]+/g, " ");
  const id = String(b.id ?? "");
  if (!id) return { reason: "Thiếu mã email" };

  // Số dư: tách ra trước để không nhầm với số tiền giao dịch
  // Sau chữ "số dư" phải có dấu ":" hoặc đơn vị tiền, để không nhầm số tài khoản với số dư
  const balM = text.match(new RegExp(`(?:số dư(?: khả dụng| cuối| hiện tại)?|\\bSD\\b|so du)\\s*(?:[:=]\\s*(\\d[\\d.,]*)|(\\d[\\d.,]*)\\s*${UNIT})`, "i"));
  const balance = balM ? num(balM[1] ?? balM[2]) : null;
  const rest = balM ? text.replace(balM[0], " ") : text;

  let direction: "in" | "out" | null = null;
  let amount = 0;
  const sm = rest.match(new RegExp(`([+\\-−–])\\s*(\\d[\\d.,]*)\\s*${UNIT}`, "i"));
  if (sm) {
    direction = sm[1] === "+" ? "in" : "out";
    amount = num(sm[2]);
  } else {
    const mm = rest.match(new RegExp(`(\\d[\\d.,]*)\\s*${UNIT}`, "i"));
    if (mm) amount = num(mm[1]);
    const o = rest.search(/giảm|trừ|ghi nợ|ghi no|debit|chuyển đi|thanh toán|rút/i);
    const i = rest.search(/tăng|cộng|ghi có|ghi co|credit|nhận được|chuyển đến|tiền vào/i);
    // Có cả hai loại từ thì lấy từ xuất hiện trước
    if (o >= 0 && (i < 0 || o < i)) direction = "out";
    else if (i >= 0) direction = "in";
  }
  if (!amount || !direction) return { reason: "Không nhận ra số tiền hoặc chiều thu chi" };

  // Ngày giao dịch trong nội dung email, nếu không có thì dùng ngày nhận email
  let date = dateOf(b.date);
  const dm = text.match(/(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4}|\d{2})/);
  if (dm) {
    const dd = +dm[1], mo = +dm[2];
    const yy = dm[3].length === 2 ? 2000 + +dm[3] : +dm[3];
    if (dd >= 1 && dd <= 31 && mo >= 1 && mo <= 12) {
      date = `${yy}-${String(mo).padStart(2, "0")}-${String(dd).padStart(2, "0")}`;
    }
  }

  const cm = text.match(/(?:nội dung|noi dung|\bND\b|diễn giải|mô tả)\s*[:：]\s*([^\n|]+)/i);
  // Cắt bỏ phần "Số dư ..." nếu nó nằm cùng dòng với nội dung
  const content = (cm ? cm[1].replace(/\s*(?:số dư|\bSD\b|so du).*$/i, "") : String(b.subject ?? "")).trim().slice(0, 500);
  return { item: { provider: "email", id, direction, amount, date, content, search: text, balance } };
}
// </parse-email>

// Tin chứa các từ này không được xử lý (có thể là OTP hoặc mật khẩu)
const OTP_RE = /\b(otp|ma xac thuc|mã xác thực|xac thuc|xác thực|mat khau|mật khẩu|password|ma giao dich|mã giao dịch)\b/i;
const LINK_RE = /^\/link\s+([0-9a-f]{32})\s*$/i;
// Tin ghi khoản trực tiếp: "<số tiền> <mã> <ghi chú>", ví dụ "500000 SK khám răng"
const MANUAL_RE = /^(\d[\d.,]*)\s+([A-Za-z0-9]{2,6})(?:\s+(.*))?$/;
const CODE_CH = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

// Tạo mã chuyển khoản MV + 6 ký tự, không trùng mã đã có
async function newCodeDb(db: any): Promise<string> {
  for (let k = 0; k < 10; k++) {
    let c = "MV";
    for (let i = 0; i < 6; i++) c += CODE_CH[Math.floor(Math.random() * CODE_CH.length)];
    const { data } = await db.from("transactions").select("id").eq("data->>code", c).limit(1);
    if (!data?.length) return c;
  }
  throw new Error("Không tạo được mã");
}

const say = (chat_id: number, text: string) =>
  fetch(`https://api.telegram.org/bot${Deno.env.get("TELEGRAM_BOT_TOKEN")}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id, text }),
  }).catch(() => {});

const ok = () => new Response("ok", { status: 200 });

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("", { status: 405 });
  // Telegram gửi kèm mã bí mật đã đặt khi setWebhook. Sai mã thì từ chối
  if (req.headers.get("X-Telegram-Bot-Api-Secret-Token") !== Deno.env.get("TELEGRAM_WEBHOOK_SECRET"))
    return new Response("forbidden", { status: 403 });

  const upd: any = await req.json().catch(() => null);
  const msg = upd?.message;
  if (!msg?.text || !msg.chat) return ok();
  const chatId: number = msg.chat.id;
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  // Liên kết: /link <khóa lấy trong MONEVO>
  const link = String(msg.text).trim().match(LINK_RE);
  if (link) {
    const { data: owner } = await db.from("bank_keys").select("user_id").eq("key", link[1].toLowerCase()).maybeSingle();
    if (!owner) { await say(chatId, "Khóa không hợp lệ. Lấy lại khóa trong MONEVO, mục Kết nối ngân hàng."); return ok(); }
    await db.from("bank_keys").update({ telegram_chat_id: chatId }).eq("user_id", owner.user_id);
    await say(chatId, "Đã liên kết với MONEVO. Chia sẻ tin biến động vào đây để ghi nhận.");
    return ok();
  }

  const { data: linked } = await db.from("bank_keys").select("user_id").eq("telegram_chat_id", chatId).maybeSingle();
  if (!linked) { await say(chatId, "Chưa liên kết. Gửi: /link <khóa lấy trong MONEVO>"); return ok(); }

  if (OTP_RE.test(msg.text)) {
    await say(chatId, "Tin này có vẻ chứa OTP hoặc mật khẩu nên đã bỏ qua. Không chia sẻ tin như vậy.");
    return ok();
  }

  // Tin ghi khoản trực tiếp: số tiền, mã hạng mục, ghi chú
  const manual = String(msg.text).trim().match(MANUAL_RE);
  if (manual) {
    const { data: srow } = await db.from("settings").select("data").eq("user_id", linked.user_id).maybeSingle();
    const s: any = srow?.data ?? {};
    const token = manual[2].toUpperCase();
    const inCat = (s.inTypes ?? []).find((c: any) => String(c.code ?? "").toUpperCase() === token);
    const outCat = (s.outCats ?? []).find((c: any) => String(c.code ?? "").toUpperCase() === token);
    if (inCat && outCat) { await say(chatId, `Mã ${token} đang trùng giữa khoản thu và khoản chi. Đổi mã trong MONEVO.`); return ok(); }
    const cat = inCat ?? outCat;
    if (!cat) { await say(chatId, `Không tìm thấy mã "${token}". Kiểm tra mã trong MONEVO, mục Thiết lập.`); return ok(); }
    const amount = Number(manual[1].replace(/\D/g, ""));
    if (!amount) { await say(chatId, "Số tiền không hợp lệ."); return ok(); }
    const kind = inCat ? "in" : "out";
    const wallets: any[] = s.wallets ?? [];
    const wallet = wallets.find((w) => w.id === s.bankWallet)?.id ?? wallets.find((w) => w.id === "bank")?.id ?? wallets[0]?.id ?? "cash";
    const desc = (manual[3] ?? "").trim().slice(0, 120);
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    const t: any = { id, kind, created: Date.now(), amount, date: today(), cat: cat.id, wallet, desc,
      note: "Ghi qua Telegram", status: "done", code: await newCodeDb(db) };
    if (kind === "in") t.source = "";
    else { t.need = "need"; t.jar = (s.catJar ?? {})[cat.id] ?? ""; }
    const { error } = await db.from("transactions").upsert({ id, user_id: linked.user_id, data: t });
    if (error) { await say(chatId, "Lỗi ghi dữ liệu, vui lòng gửi lại sau."); return new Response("retry", { status: 500 }); }
    const label = kind === "in" ? "thu" : "chi";
    await say(chatId, `Đã ghi: ${label} ${amount.toLocaleString("vi-VN")} ₫, ${cat.name}${desc ? ", " + desc : ""}.`);
    return ok();
  }

  // Ngày theo giờ Việt Nam để khớp ngày giao dịch
  const vnDate = new Date((msg.date + 7 * 3600) * 1000).toISOString();
  const p = parseEmail({ id: String(msg.message_id), subject: "", body: String(msg.text), date: vnDate });
  if (!p.item) { await say(chatId, "Không nhận ra biến động trong tin này."); return ok(); }
  const it = p.item;

  const row = {
    user_id: linked.user_id,
    provider: "telegram",
    bank_txn_id: it.id,
    direction: it.direction,
    amount: it.amount,
    occurred_date: it.date,
    content: it.content.slice(0, 500),
    balance: it.balance ?? null,
  };
  const opts = { onConflict: "user_id,provider,bank_txn_id,code", ignoreDuplicates: true };
  const codes = [...new Set((it.search ?? it.content).toUpperCase().match(CODE_RE) ?? [])];
  let hit = false;
  for (const code of codes) {
    const { data: rows } = await db.from("transactions").select("id")
      .eq("user_id", linked.user_id).eq("data->>code", code).limit(1);
    if (!rows?.length) continue;
    const { error } = await db.from("bank_events").upsert({ ...row, code }, opts);
    if (error) { await say(chatId, "Lỗi ghi dữ liệu, vui lòng chia sẻ lại sau."); return new Response("retry", { status: 500 }); }
    hit = true;
  }
  if (!hit) {
    const { error } = await db.from("bank_events").upsert({ ...row, code: "" }, opts);
    if (error) { await say(chatId, "Lỗi ghi dữ liệu, vui lòng chia sẻ lại sau."); return new Response("retry", { status: 500 }); }
  }
  const sign = it.direction === "in" ? "+" : "−";
  await say(chatId, `Đã ghi nhận ${sign}${it.amount.toLocaleString("vi-VN")} ₫ (${it.date}).`);
  return ok();
});
