// ─── State ────────────────────────────────────────────────────────────────────
let toolbar = null;
let resultBox = null;
let selectedText = '';
let isLoading = false;

// ─── Prompts ──────────────────────────────────────────────────────────────────
const PROMPTS = {
  punchy: `You are a conversion copywriter. Rewrite the following text to be short, punchy, and impossible to ignore. Use active voice, strong verbs, cut the fluff. Return ONLY the rewritten text, nothing else.\n\nText: `,
  seo: `You are an SEO and content expert. Rewrite the following as an optimised page title or headline that is under 60 characters, includes a clear benefit or keyword angle, is compelling enough to get clicks in search results, and sounds human not robotic.\n\nReturn 3 variations, each on its own line, numbered 1. 2. 3. — nothing else.\n\nText: `
};

// ─── Remove existing UI ───────────────────────────────────────────────────────
function removeAll() {
  toolbar?.remove(); toolbar = null;
  resultBox?.remove(); resultBox = null;
}

// ─── Position element near selection ─────────────────────────────────────────
function positionNear(el, rect) {
  const top = window.scrollY + rect.bottom + 10;
  const left = Math.min(
    window.scrollX + rect.left,
    window.innerWidth + window.scrollX - 400
  );
  el.style.top = `${top}px`;
  el.style.left = `${Math.max(left, 8)}px`;
}

// ─── Show toolbar after text selection ───────────────────────────────────────
document.addEventListener('mouseup', (e) => {
  if (e.target.closest('#ai-rewriter-toolbar') || e.target.closest('#ai-rewriter-result')) return;

  setTimeout(() => {
    const selection = window.getSelection();
    const text = selection?.toString().trim();

    if (!text || text.length < 5) {
      if (!isLoading) removeAll();
      return;
    }

    selectedText = text;
    const range = selection.getRangeAt(0);
    const rect = range.getBoundingClientRect();

    toolbar?.remove(); toolbar = null;

    toolbar = document.createElement('div');
    toolbar.id = 'ai-rewriter-toolbar';
    toolbar.innerHTML = `
      <button class="ai-rewriter-btn ai-btn-punchy" data-mode="punchy">[A] PUNCHY</button>
      <button class="ai-rewriter-btn ai-btn-seo" data-mode="seo">[B] SEO MODE</button>
    `;

    document.body.appendChild(toolbar);
    positionNear(toolbar, rect);

    toolbar.querySelectorAll('.ai-rewriter-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const mode = btn.dataset.mode;
        const capturedRect = rect;
        toolbar.remove(); toolbar = null;
        showResult(mode, capturedRect);
      });
    });
  }, 10);
});

// ─── Hide on outside click (protect result box while loading) ─────────────────
document.addEventListener('mousedown', (e) => {
  if (toolbar && !toolbar.contains(e.target)) {
    toolbar.remove(); toolbar = null;
  }
  if (resultBox && !resultBox.contains(e.target) && !isLoading) {
    resultBox.remove(); resultBox = null;
  }
});

// ─── Show result panel ────────────────────────────────────────────────────────
async function showResult(mode, rect) {
  resultBox?.remove();

  resultBox = document.createElement('div');
  resultBox.id = 'ai-rewriter-result';
  resultBox.innerHTML = `
    <div class="ai-result-label">${mode === 'punchy' ? '>> PUNCHY REWRITE' : '>> SEO TITLES'}</div>
    <div class="ai-result-text ai-loading"><span class="ai-spinner"></span> PROCESSING...</div>
  `;
  document.body.appendChild(resultBox);
  positionNear(resultBox, rect);

  isLoading = true;

  const storage = await chrome.storage.local.get('anthropicKey');
  const anthropicKey = storage.anthropicKey;

  if (!anthropicKey) {
    isLoading = false;
    if (resultBox) resultBox.querySelector('.ai-result-text').textContent = '!! NO API KEY FOUND\nCLICK EXTENSION ICON TO ADD ONE.';
    return;
  }

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': anthropicKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true'
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 300,
        messages: [
          { role: 'user', content: PROMPTS[mode] + selectedText }
        ]
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data?.error?.message || `API error ${response.status}`);
    }

    const result = data?.content?.[0]?.text?.trim() || '!! NO RESPONSE RECEIVED.';

    isLoading = false;
    if (!resultBox) return;

    const textEl = resultBox.querySelector('.ai-result-text');
    textEl.classList.remove('ai-loading');
    textEl.textContent = result;

    const actions = document.createElement('div');
    actions.className = 'ai-result-actions';
    actions.innerHTML = `
      <button class="ai-copy-btn">[ COPY ]</button>
      <button class="ai-close-btn">[ X ]</button>
    `;
    resultBox.appendChild(actions);

    actions.querySelector('.ai-copy-btn').addEventListener('click', () => {
      navigator.clipboard.writeText(result);
      actions.querySelector('.ai-copy-btn').textContent = '[ COPIED! ]';
    });

    actions.querySelector('.ai-close-btn').addEventListener('click', () => {
      resultBox.remove(); resultBox = null;
    });

  } catch (err) {
    isLoading = false;
    if (resultBox) {
      const textEl = resultBox.querySelector('.ai-result-text');
      if (textEl) {
        textEl.classList.remove('ai-loading');
        textEl.textContent = `!! ERROR: ${err.message}`;
      }
    }
  }
}
