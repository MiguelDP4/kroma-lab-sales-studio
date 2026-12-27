import { apiClient } from './modules/api-client.js';
import { ordersStore } from './modules/orders-store.js';
import { clientsStore } from './modules/clients-store.js';
import { inventoryStore } from './modules/inventory-store.js';
import { receivablesStore } from './modules/receivables-store.js';
import { dispatchStore } from './modules/dispatch-store.js';
import { usersStore } from './modules/users-store.js';
/**
 * SPA Entrypoint — Kroma Lab Sales Studio
 * Manejo de logo, roles en navbar, enrutador SPA y cotizador interactivo.
 */

import { store, isJwtExpired } from './store.js';
import { calculateQuote, calculateMaxStickersInMeters, getTierRate } from './modules/quoter-engine.js';
import { drawRollCanvas, generateCanvasSnapshot } from './modules/roll-simulator.js';
import { BUSINESS_CONFIG, PRICING_TIERS, applyDynamicPricingTiers } from '../shared/business-config.js';
import { Router } from './router.js';
import { initCartDrawer, openCartDrawer } from './components/cart-drawer.js';
import { cartStore } from './modules/cart-store.js';
import { validatePrintFile, readFileAsDataURL, uploadFileToStorage, uploadCanvasSnapshotToStorage } from './modules/file-uploader.js';
import { initUserProfileModal, openUserProfileModal, closeUserProfileModal, handleLogout } from './components/user-profile-modal.js';
import { initSaveQuoteModal, openSaveQuoteModal, closeSaveQuoteModal } from './components/save-quote-modal.js';
import { initPrintListeners, printDocument } from './modules/print-helper.js';
import { initOutboundTracking, trackEvent } from './modules/analytics.js';
import { quotesStore } from './modules/quotes-store.js';
import { clearAllApplicationCache } from './modules/cache-cleaner.js';

import { quoterView, renderSeoPricingTiers, getDynamicPricingFaqText } from './views/quoter-view.js';
import {
  PRICING_ERROR_MESSAGE,
  renderPricingInlineSkeleton,
  renderPricingTotalSkeleton,
  renderPricingErrorState,
} from './components/skeleton-loader.js';
import { ordersView } from './views/orders-view.js';
import { productionView } from './views/production-view.js';
import { clientsView } from './views/clients-view.js';
import { usersView } from './views/users-view.js';
import { reportsView } from './views/reports-view.js';
import { profitabilityView } from './views/profitability-view.js';
import { inventoryView } from './views/inventory-view.js';
import { receivablesView } from './views/receivables-view.js';
import { dispatchView } from './views/dispatch-view.js';
import { quotesView } from './views/quotes-view.js';
import { softwareView } from './views/software-view.js';
import { accountView } from './views/account-view.js';
import { verifyEmailView } from './views/verify-email-view.js';
import { settingsView } from './views/settings-view.js';

export const routes = [
  quoterView,
  { ...quoterView, path: '/cotizador' },
  quotesView,
  { ...quotesView, path: '/cotizaciones' },
  { ...quotesView, path: '/cotizaciones-guardadas' },
  ordersView,
  productionView,
  clientsView,
  reportsView,
  profitabilityView,
  inventoryView,
  receivablesView,
  { ...receivablesView, path: '/cuentas-por-cobrar' },
  dispatchView,
  { ...dispatchView, path: '/remisiones' },
  usersView,
  settingsView,
  { ...settingsView, path: '/configuracion' },
  accountView,
  { ...accountView, path: '/cuenta' },
  { ...accountView, path: '/perfil' },
  verifyEmailView,
  { ...verifyEmailView, path: '/confirmar-correo' },
  softwareView,
  { ...softwareView, path: '/spot-studio' },
  { ...softwareView, path: '/preprensa' },
];

export const router = new Router(routes, 'app');
if (typeof window !== 'undefined') {
  window.router = router;
  window.apiClient = apiClient;
}

export function purgeLegacyMockStorage(force = false) {
  if (typeof window === 'undefined' || !window.localStorage) return;
  const IS_TEST = typeof process !== 'undefined' && process.env?.NODE_ENV === 'test';
  if (IS_TEST && !force) return;

  const keysToClean = [
    'kromalab_dispatch_notes',
    'kromalab_orders',
    'kromalab_clients',
    'kromalab_quotes',
    'kromalab_payments',
    'kromalab_production_orders',
    'kromalab_users',
  ];

  keysToClean.forEach(key => {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return;
      if (
        raw.includes('Claudia Estrada') ||
        raw.includes('Alejandro Morales') ||
        raw.includes('Rodrigo Méndez') ||
        raw.includes('Barbería Vintage') ||
        raw.includes('Sport Gym') ||
        raw.includes('rodrigo@promoguate.gt') ||
        raw.includes('carlos.taller@kromalab.gt') ||
        raw.includes('sofia.ventas@kromalab.gt') ||
        raw.includes('maria@mielgt.com') ||
        raw.includes('carlos@rivera.gt') ||
        raw.includes('admin@kromalab.gt') ||
        raw.includes('testadmin@kromalab.gt') ||
        raw.includes('Administrador QA') ||
        raw.includes('Carlos Test') ||
        raw.includes('Juanito unpajote menchaca') ||
        raw.includes('asdf') ||
        raw.includes('Cliente Bobina') ||
        raw.includes('Cliente WhatsApp')
      ) {
        localStorage.removeItem(key);
      }
    } catch (_) {}
  });
}

export async function initBackendSync() {
  const IS_TEST = typeof process !== 'undefined' && process.env?.NODE_ENV === 'test';
  try {
    const health = await apiClient.checkHealth();
    if (health && health.status === 'ok') {
      if (IS_TEST && !apiClient.token) {
        try {
          const res = await apiClient.auth.login('miguel@kromalab.gt', 'Admin2026!');
          if (res && res.token) {
            apiClient.setToken(res.token);
          }
        } catch (_) {}
      }
      if (apiClient.token && isJwtExpired(apiClient.token)) {
        apiClient.clearToken();
        store.clearUser();
      }
      if (apiClient.token) {
        try {
          const meRes = await apiClient.auth.me();
          if (meRes && meRes.success && meRes.user) {
            const isRemembered = typeof localStorage !== 'undefined' && localStorage.getItem('kromalab_remember_me') === 'true';
            store.setUser(meRes.user, apiClient.token, store.state.permissions, isRemembered);
            if (meRes.user.mustChangePassword) {
              openUserProfileModal('force-change-password');
            }
          }
        } catch (authErr) {
          if (authErr?.status === 401 || authErr?.message?.includes('401') || authErr?.message?.includes('No autenticado')) {
            clearAllApplicationCache({ preserveTheme: true });
          }
        }
        // Carga bajo demanda (Lazy loading): no cargar masivamente todos los módulos en el arranque.
        // Cada vista (orders, quotes, clients, inventory, dispatch, receivables, users) sincroniza
        // sus datos en su respectivo onMount() únicamente cuando el usuario navega a ella.
      }
    } else {
      apiClient._notifyConnectionStatus(false, 'Servidor no responde');
    }
  } catch (err) {
    apiClient._notifyConnectionStatus(false, err?.message || 'Servidor no responde');
    console.warn('[BackendSync] Servidor backend offline o no disponible:', err?.message || err);
  }
}

export function initOfflineBanner() {
  const banner = document.getElementById('backendOfflineBanner');
  const urlDisplay = document.getElementById('backendOfflineUrl');
  const retryBtn = document.getElementById('btnRetryBackendConnect');

  if (urlDisplay && apiClient.baseUrl) {
    urlDisplay.textContent = apiClient.baseUrl;
  }

  const updateBanner = (isOnline) => {
    if (!banner) return;
    banner.style.display = isOnline ? 'none' : 'block';
  };

  // Escuchar cambios reactivos en la conexión con el API
  apiClient.onConnectionChange((isOnline) => {
    updateBanner(isOnline);
  });

  if (retryBtn && !retryBtn.dataset.bound) {
    retryBtn.dataset.bound = 'true';
    retryBtn.addEventListener('click', async () => {
      retryBtn.disabled = true;
      const originalText = retryBtn.textContent;
      retryBtn.textContent = '⏳ Conectando...';
      try {
        const res = await apiClient.checkHealth();
        if (res && res.status === 'ok') {
          await initBackendSync();
          await loadDynamicQuoterSettings();
          if (router && typeof router.handleRoute === 'function') {
            router.handleRoute();
          }
        }
      } finally {
        retryBtn.disabled = false;
        retryBtn.textContent = originalText;
      }
    });
  }
}

