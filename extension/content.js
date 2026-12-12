// Content script: reads public retailer page title/URL only (never collects personal browsing data)
(() => {
  const host = window.location.hostname.toLowerCase();
  const title = document.title || '';

  const BRAND_PATTERNS = [
    { match: 'hm.com', brand: 'H&M' },
    { match: 'myraymond.com', brand: 'Raymond' },
    { match: 'zara.com', brand: 'Zara' },
    { match: 'uniqlo.com', brand: 'Uniqlo' },
    { match: 'levi.in', brand: "Levi's" },
    { match: 'westside.com', brand: 'Westside' },
    { match: 'allensolly', brand: 'Allen Solly' },
    { match: 'peterengland', brand: 'Peter England' },
    { match: 'vanheusen', brand: 'Van Heusen' },
    { match: 'louisphilippe', brand: 'Louis Philippe' },
    { match: 'only.in', brand: 'ONLY' },
    { match: 'veromoda.in', brand: 'Vero Moda' },
    { match: 'biba.in', brand: 'Biba' },
    { match: 'uptownie', brand: 'Uptownie' },
  ];

  const detected = BRAND_PATTERNS.find((b) => host.includes(b.match));
  const isShirt = /shirt|blouse|top|tunic/i.test(title + ' ' + window.location.pathname);

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg?.type === 'FITMATCH_DETECT_PRODUCT') {
      sendResponse({
        brand: detected ? detected.brand : null,
        category: isShirt ? 'Shirts' : 'Unknown Category',
        url: window.location.href,
      });
    }
  });
})();
