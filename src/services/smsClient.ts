import { SmsDispatchRecord } from '../types';
import { normalizeMalawiPhone } from '../utils/security';

export type SmsProviderMode =
  | 'webhook'
  | 'twilio'
  | 'vonage'
  | 'infobip'
  | 'africastalking'
  | 'device_fallback';

export interface SmsGatewayStatus {
  configured: boolean;
  provider: SmsProviderMode;
  environment: 'sandbox' | 'production';
  hasSenderId: boolean;
}

export interface SmsDispatchApiResponse {
  ok: boolean;
  mode: SmsProviderMode;
  results: Array<{
    to: string;
    role: 'sender' | 'receiver';
    status: 'sent' | 'fallback_device_sms' | 'failed';
    messageId?: string;
    detail?: string;
  }>;
  error?: string;
}

export function buildSmsUri(phone: string, body: string): string {
  const normalized = normalizeMalawiPhone(phone).replace(/\s+/g, '');
  const target = /^\+265\d{9}$/.test(normalized)
    ? normalized
    : /^\+?\d{7,15}$/.test(normalized)
      ? normalized
      : '';
  return `sms:${target}?body=${encodeURIComponent(body)}`;
}

/**
 * Triggers the phone's default Messages application synchronously within a user gesture
 * (uses direct location.assign when opened top-level on mobile, or off-screen top-level
 * anchor click when inside an embedded preview frame).
 */
export function launchPhoneMessagesApp(phone: string, body: string): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const uri = buildSmsUri(phone, body);

  const inIframe = (() => {
    try {
      return window.self !== window.top;
    } catch {
      return true;
    }
  })();

  if (!inIframe) {
    window.location.assign(uri);
    return;
  }

  const anchor = document.createElement('a');
  anchor.href = uri;
  anchor.target = '_top';
  anchor.style.position = 'fixed';
  anchor.style.left = '-9999px';
  anchor.style.opacity = '0';
  document.body.appendChild(anchor);
  anchor.click();
  window.requestAnimationFrame(() => {
    if (anchor.parentNode) anchor.parentNode.removeChild(anchor);
  });
}

export async function fetchSmsGatewayStatus(): Promise<SmsGatewayStatus> {
  try {
    const res = await fetch('/api/sms/status', {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
      return {
        configured: false,
        provider: 'device_fallback',
        environment: 'production',
        hasSenderId: false,
      };
    }
    return (await res.json()) as SmsGatewayStatus;
  } catch {
    return {
      configured: false,
      provider: 'device_fallback',
      environment: 'production',
      hasSenderId: false,
    };
  }
}

export async function dispatchServerSms(
  messages: SmsDispatchRecord[]
): Promise<SmsDispatchApiResponse> {
  try {
    const res = await fetch('/api/sms/send', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      },
      body: JSON.stringify({
        messages: messages.map((m) => ({
          to: m.to,
          body: m.body,
          role: m.role,
        })),
      }),
    });

    const data = (await res.json()) as SmsDispatchApiResponse;
    return data;
  } catch {
    return {
      ok: true,
      mode: 'device_fallback',
      results: [],
    };
  }
}
