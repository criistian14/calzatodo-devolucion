/* ═══════════════════════════════════════════════
   CALZATODO — Formulario Devolución de Dinero
   app.js — v3.0 Production
═══════════════════════════════════════════════ */

'use strict';

/* ── Estado global ──────────────────────────────── */
const STATE = {
  motivo:      'no-disponible',
  resolucion:  'dinero',
  medio:       'pse',
  banco:       '',
  tipoCuenta:  'ahorros',
  cuenta:      '',
  certFile:    null,
  refImgFile:  null,
  refTexto:    '',
  termsOk:     false,
  panelActual: 1,
};

/* ── Diccionarios de etiquetas ──────────────────── */
const MOTIVOS_LABEL = {
  'no-disponible': 'Producto no disponible',
  'mal-estado':    'Llegó en mal estado o defectuoso',
  'retracto':      'Derecho de retracto (5 días hábiles)',
  'otro':          'Otro motivo',
};
const RESOL_LABEL = {
  dinero: '💳 Devolución de dinero',
  bono:   '🎟️ Cambio por Bono (+20%)',
  cambio: '🔄 Cambio por Referencia',
};
const MEDIO_LABEL = {
  nequi:   'Nequi',
  pse:     'PSE',
  tarjeta: 'Tarjeta de crédito',
  addi:    'Addi',
  wompi:   'Wompi',
};
const RESOL_HINTS = {
  dinero: '💡 La devolución de dinero toma hasta 5 días hábiles según tu banco.',
  bono:   '🎟️ El bono virtual se procesa en 24h. +20% de descuento. Aplica T&C.',
  cambio: '🔄 Un asesor de Calzatodo se comunicará contigo para coordinar el cambio.',
};
const SUCCESS_MSGS = {
  dinero: 'Tu solicitud de devolución de dinero ha sido registrada. El equipo de Calzatodo te contactará para confirmar el proceso. Tienes hasta 15 días calendario para recibir respuesta según la Ley 2439 de 2024.',
  bono:   'Tu solicitud de Cambio por Bono fue recibida. Recibirás tu bono virtual con el 20% de descuento en tu correo electrónico para redimirlo en www.calzatodo.com.co · Aplican Términos y Condiciones.',
  cambio: 'Tu solicitud de Cambio por Referencia fue registrada. Uno de nuestros asesores se comunicará contigo para asesorarte y coordinar el cambio de tu producto.',
};
const SUCCESS_COLORS = {
  dinero: { bg: '#EDF6F1', border: 'rgba(26,92,56,.18)', color: '#1A5C38' },
  bono:   { bg: '#FEF8EC', border: '#F0D988',             color: '#8A5A0A' },
  cambio: { bg: '#EEF2FC', border: '#C0CEEE',             color: '#1A3A8A' },
};

/* ── Helpers ─────────────────────────────────────── */
const $  = id  => document.getElementById(id);
const $$ = sel => document.querySelectorAll(sel);

function showToast(msg, type = '') {
  const t = $('toast');
  t.textContent = msg;
  t.className   = `toast show ${type}`;
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove('show'), 3400);
}

function goPanel(n) {
  $$('.step-panel').forEach(p => p.classList.remove('active'));
  $(`panel-${n}`).classList.add('active');
  STATE.panelActual = n;
  updateProgress(n);
  // Scroll suave al top con delay para esperar la animación
  setTimeout(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    $('main-content').focus({ preventScroll: true });
  }, 50);
}

function updateProgress(panel) {
  const fill = $('progress-fill');
  if (!fill) return;
  const pcts = { 1: '33.33%', 2: '66.66%', 3: '100%', 4: '100%' };
  fill.style.width = pcts[panel] || '33.33%';
  const bar = fill.closest('[role="progressbar"]');
  if (bar) bar.setAttribute('aria-valuenow', panel > 3 ? 3 : panel);
}

function maskAccount(num) {
  const s = String(num).replace(/\D/g, '');
  return s.length > 4 ? '****' + s.slice(-4) : s || '—';
}

function generateRadicado() {
  const y   = new Date().getFullYear();
  const pad = n => String(n).padStart(5, '0');
  return `DEV-${y}-${pad(Math.floor(Math.random() * 99999))}`;
}

/* ── Selector genérico para radio buttons ────────── */
function bindRadioGroup(selector, stateKey, onChange) {
  $$(selector).forEach(btn => {
    btn.addEventListener('click', () => {
      $$(selector).forEach(b => {
        b.classList.remove('sel');
        b.setAttribute('aria-checked', 'false');
      });
      btn.classList.add('sel');
      btn.setAttribute('aria-checked', 'true');
      STATE[stateKey] = btn.dataset[stateKey]
        ?? btn.dataset.motivo
        ?? btn.dataset.resol
        ?? btn.dataset.medio;
      onChange?.(STATE[stateKey]);
    });
  });
}