export function initUserDropdown() {
  const chipBtn = document.getElementById('userProfileChip');
  const dropdown = document.getElementById('userProfileDropdown');
  const wrapper = document.getElementById('userChipDropdownWrapper');

  if (!chipBtn || !dropdown) return;
  if (chipBtn.dataset.dropdownBound) return;
  chipBtn.dataset.dropdownBound = 'true';

  function renderDropdownContent() {
    const user = store.state.user;
    const role = user?.role || 'VISITOR';
    const isVisitor = !user || role === 'VISITOR';

    if (isVisitor) {
      dropdown.innerHTML = `
        <div class="dropdown-header">
          <div style="font-weight: 700; font-size: 0.9rem; color: var(--text-primary);">¡Hola!</div>
          <div style="font-size: 0.78rem; color: var(--text-secondary); margin-top: 0.15rem;">Accede a tu cuenta de Kroma Lab</div>
        </div>
        <div class="dropdown-divider"></div>
        <button type="button" class="dropdown-item" id="dropdownBtnLogin" style="min-height: 44px;">
          <span>🔑</span>
          <span>Iniciar Sesión</span>
        </button>
        <button type="button" class="dropdown-item" id="dropdownBtnRegister" style="min-height: 44px;">
          <span>📝</span>
          <span>Crear Cuenta</span>
        </button>
      `;

      const btnLogin = dropdown.querySelector('#dropdownBtnLogin');
      if (btnLogin) {
        btnLogin.addEventListener('click', () => {
          closeDropdown();
          openUserProfileModal('login');
        });
      }

      const btnReg = dropdown.querySelector('#dropdownBtnRegister');
      if (btnReg) {
        btnReg.addEventListener('click', () => {
          closeDropdown();
          openUserProfileModal('register');
        });
      }
    } else {
      const roleBadge = role === 'ADMIN' ? '👑 Admin' : (role === 'EMPLOYEE' ? '🛠️ Taller' : '🏢 Cliente');
      dropdown.innerHTML = `
        <div class="dropdown-header">
          <div style="font-weight: 800; font-size: 0.92rem; color: var(--text-primary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
            ${user.name}
          </div>
          <div style="font-size: 0.78rem; color: var(--text-secondary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: 0.1rem;">
            ${user.email}
          </div>
          <div style="margin-top: 0.35rem;">
            <span class="badge" style="font-size: 0.68rem; padding: 0.15rem 0.5rem;">${roleBadge}</span>
          </div>
        </div>
        <div class="dropdown-divider"></div>
        <a href="/mi-cuenta" class="dropdown-item" id="dropdownBtnAccount" data-link style="min-height: 44px;">
          <span>⚙️</span>
          <span>Configuración de la Cuenta</span>
        </a>
        <div class="dropdown-divider"></div>
        <button type="button" class="dropdown-item text-danger" id="dropdownBtnLogout" style="min-height: 44px; color: #ef4444;">
          <span>🚪</span>
          <span>Cerrar Sesión</span>
        </button>
      `;

      const btnAccount = dropdown.querySelector('#dropdownBtnAccount');
      if (btnAccount) {
        btnAccount.addEventListener('click', (e) => {
          e.preventDefault();
          closeDropdown();
          if (router) router.navigate('/mi-cuenta');
        });
      }

      const btnLogout = dropdown.querySelector('#dropdownBtnLogout');
      if (btnLogout) {
        btnLogout.addEventListener('click', async () => {
          closeDropdown();
          await handleLogout();
          if (typeof window !== 'undefined' && window.location.pathname.startsWith('/mi-cuenta')) {
            window.location.href = '/';
          }
        });
      }
    }
  }

  function openDropdown() {
    renderDropdownContent();
    dropdown.style.display = 'flex';
    if (wrapper) wrapper.classList.add('is-open');
    chipBtn.setAttribute('aria-expanded', 'true');
  }

  function closeDropdown() {
    dropdown.style.display = 'none';
    if (wrapper) wrapper.classList.remove('is-open');
    chipBtn.setAttribute('aria-expanded', 'false');
  }

  function toggleDropdown(e) {
    if (e && e.stopPropagation) e.stopPropagation();
    const isOpen = dropdown.style.display === 'flex' || dropdown.style.display === 'block';
    if (isOpen) {
      closeDropdown();
    } else {
      openDropdown();
    }
  }

  chipBtn.addEventListener('click', toggleDropdown);

  if (typeof document !== 'undefined') {
    document.addEventListener('click', (e) => {
      if (wrapper && !wrapper.contains(e.target)) {
        closeDropdown();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeDropdown();
      }
    });
  }

  store.subscribe(() => {
    if (dropdown.style.display === 'flex' || dropdown.style.display === 'block') {
      renderDropdownContent();
    }
  });
}

export function initApp() {
  purgeLegacyMockStorage();
  initTheme();
  initNavbarRoleSync();
  initUserDropdown();
  initOfflineBanner();
  initMobileNav();
  initCartDrawer();
  initUserProfileModal();
  initSaveQuoteModal();
  initPrintListeners();
  initOutboundTracking();
  router.init();
  if (store.state.user?.mustChangePassword) {
    openUserProfileModal('force-change-password');
  }
  initBackendSync();
  loadDynamicQuoterSettings();
}

/**
 * Estado en memoria para imagen activa, rotación y relación de aspecto del simulador de bobina
 */
let currentPreviewImg = null;
let currentRotation = 0;
let currentImageAspectRatio = null;

export function getActivePreviewImg() {
  return currentPreviewImg;
}

export function getActiveRotation() {
  return currentRotation;
}

export function getActiveImageAspectRatio() {
  return currentImageAspectRatio;
}

export function setActivePreviewImg(img, rotation = 0) {
  currentPreviewImg = img;
  currentRotation = rotation;
  if (img && (img.naturalWidth || img.width)) {
    const nw = img.naturalWidth || img.width || 1;
    const nh = img.naturalHeight || img.height || 1;
    currentImageAspectRatio = nh / nw;
  } else {
    currentImageAspectRatio = null;
  }
  redrawRollCanvas();
}

export function redrawRollCanvas() {
  const canvas = document.getElementById('rollCanvas');
  if (canvas && store.state.activeQuote) {
    drawRollCanvas(canvas, store.state.activeQuote, store.state.theme === 'dark', currentPreviewImg, currentRotation);
  }
}

/**
 * Inicialización y sincronización del switch de tema (Dark/Light)
 */
function initTheme() {
  const themeToggle = document.getElementById('themeToggleBtn');
  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      store.toggleTheme();
    });
  }

  store.subscribe((state) => {
    updateThemeUI(state.theme);
  });
  updateThemeUI(store.state.theme);
}

function updateThemeUI(theme) {
  const icon = document.getElementById('themeToggleIcon');
  if (icon) {
    icon.textContent = theme === 'dark' ? '☀️' : '🌙';
  }
  // Re-dibujar canvas al cambiar el tema para adaptar el contraste
  redrawRollCanvas();
}

/**
 * Control del menú hamburguesa en dispositivos móviles
 */
export function initMobileNav() {
  const toggleBtn = document.getElementById('mobileNavToggle');
  const navLinks = document.getElementById('navRoleLinks');
  const navIcon = document.getElementById('mobileNavIcon');
  const sidebar = document.getElementById('appSidebar');
  const backdrop = document.getElementById('sidebarBackdrop');
  const closeBtn = document.getElementById('sidebarCloseBtn');

  function openSidebar() {
    if (navLinks) navLinks.classList.add('is-open');
    if (sidebar) {
      sidebar.classList.add('is-open');
      sidebar.setAttribute('aria-hidden', 'false');
    }
    if (backdrop) {
      backdrop.classList.add('is-open');
      backdrop.setAttribute('aria-hidden', 'false');
    }
    if (toggleBtn) toggleBtn.setAttribute('aria-expanded', 'true');
    if (navIcon) navIcon.textContent = '✕';
    if (typeof document !== 'undefined' && document.body) {
      document.body.style.overflow = 'hidden';
    }
  }

  function closeSidebar() {
    if (navLinks) navLinks.classList.remove('is-open');
    if (sidebar) {
      sidebar.classList.remove('is-open');
      sidebar.setAttribute('aria-hidden', 'true');
    }
    if (backdrop) {
      backdrop.classList.remove('is-open');
      backdrop.setAttribute('aria-hidden', 'true');
    }
    if (toggleBtn) toggleBtn.setAttribute('aria-expanded', 'false');
    if (navIcon) navIcon.textContent = '☰';
    if (typeof document !== 'undefined' && document.body) {
      document.body.style.overflow = '';
    }
  }

  function toggleSidebar() {
    const isOpen = (sidebar && sidebar.classList.contains('is-open')) || (navLinks && navLinks.classList.contains('is-open'));
    if (isOpen) {
      closeSidebar();
    } else {
      openSidebar();
    }
  }

  if (toggleBtn) {
    toggleBtn.addEventListener('click', toggleSidebar);
  }

  if (closeBtn) {
    closeBtn.addEventListener('click', closeSidebar);
  }

  if (backdrop) {
    backdrop.addEventListener('click', closeSidebar);
  }

  if (navLinks) {
    navLinks.addEventListener('click', (e) => {
      if (e.target.matches('a, a *')) {
        closeSidebar();
      }
    });
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeSidebar();
      }
    });

    document.addEventListener('click', (e) => {
      const isNavOpen = (sidebar && sidebar.classList.contains('is-open')) || (navLinks && navLinks.classList.contains('is-open'));
      if (
        isNavOpen &&
        (!sidebar || !sidebar.contains(e.target)) &&
        (!navLinks || !navLinks.contains(e.target)) &&
        (!toggleBtn || !toggleBtn.contains(e.target)) &&
        (!backdrop || !backdrop.contains(e.target))
      ) {
        closeSidebar();
      }
    });
  }
}

/**
 * Control dinámico del Navbar y Sidebar Drawer según el rol del usuario (RBAC)
 */
