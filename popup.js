const keyInput = document.getElementById('apiKey');
const status = document.getElementById('status');

chrome.storage.local.get('anthropicKey', (data) => {
  if (data.anthropicKey) {
    keyInput.value = data.anthropicKey;
    status.textContent = '✅ Key saved';
  }
});

document.getElementById('save').addEventListener('click', () => {
  const key = keyInput.value.trim();
  if (!key.startsWith('sk-ant-')) {
    status.style.color = '#ef4444';
    status.textContent = '⚠️ Should start with sk-ant-';
    return;
  }
  chrome.storage.local.set({ anthropicKey: key }, () => {
    status.style.color = '#4ade80';
    status.textContent = '✅ Saved! Go highlight some text.';
  });
});