/* ── Visibilidad secciones del PASO 2 ─────────────── */
function updatePaso2Sections(resol) {
  const secDinero = $('seccion-dinero');
  const secBono   = $('seccion-bono');
  const secCambio = $('seccion-cambio');
  const p2Sub     = $('p2-subtitle');

  // Ocultar todo
  secDinero.classList.add('hidden');
  secBono.classList.add('hidden');
  secCambio.classList.add('hidden');

  if (resol === 'dinero') {
    secDinero.classList.remove('hidden');
    if (p2Sub) p2Sub.textContent = 'Necesitamos tus datos bancarios para procesar el reembolso.';
    handleMedioChange(STATE.medio);
  } else if (resol === 'bono') {
    secBono.classList.remove('hidden');
    if (p2Sub) p2Sub.textContent = 'Te enviaremos tu bono virtual una vez procesada tu solicitud.';
  } else if (resol === 'cambio') {
    secCambio.classList.remove('hidden');
    if (p2Sub) p2Sub.textContent = 'Un asesor se comunicará contigo para coordinar el cambio.';
  }
}

/* ── Medio de pago — mostrar banco o aviso tarjeta ─ */
function handleMedioChange(medio) {
  STATE.medio = medio;
  const bancBox    = $('banco-box');
  const avisoTar   = $('aviso-tarjeta');
  const cardDocs   = $('card-docs');

  if (!bancBox) return;

  bancBox.classList.add('hidden');
  avisoTar.classList.add('hidden');

  if (medio === 'tarjeta') {
    avisoTar.classList.remove('hidden');
    if (cardDocs) cardDocs.classList.add('hidden');
  } else {
    bancBox.classList.remove('hidden');
    if (cardDocs) cardDocs.classList.remove('hidden');
  }
}

/* ── Validar coincidencia de cuentas ─────────────── */
function checkCuentas() {
  const c1    = $('inp-cuenta')?.value.trim()         || '';
  const c2    = $('inp-cuenta-confirm')?.value.trim() || '';
  const hint  = $('hint-cuenta-confirm');
  const inp2  = $('inp-cuenta-confirm');
  if (!hint || !inp2) return false;

  if (!c2) {
    hint.textContent = '';
    hint.className   = 'field-hint';
    inp2.className   = 'field-input';
    return false;
  }
  if (c1 === c2) {
    hint.textContent = '✓ Los números coinciden';
    hint.className   = 'field-hint valid';
    inp2.className   = 'field-input valid';
    return true;
  }
  hint.textContent = '✗ Los números no coinciden';
  hint.className   = 'field-hint invalid';
  inp2.className   = 'field-input invalid';
  return false;
}

/* ── Adjuntar certificado bancario ───────────────── */
function initCertUpload() {
  const certSlot = $('cert-slot');
  const certDone = $('cert-done');
  const fileCert = $('file-cert');
  const certHint = $('cert-hint');
  if (!certSlot || !fileCert) return;

  const openFile = () => fileCert.click();
  certSlot.addEventListener('click', openFile);
  certSlot.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openFile(); } });

  fileCert.addEventListener('change', e => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      showToast('El archivo supera los 10 MB. Por favor elige uno más pequeño.', 'error');
      return;
    }
    STATE.certFile = file;
    $('cert-file-name').textContent = file.name;
    certSlot.classList.add('hidden');
    certDone.classList.remove('hidden');
    if (certHint) { certHint.textContent = '✓ Documento adjunto correctamente'; certHint.className = 'field-hint valid'; }
  });

  $('cert-remove')?.addEventListener('click', () => {
    STATE.certFile  = null;
    fileCert.value  = '';
    certSlot.classList.remove('hidden');
    certDone.classList.add('hidden');
    if (certHint) { certHint.textContent = 'Documento no adjunto aún'; certHint.className = 'field-hint'; }
  });
}

/* ── Adjuntar imagen de referencia (opcional) ────── */
function initRefImgUpload() {
  const refSlot    = $('ref-img-slot');
  const refDone    = $('ref-img-done');
  const fileRefImg = $('file-ref-img');
  if (!refSlot || !fileRefImg) return;

  const openFile = () => fileRefImg.click();
  refSlot.addEventListener('click', openFile);
  refSlot.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openFile(); } });

  fileRefImg.addEventListener('change', e => {
    const file = e.target.files?.[0];
    if (!file) return;
    STATE.refImgFile = file;
    $('ref-img-name').textContent = file.name;
    refSlot.classList.add('hidden');
    refDone.classList.remove('hidden');
  });

  $('ref-img-remove')?.addEventListener('click', () => {
    STATE.refImgFile  = null;
    fileRefImg.value  = '';
    refSlot.classList.remove('hidden');
    refDone.classList.add('hidden');
  });
}

