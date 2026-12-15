import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  GA_MEASUREMENT_ID,
  isAnalyticsEnabled,
  trackPageView,
  trackEvent,
  initOutboundTracking,
  resetAnalyticsState,
} from '../src/js/modules/analytics.js';

describe('analytics.js — Google Analytics 4 (GA4)', () => {
  beforeEach(() => {
    resetAnalyticsState();
    delete window.gtag;
    delete window.__KROMA_GA_FORCE__;
  });

  afterEach(() => {
    resetAnalyticsState();
    delete window.gtag;
    delete window.__KROMA_GA_FORCE__;
    document.body.innerHTML = '';
  });

  it('expone el ID de medición oficial de Kroma Lab', () => {
    expect(GA_MEASUREMENT_ID).toBe('G-9TZP014DEX');
  });

  describe('isAnalyticsEnabled()', () => {
    it('retorna false si window.gtag no existe', () => {
      expect(isAnalyticsEnabled({ force: true })).toBe(false);
    });

    it('retorna false en localhost sin force', () => {
      window.gtag = vi.fn();
      // jsdom usa localhost por defecto
      expect(isAnalyticsEnabled()).toBe(false);
    });

    it('retorna true cuando force está activo y gtag es función', () => {
      window.gtag = vi.fn();
      expect(isAnalyticsEnabled({ force: true })).toBe(true);
    });

    it('retorna true cuando __KROMA_GA_FORCE__ está activo', () => {
      window.gtag = vi.fn();
      window.__KROMA_GA_FORCE__ = true;
      expect(isAnalyticsEnabled()).toBe(true);
    });

    it('retorna true en dominio de producción (kromalab.gt)', () => {
      window.gtag = vi.fn();
      const origLocation = window.location;
      Object.defineProperty(window, 'location', {
        configurable: true,
        value: { hostname: 'kromalab.gt', href: 'https://kromalab.gt/', pathname: '/' },
      });
      try {
        expect(isAnalyticsEnabled()).toBe(true);
      } finally {
        Object.defineProperty(window, 'location', { configurable: true, value: origLocation });
      }
    });
  });

  describe('trackPageView()', () => {
    it('no envía nada si analytics está deshabilitado', () => {
      window.gtag = vi.fn();
      expect(trackPageView('/pedidos', 'Pedidos')).toBe(false);
      expect(window.gtag).not.toHaveBeenCalled();
    });

    it('envía page_view con ruta, título y send_to correcto', () => {
      window.gtag = vi.fn();
      const sent = trackPageView('/cotizador', 'Cotizador Kroma Lab', { force: true });
      expect(sent).toBe(true);
      expect(window.gtag).toHaveBeenCalledTimes(1);
      expect(window.gtag).toHaveBeenCalledWith(
        'event',
        'page_view',
        expect.objectContaining({
          page_path: '/cotizador',
          page_title: 'Cotizador Kroma Lab',
          send_to: 'G-9TZP014DEX',
        })
      );
    });

    it('evita duplicar page_view consecutivo para la misma ruta', () => {
      window.gtag = vi.fn();
      expect(trackPageView('/', 'Inicio', { force: true })).toBe(true);
      expect(trackPageView('/', 'Inicio', { force: true })).toBe(false);
      expect(trackPageView('/', 'Inicio', { force: true, allowDuplicate: true })).toBe(true);
      expect(window.gtag).toHaveBeenCalledTimes(2);
    });

    it('normaliza ruta vacía a "/" y tolera errores en gtag sin lanzar excepción', () => {
      window.gtag = vi.fn(() => {
        throw new Error('Blocked by adblocker');
      });
      expect(trackPageView('', '', { force: true })).toBe(false);
    });
  });

  describe('trackEvent()', () => {
    it('ignora nombres de evento vacíos o no string', () => {
      window.gtag = vi.fn();
      expect(trackEvent('', {}, { force: true })).toBe(false);
      expect(trackEvent(null, {}, { force: true })).toBe(false);
      expect(window.gtag).not.toHaveBeenCalled();
    });

    it('envía evento personalizado con parámetros y send_to', () => {
      window.gtag = vi.fn();
      const ok = trackEvent('quote_calculated', { meters: 2, total_q: 230 }, { force: true });
      expect(ok).toBe(true);
      expect(window.gtag).toHaveBeenCalledWith('event', 'quote_calculated', {
        meters: 2,
        total_q: 230,
        send_to: 'G-9TZP014DEX',
      });
    });

    it('retorna false si gtag lanza excepción', () => {
      window.gtag = vi.fn(() => {
        throw new Error('gtag error');
      });
      expect(trackEvent('whatsapp_click', {}, { force: true })).toBe(false);
    });
  });

  describe('initOutboundTracking()', () => {
    it('rastrea clics en enlaces de WhatsApp (wa.me y api.whatsapp.com)', () => {
      window.gtag = vi.fn();
      document.body.innerHTML = `
        <a id="waLink" href="https://api.whatsapp.com/send?phone=50254066217">Cotizar por WhatsApp</a>
        <a id="otherLink" href="https://kromalab.gt/cotizador">Ir al sitio</a>
      `;

      const cleanup = initOutboundTracking({ force: true });

      // Clic fuera de un enlace (ej. en un div) no hace nada
      const div = document.createElement('div');
      document.body.appendChild(div);
      div.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      expect(window.gtag).not.toHaveBeenCalled();

      // Clic en enlace no-WhatsApp no dispara evento
      const other = document.getElementById('otherLink');
      other.addEventListener('click', (e) => e.preventDefault());
      other.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      expect(window.gtag).not.toHaveBeenCalled();

      // Clic en enlace WhatsApp sí dispara whatsapp_click
      const wa = document.getElementById('waLink');
      wa.addEventListener('click', (e) => e.preventDefault());
      wa.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      expect(window.gtag).toHaveBeenCalledTimes(1);
      expect(window.gtag).toHaveBeenCalledWith(
        'event',
        'whatsapp_click',
        expect.objectContaining({
          link_url: 'https://api.whatsapp.com/send?phone=50254066217',
          link_text: 'Cotizar por WhatsApp',
          send_to: 'G-9TZP014DEX',
        })
      );

      // Re-inicializar reemplaza listener anterior sin duplicar eventos
      initOutboundTracking({ force: true });
      wa.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      expect(window.gtag).toHaveBeenCalledTimes(2);

      // También rastrea wa.me sin texto
      const wa2 = document.createElement('a');
      wa2.setAttribute('href', 'https://wa.me/50254066217');
      wa2.addEventListener('click', (e) => e.preventDefault());
      document.body.appendChild(wa2);
      wa2.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      expect(window.gtag).toHaveBeenCalledTimes(3);

      cleanup();
    });

    it('rastrea clics en botones con id y acordeones FAQ <summary> como cta_click', () => {
      window.gtag = vi.fn();
      document.body.innerHTML = `
        <button id="btnAddToCart" type="button">  Agregar al   Carrito  </button>
        <details><summary>¿Resiste agua y lavadas?</summary><p>Sí</p></details>
      `;

      const cleanup = initOutboundTracking({ force: true });

      document.getElementById('btnAddToCart').dispatchEvent(new MouseEvent('click', { bubbles: true }));
      expect(window.gtag).toHaveBeenCalledWith(
        'event',
        'cta_click',
        expect.objectContaining({
          element_id: 'btnAddToCart',
          element_type: 'button',
          element_text: 'Agregar al Carrito',
          send_to: 'G-9TZP014DEX',
        })
      );

      document.querySelector('summary').dispatchEvent(new MouseEvent('click', { bubbles: true }));
      expect(window.gtag).toHaveBeenCalledWith(
        'event',
        'cta_click',
        expect.objectContaining({
          element_id: 'summary',
          element_type: 'summary',
          element_text: '¿Resiste agua y lavadas?',
          send_to: 'G-9TZP014DEX',
        })
      );

      cleanup();
    });

    it('no envía trackEvent cuando analytics está deshabilitado', () => {
      window.gtag = vi.fn();
      expect(trackEvent('whatsapp_click', { link_url: 'https://wa.me/50254066217' })).toBe(false);
      expect(window.gtag).not.toHaveBeenCalled();
    });
  });
});
