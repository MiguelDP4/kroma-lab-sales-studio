/**
 * Vista Principal: Hero + Cotizador Interactivo UV DTF + Simulador de Bobina
 * Incluye secciones informativas SEO-friendly (beneficios, superficies, tarifas, FAQ y contacto).
 */

import { BUSINESS_CONFIG, PRICING_TIERS } from '../../shared/business-config.js';
import { FAQ_ITEMS, buildPricingFaqAnswer } from '../modules/seo-manager.js';
import { store } from '../store.js';
import {
  renderPricingInlineSkeleton,
  renderPricingTotalSkeleton,
  renderSeoPricingTiersSkeleton,
  renderPricingErrorState,
} from '../components/skeleton-loader.js';

export function renderSeoPricingTiers(status = store.state.pricingStatus) {
  if (status === 'loading') {
    return renderSeoPricingTiersSkeleton(PRICING_TIERS.length);
  }
  if (status === 'error') {
    return renderPricingErrorState({ compact: false, showRetry: true });
  }
  return PRICING_TIERS.map((tier) => `
    <div class="seo-tier-card">
      <div class="seo-tier-range">${tier.label}</div>
      <div class="seo-tier-price">Q${Number(tier.ratePerMeterQ).toFixed(0)}<span>/m</span></div>
      <div class="seo-tier-note">Bobina 28 cm útiles</div>
    </div>
  `).join('');
}

function renderSeoFaqItems() {
  return FAQ_ITEMS.map((item, idx) => `
    <details class="seo-faq-item">
      <summary class="seo-faq-summary">
        <span>${item.question}</span>
        <span class="seo-faq-chevron" aria-hidden="true">+</span>
      </summary>
      <div class="seo-faq-answer">
        <p${idx === 1 ? ' id="faqPricingAnswer"' : ''}>${item.answer}</p>
      </div>
    </details>
  `).join('');
}

export function getDynamicPricingFaqText() {
  const baseRate = PRICING_TIERS?.[0]?.ratePerMeterQ;
  const wholesaleRate = PRICING_TIERS?.[PRICING_TIERS.length - 1]?.ratePerMeterQ;
  return buildPricingFaqAnswer(baseRate || 115, wholesaleRate || 95);
}

