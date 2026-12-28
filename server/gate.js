import { createHash, createHmac, scryptSync, timingSafeEqual } from 'node:crypto';

const COOKIE = 'wegwijs';
const DAY = 24 * 60 * 60 * 1000;
const STAY = 7 * DAY;
const WINDOW = 10 * 60 * 1000;
const MAX_TRIES = 20; // a whole office can share one address

export const MIN_PASSWORD = 8;

// One password for the whole demo. The cookie is signed with it, so another password signs everyone out.
export function createGate(password) {
  const key = scryptSync(password, 'wegwijs-demo', 32);
  const sign = (expires) => createHmac('sha256', key).update(String(expires)).digest('base64url');
  const same = (a, b) => timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest());
  const tries = new Map(); // address -> when each recent attempt was made

  return {
    isOpenFor(req) {
      const cookie = (req.get('Cookie') ?? '').split(';').map((part) => part.trim()).find((part) => part.startsWith(`${COOKIE}=`));
      const [expires, signature] = (cookie?.slice(COOKIE.length + 1) ?? '').split('.');
      return /^\d{1,15}$/.test(expires) && Number(expires) > Date.now() && same(signature ?? '', sign(expires));
    },
    // Counted before looking, so attempts fired at the same time cannot slip past the limit.
    mayTry(address) {
      const recent = (at) => Date.now() - at < WINDOW;
      for (const [other, times] of tries) if (!times.some(recent)) tries.delete(other);
      const times = (tries.get(address) ?? []).filter(recent);
      if (times.length >= MAX_TRIES) return false;
      tries.set(address, [...times, Date.now()]);
      return true;
    },
    isRight: (attempt) => typeof attempt === 'string' && attempt.length <= 200 && same(attempt, password),
    letIn(req, res) {
      tries.delete(req.ip);
      const expires = Date.now() + STAY;
      res.cookie(COOKIE, `${expires}.${sign(expires)}`, { httpOnly: true, sameSite: 'lax', secure: req.secure, path: '/', maxAge: STAY });
    }
  };
}
