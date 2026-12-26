import React, { useState } from 'react';
import { Download, X } from 'lucide-react';
import type { Language } from '../types';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

const INSTALL_COPY = {
  es: {
    button: 'Instalar app',
    title: 'Instalar Perrillos TV',
    iosLead: 'Para instalarla en tu iPhone o iPad:',
    iosSteps: [
      'Abre esta página en Safari.',
      'Toca el botón Compartir (cuadrado con flecha hacia arriba).',
      'Elige «Añadir a pantalla de inicio».',
      'Confirma con «Añadir».',
    ],
    androidLead: 'Para instalarla en tu Android:',
    androidSteps: [
      'Abre el menú del navegador (⋮).',
      'Toca «Instalar aplicación» o «Añadir a pantalla principal».',
    ],
    desktopLead: 'Para instalarla en tu PC (Chrome o Edge):',
    desktopSteps: [
      'Haz clic en el icono de instalar en la barra de direcciones.',
      'O abre el menú del navegador y elige «Instalar Perrillos TV».',
    ],
    close: 'Cerrar',
    offline: 'Sin conexión — mostrando datos guardados.',
  },
  en: {
    button: 'Install app',
    title: 'Install Perrillos TV',
    iosLead: 'To install on your iPhone or iPad:',
    iosSteps: [
      'Open this page in Safari.',
      'Tap the Share button (square with arrow up).',
      'Choose “Add to Home Screen”.',
      'Confirm with “Add”.',
    ],
    androidLead: 'To install on your Android:',
    androidSteps: [
      'Open the browser menu (⋮).',
      'Tap “Install app” or “Add to Home screen”.',
    ],
    desktopLead: 'To install on your PC (Chrome or Edge):',
    desktopSteps: [
      'Click the install icon in the address bar.',
      'Or open the browser menu and select “Install Perrillos TV”.',
    ],
    close: 'Close',
    offline: 'Offline mode — showing cached data.',
  },
  pt: {
    button: 'Instalar app',
    title: 'Instalar Perrillos TV',
    iosLead: 'Para instalar no seu iPhone ou iPad:',
    iosSteps: [
      'Abra esta página no Safari.',
      'Toque no botão Compartilhar (quadrado com seta).',
      'Escolha “Adicionar à Tela de Início”.',
      'Confirme com “Adicionar”.',
    ],
    androidLead: 'Para instalar no seu Android:',
    androidSteps: [
      'Abra o menu do navegador (⋮).',
      'Toque em “Instalar app” ou “Adicionar à tela inicial”.',
    ],
    desktopLead: 'Para instalar no seu PC (Chrome ou Edge):',
    desktopSteps: [
      'Clique no ícone de instalar na barra de endereços.',
      'Ou abra o menu do navegador e escolha “Instalar Perrillos TV”.',
    ],
    close: 'Fechar',
    offline: 'Modo offline — exibindo dados salvos.',
  },
} as const;

export function PWAInstallButton({
  lang,
  variant = 'outline',
}: {
  lang: Language;
  variant?: 'outline' | 'login';
}) {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const copy = INSTALL_COPY[lang] || INSTALL_COPY.es;

  if (isInstalled) return null;

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  const buttonClasses =
    variant === 'login'
      ? 'w-full h-11 mt-2.5 rounded-full border border-outline bg-white/5 text-cream font-bold text-sm flex items-center justify-center gap-2 hover:border-coral transition-colors'
      : 'w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-full border border-outline text-sm font-bold text-fg hover:border-coral transition-colors';

  const lead = isIOS ? copy.iosLead : isAndroid ? copy.androidLead : copy.desktopLead;
  const steps = isIOS ? copy.iosSteps : isAndroid ? copy.androidSteps : copy.desktopSteps;

  return (
    <>
      <button type="button" onClick={() => void handleClick()} className={buttonClasses}>
        <Download className="w-4 h-4" />
        <span>{copy.button}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-[130] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          data-remote-scope="modal"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="relative w-full max-w-sm rounded-3xl bg-surface border border-outline p-6 shadow-2xl text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              aria-label={copy.close}
              className="absolute top-4 right-4 w-9 h-9 rounded-full flex items-center justify-center bg-surface-2 text-muted hover:text-fg"
            >
              <X className="w-4 h-4" />
            </button>

            <img
              src="/icons/icon-192.png"
              alt="Perrillos TV"
              className="w-16 h-16 rounded-2xl mx-auto mb-3 border border-white/15"
            />
            <h3 className="text-lg font-black text-fg text-center mb-3">{copy.title}</h3>
            <p className="text-sm font-semibold text-fg/90 mb-2">{lead}</p>
            <ol className="list-decimal list-inside space-y-1.5 text-sm text-muted leading-relaxed mb-5">
              {steps.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full py-2.5 rounded-full bg-coral text-[#1a0d09] font-extrabold text-sm hover:bg-coral-deep hover:text-white transition-colors"
            >
              {copy.close}
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export function OfflineIndicator({ lang }: { lang: Language }) {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;
  const copy = INSTALL_COPY[lang] || INSTALL_COPY.es;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 md:bottom-5 left-4 z-[125] px-4 py-2 rounded-full bg-amber text-midnight text-xs font-extrabold shadow-lg"
    >
      {copy.offline}
    </div>
  );
}
