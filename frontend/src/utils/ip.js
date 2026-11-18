import axios from 'axios';
import { API_BASE } from '../config/api';

function cleanDetectedIp(raw) {
  if (!raw || typeof raw !== 'string') return '';
  return raw.replace(/^::ffff:/, '').trim();
}

function isLoopbackIp(ip) {
  return !ip || ip === '127.0.0.1' || ip === '::1' || ip === 'localhost';
}

/**
 * Detects the client's real IP address using:
 * 1. Backend /api/auth/client-ip (reverse-proxy headers in production)
 * 2. Public IP JSON providers (for local dev or direct connections)
 * 3. JSONP fallback (ad-blocker immune)
 */
export async function detectClientIp() {
  try {
    const res = await axios.get(`${API_BASE}/auth/client-ip`, { timeout: 4000 });
    const serverIp = cleanDetectedIp(res.data?.ip);
    const isLoopback = res.data?.isLoopback;
    if (serverIp && !isLoopback && !isLoopbackIp(serverIp)) {
      return serverIp;
    }
  } catch (err) {
    console.warn('[IP fetch] Backend /client-ip failed:', err?.message);
  }

  const publicProviders = [
    { url: 'https://api.ipify.org?format=json', key: 'ip' },
    { url: 'https://api64.ipify.org?format=json', key: 'ip' },
    { url: 'https://ipinfo.io/json', key: 'ip' },
    { url: 'https://api.seeip.org/jsonip', key: 'ip' }
  ];

  for (const provider of publicProviders) {
    try {
      const response = await fetch(provider.url, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(3000)
      });
      if (response.ok) {
        const data = await response.json();
        const detectedIp = cleanDetectedIp(data?.[provider.key]);
        if (detectedIp && !isLoopbackIp(detectedIp)) {
          return detectedIp;
        }
      }
    } catch (err) {
      console.warn(`[IP fetch] ${provider.url} failed:`, err?.message);
    }
  }

  try {
    const jsonpIp = await new Promise((resolve, reject) => {
      const callbackName = `__stepway_cb_${Date.now()}`;
      const script = document.createElement('script');
      const timeoutId = setTimeout(() => {
        cleanup();
        reject(new Error('JSONP timeout'));
      }, 3000);

      function cleanup() {
        clearTimeout(timeoutId);
        delete window[callbackName];
        if (script.parentNode) script.parentNode.removeChild(script);
      }

      window[callbackName] = (data) => {
        cleanup();
        if (data && data.ip) resolve(data.ip);
        else reject(new Error('No IP in response'));
      };

      script.src = `https://api.ipify.org?format=jsonp&callback=${callbackName}`;
      script.onerror = () => {
        cleanup();
        reject(new Error('Script load error'));
      };
      document.body.appendChild(script);
    });

    const cleaned = cleanDetectedIp(jsonpIp);
    if (cleaned && !isLoopbackIp(cleaned)) {
      return cleaned;
    }
  } catch (jsonpErr) {
    console.warn('[IP fetch] JSONP fallback failed:', jsonpErr?.message);
  }

  return '';
}
