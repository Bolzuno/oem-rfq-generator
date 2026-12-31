/* Small shared browser actions. Project inputs never leave this tab. */
'use strict';

const byId = id => document.getElementById(id);
let statusTimer;
function statusMessage(text) {
  clearTimeout(statusTimer);
  byId('status').textContent = text;
  statusTimer = setTimeout(() => { byId('status').textContent = ''; }, 3900);
}

function saveFile(name, data, type = 'text/plain;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

async function copyText(value) {
  try {
    await navigator.clipboard.writeText(value);
    statusMessage('Copied to clipboard.');
  } catch {
    const fallback = byId('manualCopy');
    byId('copyArea').value = value;
    fallback.showModal();
    byId('copyArea').select();
  }
}
