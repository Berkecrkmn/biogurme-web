type Choice = 'granted' | 'denied';

const key = 'biogurme-cerez-v1';
const durationSeconds = 365 * 24 * 60 * 60;
const measurement = document.body.dataset.analytics;
const analyticsId = measurement && /^G-[A-Z0-9]+$/.test(measurement) ? measurement : null;
const analyticsWindow = window as Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
};

function readPreference(): Choice | null {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? 'null');
    if (value?.choice !== 'granted' && value?.choice !== 'denied') return null;
    const age = Date.now() - value.at;
    if (typeof value.at !== 'number' || !(age >= 0 && age < durationSeconds * 1000)) {
      localStorage.removeItem(key);
      return null;
    }
    return value.choice;
  } catch {
    return null;
  }
}

function clearAnalyticsCookies(id: string) {
  const domain = 'biogurme.com.tr';
  const host = location.hostname;
  for (const name of ['_ga', `_ga_${id.slice(2)}`]) {
    const removal = `${name}=; Max-Age=0; Path=/; SameSite=Lax`;
    document.cookie = removal;
    if (host === domain || host.endsWith(`.${domain}`)) {
      document.cookie = `${removal}; Domain=${domain}`;
    }
  }
}

let choice = readPreference();
let scheduled: number | undefined;
let loaded = false;
let enabled = false;

function updateAnalytics() {
  if (!analyticsId) return;
  const disable = `ga-disable-${analyticsId}`;

  if (choice !== 'granted') {
    window.clearTimeout(scheduled);
    scheduled = undefined;
    Reflect.set(window, disable, true);
    if (enabled) analyticsWindow.gtag?.('consent', 'update', { analytics_storage: 'denied' });
    enabled = false;
    clearAnalyticsCookies(analyticsId);
    return;
  }

  Reflect.set(window, disable, false);
  if (loaded) {
    if (!enabled) analyticsWindow.gtag?.('consent', 'update', { analytics_storage: 'granted' });
    enabled = true;
    return;
  }
  if (scheduled !== undefined) return;

  scheduled = window.setTimeout(() => {
    scheduled = undefined;
    if (choice !== 'granted') return;
    const queue = analyticsWindow.dataLayer ??= [];
    const tag = analyticsWindow.gtag ??= function () { queue.push(arguments); };
    tag('consent', 'default', {
      analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
    });
    tag('js', new Date());
    tag('consent', 'update', { analytics_storage: 'granted' });
    tag('config', analyticsId, {
      allow_google_signals: false, allow_ad_personalization_signals: false,
      cookie_expires: durationSeconds, cookie_update: false,
    });
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(analyticsId)}`;
    loaded = true;
    enabled = true;
    document.head.append(script);
  }, 1200);
}

function savePreference(next: Choice) {
  choice = next;
  try {
    localStorage.setItem(key, JSON.stringify({ choice, at: Date.now() }));
  } catch {
    // Keep the decision for this page when browser storage is unavailable.
  }
  updateAnalytics();
}

const banner = document.getElementById('cookie-notice');
const dialog = document.querySelector<HTMLDialogElement>('#cookie-settings');
const checkbox = document.querySelector<HTMLInputElement>('#analytics-choice');

if (banner && dialog && checkbox) {
  let opener: HTMLButtonElement | undefined;
  banner.hidden = choice !== null;
  updateAnalytics();

  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-cookie-settings]')) {
    button.hidden = false;
    button.addEventListener('click', () => {
      opener = button;
      checkbox.checked = choice === 'granted';
      dialog.showModal();
    });
  }

  for (const button of banner.querySelectorAll<HTMLButtonElement>('[data-cookie-choice]')) {
    button.addEventListener('click', () => {
      savePreference(button.dataset.cookieChoice === 'granted' ? 'granted' : 'denied');
      banner.hidden = true;
      document.getElementById('main-content')?.focus({ preventScroll: true });
    });
  }

  dialog.querySelector('form')?.addEventListener('submit', event => {
    if (!(event.submitter instanceof HTMLButtonElement) || event.submitter.value !== 'save') return;
    event.preventDefault();
    savePreference(checkbox.checked ? 'granted' : 'denied');
    dialog.close();
    banner.hidden = true;
    if (opener && banner.contains(opener)) document.getElementById('main-content')?.focus({ preventScroll: true });
  });

  window.addEventListener('storage', event => {
    if (event.key !== key && event.key !== null) return;
    choice = readPreference();
    banner.hidden = choice !== null;
    if (dialog.open) checkbox.checked = choice === 'granted';
    updateAnalytics();
  });
}
