import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

type SmsProviderId =
  | 'webhook'
  | 'twilio'
  | 'vonage'
  | 'infobip'
  | 'africastalking'
  | 'device_fallback';

interface SmsPayloadItem {
  to: string;
  body: string;
  role?: 'sender' | 'receiver';
}

interface SmsResultItem {
  to: string;
  role: 'sender' | 'receiver';
  status: 'sent' | 'fallback_device_sms' | 'failed';
  messageId?: string;
  detail?: string;
}

const smsRateBuckets = new Map<string, number[]>();

function isRateLimited(ip: string, maxRequests = 12, windowMs = 60_000): boolean {
  const now = Date.now();
  const timestamps = (smsRateBuckets.get(ip) || []).filter((ts) => now - ts < windowMs);
  if (timestamps.length >= maxRequests) {
    smsRateBuckets.set(ip, timestamps);
    return true;
  }
  timestamps.push(now);
  smsRateBuckets.set(ip, timestamps);
  return false;
}

function normalizeE164Phone(raw: string): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.replace(/[^\d+]/g, '');
  if (/^\+265\d{9}$/.test(cleaned)) return cleaned;
  if (/^265\d{9}$/.test(cleaned)) return `+${cleaned}`;
  if (/^0\d{9}$/.test(cleaned)) return `+265${cleaned.slice(1)}`;
  if (/^[89]\d{8}$/.test(cleaned)) return `+265${cleaned}`;
  if (/^\+\d{8,15}$/.test(cleaned)) return cleaned;
  return null;
}

function isSafeExternalHttpsUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host === '169.254.169.254' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function verifySameOrigin(req: Request, res: Response, next: NextFunction): void {
  const origin = req.headers.origin;
  const expectedHost = (req.get('x-forwarded-host') || req.get('host') || '').split(',')[0].trim();

  if (origin && expectedHost) {
    try {
      const originHost = new URL(origin).host;
      if (originHost !== expectedHost) {
        res.status(403).json({ ok: false, error: 'Cross-origin SMS requests are not permitted.' });
        return;
      }
    } catch {
      res.status(403).json({ ok: false, error: 'Invalid request origin.' });
      return;
    }
  }

  if (req.method === 'POST' && req.get('x-requested-with') !== 'XMLHttpRequest') {
    res.status(403).json({ ok: false, error: 'Missing required request header.' });
    return;
  }

  next();
}

function resolveActiveProvider(): SmsProviderId {
  if ((process.env.SMS_WEBHOOK_URL || '').trim() && isSafeExternalHttpsUrl((process.env.SMS_WEBHOOK_URL || '').trim())) {
    return 'webhook';
  }
  if (
    (process.env.TWILIO_ACCOUNT_SID || '').trim() &&
    (process.env.TWILIO_AUTH_TOKEN || '').trim() &&
    (process.env.TWILIO_FROM || '').trim()
  ) {
    return 'twilio';
  }
  if (
    (process.env.VONAGE_API_KEY || '').trim() &&
    (process.env.VONAGE_API_SECRET || '').trim()
  ) {
    return 'vonage';
  }
  if (
    (process.env.INFOBIP_BASE_URL || '').trim() &&
    (process.env.INFOBIP_API_KEY || '').trim()
  ) {
    return 'infobip';
  }
  if (
    (process.env.AFRICASTALKING_USERNAME || '').trim() &&
    (process.env.AFRICASTALKING_API_KEY || '').trim()
  ) {
    return 'africastalking';
  }
  return 'device_fallback';
}

