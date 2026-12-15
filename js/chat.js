import { createChat } from 'https://cdn.jsdelivr.net/npm/@n8n/chat/dist/chat.bundle.es.js';

/* Vestlusakna tekstid mõlemas keeles. @n8n/chat loeb oma tekste "en" võtme
   alt, nii et sinna pannakse alati parajasti valitud keele tekstid. */
const TEKSTID = {
  et: {
    tervitus: 'Tere! Kuidas saan sind VinylHub poes aidata?',
    title: 'VinylHub abiline',
    subtitle: 'Küsi vinüülide, tellimuste või poe kohta.',
    getStarted: 'Alusta vestlust',
    inputPlaceholder: 'Kirjuta sõnum…',
    closeButtonTooltip: 'Sulge'
  },
  en: {
    tervitus: 'Hi! How can I help you at the VinylHub shop?',
    title: 'VinylHub assistant',
    subtitle: 'Ask about records, orders or the shop.',
    getStarted: 'Start a chat',
    inputPlaceholder: 'Type a message…',
    closeButtonTooltip: 'Close'
  }
};

let vestlus = null;

function kaivita() {
  const t = TEKSTID[window.VH && window.VH.keel === 'en' ? 'en' : 'et'];
  vestlus = createChat({
    webhookUrl: 'https://vinylhub-agent.vercel.app/webhook/chat',
    initialMessages: [t.tervitus],
    i18n: {
      en: {
        title: t.title,
        subtitle: t.subtitle,
        footer: '',
        getStarted: t.getStarted,
        inputPlaceholder: t.inputPlaceholder,
        closeButtonTooltip: t.closeButtonTooltip
      }
    }
  });
}

kaivita();

/* Keele vahetamisel luuakse vestlusaken uute tekstidega uuesti */
window.addEventListener('vh-keel', () => {
  if (vestlus && typeof vestlus.unmount === 'function') {
    vestlus.unmount();
    kaivita();
  }
});