export function syncNavbarRole(role) {
  const salesStudioTag = document.getElementById('salesStudioTag');
  const sidebarBrandBadge = document.getElementById('sidebarBrandBadge');
  const navLinksContainer = document.getElementById('navRoleLinks');
  const userChipName = document.getElementById('userChipName');
  const userChipAvatar = document.getElementById('userChipAvatar');
  const sidebarUserName = document.getElementById('sidebarUserName');
  const sidebarUserAvatar = document.getElementById('sidebarUserAvatar');
  const sidebarUserRole = document.getElementById('sidebarUserRole');

  const isStaff = role === 'ADMIN' || role === 'EMPLOYEE';

  if (salesStudioTag) {
    salesStudioTag.style.display = isStaff ? 'inline-block' : 'none';
  }
  if (sidebarBrandBadge) {
    sidebarBrandBadge.textContent = isStaff ? 'Sales Studio UV DTF' : 'UV DTF Industrial';
  }

  // Actualizar tarjeta de usuario y chip
  const currentUser = store.state.user;
  const currentName = currentUser?.name;

  if (role === 'ADMIN') {
    if (userChipName) userChipName.textContent = currentName ? `${currentName} (Admin)` : 'Administrador';
    if (userChipAvatar) userChipAvatar.textContent = '👑';
    if (sidebarUserName) sidebarUserName.textContent = currentName || 'Administrador';
    if (sidebarUserAvatar) sidebarUserAvatar.textContent = currentName ? currentName[0].toUpperCase() : 'A';
    if (sidebarUserRole) sidebarUserRole.textContent = 'ADMINISTRADOR';
  } else if (role === 'EMPLOYEE') {
    if (userChipName) userChipName.textContent = currentName || 'Operador Taller';
    if (userChipAvatar) userChipAvatar.textContent = '🛠️';
    if (sidebarUserName) sidebarUserName.textContent = currentName || 'Operador Audley';
    if (sidebarUserAvatar) sidebarUserAvatar.textContent = currentName ? currentName[0].toUpperCase() : 'O';
    if (sidebarUserRole) sidebarUserRole.textContent = 'OPERADOR TALLER';
  } else if (role === 'CUSTOMER') {
    if (userChipName) userChipName.textContent = currentName || 'Cliente';
    if (userChipAvatar) userChipAvatar.textContent = '🏢';
    if (sidebarUserName) sidebarUserName.textContent = currentName || 'Cliente';
    if (sidebarUserAvatar) sidebarUserAvatar.textContent = currentName ? currentName[0].toUpperCase() : 'C';
    if (sidebarUserRole) sidebarUserRole.textContent = 'CLIENTE REGISTRADO';
  } else {
    // Visitante no registrado
    if (userChipName) userChipName.textContent = 'Visitante';
    if (userChipAvatar) userChipAvatar.textContent = '👤';
    if (sidebarUserName) sidebarUserName.textContent = 'Visitante';
    if (sidebarUserAvatar) sidebarUserAvatar.textContent = 'V';
    if (sidebarUserRole) sidebarUserRole.textContent = 'COTIZADOR WEB';
  }

  if (navLinksContainer) {
    const SHOW_SPOT_STUDIO = false;
    if (isStaff) {
      navLinksContainer.innerHTML = `
        <div class="sidebar-section-title">🏭 Producción & Taller</div>
        <a href="/produccion" class="nav-link" data-link>
          <span class="nav-link-icon">🖨️</span>
          <span>Cola Audley</span>
        </a>
        <a href="/pedidos" class="nav-link" data-link>
          <span class="nav-link-icon">📋</span>
          <span>Pedidos</span>
        </a>
        <a href="/despacho" class="nav-link" data-link>
          <span class="nav-link-icon">🚚</span>
          <span>Despacho</span>
        </a>
        <a href="/inventario" class="nav-link" data-link>
          <span class="nav-link-icon">📦</span>
          <span>Inventario</span>
        </a>

        <div class="sidebar-section-title">💼 Gestión Comercial</div>
        <a href="/" class="nav-link" data-link>
          <span class="nav-link-icon">🧮</span>
          <span>Cotizador</span>
        </a>
        <a href="/cotizaciones" class="nav-link" data-link>
          <span class="nav-link-icon">📑</span>
          <span>Cotizaciones</span>
        </a>
        ${SHOW_SPOT_STUDIO ? `
        <a href="/software" class="nav-link" data-link>
          <span class="nav-link-icon">⚡</span>
          <span>Kroma Spot Studio</span>
        </a>
        ` : ''}
        <a href="/clientes" class="nav-link" data-link>
          <span class="nav-link-icon">👥</span>
          <span>Clientes</span>
        </a>
        <a href="/cobranza" class="nav-link" data-link>
          <span class="nav-link-icon">💰</span>
          <span>Cobranza</span>
        </a>

        <div class="sidebar-section-title">📊 Inteligencia & Finanzas</div>
        <a href="/reportes" class="nav-link" data-link>
          <span class="nav-link-icon">📈</span>
          <span>Reportes</span>
        </a>
        <a href="/rentabilidad" class="nav-link" data-link>
          <span class="nav-link-icon">💵</span>
          <span>Rentabilidad</span>
        </a>

        ${SHOW_SPOT_STUDIO ? `
        <div class="sidebar-section-title">⚡ Software & I+D</div>
        <a href="/software" class="nav-link" data-link>
          <span class="nav-link-icon">⚡</span>
          <span>Kroma Spot Studio</span>
        </a>
        ` : ''}

        ${role === 'ADMIN' ? `
        <div class="sidebar-section-title">⚙️ Sistema & Permisos</div>
        <a href="/usuarios" class="nav-link" data-link>
          <span class="nav-link-icon">👤</span>
          <span>Usuarios</span>
        </a>
        <a href="/settings" class="nav-link" data-link>
          <span class="nav-link-icon">⚙️</span>
          <span>Configuración</span>
        </a>
        ` : ''}
      `;
    } else if (role === 'CUSTOMER') {
      navLinksContainer.innerHTML = `
        <div class="sidebar-section-title">🛍️ Autoservicio</div>
        <a href="/" class="nav-link" data-link>
          <span class="nav-link-icon">🧮</span>
          <span>Cotizador</span>
        </a>
        <a href="/cotizaciones" class="nav-link" data-link>
          <span class="nav-link-icon">📑</span>
          <span>Mis Cotizaciones</span>
        </a>
        <a href="/pedidos" class="nav-link" data-link>
          <span class="nav-link-icon">📦</span>
          <span>Mis Pedidos</span>
        </a>

        ${SHOW_SPOT_STUDIO ? `
        <div class="sidebar-section-title">⚡ Software de Preprensa</div>
        <a href="/software" class="nav-link" data-link>
          <span class="nav-link-icon">⚡</span>
          <span>Kroma Spot Studio</span>
        </a>
        ` : ''}
      `;
    } else {
      // Visitante no registrado
      navLinksContainer.innerHTML = `
        <div class="sidebar-section-title">🎨 Kroma Lab</div>
        <a href="/" class="nav-link" data-link>
          <span class="nav-link-icon">🧮</span>
          <span>Cotizador</span>
        </a>
        <a href="/cotizaciones" class="nav-link" data-link>
          <span class="nav-link-icon">📑</span>
          <span>Cotizaciones</span>
        </a>
        ${SHOW_SPOT_STUDIO ? `
        <a href="/software" class="nav-link" data-link>
          <span class="nav-link-icon">⚡</span>
          <span>Kroma Spot Studio</span>
        </a>
        ` : ''}
        <a href="#contacto" class="nav-link">
          <span class="nav-link-icon">💬</span>
          <span>WhatsApp</span>
        </a>
      `;
    }
  }
}

let lastSyncedRole = null;
let unsubscribeNavbarRole = null;

function initNavbarRoleSync() {
  if (unsubscribeNavbarRole) {
    unsubscribeNavbarRole();
    unsubscribeNavbarRole = null;
  }
  unsubscribeNavbarRole = store.subscribe((state) => {
    const role = state.user?.role || 'VISITOR';
    if (role !== lastSyncedRole) {
      lastSyncedRole = role;
      syncNavbarRole(role);
      // Re-resolver la ruta para revalidar permisos RBAC si el rol cambió
      if (typeof window !== 'undefined' && router && router.currentRoute) {
        router.resolve(window.location.pathname);
      }
    } else {
      syncNavbarRole(role);
    }
  });
  lastSyncedRole = store.state.user?.role || 'VISITOR';
  syncNavbarRole(lastSyncedRole);
}

