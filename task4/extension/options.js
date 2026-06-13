const BACKEND_URL = "http://localhost:5000/api/analytics";
let productivityChart = null;

document.addEventListener('DOMContentLoaded', async () => {
  // Check if opened from a blocked redirect page
  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.get('blocked') === 'true') {
    document.getElementById('blocked-warning').style.display = 'block';
  }

  const siteInput = document.getElementById('site-input');
  const addBtn = document.getElementById('add-site');
  const list = document.getElementById('blocked-list');

  // Fetch stats from backend and generate the chart visualization
  async function loadAnalyticsReport() {
    try {
      // Grab unique userId from storage
      const data = await chrome.storage.local.get(['userId']);
      const userId = data.userId;
      if (!userId) return;

      const response = await fetch(`${BACKEND_URL}/report/${userId}`);
      if (!response.ok) throw new Error("Failed to pull report data");
      
      const resData = await response.json();
      const logs = resData.timeLogs || [];

      // Consolidate durations per domain for the current day
      const todayStr = new Date().toISOString().split('T')[0];
      const domainTotals = {};

      logs.forEach(log => {
        if (log.date === todayStr) {
          domainTotals[log.domain] = (domainTotals[log.domain] || 0) + log.duration;
        }
      });

      // Prepare data arrays for Chart.js
      const labels = Object.keys(domainTotals);
      // Convert raw seconds to minutes rounded cleanly to 1 decimal place
      const dataValues = Object.values(domainTotals).map(sec => parseFloat((sec / 60).toFixed(1)));

      renderChart(labels, dataValues);
    } catch (err) {
      console.error("🚨 Dashboard data rendering error:", err);
    }
  }

  // Render the Bar Chart onto the HTML Canvas
  function renderChart(labels, dataValues) {
    const ctx = document.getElementById('productivityChart').getContext('2d');
    
    // If a chart instance already exists, destroy it first to handle re-renders clean
    if (productivityChart) {
      productivityChart.destroy();
    }

    if (labels.length === 0) {
      ctx.font = "16px sans-serif";
      ctx.fillStyle = "#7f8c8d";
      ctx.textAlign = "center";
      ctx.fillText("No active tracking metrics logged for today yet.", ctx.canvas.width / 2, ctx.canvas.height / 2);
      return;
    }

    productivityChart = new Chart(ctx, {
      type: 'bar', 
      data: {
        labels: labels,
        datasets: [{
          label: 'Minutes Spent',
          data: dataValues,
          backgroundColor: 'rgba(52, 152, 219, 0.75)',
          borderColor: 'rgba(41, 128, 185, 1)',
          borderWidth: 1,
          borderRadius: 6
        }]
      },
      options: {
        indexAxis: 'y', // Makes it a clean, readable horizontal bar chart
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: {
            beginAtZero: true,
            title: { display: true, text: 'Duration (Minutes)', font: { weight: 'bold' } }
          }
        },
        plugins: {
          legend: { display: false }
        }
      }
    });
  }

  // Handle Blocking Layout logic
  async function renderBlockedList() {
    const { blockedSites } = await chrome.storage.local.get(['blockedSites']);
    const currentList = blockedSites || [];
    list.innerHTML = "";
    
    currentList.forEach(site => {
      const li = document.createElement('li');
      li.innerHTML = `<span>${site}</span> <button class="danger btn-sm" data-site="${site}">Unblock</button>`;
      list.appendChild(li);
    });
  }

  addBtn.addEventListener('click', async () => {
    const site = siteInput.value.trim().toLowerCase();
    if (!site) return;

    const { blockedSites } = await chrome.storage.local.get(['blockedSites']);
    const currentList = blockedSites || [];
    
    if (!currentList.includes(site)) {
      currentList.push(site);
      await chrome.storage.local.set({ blockedSites: currentList });
      siteInput.value = "";
      renderBlockedList();
    }
  });

  list.addEventListener('click', async (e) => {
    if (e.target.classList.contains('danger')) {
      const siteToRemove = e.target.getAttribute('data-site');
      const { blockedSites } = await chrome.storage.local.get(['blockedSites']);
      const updatedList = (blockedSites || []).filter(item => item !== siteToRemove);
      
      await chrome.storage.local.set({ blockedSites: updatedList });
      renderBlockedList();
    }
  });

  // Initial Bootstrapping runs
  renderBlockedList();
  loadAnalyticsReport();
});