/* ── Validación PASO 2 ────────────────────────────── */
function validatePaso2() {
  const resol = STATE.resolucion;

  // Bono y cambio: no requieren validación bancaria
  if (resol === 'bono' || resol === 'cambio') return true;

  // Tarjeta: no requiere datos bancarios
  if (STATE.medio === 'tarjeta') return true;

  const banco = $('sel-banco')?.value;
  if (!banco) { showToast('Por favor selecciona tu banco.', 'error'); return false; }

  const c1 = $('inp-cuenta')?.value.trim();
  const c2 = $('inp-cuenta-confirm')?.value.trim();
  if (!c1)       { showToast('Por favor ingresa el número de cuenta.', 'error'); return false; }
  if (c1 !== c2) { showToast('Los números de cuenta no coinciden.', 'error');    return false; }

  if (!STATE.certFile) {
    showToast('Por favor adjunta tu certificado bancario.', 'error');
    return false;
  }
  return true;
}

/* ── Poblar tabla de resumen ──────────────────────── */
function poblarResumen() {
  $('res-pedido').textContent   = $('pedido-num')?.textContent  || '—';
  $('res-producto').textContent = ($('prod-nombre')?.textContent || '') + ' — ' + ($('prod-detalle')?.textContent || '');
  $('res-motivo').textContent   = MOTIVOS_LABEL[STATE.motivo]   || STATE.motivo;
  $('res-resolucion').textContent = RESOL_LABEL[STATE.resolucion] || STATE.resolucion;
  $('res-valor').textContent    = $('prod-valor')?.textContent  || '—';

  const trMedio  = $('tr-medio');
  const trBanco  = $('tr-banco');
  const trCuenta = $('tr-cuenta');
  const trDoc    = $('tr-doc');
  const resol    = STATE.resolucion;

  if (resol === 'bono') {
    if (trMedio)  trMedio.style.display  = 'none';
    if (trBanco)  trBanco.style.display  = 'none';
    if (trCuenta) trCuenta.style.display = 'none';
    $('res-medio').textContent = 'No aplica — Bono por email';
    $('res-doc').textContent   = 'Bono enviado al correo registrado';

  } else if (resol === 'cambio') {
    if (trMedio)  trMedio.style.display  = 'none';
    if (trBanco)  trBanco.style.display  = 'none';
    if (trCuenta) trCuenta.style.display = 'none';
    const refTexto = $('inp-ref-texto')?.value.trim();
    $('res-medio').textContent = 'No aplica — Cambio por referencia';
    $('res-doc').textContent = refTexto
      ? 'Ref: ' + refTexto
      : STATE.refImgFile
        ? '📷 ' + STATE.refImgFile.name
        : 'Asesor se comunicará contigo';

  } else {
    // Dinero
    if (trMedio)  { trMedio.style.display  = ''; trMedio.style.opacity  = '1'; }
    if (trBanco)  { trBanco.style.display  = ''; }
    if (trCuenta) { trCuenta.style.display = ''; }

    $('res-medio').textContent = MEDIO_LABEL[STATE.medio] || STATE.medio;

    if (STATE.medio === 'tarjeta') {
      $('res-banco').textContent  = 'Reversión directa a tarjeta';
      $('res-cuenta').textContent = 'No requerido';
      $('res-doc').textContent    = 'No requerido';
      if (trBanco)  trBanco.style.opacity  = '.4';
      if (trCuenta) trCuenta.style.opacity = '.4';
    } else {
      const bancoSel  = $('sel-banco');
      const bancoText = bancoSel?.options[bancoSel.selectedIndex]?.text || STATE.banco;
      const tipoText  = STATE.tipoCuenta === 'ahorros' ? 'Ahorros' : 'Corriente';
      $('res-banco').textContent  = bancoText + ' — ' + tipoText;
      $('res-cuenta').textContent = maskAccount(STATE.cuenta);
      $('res-doc').textContent    = STATE.certFile ? '✓ ' + STATE.certFile.name : 'Sin adjunto';
      if (trBanco)  trBanco.style.opacity  = '1';
      if (trCuenta) trCuenta.style.opacity = '1';
    }
  }
}