export const quoterView = {
  path: '/',
  name: 'quoter',
  allowedRoles: ['VISITOR', 'CUSTOMER', 'EMPLOYEE', 'ADMIN'],
  render: () => {
    const pricingStatus = store.state.pricingStatus || 'loading';
    const initialTierRateHtml = pricingStatus === 'loaded'
      ? `Q${Number(BUSINESS_CONFIG.minimumBasePriceQ || 150).toFixed(2)} / m`
      : pricingStatus === 'error'
        ? '<span class="pricing-error-inline" role="alert">No disponible</span>'
        : renderPricingInlineSkeleton('96px', '18px', 'Cargando tarifa por metro...');

    const initialTotalPriceHtml = pricingStatus === 'loaded'
      ? `Q${Number(BUSINESS_CONFIG.minimumBasePriceQ || 150).toFixed(2)}`
      : pricingStatus === 'error'
        ? renderPricingErrorState({ compact: true })
        : renderPricingTotalSkeleton();

    const initialUnitHintHtml = pricingStatus === 'loaded'
      ? `Costo aprox: Q${(Number(BUSINESS_CONFIG.minimumBasePriceQ || 150) / 50).toFixed(2)} por sticker`
      : pricingStatus === 'error'
        ? '<button type="button" class="btn-retry-pricing btn-retry-pricing-inline" data-retry-pricing="true">↻ Reintentar</button>'
        : renderPricingInlineSkeleton('165px', '14px', 'Cargando costo por sticker...');

    const initialShippingIncentiveHtml = pricingStatus === 'loaded'
      ? `¡Envío GRATIS en pedidos desde Q${BUSINESS_CONFIG.freeShippingThresholds?.capital || 575} en Capital y Q${BUSINESS_CONFIG.freeShippingThresholds?.interior || 1000} en Departamentos!`
      : pricingStatus === 'error'
        ? 'No se pudieron cargar los precios, inténtelo más tarde'
        : renderPricingInlineSkeleton('210px', '14px', 'Cargando política de envíos...');

    const initialShippingBarWidth = pricingStatus === 'loaded' ? '25%' : '0%';
    const heroBaseRateText = pricingStatus === 'loaded'
      ? `Q${Number(PRICING_TIERS?.[0]?.ratePerMeterQ || 115).toFixed(0)}`
      : 'Q115';

    return `
    <!-- Hero / Encabezado Comercial con Foto Real de Producto -->
    <section class="hero-showcase" aria-labelledby="hero-main-heading">
      <div class="hero-showcase-copy">
        <span class="badge">Maquila UV DTF Industrial en Guatemala</span>
        <h1 id="hero-main-heading" class="hero-showcase-title">
          Stickers UV DTF con relieve 3D listos para pegar en tus productos
        </h1>
        <p class="hero-showcase-subtitle">
          Maquila por metro lineal (30 × 100 cm) para marcas y emprendedores desde <strong id="heroBaseRatePrice">${heroBaseRateText}/m</strong> con archivo listo a 300 DPI. Cama blanca fotográfica y barniz brillante sin calor ni plancha.
        </p>

        <div class="hero-trust-pills" aria-label="Características del UV DTF">
          <span class="hero-trust-pill">✨ Relieve 3D</span>
          <span class="hero-trust-pill">💧 Impermeable</span>
          <span class="hero-trust-pill">🧲 Sin calor</span>
          <span class="hero-trust-pill">🚚 Envíos a todo el país</span>
        </div>

        <div class="hero-cta-row">
          <a href="#cotizador" class="btn btn-primary hero-cta-primary">
            <span>🧮 Cotizar mi pedido ahora</span>
            <span aria-hidden="true">↓</span>
          </a>
          <a href="https://api.whatsapp.com/send?phone=${BUSINESS_CONFIG.phoneWhatsApp}&text=${encodeURIComponent('Hola Kroma Lab, me interesa cotizar maquila de impresión UV DTF por metro lineal.')}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary hero-cta-secondary">
            <span>💬 WhatsApp directo</span>
          </a>
        </div>
      </div>

      <div class="hero-showcase-media">
        <div class="hero-bodegon-frame">
          <img
            src="/src/assets/bodegon-uv-dtf.webp"
            alt="Termos, pachones y tazas reales personalizados con stickers UV DTF de Kroma Lab con relieve 3D"
            width="900"
            height="681"
            loading="eager"
            fetchpriority="high"
            class="hero-bodegon-img"
          >
        </div>
        <p class="hero-bodegon-caption">
          Acabado real sobre termos de acero, tumblers y cerámica con tinta blanca + barniz UV.
        </p>
      </div>
    </section>

    <!-- SECCIÓN DE CALCULADORA Y SIMULADOR -->
    <section class="calculator-section" id="cotizador">
      <div class="calc-layout">
        
        <!-- Panel 1: Parámetros del Sticker y Bobina -->
        <div class="calc-card">
          <h2 style="font-size: 1.25rem; font-weight: 700; margin-bottom: 1.25rem; color: var(--text-primary);">
            1. Medidas de tu diseño
          </h2>

          <div class="input-row">
            <div class="form-group">
              <label class="form-label" for="stickerWidth">
                Ancho (cm)
                <span class="tip">Máx. 28 cm</span>
              </label>
              <input type="number" id="stickerWidth" class="input-control" value="5" min="0.5" max="28" step="0.1">
            </div>

            <div class="form-group">
              <label class="form-label" for="stickerHeight">
                Alto (cm)
                <span class="tip">Largo libre</span>
              </label>
              <input type="number" id="stickerHeight" class="input-control" value="5" min="0.5" max="200" step="0.1">
            </div>
          </div>

          <!-- Controles de relación de aspecto y rotación (visible cuando hay imagen en previsualizador) -->
          <div id="aspectRatioRow" style="display: none; margin-top: -0.25rem; margin-bottom: 1.25rem; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0.75rem; background: var(--bg-surface-elevated); padding: 0.65rem 0.85rem; border-radius: var(--radius-sm); border: 1px solid var(--border-color);">
            <label class="checkbox-wrapper" for="optKeepAspectRatio" style="margin: 0; cursor: pointer; display: inline-flex; align-items: center; gap: 0.5rem; font-size: 0.85rem; font-weight: 600; color: var(--text-primary); min-height: 44px;">
              <input type="checkbox" id="optKeepAspectRatio" checked style="width: 20px; height: 20px; accent-color: var(--cerulean); cursor: pointer;">
              <span>🔒 Mantener relación de aspecto</span>
            </label>
            <button type="button" id="btnRotateImage" class="btn btn-secondary" style="min-height: 44px; font-size: 0.85rem; padding: 0.4rem 0.85rem; display: inline-flex; align-items: center; gap: 0.4rem;" title="Rotar diseño 90° e intercambiar ancho y alto">
              <span>🔄 Rotar 90°</span>
            </button>
          </div>

          <!-- Simulador Visual de Bobina Audley (Ubicado justo bajo medidas para feedback visual inmediato) -->
          <div class="simulator-container" style="margin-top: 1.25rem;">
            <div class="simulator-header">
              <span>ANCHO DE BOBINA: 28 CM ÚTILES</span>
              <span id="canvasStats">5 por fila</span>
            </div>
            <div class="roll-canvas-wrap">
              <canvas id="rollCanvas" width="580" height="200"></canvas>
            </div>
            <p style="font-size: 0.76rem; color: var(--text-muted); margin-top: 0.5rem; margin-bottom: 0;">
              * Esquema a escala con separación técnica de 3 mm entre piezas para despiece seguro.
            </p>
          </div>

          <!-- Zona de Carga de Archivo Gráfico -->
          <div class="form-group" style="margin-top: 1.5rem;">
            <label class="form-label">
              Diseño de Impresión
              <span class="tip">PNG, JPG, TIFF, PDF a 300 DPI</span>
            </label>
            <div class="upload-dropzone" id="quoterDropzone">
              <input type="file" id="quoterFileInput" accept="image/*,.png,.jpg,.jpeg,.tif,.tiff,.pdf,.svg,.ai,.psd" style="display: none;">
              <div id="dropzoneEmptyState" class="dropzone-empty">
                <div class="dropzone-icon">📁</div>
                <div class="dropzone-text">
                  <strong>Arrastra tu archivo aquí</strong> o <span class="dropzone-link">haz clic para explorar</span>
                </div>
                <span class="dropzone-hint">Formatos: PNG, JPG, TIFF, PDF, SVG, AI (Máx. 100 MB)</span>
              </div>

              <div id="dropzoneFileSelected" class="dropzone-selected" style="display: none; flex-direction: column; align-items: stretch; gap: 0.5rem;">
                <div style="display: flex; align-items: center; gap: 0.75rem; width: 100%;">
                  <div class="dropzone-thumb-wrap" id="dropzoneThumbWrap">
                    <span id="dropzoneThumbIcon">📄</span>
                  </div>
                  <div class="dropzone-file-info" style="flex: 1;">
                    <div class="dropzone-file-name" id="dropzoneFileName">archivo.png</div>
                    <div style="display: flex; gap: 0.5rem; align-items: center; font-size: 0.78rem;">
                      <span id="dropzoneFileSize" style="color: var(--text-muted);">1.2 MB</span>
                      <span id="dropzoneUploadBadge" class="badge" style="font-size: 0.7rem; display: none;">☁️ R2</span>
                    </div>
                  </div>
                  <button type="button" class="btn-remove-file" id="btnRemoveFile" title="Quitar archivo" style="min-width: 44px; min-height: 44px;">✕</button>
                </div>

                <!-- Barra de Progreso de Subida Real -->
                <div id="dropzoneProgressWrap" style="display: none; width: 100%;">
                  <div style="display: flex; justify-content: space-between; font-size: 0.75rem; color: var(--text-secondary); margin-bottom: 0.25rem;">
                    <span id="dropzoneProgressLabel">Subiendo archivo a Cloudflare R2...</span>
                    <span id="dropzoneProgressPercent" style="font-family: var(--font-mono); font-weight: 700;">0%</span>
                  </div>
                  <div style="height: 6px; background: var(--border-color); border-radius: 999px; overflow: hidden;">
                    <div id="dropzoneProgressBar" style="height: 100%; width: 0%; background: var(--cerulean); transition: width 0.15s ease-out;"></div>
                  </div>
                </div>
              </div>
            </div>
            <div id="dropzoneError" class="dropzone-error-msg" style="display: none;"></div>
          </div>

          <!-- Modo de cotización y Cantidad -->
          <div class="form-group" style="margin-top: 1.5rem;">
            <span class="form-label" style="margin-bottom: 0.4rem;">Modo de cotización</span>
            <div class="quote-mode-radios" role="radiogroup" aria-label="Modo de cotización">
              <label class="radio-label" for="modeStickers">
                <input type="radio" name="quoteMode" id="modeStickers" value="stickers" checked>
                <span>Por stickers</span>
              </label>
              <label class="radio-label" for="modeMeters">
                <input type="radio" name="quoteMode" id="modeMeters" value="meters">
                <span>Por metro</span>
              </label>
            </div>

            <label class="form-label" for="stickerQty" id="qtyInputLabel" style="margin-top: 0.75rem;">
              <span id="qtyLabelText">Cantidad de stickers</span>
              <span class="tip" id="qtyTipText">Piezas totales</span>
            </label>
            <input type="number" id="stickerQty" class="input-control" value="50" min="1" max="10000" step="1">

            <div id="metersCalculatedNotice" class="meters-calculated-hint" style="display: none;">
              🎯 <strong>Cálculo por metro:</strong> En <span id="hintMetersVal">1</span> m caben <strong id="hintStickersCount">90</strong> stickers sin sobrepasar el material.
            </div>
          </div>

          <!-- Opción de Acabado: Despiece / Corte Recto de Precisión -->
          <div class="cutting-option-card" id="cuttingCard">
            <label class="checkbox-wrapper" for="optCutting">
              <input type="checkbox" id="optCutting">
              <div class="checkbox-content">
                <div class="checkbox-header">
                  <span class="checkbox-title">✂️ Entregar cortados individualmente</span>
                  <span class="checkbox-badge" id="cuttingBadgeRate">+Q0.35 / pza</span>
                </div>
                <p class="checkbox-desc">
                  Recibe tus stickers separados en recuadros listos para aplicar o entregar a tus clientes. Corte perimetral recto con máquina de precisión.
                </p>
              </div>
            </label>

            <div class="cutting-details">
              <div class="cutting-tier-info">
                <span class="tier-tag active" id="tierTag1">1 - 50 uds: Q0.35 c/u</span>
                <span class="tier-tag" id="tierTag2">51 - 200 uds: Q0.30 c/u</span>
                <span class="tier-tag" id="tierTag3">+200 uds: Q0.25 c/u</span>
              </div>
              <p class="cutting-policy-note">
                * <strong>Nota de acabado:</strong> Si no seleccionas corte, tu pedido se entrega en <strong>rollo continuo sin cortar</strong> (estándar de maquila industrial). Tarifa mínima de servicio de corte: Q25.00.
              </p>
            </div>
          </div>
        </div>

        <!-- Panel 2: Desglose Técnico y Financiero -->
        <div class="calc-card calc-results-panel" id="calcResultsPanel">
          <div>
            <h2 style="font-size: 1.25rem; font-weight: 700; margin-bottom: 1.25rem; color: var(--text-primary);">
              2. Desglose del Pedido
            </h2>

            <div class="results-breakdown">
              <div class="breakdown-row">
                <span>Stickers por fila:</span>
                <strong id="resStickersPerRow">5 piezas</strong>
              </div>
              <div class="breakdown-row">
                <span>Filas requeridas:</span>
                <strong id="resRows">10 filas</strong>
              </div>
              <div class="breakdown-row">
                <span>Largo físico que ocupan:</span>
                <strong id="resPhysicalLength">51.8 cm</strong>
              </div>
              <div class="breakdown-row">
                <span>Metros lineales a cobrar:</span>
                <strong id="resBillableMeters">1.00 m (Mínimo)</strong>
              </div>
              <div class="breakdown-row">
                <span>Tarifa por metro lineal:</span>
                <strong id="resTierRate">${initialTierRateHtml}</strong>
              </div>
              <div class="breakdown-row">
                <span>Corte individual:</span>
                <strong id="resCuttingCost">No incluido (En rollo)</strong>
              </div>
            </div>

            <!-- Notificación de fila no aprovechada al 100% (Task 17) -->
            <div id="rowOptimizationNotice" class="minimum-notice" style="display: none; background: rgba(28, 114, 147, 0.08); border: 1px solid var(--border-color); border-left: 4px solid var(--cerulean); padding: 0.85rem 1rem; border-radius: var(--radius-md); margin: 0.85rem 0;"></div>

            <!-- Aviso de aprovechamiento de metro mínimo -->
            <div id="minimumNotice" class="minimum-notice is-awaiting-interaction" style="display: none;"></div>

            <!-- Estado inicial antes de que el usuario interactúe con el cotizador -->
            <div class="total-box-placeholder" id="quoterTotalPlaceholder">
              <div class="total-placeholder-icon" aria-hidden="true">🧮</div>
              <div class="total-placeholder-title">Ingresa las medidas de tu diseño</div>
              <p class="total-placeholder-desc">
                Ajusta el ancho, alto, cantidad o sube tu archivo para ver el total estimado al instante.
              </p>
            </div>

            <!-- Caja de Total en Quetzales (se revela tras la primera interacción) -->
            <div class="total-box is-awaiting-interaction" id="quoterTotalBox">
              <div class="total-label">Total Estimado en Quetzales</div>
              <div class="total-price" id="resTotalPrice">${initialTotalPriceHtml}</div>
              <div class="unit-price-hint" id="resUnitHint">${initialUnitHintHtml}</div>
              <div class="total-freight-notice" id="totalFreightNotice">
                <span class="freight-notice-badge">📦 No incluye flete</span>
              </div>
            </div>

            <!-- Aviso de Política de Envíos y Gancho de Envío Gratis -->
            <div class="shipping-policy-banner" id="quoterShippingPolicyBanner">
              <div class="shipping-policy-header">
                <span style="font-size: 1.1rem;">🚚</span>
                <span>Entrega y Envíos en Guatemala</span>
              </div>
              <p class="shipping-policy-desc">
                El costo de flete se cotiza según tu dirección o agencia (Guatex, Forza o Cargo Expreso).
              </p>
              <div class="shipping-progress-wrap" id="quoterShippingIncentive">
                <div class="shipping-progress-bar">
                  <div class="shipping-progress-fill" id="quoterShippingProgressBar" style="width: ${initialShippingBarWidth};"></div>
                </div>
                <div class="shipping-progress-text">
                  <span id="quoterShippingIncentiveText">${initialShippingIncentiveHtml}</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Acciones Comerciales -->
          <div style="display: flex; flex-direction: column; gap: 0.75rem; margin-top: 1.5rem;">
            <button id="btnAddToCart" class="btn btn-primary" style="width: 100%;">
              <span>+ Agregar al Carrito</span>
              <span>🛒</span>
            </button>
            <button id="btnSaveQuote" class="btn btn-secondary" style="width: 100%; border-color: var(--cerulean); color: var(--cerulean); min-height: 44px; display: inline-flex; align-items: center; justify-content: center; gap: 0.4rem;">
              <span>💾 Guardar Cotización</span>
            </button>
            <button id="btnQuoteWhatsApp" class="btn btn-whatsapp" style="width: 100%;">
              <span>Consultar esta Cotización por WhatsApp</span>
              <span>💬</span>
            </button>
          </div>
        </div>

      </div>
    </section>

    <!-- ========================================================================
         SECCIONES INFORMATIVAS Y SEO LOCAL (UV DTF GUATEMALA)
         ======================================================================== -->
    <section class="seo-section" id="beneficios-uv-dtf" aria-labelledby="seo-benefits-heading">
      <div class="seo-section-header">
        <span class="badge">¿Por qué Kroma Lab?</span>
        <h2 id="seo-benefits-heading" class="seo-section-title">
          Impresión UV DTF Industrial de Alta Definición en Guatemala
        </h2>
        <p class="seo-section-subtitle">
          Stickers transferibles en frío con tecnología LED UV: colores vibrantes, cama blanca cubriente y barniz con relieve táctil para marcas, emprendedores e industria promocional.
        </p>
      </div>

      <div class="seo-grid">
        <article class="seo-card">
          <div class="seo-card-icon" aria-hidden="true">🎯</div>
          <h3>Resolución 300 DPI y Cama Blanca</h3>
          <p>
            Impresión fotográfica industrial con tinta blanca de alta opacidad que conserva los colores reales sobre vidrio transparente, acero oscuro o madera.
          </p>
        </article>

        <article class="seo-card">
          <div class="seo-card-icon" aria-hidden="true">✨</div>
          <h3>Barniz Brillante con Relieve 3D</h3>
          <p>
            Cada calcomanía recibe curado LED UV instantáneo y barniz protector resistente al agua, humedad, rayos solares y rayones cotidianos.
          </p>
        </article>

        <article class="seo-card">
          <div class="seo-card-icon" aria-hidden="true">🧲</div>
          <h3>Adherencia Permanente Sin Calor</h3>
          <p>
            Sistema Peel &amp; Stick con film A/B de alto agarre: despega, presiona sobre la superficie limpia y retira el transportador sin usar plancha ni hornos.
          </p>
        </article>

        <article class="seo-card">
          <div class="seo-card-icon" aria-hidden="true">📐</div>
          <h3>Bobina de 28 cm Útiles Reales</h3>
          <p>
            Aprovecha al máximo cada metro lineal con acomodo inteligente y 3 mm de margen técnico entre piezas para un despiece limpio y sin desperdicios.
          </p>
        </article>
      </div>
    </section>

    <section class="seo-section" id="superficies-compatibles" aria-labelledby="seo-surfaces-heading">
      <div class="seo-section-header">
        <span class="badge">Aplicaciones B2B y Emprendedores</span>
        <h2 id="seo-surfaces-heading" class="seo-section-title">
          Superficies Compatibles para Stickers UV DTF
        </h2>
        <p class="seo-section-subtitle">
          Personaliza artículos promocionales, empaques de lujo y productos corporativos sin mínimos de colores ni gastos de clisé.
        </p>
      </div>

      <div class="seo-surfaces-grid">
        <div class="seo-surface-pill">🧴 Termos y Pachones de Acero</div>
        <div class="seo-surface-pill">🥂 Vidrio, Vasos y Cristalería</div>
        <div class="seo-surface-pill">🪧 Acrílico, PVC y Señalética</div>
        <div class="seo-surface-pill">🪵 Madera Barnizada y MDF</div>
        <div class="seo-surface-pill">☕ Cerámica, Tazas y Porcelana</div>
        <div class="seo-surface-pill">📦 Cajas Rígidas y Empaques</div>
        <div class="seo-surface-pill">💻 Laptops, Cascos y Plásticos</div>
        <div class="seo-surface-pill">🎁 Regalos Corporativos B2B</div>
      </div>
    </section>

    <section class="seo-section" id="tarifas-volumen" aria-labelledby="seo-pricing-heading">
      <div class="seo-section-header">
        <span class="badge">Precios Transparentes en Quetzales</span>
        <h2 id="seo-pricing-heading" class="seo-section-title">
          Tarifas por Metro Lineal y Cobertura en Guatemala
        </h2>
        <p class="seo-section-subtitle">
          Escala automática de descuentos por volumen en impresión UV DTF. Entregas en Villa Nueva, Ciudad de Guatemala y envíos a los 22 departamentos por Guatex, Forza o Cargo Expreso.
        </p>
      </div>

      <div class="seo-tiers-grid" id="seoPricingTiersGrid">
        ${renderSeoPricingTiers(pricingStatus)}
      </div>
    </section>

    <section class="seo-section" id="preguntas-frecuentes" aria-labelledby="seo-faq-heading">
      <div class="seo-section-header">
        <span class="badge">Preguntas Frecuentes</span>
        <h2 id="seo-faq-heading" class="seo-section-title">
          Dudas Comunes sobre Impresión UV DTF en Guatemala
        </h2>
      </div>

      <div class="seo-faq-list">
        ${renderSeoFaqItems()}
      </div>
    </section>

    <footer class="seo-footer" id="contacto" aria-labelledby="seo-contact-heading">
      <div class="seo-footer-content">
        <div class="seo-footer-brand">
          <h2 id="seo-contact-heading" class="seo-footer-title">Kroma Lab Guatemala</h2>
          <p class="seo-footer-desc">
            Taller especializado en maquila e impresión UV DTF industrial en Villa Nueva y Área Metropolitana de Guatemala. Calidad fotográfica a 300 DPI y envíos seguros a todo el país.
          </p>
          <p class="seo-footer-meta">
            📍 Villa Nueva, Guatemala • 🚚 Envíos vía Guatex, Forza y Cargo Expreso
          </p>
        </div>

        <div class="seo-footer-actions">
          <a href="https://api.whatsapp.com/send?phone=${BUSINESS_CONFIG.phoneWhatsApp}&text=${encodeURIComponent('Hola Kroma Lab, me interesa cotizar impresión UV DTF en Guatemala.')}" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp seo-footer-wa-btn">
            <span>💬 Cotizar por WhatsApp</span>
          </a>
          <div class="seo-footer-links">
            <a href="/" data-link>Cotizador UV DTF</a>
            <a href="/cotizaciones" data-link>Mis Cotizaciones</a>
          </div>
        </div>
      </div>
    </footer>

    <!-- Precio Flotante Compacto en Esquina Inferior Derecha (Móvil < 900px, oculto hasta interactuar) -->
    <div id="mobileStickyQuoteBar" class="mobile-sticky-quote-bar is-awaiting-interaction" role="region" aria-label="Resumen rápido de cotización">
      <button type="button" id="mobileStickyScrollBtn" class="mobile-sticky-summary" aria-label="Ver desglose completo del pedido">
        <span class="mobile-sticky-top-row">
          <span class="mobile-sticky-label">Total</span>
          <span class="mobile-sticky-price" id="mobileStickyTotalPrice">${initialTotalPriceHtml}</span>
        </span>
        <span class="mobile-sticky-meta" id="mobileStickyMeta">1.00 m · 50 pzas ↓</span>
      </button>
      <button type="button" id="mobileStickyWhatsAppBtn" class="btn btn-whatsapp mobile-sticky-wa-btn" aria-label="Consultar esta cotización por WhatsApp" title="Consultar por WhatsApp">
        <span aria-hidden="true">💬</span>
      </button>
    </div>
  `;
  },
  onMount: () => {
    if (typeof window !== 'undefined' && typeof window.__initQuoter === 'function') {
      window.__initQuoter();
    } else if (typeof document !== 'undefined') {
      import('../app.js').then(m => {
        if (typeof document !== 'undefined' && m.initQuoter) {
          m.initQuoter();
        }
      });
    }
  }
};
