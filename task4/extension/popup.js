document.addEventListener('DOMContentLoaded', async () => {
  const container = document.getElementById('stats-container');
  const date = new Date().toISOString().split('T')[0];
  
  const { localLogs } = await chrome.storage.local.get(['localLogs']);
  
  if (!localLogs || !localLogs[date] || Object.keys(localLogs[date]).length === 0) {
    container.innerHTML = "<p style='color:#7f8c8d;'>No time logged for today yet.</p>";
  } else {
    container.innerHTML = "";
    const sorted = Object.entries(localLogs[date]).sort((a,b) => b[1] - a[1]);
    
    sorted.forEach(([domain, seconds]) => {
      const mins = Math.round(seconds / 60) || 1;
      const item = document.createElement('div');
      item.className = 'stat-item';
      item.innerHTML = `<span>${domain}</span> <strong>${mins}m</strong>`;
      container.appendChild(item);
    });
  }

  document.getElementById('open-dashboard').addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
  });
});