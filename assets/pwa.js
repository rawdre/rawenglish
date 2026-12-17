/* RAW English — install-as-app (Android/desktop prompt + iOS instructions) */
(() => {
  'use strict';

  const t = (pt, en) => (window.RawLang ? window.RawLang.t(pt, en) : pt);
  const buttons = () => document.querySelectorAll('[data-install]');
  const help = document.getElementById('install-help');
  let deferredPrompt = null;

  const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  function showButtons(show) {
    buttons().forEach((b) => { b.hidden = !show; });
  }

  function showHelp(text) {
    if (!help) return;
    help.textContent = text;
    help.hidden = false;
  }

  async function onInstallClick() {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      deferredPrompt = null;
      if (choice.outcome === 'accepted') showButtons(false);
      return;
    }
    if (isIOS()) {
      showHelp(t('No iPhone: toque em Compartilhar (□↑) e depois em "Adicionar à Tela de Início".',
        'On iPhone: tap Share (□↑), then "Add to Home Screen".'));
      return;
    }
    showHelp(t('No Chrome ou Edge: abra o menu (⋮) e escolha "Instalar Raw English" ou "Adicionar à tela inicial".',
      'In Chrome or Edge: open the menu (⋮) and choose "Install Raw English" or "Add to Home screen".'));
  }

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => { /* offline support unavailable */ });
    });
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    showButtons(true);
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    showButtons(false);
  });

  buttons().forEach((b) => b.addEventListener('click', onInstallClick));
  // Show the button everywhere except inside the installed app; browsers without the prompt get instructions.
  showButtons(!isStandalone());
  document.querySelector('.install')?.toggleAttribute('hidden', isStandalone());
})();
