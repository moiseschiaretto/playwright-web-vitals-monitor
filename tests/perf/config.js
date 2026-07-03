// Páginas públicas monitoradas. Troque à vontade — o site usado aqui
// (automationexercise.com) é uma plataforma de e-commerce feita para prática
// de automação, estável e sem restrição de uso automatizado.
export const URLS = [
  { url: 'https://automationexercise.com/', pagina: 'Home' },
  { url: 'https://automationexercise.com/products', pagina: 'Lista de Produtos' },
  { url: 'https://automationexercise.com/login', pagina: 'Login' },
  { url: 'https://automationexercise.com/cart', pagina: 'Carrinho' },
  { url: 'https://automationexercise.com/contact_us', pagina: 'Contato' },
];

// Limites oficiais do Google para Core Web Vitals (thresholds "Good"):
// https://web.dev/articles/vitals
export const LIMITES = {
  LCP_MAX_MS: 2500,        // Largest Contentful Paint
  FULL_LOAD_MAX_MS: 5000,  // limite adicional próprio deste projeto (tempo total de carregamento)
  CLS_MAX: 0.1,            // Cumulative Layout Shift
  INP_MAX_MS: 200,         // Interaction to Next Paint
};

export const EXECUCOES_POR_URL = 3;   // roda 3x por URL, descarta a 1ª (warm-up), usa mediana das outras 2
export const TIMEOUT_NAVEGACAO = 60_000;
export const SETTLE_MS = 1500;
export const TIMEOUT_SUITE = 30 * 60 * 1000;
