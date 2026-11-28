// Receives the quote form and emails it to the sales inbox.
// The inbox address and the Resend key live only in Vercel environment variables,
// so they never appear in the page, its source code or the browser.
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clip = (v, n) => String(v ?? '').trim().slice(0, n);
const MIN_G = Number(process.env.MIN_GRAMS || 100);

module.exports = async (req, res) => {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ error: 'Method not allowed' }); }
  const b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  if (b.website) return res.status(200).json({ ok: true }); // bot filled the hidden field: pretend success, send nothing
  const d = {
    name: clip(b.name, 120), email: clip(b.email, 200), phone: clip(b.phone, 60), country: clip(b.country, 80),
    stone: clip(b.stone, 60), grams: Number(b.grams) || 0, form: clip(b.form, 20), message: clip(b.message, 4000)
  };
  if (!d.name || !/^\S+@\S+\.\S+$/.test(d.email)) return res.status(400).json({ error: 'Name and a valid email are required' });
  if (d.stone !== 'jewelry' && d.grams < MIN_G) return res.status(400).json({ error: `Minimum order is ${MIN_G} g` });
  const to = process.env.QUOTE_TO_EMAIL, key = process.env.RESEND_API_KEY;
  if (!to || !key) return res.status(500).json({ error: 'Email is not set up yet' });

  const rows = [['Name', d.name], ['Email', d.email], ['Phone / WhatsApp', d.phone], ['Country', d.country],
    ['Stone', d.stone], ['Quantity', d.grams ? d.grams + ' g' : '—'], ['Form', d.form], ['Message', d.message]];
  const html = `<h2 style="font-family:Georgia,serif">New quote request</h2><table cellpadding="6" style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:14px">` +
    rows.map(([k, v]) => `<tr><td style="color:#666;vertical-align:top">${esc(k)}</td><td><b>${esc(v || '—').replace(/\n/g, '<br>')}</b></td></tr>`).join('') + `</table>`;
  const text = rows.map(([k, v]) => `${k}: ${v || '—'}`).join('\n');

  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.QUOTE_FROM || 'Lajward Website <onboarding@resend.dev>',
      to: [to], reply_to: d.email,
      subject: `Quote request: ${d.grams ? d.grams + ' g ' : ''}${d.stone || 'stones'} from ${d.name}`,
      html, text
    })
  });
  if (!r.ok) { console.error('Resend error', r.status, await r.text()); return res.status(502).json({ error: 'Could not send' }); }
  return res.status(200).json({ ok: true });
};
