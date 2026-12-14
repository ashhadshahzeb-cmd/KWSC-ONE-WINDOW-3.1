// supabase/functions/daily_summary/index.js
import Twilio from 'twilio';

const client = Twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);

export const handler = async (event, context) => {
  // 1️⃣ Calculate start/end of today (UTC+5)
  const now = new Date();
  const offsetMs = 5 * 60 * 60 * 1000; // +05:00
  const utcMidnight = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const start = new Date(utcMidnight + offsetMs);
  const end   = new Date(start.getTime() + 24 * 60 * 60 * 1000 - 1);

  // 2️⃣ Query file_tracking_records for today’s rows
  const { data: rows, error } = await context.supabase
    .from('file_tracking_records')
    .select('id,main_category,amount,created_at')
    .gte('created_at', start.toISOString())
    .lte('created_at', end.toISOString());

  if (error) {
    console.error('Supabase query error', error);
    return { statusCode: 500, body: JSON.stringify({ error: 'DB error' }) };
  }

  // 3️⃣ Aggregate
  const totalFiles = rows.length;
  const categoryCounts = {};
  let totalAmount = 0;
  rows.forEach(r => {
    const cat = r.main_category || 'Unknown';
    categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
    const amt = parseFloat(r.amount) || 0;
    totalAmount += amt;
  });

  // 4️⃣ Build WhatsApp message
  let msg = `📊 *Daily File‑Tracking Summary* (5 PM)\n`;
  msg += `Date: ${now.toISOString().split('T')[0]}\n`;
  msg += `🗂️ Total files created: *${totalFiles}*\n`;
  msg += `💰 Total amount: *${totalAmount.toFixed(2)}*\n\n`;
  msg += `🔹 *Category breakdown:*\n`;
  for (const [cat, cnt] of Object.entries(categoryCounts)) {
    msg += `   • ${cat}: ${cnt}\n`;
  }

  // 5️⃣ Send via Twilio WhatsApp
  try {
    await client.messages.create({
      from: process.env.TWILIO_WHATSAPP_FROM,
      to:   process.env.WHATSAPP_ADMIN_TO,
      body: msg,
    });
  } catch (e) {
    console.error('Twilio send error', e);
  }

  return { statusCode: 200, body: JSON.stringify({ ok: true }) };
};