export function initQuoter() {
  if (typeof window !== 'undefined') {
    window.__initQuoter = initQuoter;
  }
  if (typeof document === 'undefined') return;
  const widthInput = document.getElementById('stickerWidth');
  const heightInput = document.getElementById('stickerHeight');
  const qtyInput = document.getElementById('stickerQty');
  const cuttingCheckbox = document.getElementById('optCutting');
  const keepAspectCheckbox = document.getElementById('optKeepAspectRatio');
  const btnRotate = document.getElementById('btnRotateImage');
  const aspectRatioRow = document.getElementById('aspectRatioRow');
  const modeStickersRadio = document.getElementById('modeStickers');
  const modeMetersRadio = document.getElementById('modeMeters');
  const qtyLabelText = document.getElementById('qtyLabelText');
  const qtyTipText = document.getElementById('qtyTipText');
  const metersNotice = document.getElementById('metersCalculatedNotice');
  const hintMetersVal = document.getElementById('hintMetersVal');
  const hintStickersCount = document.getElementById('hintStickersCount');

  if (!widthInput || !heightInput || !qtyInput) return;

  let currentQuoteMode = (modeMetersRadio && modeMetersRadio.checked) ? 'meters' : 'stickers';
  let lastStickerQty = 50;
  let lastMetersQty = 1;
  let hasInteractedWithQuoter = false;

  function syncQuoterInteractionVisibility() {
    const totalBox = document.getElementById('quoterTotalBox');
    const totalPlaceholder = document.getElementById('quoterTotalPlaceholder');
    const stickyBar = document.getElementById('mobileStickyQuoteBar');
    const minimumNotice = document.getElementById('minimumNotice');

    if (totalBox) {
      totalBox.classList.toggle('is-awaiting-interaction', !hasInteractedWithQuoter);
    }
    if (totalPlaceholder) {
      totalPlaceholder.style.display = hasInteractedWithQuoter ? 'none' : 'flex';
    }
    if (stickyBar) {
      stickyBar.classList.toggle('is-awaiting-interaction', !hasInteractedWithQuoter);
    }
    if (minimumNotice) {
      minimumNotice.classList.toggle('is-awaiting-interaction', !hasInteractedWithQuoter);
    }
  }

  function markQuoterInteracted() {
    if (hasInteractedWithQuoter) return;
    hasInteractedWithQuoter = true;
    syncQuoterInteractionVisibility();
  }

  if (typeof window !== 'undefined') {
    window.__hasInteractedWithQuoter = () => hasInteractedWithQuoter;
  }

  const quoterCard = widthInput.closest('.calc-card');
  if (quoterCard && !quoterCard.dataset.interactionBound) {
    quoterCard.dataset.interactionBound = 'true';
    const onUserInteract = () => {
      markQuoterInteracted();
      handleCalculate();
    };
    quoterCard.addEventListener('input', onUserInteract);
    quoterCard.addEventListener('change', onUserInteract);
    quoterCard.addEventListener('drop', onUserInteract);
  }
  if (btnRotate && !btnRotate.dataset.interactionBound) {
    btnRotate.dataset.interactionBound = 'true';
    btnRotate.addEventListener('click', () => markQuoterInteracted());
  }
  ['btnAddToCart', 'btnSaveQuote', 'btnQuoteWhatsApp'].forEach((btnId) => {
    const el = document.getElementById(btnId);
    if (el && !el.dataset.interactionBound) {
      el.dataset.interactionBound = 'true';
      el.addEventListener('click', () => markQuoterInteracted());
    }
  });
  syncQuoterInteractionVisibility();

  function handleCalculate() {
    const w = parseFloat(widthInput.value) || 5;
    const h = parseFloat(heightInput.value) || 5;
    const cut = cuttingCheckbox ? cuttingCheckbox.checked : false;
    const isMeters = modeMetersRadio ? modeMetersRadio.checked : (currentQuoteMode === 'meters');

    let q = 50;
    if (isMeters) {
      const meters = Math.max(1, parseFloat(qtyInput.value) || 1);
      const calculatedMaxStickers = calculateMaxStickersInMeters(w, h, meters);
      q = Math.max(1, calculatedMaxStickers);

      if (metersNotice) {
        metersNotice.style.display = 'block';
        if (calculatedMaxStickers === 0) {
          metersNotice.innerHTML = `⚠️ <strong>Diseño demasiado grande:</strong> Con ${h} cm de alto no cabe ninguna pieza en ${meters} metro(s). Reduce el alto o incrementa los metros.`;
        } else {
          metersNotice.innerHTML = `🎯 <strong>Cálculo por metro:</strong> En <span id="hintMetersVal">${meters}</span> m caben <strong id="hintStickersCount">${calculatedMaxStickers}</strong> stickers sin sobrepasar el material.`;
        }
      }
    } else {
      q = parseInt(qtyInput.value, 10) || 50;
      if (metersNotice) {
        metersNotice.style.display = 'none';
      }
    }

    const quote = calculateQuote({ widthCm: w, heightCm: h, qty: q, includeCutting: cut });

    if (isMeters) {
      const requestedMeters = Math.max(1, parseFloat(qtyInput.value) || 1);
      quote.isUnderMin = false;
      if (quote.billableMeters < requestedMeters) {
        quote.billableMeters = requestedMeters;
        quote.tierRate = getTierRate(requestedMeters);
        quote.materialPriceQ = Number((requestedMeters * quote.tierRate).toFixed(2));
        quote.totalPriceQ = Number((quote.materialPriceQ + quote.cuttingTotalQ).toFixed(2));
        quote.unitPriceQ = Number((quote.totalPriceQ / quote.qty).toFixed(2));
      }
    }

    store.setActiveQuote(quote);
    renderQuoteResults(quote);
    redrawRollCanvas();
  }

  function setQuoteMode(mode) {
    currentQuoteMode = mode;
    const isMeters = mode === 'meters';

    if (modeStickersRadio) modeStickersRadio.checked = !isMeters;
    if (modeMetersRadio) modeMetersRadio.checked = isMeters;

    const labelStickers = modeStickersRadio ? modeStickersRadio.closest('.radio-label') : null;
    const labelMeters = modeMetersRadio ? modeMetersRadio.closest('.radio-label') : null;
    if (labelStickers) labelStickers.classList.toggle('is-active', !isMeters);
    if (labelMeters) labelMeters.classList.toggle('is-active', isMeters);

    if (isMeters) {
      const currentVal = parseInt(qtyInput.value, 10);
      if (!isNaN(currentVal) && currentVal > 0) {
        lastStickerQty = currentVal;
      }
      if (qtyLabelText) qtyLabelText.textContent = 'Cantidad de metros';
      if (qtyTipText) qtyTipText.textContent = 'Metros lineales';
      qtyInput.min = '1';
      qtyInput.step = '1';
      qtyInput.max = '500';
      qtyInput.value = String(lastMetersQty || 1);
      if (metersNotice) metersNotice.style.display = 'block';
    } else {
      const currentVal = parseFloat(qtyInput.value);
      if (!isNaN(currentVal) && currentVal > 0) {
        lastMetersQty = currentVal;
      }
      if (qtyLabelText) qtyLabelText.textContent = 'Cantidad de stickers';
      if (qtyTipText) qtyTipText.textContent = 'Piezas totales';
      qtyInput.min = '1';
      qtyInput.step = '1';
      qtyInput.max = '10000';
      const activeCalculatedQty = store.state.activeQuote?.qty || lastStickerQty || 50;
      qtyInput.value = String(activeCalculatedQty);
      if (metersNotice) metersNotice.style.display = 'none';
    }

    handleCalculate();
  }

  if (modeStickersRadio) {
    modeStickersRadio.addEventListener('change', () => {
      if (modeStickersRadio.checked) setQuoteMode('stickers');
    });
  }

  if (modeMetersRadio) {
    modeMetersRadio.addEventListener('change', () => {
      if (modeMetersRadio.checked) setQuoteMode('meters');
    });
  }

  widthInput.addEventListener('input', () => {
    let wVal = parseFloat(widthInput.value);
    // Task 9: Si el usuario escribe ancho > 28, regresar automáticamente a 28
    if (!isNaN(wVal) && wVal > 28) {
      widthInput.value = '28';
    }
    if (keepAspectCheckbox && keepAspectCheckbox.checked && currentPreviewImg && currentImageAspectRatio) {
      const w = parseFloat(widthInput.value);
      if (!isNaN(w) && w > 0) {
        heightInput.value = (w * currentImageAspectRatio).toFixed(1);
      }
    }
    handleCalculate();
  });

  widthInput.addEventListener('change', () => {
    let wVal = parseFloat(widthInput.value);
    if (!isNaN(wVal) && wVal > 28) {
      widthInput.value = '28';
      handleCalculate();
    }
  });

  heightInput.addEventListener('input', () => {
    if (keepAspectCheckbox && keepAspectCheckbox.checked && currentPreviewImg && currentImageAspectRatio && currentImageAspectRatio > 0) {
      const h = parseFloat(heightInput.value);
      if (!isNaN(h) && h > 0) {
        const newW = Math.min(BUSINESS_CONFIG.printableWidthCm, h / currentImageAspectRatio);
        widthInput.value = newW.toFixed(1);
      }
    }
    handleCalculate();
  });

  qtyInput.addEventListener('input', handleCalculate);
  if (cuttingCheckbox) {
    cuttingCheckbox.addEventListener('change', handleCalculate);
  }

  if (keepAspectCheckbox) {
    keepAspectCheckbox.addEventListener('change', () => {
      if (keepAspectCheckbox.checked && currentPreviewImg && currentImageAspectRatio) {
        const w = parseFloat(widthInput.value) || 5;
        heightInput.value = (w * currentImageAspectRatio).toFixed(1);
        handleCalculate();
      }
    });
  }

  if (btnRotate) {
    btnRotate.addEventListener('click', () => {
      currentRotation = (currentRotation + 90) % 360;

      if (currentImageAspectRatio && currentImageAspectRatio > 0) {
        currentImageAspectRatio = 1 / currentImageAspectRatio;
      }

      const oldW = parseFloat(widthInput.value) || 5;
      const oldH = parseFloat(heightInput.value) || 5;
      const newW = Math.min(BUSINESS_CONFIG.printableWidthCm, oldH);
      const newH = oldW;

      widthInput.value = newW.toFixed(1);
      heightInput.value = newH.toFixed(1);

      handleCalculate();
    });
  }

  // Zona de Carga de Archivos de Impresión (Dropzone)
  let currentAttachedFile = null;
  let currentRawFile = null;
  let currentPreviewUrl = null;

  // Botón de WhatsApp — Registra el pedido en el sistema antes de abrir WhatsApp para que nunca quede perdido
  const btnWhatsApp = document.getElementById('btnQuoteWhatsApp');
  if (btnWhatsApp) {
    btnWhatsApp.addEventListener('click', async () => {
      let fileUrl = currentAttachedFile ? currentAttachedFile.fileUrl : null;
      if (currentRawFile && currentAttachedFile && !fileUrl) {
        try {
          const uploadRes = await uploadFileToStorage(currentRawFile, { context: 'quotes' });
          currentAttachedFile.fileKey = uploadRes.fileKey;
          currentAttachedFile.fileUrl = uploadRes.fileUrl;
          currentAttachedFile.provider = uploadRes.provider;
          fileUrl = uploadRes.fileUrl;
        } catch (uploadErr) {
          console.warn('[Storage] Error al subir archivo para cotización WhatsApp:', uploadErr);
        }
      }

      const rollCanvas = document.getElementById('rollCanvas');
      const calculated = store.state.activeQuote || calculateQuote({
        widthCm: parseFloat(widthInput.value) || 5,
        heightCm: parseFloat(heightInput.value) || 5,
        qty: parseInt(qtyInput.value, 10) || 50,
        includeCutting: cuttingCheckbox ? cuttingCheckbox.checked : false,
      });

      let canvasSnapshotUrl = null;
      let snapshotBase64 = null;
      if (rollCanvas && calculated) {
        try {
          snapshotBase64 = generateCanvasSnapshot(rollCanvas, calculated);
          if (snapshotBase64) {
            canvasSnapshotUrl = await uploadCanvasSnapshotToStorage(
              snapshotBase64,
              `esquema_${calculated.widthCm}x${calculated.heightCm}cm.png`,
              { context: 'quotes' }
            );
          }
        } catch (snapErr) {
          console.warn('[Storage] Error al subir snapshot canvas para cotización WhatsApp:', snapErr);
        }
      }

      const user = store.state.user || {};
      const items = [{
        title: `Stickers ${calculated.widthCm} × ${calculated.heightCm} cm`,
        widthCm: calculated.widthCm,
        heightCm: calculated.heightCm,
        qty: calculated.qty,
        actualLinearMeters: calculated.actualLinearMeters,
        stickersPerRow: calculated.stickersPerRow,
        rows: calculated.rows,
        includeCutting: calculated.includeCutting,
        cuttingRateUnit: calculated.cuttingRateUnit,
        fileUrl: fileUrl || null,
        fileName: currentAttachedFile ? currentAttachedFile.name : null,
        canvasSnapshot: snapshotBase64 || null,
        canvasSnapshotUrl: canvasSnapshotUrl || null,
        rotationDeg: currentRotation || 0,
      }];

      const cartTotals = {
        totalBillableMeters: calculated.billableMeters,
        tierRate: calculated.tierRate,
        materialTotalQ: calculated.materialPriceQ,
        cuttingTotalQ: calculated.cuttingTotalQ,
        grandTotalQ: calculated.totalPriceQ,
        hasCutting: calculated.includeCutting,
        items,
      };

      const isRegistered = !!user.email;

      const savedQuote = quotesStore.createQuote({
        projectName: `Stickers ${calculated.widthCm} × ${calculated.heightCm} cm (${calculated.qty} pcs)`,
        leadName: isRegistered ? (user.name || 'Cliente Registrado') : 'Cliente WhatsApp',
        leadPhone: isRegistered ? (user.phone || '+502 0000-0000') : '+502 0000-0000',
        leadEmail: isRegistered ? user.email : null,
        companyName: isRegistered ? (user.company || null) : null,
        widthCm: calculated.widthCm,
        heightCm: calculated.heightCm,
        qty: calculated.qty,
        linearMeters: calculated.billableMeters,
        stickersPerRow: calculated.stickersPerRow,
        rows: calculated.rows,
        unitRateQ: calculated.tierRate,
        materialPriceQ: calculated.materialPriceQ,
        cuttingPriceQ: calculated.cuttingTotalQ,
        totalPriceQ: calculated.totalPriceQ,
        withCutting: calculated.includeCutting,
        finishType: 'GLOSSY_VARNISH',
        source: 'whatsapp',
        notes: isRegistered 
          ? `Cotización consultada vía WhatsApp por ${user.name || user.email}` 
          : 'Cotización consultada vía WhatsApp (Cliente sin cuenta)',
        fileUrl: fileUrl || null,
        fileName: currentAttachedFile ? currentAttachedFile.name : null,
        canvasSnapshot: snapshotBase64 || null,
        canvasSnapshotUrl: canvasSnapshotUrl || null,
        rotationDeg: currentRotation || 0,
      });

      const quoteToSend = {
        ...calculated,
        fileUrl,
        canvasSnapshotUrl,
        fileName: currentAttachedFile ? currentAttachedFile.name : null,
        quoteCode: savedQuote?.code || null,
        quoteId: savedQuote?.id || null,
      };

      showQuoterToast(`Cotización ${savedQuote?.code || ''} guardada y lista en WhatsApp`);
      sendWhatsAppQuote(quoteToSend);
    });
  }

  const dropzone = document.getElementById('quoterDropzone');
  const fileInput = document.getElementById('quoterFileInput');
  const emptyState = document.getElementById('dropzoneEmptyState');
  const selectedState = document.getElementById('dropzoneFileSelected');
  const fileNameEl = document.getElementById('dropzoneFileName');
  const fileSizeEl = document.getElementById('dropzoneFileSize');
  const thumbWrap = document.getElementById('dropzoneThumbWrap');
  const btnRemoveFile = document.getElementById('btnRemoveFile');
  const errorMsgEl = document.getElementById('dropzoneError');
  const progressWrap = document.getElementById('dropzoneProgressWrap');
  const progressBar = document.getElementById('dropzoneProgressBar');
  const progressPercent = document.getElementById('dropzoneProgressPercent');
  const progressLabel = document.getElementById('dropzoneProgressLabel');
  const uploadBadge = document.getElementById('dropzoneUploadBadge');

  function clearDropzoneFile() {
    currentAttachedFile = null;
    currentRawFile = null;
    currentPreviewUrl = null;
    currentPreviewImg = null;
    currentRotation = 0;
    currentImageAspectRatio = null;

    if (aspectRatioRow) {
      aspectRatioRow.style.display = 'none';
    }

    redrawRollCanvas();

    if (fileInput) fileInput.value = '';
    if (emptyState) emptyState.style.display = 'flex';
    if (selectedState) selectedState.style.display = 'none';
    if (errorMsgEl) errorMsgEl.style.display = 'none';
    if (progressWrap) progressWrap.style.display = 'none';
    if (uploadBadge) uploadBadge.style.display = 'none';
  }

  async function handleFileSelected(file) {
    if (!file) return;
    const validation = validatePrintFile(file);
    if (!validation.valid) {
      if (errorMsgEl) {
        errorMsgEl.textContent = validation.error;
        errorMsgEl.style.display = 'block';
      }
      return;
    }

    if (errorMsgEl) errorMsgEl.style.display = 'none';
    trackEvent('quoter_file_uploaded', {
      file_type: file.type || 'unknown',
      file_size_kb: Math.round((file.size || 0) / 1024),
    });
    currentRawFile = file;
    currentAttachedFile = {
      ...validation.fileData,
      fileKey: null,
      fileUrl: null,
      provider: 'pending',
    };

    try {
      currentPreviewUrl = await readFileAsDataURL(file);
    } catch (_) {
      currentPreviewUrl = null;
    }

    if (!currentAttachedFile || currentAttachedFile.name !== validation.fileData.name) {
      return;
    }

    if (fileNameEl) fileNameEl.textContent = currentAttachedFile.name;
    if (fileSizeEl) fileSizeEl.textContent = currentAttachedFile.sizeFormatted;

    if (thumbWrap) {
      if (currentPreviewUrl) {
        thumbWrap.innerHTML = `<img src="${currentPreviewUrl}" alt="Preview" class="dropzone-thumb-img">`;
      } else {
        thumbWrap.innerHTML = `<span style="font-size: 1.5rem;">📁</span>`;
      }
    }

    if (emptyState) emptyState.style.display = 'none';
    if (selectedState) selectedState.style.display = 'flex';

    // Estrategia 1 (Lazy Upload): No subir al bucket de Cloudflare R2 todavía.
    // Se mantiene en memoria del navegador para previsualización con cero latencia
    if (uploadBadge) {
      uploadBadge.style.display = 'inline-block';
      uploadBadge.textContent = '📁 Listo para cotizar';
      uploadBadge.style.background = 'rgba(2, 132, 199, 0.15)';
      uploadBadge.style.color = 'var(--cerulean)';
    }

    if (progressWrap) {
      progressWrap.style.display = 'none';
    }

    // Cargar imagen en memoria para renderizado en la bobina
    if (currentPreviewUrl && typeof Image !== 'undefined') {
      const img = new Image();
      img.onload = () => {
        if (currentRawFile !== file) return;
        currentPreviewImg = img;
        currentRotation = 0;
        const nw = img.naturalWidth || img.width || 1;
        const nh = img.naturalHeight || img.height || 1;
        currentImageAspectRatio = nh / nw;

        if (aspectRatioRow) {
          aspectRatioRow.style.display = 'flex';
        }

        if (keepAspectCheckbox && keepAspectCheckbox.checked) {
          const currentW = parseFloat(widthInput.value) || 5;
          const newH = Math.round((currentW * currentImageAspectRatio) * 10) / 10;
          heightInput.value = (newH).toFixed(1);
          handleCalculate();
        } else {
          redrawRollCanvas();
        }
      };
      img.onerror = () => {
        currentPreviewImg = null;
        currentRotation = 0;
        currentImageAspectRatio = null;
        const aspectRowEl = document.getElementById('aspectRatioRow');
    if (aspectRowEl) aspectRowEl.style.display = 'none';
        redrawRollCanvas();
      };
      img.src = currentPreviewUrl;
    } else {
      currentPreviewImg = null;
      currentRotation = 0;
      currentImageAspectRatio = null;
      if (aspectRatioRow) aspectRatioRow.style.display = 'none';
      redrawRollCanvas();
    }
  }

  if (dropzone && fileInput) {
    dropzone.addEventListener('click', (e) => {
      if (e.target.closest('#btnRemoveFile')) return;
      fileInput.click();
    });

    fileInput.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) handleFileSelected(file);
    });

    dropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropzone.classList.add('dragover');
    });

    dropzone.addEventListener('dragleave', () => {
      dropzone.classList.remove('dragover');
    });

    dropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropzone.classList.remove('dragover');
      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (file) handleFileSelected(file);
    });
  }

  if (btnRemoveFile) {
    btnRemoveFile.addEventListener('click', (e) => {
      e.stopPropagation();
      clearDropzoneFile();
    });
  }

  // Botón Agregar al Carrito
  const btnAddToCart = document.getElementById('btnAddToCart');
  if (btnAddToCart) {
    btnAddToCart.addEventListener('click', async () => {
      // Estrategia 1 (Lazy Upload): Si hay un archivo seleccionado y aún no se ha subido a R2, subir ahora
      if (currentRawFile && currentAttachedFile && !currentAttachedFile.fileUrl) {
        if (progressWrap && progressBar && progressPercent) {
          progressWrap.style.display = 'block';
          progressBar.style.width = '0%';
          progressPercent.textContent = '0%';
          if (progressLabel) progressLabel.textContent = 'Subiendo a Cloudflare R2...';
        }

        try {
          const uploadRes = await uploadFileToStorage(currentRawFile, {
            context: 'quotes',
            onProgress: ({ percent }) => {
              if (progressBar) progressBar.style.width = `${percent}%`;
              if (progressPercent) progressPercent.textContent = `${percent}%`;
            },
          });

          currentAttachedFile.fileKey = uploadRes.fileKey;
          currentAttachedFile.fileUrl = uploadRes.fileUrl;
          currentAttachedFile.provider = uploadRes.provider;

          if (uploadBadge) {
            uploadBadge.style.display = 'inline-block';
            uploadBadge.textContent = uploadRes.provider === 'cloudflare-r2' ? '☁️ R2 Activo' : '💾 Local';
            uploadBadge.style.background = 'rgba(16, 185, 129, 0.15)';
            uploadBadge.style.color = '#10b981';
          }
        } catch (uploadErr) {
          console.warn('[Storage] Error al subir archivo en carrito a R2:', uploadErr);
          currentAttachedFile.provider = 'local';
        } finally {
          if (progressWrap) progressWrap.style.display = 'none';
        }
      }

      const calculated = store.state.activeQuote || calculateQuote({
        widthCm: parseFloat(widthInput.value) || 5,
        heightCm: parseFloat(heightInput.value) || 5,
        qty: parseInt(qtyInput.value, 10) || 50,
        includeCutting: cuttingCheckbox ? cuttingCheckbox.checked : false,
      });
      const w = calculated.widthCm;
      const h = calculated.heightCm;
      const q = calculated.qty;
      const cut = calculated.includeCutting;

      const rollCanvas = document.getElementById('rollCanvas');
      const canvasSnapshot = generateCanvasSnapshot(rollCanvas, calculated);
      let canvasSnapshotUrl = null;
      if (canvasSnapshot) {
        try {
          canvasSnapshotUrl = await uploadCanvasSnapshotToStorage(
            canvasSnapshot,
            `bobina_${w}x${h}cm.png`,
            { context: 'orders' }
          );
        } catch (snapErr) {
          console.warn('[Storage] Error al subir snapshot canvas al carrito:', snapErr);
        }
      }

      cartStore.addItem({
        title: `Stickers ${w} × ${h} cm`,
        widthCm: w,
        heightCm: h,
        qty: q,
        includeCutting: cut,
        actualLinearMeters: calculated.actualLinearMeters,
        stickersPerRow: calculated.stickersPerRow,
        rows: calculated.rows,
        fileInfo: currentAttachedFile ? { ...currentAttachedFile } : null,
        fileUrl: currentAttachedFile ? currentAttachedFile.fileUrl : null,
        fileName: currentAttachedFile ? currentAttachedFile.name : null,
        previewUrl: currentPreviewUrl,
        canvasSnapshot: canvasSnapshot || null,
        canvasSnapshotUrl: canvasSnapshotUrl || null,
        rotationDeg: currentRotation || 0,
      });

      trackEvent('add_to_cart', {
        currency: 'GTQ',
        value: Number((calculated.totalPriceQ || 0).toFixed(2)),
        meters: Number((calculated.billableMeters || 0).toFixed(2)),
        quantity: q,
        has_cutting: Boolean(cut),
      });

      clearDropzoneFile();
      showQuoterToast('Cotización agregada al carrito');
    });
  }

  // Botón Guardar Cotización
  const btnSaveQuote = document.getElementById('btnSaveQuote');
  if (btnSaveQuote) {
    btnSaveQuote.addEventListener('click', () => {
      const calculated = store.state.activeQuote || calculateQuote({
        widthCm: parseFloat(widthInput.value) || 5,
        heightCm: parseFloat(heightInput.value) || 5,
        qty: parseInt(qtyInput.value, 10) || 50,
        includeCutting: cuttingCheckbox ? cuttingCheckbox.checked : false,
      });
      const w = calculated.widthCm;
      const h = calculated.heightCm;
      const q = calculated.qty;
      const cut = calculated.includeCutting;

      const rollCanvas = document.getElementById('rollCanvas');
      const canvasSnapshot = generateCanvasSnapshot(rollCanvas, calculated);

      openSaveQuoteModal({
        widthCm: w,
        heightCm: h,
        qty: q,
        linearMeters: calculated.billableMeters,
        stickersPerRow: calculated.stickersPerRow,
        rows: calculated.rows,
        withCutting: cut,
        unitRateQ: calculated.tierRate,
        materialPriceQ: calculated.materialPriceQ,
        cuttingPriceQ: calculated.cuttingTotalQ,
        totalPriceQ: calculated.totalPriceQ,
        rawFile: currentRawFile || null,
        fileName: currentAttachedFile ? currentAttachedFile.name : null,
        fileUrl: currentAttachedFile ? currentAttachedFile.fileUrl : null,
        fileKey: currentAttachedFile ? currentAttachedFile.fileKey : null,
        fileSizeBytes: currentAttachedFile ? currentAttachedFile.size : null,
        provider: currentAttachedFile ? currentAttachedFile.provider : null,
        previewUrl: currentPreviewUrl || (currentAttachedFile ? currentAttachedFile.fileUrl : null) || null,
        fileInfo: currentAttachedFile ? { ...currentAttachedFile } : null,
        canvasSnapshot,
        rotationDeg: currentRotation,
      });
    });
  }

  // Redimensionado responsivo del canvas y recálculo reactivo ante actualización de parámetros
  window.addEventListener('resize', () => {
    redrawRollCanvas();
  });

  if (typeof window !== 'undefined') {
    if (window.__kromaQuoterRecalcHandler) {
      window.removeEventListener('kroma-quoter-recalculate', window.__kromaQuoterRecalcHandler);
    }
    window.__kromaQuoterRecalcHandler = handleCalculate;
    window.addEventListener('kroma-quoter-recalculate', handleCalculate);
  }

  if (typeof document !== 'undefined') {
    if (window.__kromaRetryPricingHandler) {
      document.removeEventListener('click', window.__kromaRetryPricingHandler);
    }
    window.__kromaRetryPricingHandler = (e) => {
      if (e.target && e.target.closest && e.target.closest('[data-retry-pricing="true"]')) {
        loadDynamicQuoterSettings({ forceLoading: true });
      }
    };
    document.addEventListener('click', window.__kromaRetryPricingHandler);
  }

  // Vincular Barra Fija Inferior Móvil (Sticky Bottom Bar)
  const mobileStickyBar = document.getElementById('mobileStickyQuoteBar');
  const mobileStickyScrollBtn = document.getElementById('mobileStickyScrollBtn');
  const mobileStickyWhatsAppBtn = document.getElementById('mobileStickyWhatsAppBtn');

  if (mobileStickyScrollBtn && !mobileStickyScrollBtn.dataset.bound) {
    mobileStickyScrollBtn.dataset.bound = 'true';
    mobileStickyScrollBtn.addEventListener('click', () => {
      const target = document.getElementById('calcResultsPanel') || document.querySelector('.total-box');
      if (target && typeof target.scrollIntoView === 'function') {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  }

  if (mobileStickyWhatsAppBtn && !mobileStickyWhatsAppBtn.dataset.bound) {
    mobileStickyWhatsAppBtn.dataset.bound = 'true';
    mobileStickyWhatsAppBtn.addEventListener('click', () => {
      const activeQuote = store.state.activeQuote;
      if (activeQuote) {
        sendWhatsAppQuote(activeQuote);
      }
    });
  }

  if (typeof window !== 'undefined') {
    if (window.__kromaStickyObserver) {
      window.__kromaStickyObserver.disconnect();
      window.__kromaStickyObserver = null;
    }
    const totalBoxEl = document.querySelector('.calc-results-panel .total-box');
    if (mobileStickyBar && totalBoxEl && typeof IntersectionObserver !== 'undefined') {
      const observer = new IntersectionObserver(
        (entries) => {
          const isVisible = entries.some((entry) => entry.isIntersecting);
          mobileStickyBar.classList.toggle('is-hidden', isVisible);
        },
        { threshold: 0.15 }
      );
      observer.observe(totalBoxEl);
      window.__kromaStickyObserver = observer;
    }
  }

  // Cálculo inicial
  handleCalculate();
}

/**
 * Actualiza el DOM con los resultados numéricos de la cotización
 */

/**
 * Toast flotante de notificación en la esquina inferior derecha (Task 16).
 */
export function showQuoterToast(msg = 'Cotización agregada al carrito') {
  if (typeof document === 'undefined') return;
  let toast = document.getElementById('quoterToastNotification');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'quoterToastNotification';
    toast.className = 'quoter-toast-notification';
    if (document.body) document.body.appendChild(toast);
  }
  toast.innerHTML = `<span style="color: #10b981; font-size: 1.1rem;">✅</span> <span>${msg}</span>`;
  toast.classList.add('is-visible');

  clearTimeout(toast._timeout);
  toast._timeout = setTimeout(() => {
    toast?.classList.remove('is-visible');
  }, 3500);
}

export function renderQuoteResults(quote) {
  const setEl = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };
  const setHtml = (id, html) => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = html;
  };

  setEl('resStickersPerRow', `${quote.stickersPerRow} pzas / fila`);
  setEl('resRows', `${quote.rows} filas`);
  setEl('resPhysicalLength', `${quote.physicalLengthCm.toFixed(1)} cm`);
  setEl('resBillableMeters', `${quote.billableMeters.toFixed(2)} m ${quote.isUnderMin ? '(Mínimo 1m)' : ''}`);
  setEl('canvasStats', `${quote.stickersPerRow} por fila (${(quote.stickersPerRow * quote.widthCm).toFixed(1)} cm)`);

  const pricingStatus = store.state.pricingStatus || 'loading';
  const isPricingLoaded = pricingStatus === 'loaded';
  const isPricingError = pricingStatus === 'error';

  if (isPricingLoaded) {
    setEl('resTierRate', `Q${quote.tierRate.toFixed(2)} / m`);
    setEl('resTotalPrice', `Q${quote.totalPriceQ.toFixed(2)}`);
    setEl('resUnitHint', `Costo aprox: Q${quote.unitPriceQ.toFixed(2)} por sticker ${quote.includeCutting ? '(impreso y cortado)' : ''}`);
    setEl('mobileStickyTotalPrice', `Q${quote.totalPriceQ.toFixed(2)}`);
  } else if (isPricingError) {
    setHtml('resTierRate', '<span class="pricing-error-inline" role="alert">No disponible</span>');
    setHtml('resTotalPrice', renderPricingErrorState({ compact: true }));
    setHtml('resUnitHint', '<button type="button" class="btn-retry-pricing btn-retry-pricing-inline" data-retry-pricing="true">↻ Reintentar</button>');
    setHtml('mobileStickyTotalPrice', '<span class="pricing-error-inline">No disponible</span>');
  } else {
    setHtml('resTierRate', renderPricingInlineSkeleton('96px', '18px', 'Cargando tarifa por metro...'));
    setHtml('resTotalPrice', renderPricingTotalSkeleton());
    setHtml('resUnitHint', renderPricingInlineSkeleton('165px', '14px', 'Cargando costo por sticker...'));
    setHtml('mobileStickyTotalPrice', renderPricingInlineSkeleton('78px', '22px', 'Cargando total...'));
  }

  setEl('mobileStickyMeta', `${quote.billableMeters.toFixed(2)} m · ${quote.qty} pzas ↓`);

  // Actualizar aviso de flete en total-box según umbral de envío gratis
  const totalFreightNoticeEl = document.getElementById('totalFreightNotice');
  if (totalFreightNoticeEl) {
    if (isPricingLoaded && quote.totalPriceQ >= currentShippingThresholds.capital) {
      totalFreightNoticeEl.innerHTML = `<span class="freight-notice-badge freight-free">🎉 Califica para Envío GRATIS</span>`;
    } else {
      totalFreightNoticeEl.innerHTML = `<span class="freight-notice-badge">📦 No incluye flete</span>`;
    }
  }

  // Task 17: Notificación de fila no aprovechada completamente
  const rowOptNotice = document.getElementById('rowOptimizationNotice');
  const qtyInputEl = document.getElementById('stickerQty');
  if (rowOptNotice) {
    if (quote.isRowIncomplete && quote.unusedInLastRow > 0) {
      const remainder = quote.qty % quote.stickersPerRow;
      const inLastRow = remainder === 0 ? quote.stickersPerRow : remainder;
      rowOptNotice.style.display = 'block';
      rowOptNotice.innerHTML = `
        <div style="display: flex; align-items: flex-start; gap: 0.6rem;">
          <span style="font-size: 1.25rem; line-height: 1;">💡</span>
          <div style="flex: 1; font-size: 0.88rem; line-height: 1.45;">
            <strong>Aprovechamiento de bobina:</strong> En la última fila caben <strong>${quote.stickersPerRow} stickers</strong> y solo estás usando <strong>${inLastRow}</strong> (${quote.unusedInLastRow} espacio${quote.unusedInLastRow > 1 ? 's' : ''} libre${quote.unusedInLastRow > 1 ? 's' : ''}).<br>
            El material de impresión ya cubre esa fila. Puedes pedir <button type="button" id="btnApplyOptimalQty" style="background: none; border: none; color: var(--cerulean); font-weight: 800; text-decoration: underline; cursor: pointer; padding: 0 2px; font-size: inherit;">${quote.optimalQty} copias por el mismo precio</button>.
          </div>
        </div>
      `;
      const btnApply = document.getElementById('btnApplyOptimalQty');
      if (btnApply && qtyInputEl) {
        btnApply.addEventListener('click', () => {
          qtyInputEl.value = String(quote.optimalQty);
          qtyInputEl.dispatchEvent(new Event('input', { bubbles: true }));
        });
      }
    } else {
      rowOptNotice.style.display = 'none';
      rowOptNotice.innerHTML = '';
    }
  }

  // Detalle de corte
  const resCuttingCost = document.getElementById('resCuttingCost');
  if (resCuttingCost) {
    if (quote.includeCutting) {
      const cutHintText = quote.isCuttingMinApplied 
        ? `(Mínimo Q${BUSINESS_CONFIG.cuttingMinimumQ.toFixed(2)})` 
        : `(Q${quote.cuttingRateUnit.toFixed(2)} c/u)`;
      resCuttingCost.innerHTML = `<span style="color: var(--color-success); font-weight: 700;">+Q${quote.cuttingTotalQ.toFixed(2)}</span> <span style="font-size: 0.82rem; font-weight: 500; color: var(--text-secondary);">${cutHintText}</span>`;
    } else {
      resCuttingCost.textContent = 'No incluido (En rollo continuo)';
    }
  }

  const cuttingCard = document.getElementById('cuttingCard');
  if (cuttingCard) {
    cuttingCard.classList.toggle('active', quote.includeCutting);
  }

  const badgeRate = document.getElementById('cuttingBadgeRate');
  if (badgeRate) {
    badgeRate.textContent = `+Q${quote.cuttingRateUnit.toFixed(2)} / pza`;
  }

  // Tags de escala de corte
  const tag1 = document.getElementById('tierTag1');
  const tag2 = document.getElementById('tierTag2');
  const tag3 = document.getElementById('tierTag3');
  if (tag1 && tag2 && tag3) {
    tag1.classList.toggle('active', quote.qty <= 50);
    tag2.classList.toggle('active', quote.qty > 50 && quote.qty <= 200);
    tag3.classList.toggle('active', quote.qty > 200);
  }

  // Aviso de aprovechamiento de metro mínimo
  const noticeBox = document.getElementById('minimumNotice');
  if (noticeBox) {
    if (isPricingLoaded && quote.isUnderMin) {
      const minBasePriceStr = Number(BUSINESS_CONFIG.minimumBasePriceQ || 150).toFixed(2);
      noticeBox.style.display = 'block';
      noticeBox.innerHTML = `💡 <strong>Aprovecha tu metro:</strong> El pedido mínimo es 1 metro lineal (Q${minBasePriceStr}). Tus ${quote.qty} stickers ocupan aprox. ${(quote.actualLinearMeters).toFixed(2)} m. ¡Puedes pedir hasta <strong>${quote.maxInOneMeter} piezas</strong> por el mismo precio exacto de Q${minBasePriceStr}!`;
    } else {
      noticeBox.style.display = 'none';
    }
  }

  // Actualizar aviso dinámico de incentivo de envío gratis según umbrales configurables
  const incentiveEl = document.getElementById('quoterShippingIncentiveText');
  const progressBar = document.getElementById('quoterShippingProgressBar');
  if (incentiveEl) {
    if (!isPricingLoaded) {
      if (progressBar) progressBar.style.width = '0%';
      incentiveEl.innerHTML = isPricingError
        ? PRICING_ERROR_MESSAGE
        : renderPricingInlineSkeleton('210px', '14px', 'Cargando política de envíos...');
    } else {
      const cap = currentShippingThresholds.capital;
      const dep = currentShippingThresholds.interior;

      if (quote.totalPriceQ >= dep) {
        if (progressBar) progressBar.style.width = '100%';
        incentiveEl.innerHTML = '🎉 Esta cotización califica para <strong>Envío GRATIS</strong> en todo el país.';
      } else if (quote.totalPriceQ >= cap) {
        const pct = Math.min(100, Math.round((quote.totalPriceQ / dep) * 100));
        if (progressBar) progressBar.style.width = `${pct}%`;
        const missingDepartamentos = (dep - quote.totalPriceQ).toFixed(2);
        incentiveEl.innerHTML = `🎉 <strong>¡Envío GRATIS en Capital!</strong> Agrega <strong>Q${missingDepartamentos}</strong> más para envío gratis a Departamentos.`;
      } else {
        const pct = Math.min(100, Math.round((quote.totalPriceQ / cap) * 100));
        if (progressBar) progressBar.style.width = `${pct}%`;
        const missingCapital = (cap - quote.totalPriceQ).toFixed(2);
        const missingDepartamentos = (dep - quote.totalPriceQ).toFixed(2);
        incentiveEl.innerHTML = `🎁 <strong>¡Envío GRATIS!</strong> Agrega <strong>Q${missingCapital}</strong> más para Capital (o <strong>Q${missingDepartamentos}</strong> para Departamentos).`;
      }
    }
  }
}

