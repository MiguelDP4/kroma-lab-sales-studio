/**
 * Módulo de analítica Google Analytics 4 (GA4) para Kroma Lab Sales Studio.
 * - Registra page_view en cada transición de ruta SPA sin duplicar vistas consecutivas.
 * - Rastrea clics salientes a WhatsApp como evento de conversión `whatsapp_click`.
 * - Deshabilita el envío en localhost/127.0.0.1 para no contaminar métricas de producción.
 */

export const GA_MEASUREMENT_ID = 'G-9TZP014DEX';

let lastTrackedPath = null;
let outboundCleanup = null;

/**
 * Determina si el entorno actual debe enviar eventos a GA4.
 * @param {{ force?: boolean }} [options]
 * @returns {boolean}
 */
export function isAnalyticsEnabled(options = {}) {
  if (typeof window === 'undefined') return false;
  if (typeof window.gtag !== 'function') return false;

  const force = Boolean(options.force || window.__KROMA_GA_FORCE__);
  if (force) return true;

  const hostname = window.location?.hostname || '';
  if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '') {
    return false;
  }

  return true;
}

/**
 * Envía un evento `page_view` de GA4 para la navegación SPA.
 * @param {string} path Ruta normalizada (ej. '/', '/cotizador', '/pedidos')
 * @param {string} [title] Título actual del documento
 * @param {{ force?: boolean, allowDuplicate?: boolean }} [options]
 * @returns {boolean} true si el evento fue despachado a gtag
 */
export function trackPageView(path, title = '', options = {}) {
  if (!isAnalyticsEnabled(options)) return false;

  const normalizedPath = typeof path === 'string' && path.trim() ? path.trim() : '/';
  if (!options.allowDuplicate && normalizedPath === lastTrackedPath) {
    return false;
  }

  try {
    const pageTitle = title || document.title || 'Kroma Lab';
    const pageLocation = window.location?.href || '';

    window.gtag('event', 'page_view', {
      page_path: normalizedPath,
      page_title: pageTitle,
      page_location: pageLocation,
      send_to: GA_MEASUREMENT_ID,
    });
    lastTrackedPath = normalizedPath;
    return true;
  } catch (_) {
    return false;
  }
}

/**
 * Envía un evento personalizado a GA4 de forma segura (nunca lanza excepción).
 * @param {string} eventName Nombre del evento GA4 (ej. 'whatsapp_click', 'quote_calculated')
 * @param {Record<string, any>} [params] Parámetros adicionales del evento
 * @param {{ force?: boolean }} [options]
 * @returns {boolean} true si el evento fue despachado a gtag
 */
export function trackEvent(eventName, params = {}, options = {}) {
  if (!eventName || typeof eventName !== 'string' || !eventName.trim()) return false;
  if (!isAnalyticsEnabled(options)) return false;

  try {
    window.gtag('event', eventName.trim(), {
      ...params,
      send_to: GA_MEASUREMENT_ID,
    });
    return true;
  } catch (_) {
    return false;
  }
}

/**
 * Registra un listener global delegado para rastrear:
 *  - Clics en enlaces de WhatsApp (`whatsapp_click`)
 *  - Clics en botones con ID o acordeones FAQ `<summary>` (`cta_click`)
 * @param {{ force?: boolean }} [options]
 * @returns {() => void} Función de limpieza para remover el listener
 */
export function initOutboundTracking(options = {}) {
  if (typeof outboundCleanup === 'function') {
    outboundCleanup();
  }

  const handleClick = (event) => {
    const sourcePath = window.location?.pathname || '/';

    const anchor = event.target?.closest?.('a[href]');
    if (anchor) {
      const href = anchor.getAttribute('href') || '';
      if (/wa\.me\/|api\.whatsapp\.com/i.test(href)) {
        trackEvent(
          'whatsapp_click',
          {
            link_url: href,
            link_text: (anchor.textContent || '').trim().slice(0, 80),
            source_path: sourcePath,
          },
          options
        );
      }
      return;
    }

    const interactive = event.target?.closest?.('button[id], summary');
    if (!interactive) return;

    const tag = interactive.tagName.toLowerCase();
    trackEvent(
      'cta_click',
      {
        element_id: interactive.id || tag,
        element_type: tag,
        element_text: (interactive.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 80),
        source_path: sourcePath,
      },
      options
    );
  };

  document.addEventListener('click', handleClick);
  outboundCleanup = () => {
    document.removeEventListener('click', handleClick);
    outboundCleanup = null;
  };
  return outboundCleanup;
}

/**
 * Reinicia estado interno del módulo (útil en pruebas unitarias).
 */
export function resetAnalyticsState() {
  lastTrackedPath = null;
  if (typeof outboundCleanup === 'function') {
    outboundCleanup();
  }
}
