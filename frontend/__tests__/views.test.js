import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { ordersView } from '../src/js/views/orders-view.js';
import { productionView } from '../src/js/views/production-view.js';
import { clientsView } from '../src/js/views/clients-view.js';
import { usersView } from '../src/js/views/users-view.js';
import { reportsView } from '../src/js/views/reports-view.js';
import { quoterView, renderSeoPricingTiers } from '../src/js/views/quoter-view.js';
import { store } from '../src/js/store.js';
import { profitabilityView } from '../src/js/views/profitability-view.js';
import { inventoryView } from '../src/js/views/inventory-view.js';
import { receivablesView } from '../src/js/views/receivables-view.js';
import { dispatchView } from '../src/js/views/dispatch-view.js';
import { softwareView } from '../src/js/views/software-view.js';
import { quotesView } from '../src/js/views/quotes-view.js';
import { accountView } from '../src/js/views/account-view.js';
import { ordersStore } from '../src/js/modules/orders-store.js';
import { productionStore } from '../src/js/modules/production-store.js';
import { clientsStore } from '../src/js/modules/clients-store.js';
import { inventoryStore } from '../src/js/modules/inventory-store.js';
import { dispatchStore } from '../src/js/modules/dispatch-store.js';
import { receivablesStore } from '../src/js/modules/receivables-store.js';
import { quotesStore } from '../src/js/modules/quotes-store.js';
import { usersStore } from '../src/js/modules/users-store.js';
import { store } from '../src/js/store.js';