/**
 * Umbrales de envío gratis dinámicos (leídos de la tabla SystemSetting vía API)
 */
export const currentShippingThresholds = {
  capital: BUSINESS_CONFIG.freeShippingThresholds.capital || 575,
  interior: BUSINESS_CONFIG.freeShippingThresholds.interior || 1000,
};

export async function loadDynamicShippingSettings() {
  try {
    const res = await apiClient.settings.getShippingSettings();
    if (res && res.success && res.shipping) {
      currentShippingThresholds.capital = Number(res.shipping.capital) || 575;
      currentShippingThresholds.interior = Number(res.shipping.interior) || 1000;
      BUSINESS_CONFIG.freeShippingThresholds.capital = currentShippingThresholds.capital;
      BUSINESS_CONFIG.freeShippingThresholds.interior = currentShippingThresholds.interior;
      if (typeof window !== 'undefined' && window.__currentQuote) {
        updateQuoterUI(window.__currentQuote);
      }
    }
  } catch (err) {
    console.warn('[App] No se pudieron obtener umbrales dinámicos de envío:', err);
  }
  return currentShippingThresholds;
}

function syncPricingTiersGridDom(status) {
  if (typeof document !== 'undefined') {
    const tiersGrid = document.getElementById('seoPricingTiersGrid');
    if (tiersGrid) {
      tiersGrid.innerHTML = renderSeoPricingTiers(status);
    }
    if (status === 'loaded') {
      const faqPricingEl = document.getElementById('faqPricingAnswer');
      if (faqPricingEl) {
        faqPricingEl.textContent = getDynamicPricingFaqText();
      }
      const heroBaseRateEl = document.getElementById('heroBaseRatePrice');
      if (heroBaseRateEl && PRICING_TIERS?.[0]?.ratePerMeterQ) {
        heroBaseRateEl.textContent = `Q${Number(PRICING_TIERS[0].ratePerMeterQ).toFixed(0)}/m`;
      }
    }
  }
}

