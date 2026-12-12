// Popup script: queries active tab for detected brand or uses manual fallback
document.addEventListener('DOMContentLoaded', () => {
  const brandEl = document.getElementById('detected-brand');
  const catEl = document.getElementById('detected-category');
  const sizeEl = document.getElementById('rec-size');
  const breakdownEl = document.getElementById('breakdown');
  const explEl = document.getElementById('explanation');
  const manualSelect = document.getElementById('manual-brand');

  function renderRecommendation(brandName) {
    brandEl.textContent = brandName;
    // Production extension fetches /functions/v1/recommend-size with user's Supabase JWT.
    // Offline fallback preview summarizes expected status cleanly:
    sizeEl.textContent = 'Connect Account';
    breakdownEl.innerHTML = `
      <div class="row"><span>Chest / Bust</span><span>Pending sync</span></div>
      <div class="row"><span>Shoulder</span><span>Pending sync</span></div>
    `;
    explEl.textContent = `Sign in on FitMatch to compute your live ${brandName} size from your saved measurement profile.`;
  }

  manualSelect.addEventListener('change', (e) => {
    renderRecommendation(e.target.value);
  });

  if (typeof chrome !== 'undefined' && chrome.tabs) {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs[0];
      if (!tab?.id) {
        renderRecommendation(manualSelect.value);
        return;
      }
      chrome.tabs.sendMessage(tab.id, { type: 'FITMATCH_DETECT_PRODUCT' }, (resp) => {
        if (chrome.runtime.lastError || !resp?.brand) {
          catEl.textContent = 'Manual Fallback';
          renderRecommendation(manualSelect.value);
          return;
        }
        catEl.textContent = resp.category || 'Shirts';
        manualSelect.value = resp.brand;
        renderRecommendation(resp.brand);
      });
    });
  } else {
    renderRecommendation(manualSelect.value);
  }
});
