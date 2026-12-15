import { createChat } from 'https://cdn.jsdelivr.net/npm/@n8n/chat/dist/chat.bundle.es.js';

createChat({
  webhookUrl: 'https://vinylhub-agent.vercel.app/webhook/chat',
  initialMessages: ['Tere! Kuidas saan sind VinylHub poes aidata?'],
  i18n: {
    en: {
      title: 'VinylHub abiline',
      subtitle: 'Küsi vinüülide, tellimuste või poe kohta.',
      footer: '',
      getStarted: 'Alusta vestlust',
      inputPlaceholder: 'Kirjuta sõnum…',
      closeButtonTooltip: 'Sulge'
    }
  }
});