export async function loadDynamicQuoterSettings({ forceLoading = false } = {}) {
  if (forceLoading || store.state.pricingStatus !== 'loaded') {
    store.setPricingStatus('loading');
    syncPricingTiersGridDom('loading');
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('kroma-quoter-recalculate'));
    }
  }

  try {
    const res = await apiClient.settings.getQuoterSettings();
    if (res && res.success) {
      if (res.shipping) {
        currentShippingThresholds.capital = Number(res.shipping.capital) || 575;
        currentShippingThresholds.interior = Number(res.shipping.interior) || 1000;
        BUSINESS_CONFIG.freeShippingThresholds.capital = currentShippingThresholds.capital;
        BUSINESS_CONFIG.freeShippingThresholds.interior = currentShippingThresholds.interior;
      }

      if (res.pricingTiers) {
        applyDynamicPricingTiers(res.pricingTiers);
      }

      store.setPricingStatus('loaded');
      syncPricingTiersGridDom('loaded');

      if (cartStore && typeof cartStore.notify === 'function') {
        cartStore.notify();
      }

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('kroma-quoter-recalculate'));
      }
    } else {
      store.setPricingStatus('error');
      syncPricingTiersGridDom('error');
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('kroma-quoter-recalculate'));
      }
    }
  } catch (err) {
    console.warn('[App] No se pudieron obtener parámetros dinámicos del cotizador:', err);
    store.setPricingStatus('error');
    syncPricingTiersGridDom('error');
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('kroma-quoter-recalculate'));
    }
  }
  return {
    shipping: currentShippingThresholds,
    pricingTiers: PRICING_TIERS,
    status: store.state.pricingStatus,
  };
}

