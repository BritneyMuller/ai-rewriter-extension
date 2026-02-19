const keyInput = document.getElementById('apiKey');
const status = document.getElementById('status');

chrome.storage.local.get('anthropicKey', (data) => {
  if (data.anthropicKey) {
    keyInput.value = data.anthropicKey;
    status.style.color = '#00FF41';
    status.textContent = '>> KEY LOADED';
  }
});

document.getElementById('save').addEventListener('click', () => {
  const key = keyInput.value.trim();
  if (!key.startsWith('sk-ant-')) {
    status.style.color = '#FF3333';
    status.textContent = '!! INVALID KEY FORMAT';
    return;
  }
  chrome.storage.local.set({ anthropicKey: key }, () => {
    status.style.color = '#00FF41';
    status.textContent = '>> KEY SAVED! GO HIGHLIGHT TEXT.';
  });
});