describe('Vistas Modulares SPA', () => {
  beforeEach(() => {
    store.clearUser();
  });

  describe('ordersView', () => {
    it('renderiza la vista para visitantes no autenticados por defecto con vista de cliente', () => {
      store.clearUser();
      const html = ordersView.render();
      expect(html).toContain('Portal de Clientes');
      expect(html).toContain('Mis Pedidos UV DTF');
    });

    it('renderiza la vista para clientes con título de portal de clientes', () => {
      store.setUser({ id: '1', role: 'CUSTOMER' }, 'tok');
      const html = ordersView.render();
      expect(html).toContain('Portal de Clientes');
      expect(html).toContain('Mis Pedidos UV DTF');
      expect(html).not.toContain('Gestión Operativa B2B');
    });

    it('renderiza la vista para staff (ADMIN/EMPLOYEE) con columnas operativas', () => {
      store.setUser({ id: '1', role: 'EMPLOYEE' }, 'tok');
      const html = ordersView.render();
      expect(html).toContain('Gestión Operativa B2B');
      expect(html).toContain('Control General de Pedidos');
      expect(html).toContain('Cliente');
    });
  });

  describe('productionView', () => {
    it('renderiza el tablero Kanban de producción con las 4 estaciones de trabajo', () => {
      const html = productionView.render();
      expect(html).toContain('Tablero de Producción — Impresora Audley');
      expect(html).toContain('1. En Cola Audley');
      expect(html).toContain('2. Imprimiendo UV');
      expect(html).toContain('3. Laminado y Corte');
      expect(html).toContain('4. Listo / Empaque');
    });
  });

  describe('clientsView', () => {
    it('renderiza el directorio B2B con tabla de clientes y botón de registro', () => {
      const html = clientsView.render();
      expect(html).toContain('Directorio de Clientes');
      expect(html).toContain('Cartera B2B');
      expect(html).toContain('Registrar Cliente');
      expect(html).toContain('NIT (SAT)');
    });
  });

  describe('usersView', () => {
    it('renderiza la administración de usuarios y permisos RBAC', () => {
      const html = usersView.render();
      expect(html).toContain('Administración de Usuarios');
      expect(html).toContain('Seguridad y Acceso RBAC');
      expect(html).toContain('Invitar Empleado');
      expect(html).toContain('Rol Asignado');
    });
  });

  describe('reportsView', () => {
    it('renderiza la interfaz de reportes con métricas y botones de exportación', () => {
      const html = reportsView.render();
      expect(html).toContain('Reportes y Analítica Comercial');
      expect(html).toContain('Bobina Audley 28cm');
      expect(html).toContain('btnExportOrdersCSV');
      expect(html).toContain('btnExportClientsCSV');
      expect(html).toContain('btnExportRollCSV');
    });
  });

  describe('profitabilityView', () => {
    it('renderiza la interfaz de costos industriales y rentabilidad unitaria', () => {
      const html = profitabilityView.render();
      expect(html).toContain('Costos y Rentabilidad Unitaria');
      expect(html).toContain('Calculadora de Tiraje por Medidas y Negociador de Descuentos');
      expect(html).toContain('btnOpenCostsConfigModal');
      expect(html).toContain('costsConfigModal');
    });

    it('ejecuta onMount y retorna una función de limpieza (teardown)', () => {
      document.body.innerHTML = profitabilityView.render();
      expect(typeof profitabilityView.onMount).toBe('function');
      const cleanup = profitabilityView.onMount();
      expect(typeof cleanup).toBe('function');
      cleanup();
    });
  });

  describe('inventoryView', () => {
    it('renderiza la interfaz de inventario de insumos de taller', () => {
      const html = inventoryView.render();
      expect(html).toContain('Inventario de Insumos de Taller');
      expect(html).toContain('btnOpenRestockModal');
      expect(html).toContain('btnExportKardexCSV');
      expect(html).toContain('restockModal');
      expect(html).toContain('adjustStockModal');
    });

    it('ejecuta onMount y retorna una función de limpieza (teardown)', () => {
      document.body.innerHTML = inventoryView.render();
      expect(typeof inventoryView.onMount).toBe('function');
      const cleanup = inventoryView.onMount();
      expect(typeof cleanup).toBe('function');
      cleanup();
    });
  });

  describe('receivablesView', () => {
    it('renderiza la interfaz de cuentas por cobrar y saldos B2B', () => {
      const html = receivablesView.render();
      expect(html).toContain('Cuentas por Cobrar y Saldos B2B');
      expect(html).toContain('btnOpenRecordPaymentModal');
      expect(html).toContain('btnExportReceivablesCSV');
      expect(html).toContain('recordPaymentModal');
      expect(html).toContain('viewPaymentsModal');
    });

    it('ejecuta onMount y retorna una función de limpieza (teardown)', () => {
      document.body.innerHTML = receivablesView.render();
      expect(typeof receivablesView.onMount).toBe('function');
      const cleanup = receivablesView.onMount();
      expect(typeof cleanup).toBe('function');
      cleanup();
    });
  });

  describe('dispatchView', () => {
    it('renderiza la interfaz de remisiones y guías de entrega', () => {
      const html = dispatchView.render();
      expect(html).toContain('Remisiones y Guías de Entrega');
      expect(html).toContain('btnOpenCreateDispatchModal');
      expect(html).toContain('btnExportDispatchCSV');
      expect(html).toContain('createDispatchModal');
      expect(html).toContain('dispatchSheetModal');
    });

    it('ejecuta onMount y retorna una función de limpieza (teardown)', () => {
      document.body.innerHTML = dispatchView.render();
      expect(typeof dispatchView.onMount).toBe('function');
      const cleanup = dispatchView.onMount();
      expect(typeof cleanup).toBe('function');
      cleanup();
    });
  });

  describe('quoterView', () => {
    it('renderiza la interfaz completa del cotizador con canvas y controles', () => {
      const html = quoterView.render();
      expect(html).toContain('rollCanvas');
      expect(html).toContain('stickerWidth');
      expect(html).toContain('stickerHeight');
      expect(html).toContain('stickerQty');
      expect(html).toContain('optCutting');
      expect(html).toContain('quoterShippingPolicyBanner');
      expect(html).toContain('quoterShippingIncentive');
    });

    it('mantiene la jerarquia visual: medidas -> canvas bobina -> uploader -> cantidad -> corte', () => {
      const html = quoterView.render();
      const posWidth = html.indexOf('id="stickerWidth"');
      const posHeight = html.indexOf('id="stickerHeight"');
      const posCanvas = html.indexOf('id="rollCanvas"');
      const posUploader = html.indexOf('id="quoterFileInput"');
      const posQty = html.indexOf('id="stickerQty"');
      const posCutting = html.indexOf('id="optCutting"');

      expect(posWidth).toBeGreaterThan(0);
      expect(posHeight).toBeGreaterThan(posWidth);
      expect(posCanvas).toBeGreaterThan(posHeight);
      expect(posUploader).toBeGreaterThan(posCanvas);
      expect(posQty).toBeGreaterThan(posUploader);
      expect(posCutting).toBeGreaterThan(posQty);
    });

    it('incluye secciones informativas SEO-friendly (beneficios, superficies, tarifas, FAQ y footer #contacto)', () => {
      store.setPricingStatus('loaded');
      const html = quoterView.render();
      expect(html).toContain('id="beneficios-uv-dtf"');
      expect(html).toContain('id="superficies-compatibles"');
      expect(html).toContain('id="tarifas-volumen"');
      expect(html).toContain('id="preguntas-frecuentes"');
      expect(html).toContain('id="contacto"');
      expect(html).toContain('Q150');
      expect(html).toContain('Q95');
      expect(html).toContain('<details class="seo-faq-item">');
    });

    it('muestra skeletons en precio y lista de tarifas mientras pricingStatus es loading', () => {
      store.setPricingStatus('loading');
      const html = quoterView.render();
      expect(html).toContain('pricing-skeleton-inline');
      expect(html).toContain('pricing-skeleton-total');
      expect(html).toContain('skeleton-tier-card');

      const tiersHtml = renderSeoPricingTiers('loading');
      expect(tiersHtml.match(/skeleton-tier-card/g)).toHaveLength(5);
      expect(tiersHtml).not.toContain('Q150');
    });

    it('muestra el mensaje de error en precio y lista de tarifas cuando pricingStatus es error', () => {
      store.setPricingStatus('error');
      const html = quoterView.render();
      expect(html).toContain('No se pudieron cargar los precios, inténtelo más tarde');
      expect(html).toContain('pricing-error-msg');
      expect(html).toContain('pricing-tiers-error');

      const tiersHtml = renderSeoPricingTiers('error');
      expect(tiersHtml).toContain('No se pudieron cargar los precios, inténtelo más tarde');
      expect(tiersHtml).toContain('data-retry-pricing="true"');
      store.setPricingStatus('loaded');
    });

    it('ejecuta onMount sin errores cuando el DOM contiene los elementos', () => {
      document.body.innerHTML = quoterView.render();
      expect(typeof quoterView.onMount).toBe('function');
      const cleanup = quoterView.onMount();
      if (typeof cleanup === 'function') {
        cleanup();
      }
    });
  });

  describe('softwareView', () => {
    it('renderiza la interfaz de Kroma Spot Studio y el GIF animado', () => {
      const html = softwareView.render();
      expect(html).toContain('KROMA SPOT STUDIO');
      expect(html).toContain('kroma_spot_studio_vs_photoshop.gif');
      expect(html).toContain('Spot_1');
      expect(html).toContain('Spot_3');
      expect(html).toContain('Q195 GTQ');
    });

    it('ejecuta onMount y retorna una función de limpieza (teardown)', () => {
      const container = document.createElement('div');
      container.innerHTML = softwareView.render();
      document.body.appendChild(container);
      const cleanup = softwareView.onMount(container);
      expect(typeof cleanup).toBe('function');
      cleanup();
      document.body.removeChild(container);
    });
  });

  describe('Skeleton Loaders en Vistas con isLoading = true', () => {
    afterEach(() => {
      document.body.innerHTML = '';
      ordersStore.isLoading = false;
      productionStore.isLoading = false;
      clientsStore.isLoading = false;
      inventoryStore.isLoading = false;
      dispatchStore.isLoading = false;
      receivablesStore.isLoading = false;
      quotesStore.isLoading = false;
      usersStore.isLoading = false;
      store.state.isLoading = false;
    });

    it('ordersView renderiza skeletons en métricas y tablas cuando ordersStore.isLoading es true', () => {
      store.setUser({ id: '1', role: 'ADMIN' }, 'tok');
      ordersStore.isLoading = true;
      const html = ordersView.render();
      expect(html).toContain('skeleton-metric-card');
      expect(html).toContain('skeleton-table-row');
    });

    it('productionView renderiza skeleton kanban cuando productionStore.isLoading es true', () => {
      productionStore.isLoading = true;
      const html = productionView.render();
      expect(html).toContain('skeleton-kanban-card');
    });

    it('clientsView renderiza skeletons en métricas y tablas cuando clientsStore.isLoading es true', () => {
      clientsStore.isLoading = true;
      const html = clientsView.render();
      expect(html).toContain('skeleton-metric-card');
      expect(html).toContain('skeleton-table-row');
    });

    it('inventoryView renderiza skeletons en métricas, tarjetas y kardex cuando inventoryStore.isLoading es true', () => {
      inventoryStore.isLoading = true;
      const html = inventoryView.render();
      expect(html).toContain('skeleton-metric-card');
      expect(html).toContain('skeleton-card');
      expect(html).toContain('skeleton-table-row');
    });

    it('dispatchView renderiza skeletons en métricas y tarjetas cuando dispatchStore.isLoading es true', () => {
      dispatchStore.isLoading = true;
      const html = dispatchView.render();
      expect(html).toContain('skeleton-metric-card');
      expect(html).toContain('skeleton-card');
    });

    it('receivablesView renderiza skeletons en métricas, cuentas y pagos cuando receivablesStore.isLoading es true', () => {
      receivablesStore.isLoading = true;
      const html = receivablesView.render();
      expect(html).toContain('skeleton-metric-card');
      expect(html).toContain('skeleton-table-row');
      expect(html).toContain('skeleton-card');
    });

    it('quotesView renderiza skeleton de tarjetas cuando quotesStore.isLoading es true', () => {
      quotesStore.isLoading = true;
      const html = quotesView.render();
      expect(html).toContain('skeleton-card');
    });

    it('usersView renderiza skeletons en métricas y tablas cuando usersStore.isLoading es true', () => {
      usersStore.isLoading = true;
      const html = usersView.render();
      expect(html).toContain('skeleton-metric-card');
      expect(html).toContain('skeleton-table-row');
    });

    it('reportsView renderiza skeletons cuando ordersStore.isLoading es true', () => {
      ordersStore.isLoading = true;
      const html = reportsView.render();
      expect(html).toContain('skeleton-metric-card');
      expect(html).toContain('skeleton-table-row');
    });

    it('accountView renderiza profile skeleton cuando store.state.isLoading es true', () => {
      store.state.isLoading = true;
      const html = accountView.render();
      expect(html).toContain('skeleton-circle');
      expect(html).toContain('aria-label="Cargando perfil..."');
    });
  });
});