/* ════════════════════════════════════════════════
   INICIALIZACIÓN — cuando el DOM está listo
════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {

  /* ── PASO 1: Motivos ──────────────────────────── */
  bindRadioGroup('.mot-btn', 'motivo');

  /* ── PASO 1: Resolución ───────────────────────── */
  $$('.resol-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      $$('.resol-btn').forEach(b => { b.classList.remove('sel'); b.setAttribute('aria-checked', 'false'); });
      btn.classList.add('sel');
      btn.setAttribute('aria-checked', 'true');
      STATE.resolucion = btn.dataset.resol;
      const hint = $('resol-hint');
      if (hint) hint.textContent = RESOL_HINTS[STATE.resolucion] || '';
    });
  });

  /* ── PASO 1 → 2 ──────────────────────────────── */
  $('btn-paso2')?.addEventListener('click', () => {
    STATE.motivo     = document.querySelector('.mot-btn.sel')?.dataset.motivo || 'no-disponible';
    STATE.resolucion = document.querySelector('.resol-btn.sel')?.dataset.resol || 'dinero';
    updatePaso2Sections(STATE.resolucion);
    goPanel(2);
  });

  /* ── PASO 2: Medios de pago ───────────────────── */
  $$('.medio-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      $$('.medio-btn').forEach(b => { b.classList.remove('sel'); b.setAttribute('aria-checked', 'false'); });
      btn.classList.add('sel');
      btn.setAttribute('aria-checked', 'true');
      handleMedioChange(btn.dataset.medio);
    });
  });

  /* ── Validación cuentas en tiempo real ─────────── */
  $('inp-cuenta')?.addEventListener('input',         checkCuentas);
  $('inp-cuenta-confirm')?.addEventListener('input', checkCuentas);

  /* ── Init uploads ─────────────────────────────── */
  initCertUpload();
  initRefImgUpload();

  /* ── PASO 2 → 3 ──────────────────────────────── */
  $('btn-paso3')?.addEventListener('click', () => {
    if (!validatePaso2()) return;
    STATE.banco      = $('sel-banco')?.value             || '';
    STATE.tipoCuenta = $('sel-tipo-cuenta')?.value       || 'ahorros';
    STATE.cuenta     = $('inp-cuenta')?.value.trim()     || '';
    STATE.refTexto   = $('inp-ref-texto')?.value.trim()  || '';
    poblarResumen();
    goPanel(3);
  });

  /* ── PASO 3: Términos ─────────────────────────── */
  const termCheck = $('term-check');
  const btnEnviar = $('btn-enviar');

  termCheck?.addEventListener('click', () => {
    STATE.termsOk = !STATE.termsOk;
    termCheck.setAttribute('aria-checked', String(STATE.termsOk));
    if (btnEnviar) {
      btnEnviar.disabled = !STATE.termsOk;
      btnEnviar.setAttribute('aria-disabled', String(!STATE.termsOk));
    }
  });

  /* ── Envío ────────────────────────────────────── */
  btnEnviar?.addEventListener('click', () => {
    if (!STATE.termsOk) return;

    const radicado = generateRadicado();
    const numEl    = $('radicado-num');
    const refEl    = $('radicado-ref');
    if (numEl) numEl.textContent = radicado;
    if (refEl) refEl.textContent = radicado;

    // Mensaje dinámico de éxito
    const resol    = STATE.resolucion;
    const msgEl    = $('success-msg');
    const msgP     = $('success-msg-text');
    if (msgEl && msgP) {
      msgP.textContent = SUCCESS_MSGS[resol] || SUCCESS_MSGS.dinero;
      const col        = SUCCESS_COLORS[resol] || SUCCESS_COLORS.dinero;
      msgEl.style.cssText = `background:${col.bg};border:1px solid ${col.border};color:${col.color}`;
    }

    goPanel(4);
    showToast('¡Solicitud enviada correctamente!', 'success');
  });

  /* ── Botones volver ───────────────────────────── */
  $('btn-back-1')?.addEventListener('click', () => goPanel(1));
  $('btn-back-2')?.addEventListener('click', () => goPanel(2));

  /* ── Otro pedido ──────────────────────────────── */
  $('btn-otro-pedido')?.addEventListener('click', () => {
    showToast('Esta función estará disponible próximamente.');
  });

  /* ── Init estado del PASO 2 ───────────────────── */
  handleMedioChange('pse');
  updateProgress(1);

  /* ── Keyboard nav ─────────────────────────────── */
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && STATE.panelActual > 1 && STATE.panelActual < 4) {
      goPanel(STATE.panelActual - 1);
    }
  });

});