if (typeof window !== 'undefined') {
  window.addEventListener('kroma-settings-updated', () => {
    loadDynamicQuoterSettings();
  });
}

/**
 * Genera el enlace directo a WhatsApp con el desglose comercial
 */
export function sendWhatsAppQuote(quote) {
  if (!quote) return;
  const cuttingTotalQ = quote.cuttingTotalQ || 0;
  const cuttingRateUnit = quote.cuttingRateUnit || 0;
  const cutDetail = quote.isCuttingMinApplied 
    ? `(+Q${cuttingTotalQ.toFixed(2)} tarifa base mínima)`
    : `(+Q${cuttingTotalQ.toFixed(2)} por ${quote.qty} pzas a Q${cuttingRateUnit.toFixed(2)} c/u)`;

  const cuttingText = quote.includeCutting
    ? `• *Corte / Acabado:* Sí, corte recto con máquinas de precisión ${cutDetail}\n`
    : `• *Corte / Acabado:* No (Entrega estándar en rollo continuo)\n`;

  const clientArtUrl = quote.fileUrl || quote.fileInfo?.fileUrl || null;
  const clientArtText = clientArtUrl ? `• 🖼️ *Arte del cliente:* ${clientArtUrl}\n` : '';

  const snapUrl = quote.canvasSnapshotUrl || (quote.canvasSnapshot && !quote.canvasSnapshot.startsWith('data:') ? quote.canvasSnapshot : null);
  const snapText = snapUrl ? `• 📐 *Montaje en bobina:* ${snapUrl}\n` : '';
  const quoteFolioText = quote.quoteCode ? `• *Folio de Cotización:* ${quote.quoteCode}\n` : (quote.orderId ? `• *Folio de Pedido:* #${quote.orderId}\n` : '');

  const text = `*KROMA LAB — Cotización de Impresión UV DTF*\n\n` +
    `Hola, deseo consultar la siguiente cotización realizada en su plataforma:\n` +
    quoteFolioText +
    `• *Medida de sticker:* ${quote.widthCm} × ${quote.heightCm} cm\n` +
    `• *Cantidad:* ${quote.qty} stickers\n` +
    `• *Acomodo:* ${quote.stickersPerRow} stickers por fila (28 cm útiles)\n` +
    `• *Metros requeridos:* ${quote.billableMeters.toFixed(2)} m\n` +
    `• *Tarifa material:* Q${quote.tierRate.toFixed(2)} / m\n` +
    cuttingText +
    clientArtText +
    snapText +
    `• *TOTAL ESTIMADO:* Q${quote.totalPriceQ.toFixed(2)}\n\n` +
    `• *Envío:* Por coordinar según tu dirección o agencia (¡Envío gratis desde Q${currentShippingThresholds.capital} en Capital y Q${currentShippingThresholds.interior} en Departamentos!).\n\n` +
    `¿Qué disponibilidad tienen para entrega esta semana? Muchas gracias.`;

  const url = `https://api.whatsapp.com/send?phone=${BUSINESS_CONFIG.phoneWhatsApp}&text=${encodeURIComponent(text)}`;
  trackEvent('whatsapp_quote_click', {
    currency: 'GTQ',
    value: Number((quote.totalPriceQ || 0).toFixed(2)),
    meters: Number((quote.billableMeters || 0).toFixed(2)),
    quantity: quote.qty || 0,
    has_file: Boolean(clientArtUrl),
  });
  if (typeof window !== 'undefined') {
    window.open(url, '_blank');
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('DOMContentLoaded', initApp);
}

export { accountView, openUserProfileModal, closeUserProfileModal, initUserProfileModal, openSaveQuoteModal, closeSaveQuoteModal, initSaveQuoteModal, printDocument, initPrintListeners };