async function dispatchSingleSms(
  provider: SmsProviderId,
  to: string,
  body: string,
  role: 'sender' | 'receiver'
): Promise<{ ok: boolean; messageId?: string; detail: string }> {
  if (provider === 'webhook') {
    const webhookUrl = (process.env.SMS_WEBHOOK_URL || '').trim();
    if (!isSafeExternalHttpsUrl(webhookUrl)) {
      return { ok: false, detail: 'Invalid SMS_WEBHOOK_URL configuration' };
    }
    const authHeader = (process.env.SMS_WEBHOOK_AUTH || '').trim();
    const headers: Record<string, string> = {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    };
    if (authHeader) {
      headers.Authorization = authHeader;
    }
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify({ to, message: body, text: body, role }),
      signal: AbortSignal.timeout(10_000),
    });
    return {
      ok: response.ok,
      detail: response.ok ? 'Dispatched via SIM webhook' : `Webhook error (${response.status})`,
    };
  }

  if (provider === 'twilio') {
    const sid = (process.env.TWILIO_ACCOUNT_SID || '').trim();
    const token = (process.env.TWILIO_AUTH_TOKEN || '').trim();
    const from = (process.env.TWILIO_FROM || '').trim();
    const params = new URLSearchParams();
    params.set('To', to);
    params.set('From', from);
    params.set('Body', body);

    const basicAuth = Buffer.from(`${sid}:${token}`).toString('base64');
    const response = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`,
      {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/x-www-form-urlencoded',
          Authorization: `Basic ${basicAuth}`,
        },
        body: params.toString(),
        signal: AbortSignal.timeout(10_000),
      }
    );
    const data = (await response.json().catch(() => null)) as { sid?: string; message?: string } | null;
    return {
      ok: response.ok,
      messageId: data?.sid,
      detail: response.ok ? 'Sent via Twilio' : data?.message || `Twilio error (${response.status})`,
    };
  }

  if (provider === 'vonage') {
    const apiKey = (process.env.VONAGE_API_KEY || '').trim();
    const apiSecret = (process.env.VONAGE_API_SECRET || '').trim();
    const from = (process.env.VONAGE_FROM || 'MPAMBA').trim();
    const response = await fetch('https://rest.nexmo.com/sms/json', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        api_key: apiKey,
        api_secret: apiSecret,
        to: to.replace(/^\+/, ''),
        from,
        text: body,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    const data = (await response.json().catch(() => null)) as {
      messages?: Array<{ status?: string; 'message-id'?: string; 'error-text'?: string }>;
    } | null;
    const msg = data?.messages?.[0];
    const ok = response.ok && msg?.status === '0';
    return {
      ok,
      messageId: msg?.['message-id'],
      detail: ok ? 'Sent via Vonage' : msg?.['error-text'] || `Vonage error (${response.status})`,
    };
  }

  if (provider === 'infobip') {
    const rawBase = (process.env.INFOBIP_BASE_URL || '').trim().replace(/\/+$/, '');
    const baseUrl = rawBase.startsWith('http') ? rawBase : `https://${rawBase}`;
    if (!isSafeExternalHttpsUrl(baseUrl)) {
      return { ok: false, detail: 'Invalid INFOBIP_BASE_URL configuration' };
    }
    const apiKey = (process.env.INFOBIP_API_KEY || '').trim();
    const from = (process.env.INFOBIP_FROM || 'MPAMBA').trim();
    const response = await fetch(`${baseUrl}/sms/2/text/advanced`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `App ${apiKey}`,
      },
      body: JSON.stringify({
        messages: [
          {
            destinations: [{ to: to.replace(/^\+/, '') }],
            from,
            text: body,
          },
        ],
      }),
      signal: AbortSignal.timeout(10_000),
    });
    const data = (await response.json().catch(() => null)) as {
      messages?: Array<{ messageId?: string; status?: { description?: string } }>;
    } | null;
    const msg = data?.messages?.[0];
    return {
      ok: response.ok,
      messageId: msg?.messageId,
      detail: msg?.status?.description || (response.ok ? 'Sent via Infobip' : `Infobip error (${response.status})`),
    };
  }

  // Africa's Talking
  const username = (process.env.AFRICASTALKING_USERNAME || '').trim();
  const apiKey = (process.env.AFRICASTALKING_API_KEY || '').trim();
  const senderId = (process.env.AFRICASTALKING_SENDER_ID || '').trim();
  const envMode = (process.env.AFRICASTALKING_ENV || '').trim().toLowerCase();
  const isSandbox = envMode === 'sandbox' || username.toLowerCase() === 'sandbox';
  const endpoint = isSandbox
    ? 'https://api.sandbox.africastalking.com/version1/messaging'
    : 'https://api.africastalking.com/version1/messaging';

  const params = new URLSearchParams();
  params.set('username', username);
  params.set('to', to);
  params.set('message', body);
  if (senderId) {
    params.set('from', senderId);
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/x-www-form-urlencoded',
      apiKey,
    },
    body: params.toString(),
    signal: AbortSignal.timeout(10_000),
  });

  const parsed = (await response.json().catch(() => null)) as {
    SMSMessageData?: {
      Message?: string;
      Recipients?: Array<{
        statusCode?: number;
        status?: string;
        messageId?: string;
      }>;
    };
  } | null;

  if (!response.ok) {
    return {
      ok: false,
      detail: parsed?.SMSMessageData?.Message || `Gateway error (${response.status})`,
    };
  }

  const recipient = parsed?.SMSMessageData?.Recipients?.[0];
  const statusStr = recipient?.status || parsed?.SMSMessageData?.Message || 'Sent';
  const accepted =
    recipient?.statusCode === 100 ||
    recipient?.statusCode === 101 ||
    recipient?.statusCode === 102 ||
    /success|sent/i.test(statusStr);

  return {
    ok: accepted,
    messageId: recipient?.messageId,
    detail: statusStr,
  };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '32kb' }));

  app.get('/api/sms/status', (_req, res) => {
    const provider = resolveActiveProvider();
    const atUsername = (process.env.AFRICASTALKING_USERNAME || '').trim().toLowerCase();
    const envMode = (process.env.AFRICASTALKING_ENV || '').trim().toLowerCase();
    const isSandbox = provider === 'africastalking' && (envMode === 'sandbox' || atUsername === 'sandbox');
    res.json({
      configured: provider !== 'device_fallback',
      provider,
      environment: isSandbox ? 'sandbox' : 'production',
      hasSenderId: Boolean(
        (process.env.AFRICASTALKING_SENDER_ID || '').trim() ||
          (process.env.TWILIO_FROM || '').trim() ||
          (process.env.VONAGE_FROM || '').trim() ||
          (process.env.INFOBIP_FROM || '').trim()
      ),
    });
  });

  app.post('/api/sms/send', verifySameOrigin, async (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (isRateLimited(clientIp)) {
      res.status(429).json({ ok: false, error: 'Too many SMS requests. Please wait a moment.' });
      return;
    }

    const rawMessages = req.body?.messages;
    if (!Array.isArray(rawMessages) || rawMessages.length === 0 || rawMessages.length > 2) {
      res.status(400).json({ ok: false, error: 'Provide 1 or 2 SMS messages to dispatch.' });
      return;
    }

    const validated: Array<{ to: string; body: string; role: 'sender' | 'receiver' }> = [];
    for (const item of rawMessages as SmsPayloadItem[]) {
      const normalizedTo = normalizeE164Phone(item?.to);
      if (!normalizedTo) {
        continue;
      }
      if (typeof item?.body !== 'string' || item.body.trim().length === 0 || item.body.length > 640) {
        res.status(400).json({ ok: false, error: 'Invalid SMS message text length.' });
        return;
      }
      validated.push({
        to: normalizedTo,
        body: item.body.trim(),
        role: item.role === 'sender' ? 'sender' : 'receiver',
      });
    }

    if (validated.length === 0) {
      res.status(200).json({
        ok: true,
        mode: 'device_fallback',
        results: [],
      });
      return;
    }

    const provider = resolveActiveProvider();
    if (provider === 'device_fallback') {
      const fallbackResults: SmsResultItem[] = validated.map((m) => ({
        to: m.to,
        role: m.role,
        status: 'fallback_device_sms',
        detail: 'Phone default Messages app fallback (no SMS gateway keys configured)',
      }));
      res.status(200).json({
        ok: true,
        mode: 'device_fallback',
        results: fallbackResults,
      });
      return;
    }

    const results: SmsResultItem[] = [];
    for (const msg of validated) {
      try {
        const outcome = await dispatchSingleSms(provider, msg.to, msg.body, msg.role);
        results.push({
          to: msg.to,
          role: msg.role,
          status: outcome.ok ? 'sent' : 'failed',
          messageId: outcome.messageId,
          detail: outcome.detail,
        });
      } catch (err) {
        results.push({
          to: msg.to,
          role: msg.role,
          status: 'failed',
          detail: err instanceof Error ? err.message : 'Network error',
        });
      }
    }

    const allSent = results.every((r) => r.status === 'sent');
    res.status(200).json({
      ok: allSent,
      mode: provider,
      results,
    });
  });

  if (!IS_PROD) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
