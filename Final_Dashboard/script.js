// Drift Sentinel - v4.0 (Full Analytics Suite)

// --- DOM ELEMENTS ---
const video = document.getElementById('main-video');
const canvas = document.getElementById('hidden-canvas');
const ctx = canvas.getContext('2d');
const qualitySlider = document.getElementById('quality-slider');
const qualityVal = document.getElementById('quality-val');

// Metrics
const riskLevelEl = document.getElementById('risk-level');
const driftScoreEl = document.getElementById('drift-score');
const budgetFill = document.getElementById('budget-fill');
const budgetVal = document.getElementById('budget-value');
const globalStatus = document.getElementById('global-status');
const alertPanel = document.getElementById('action-required');
const lockdownOverlay = document.getElementById('lockdown-overlay');
const topCauseEl = document.getElementById('top-cause');
const operatorMsgEl = document.getElementById('operator-msg');
const centerTextEl = document.getElementById('center-text');

// Controls
const sourceToggle = document.getElementById('source-toggle');
const sourceLabel = document.getElementById('source-label');
const uploadBtnContainer = document.getElementById('upload-btn-container');
const fileInput = document.getElementById('video-upload');
const rebaselineBtn = document.getElementById('rebaseline');

let currentQuality = 1.0;
let isFileMode = false;

// --- 1. CHARTS CONFIGURATION ---

// A. Line Chart (Drift Trend)
const driftChart = new Chart(document.getElementById('driftChart'), {
    type: 'line',
    data: {
        labels: Array(20).fill(''),
        datasets: [{
            label: 'Drift Magnitude',
            data: Array(20).fill(0),
            borderColor: '#3b82f6',
            backgroundColor: 'rgba(59, 130, 246, 0.1)',
            borderWidth: 2,
            tension: 0.4,
            fill: true,
            pointRadius: 0
        }]
    },
    options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        scales: { y: { beginAtZero: true, max: 100, grid: { color: '#2a3446' } }, x: { display: false } },
        plugins: { legend: { display: false } }
    }
});

// B. Radar Chart (Feature Importance)
const featureChart = new Chart(document.getElementById('featureChart'), {
    type: 'radar',
    data: {
        labels: ['Helmet', 'Vest', 'Harness'],
        datasets: [{
            label: 'Drift Contribution',
            data: [0, 0, 0],
            borderColor: '#d29922',
            backgroundColor: 'rgba(210, 153, 34, 0.2)',
            borderWidth: 2
        }]
    },
    options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
            r: {
                angleLines: { color: '#2a3446' },
                grid: { color: '#2a3446' },
                pointLabels: { color: '#e6edf3', font: { size: 10 } },
                suggestedMin: 0,
                suggestedMax: 1
            }
        },
        plugins: { legend: { display: false } }
    }
});

// C. Doughnut Chart (Confidence Entropy)
const confidenceChart = new Chart(document.getElementById('confidenceChart'), {
    type: 'doughnut',
    data: {
        labels: ['Certainty', 'Entropy'],
        datasets: [{
            data: [100, 0],
            backgroundColor: ['#2da44e', '#1a2233'],
            borderWidth: 0
        }]
    },
    options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '80%',
        plugins: { legend: { display: false }, tooltip: { enabled: false } }
    }
});


// --- 2. UPDATE LOGIC ---
function updateGraphs(status, explainData) {
    // 1. Update Line Chart
    const lineData = driftChart.data.datasets[0].data;
    lineData.shift();
    lineData.push(status.global_drift_score);
    
    // Color Change on Drift
    if (status.global_drift_score > 60) {
        driftChart.data.datasets[0].borderColor = '#cf222e';
        driftChart.data.datasets[0].backgroundColor = 'rgba(207, 34, 46, 0.2)';
    } else {
        driftChart.data.datasets[0].borderColor = '#3b82f6';
        driftChart.data.datasets[0].backgroundColor = 'rgba(59, 130, 246, 0.1)';
    }
    driftChart.update();

    // 2. Update Feature Radar (Mock values based on Drift Score for visual effect)
    // In real life, explainData.all_feature_scores would feed this
    if (status.global_drift_score > 20) {
        // Simulate specific feature failure
        featureChart.data.datasets[0].data = [
            Math.min(1, status.global_drift_score / 80), // Helmet
            Math.min(1, status.global_drift_score / 100), // Vest
            Math.min(1, status.global_drift_score / 120)  // Harness
        ];
    } else {
        featureChart.data.datasets[0].data = [0.1, 0.1, 0.1];
    }
    featureChart.update();

    // 3. Update Confidence Doughnut
    // Parse string "95% (Real-Time)" -> 95
    let confVal = parseInt(status.model_confidence) || 0;
    
    confidenceChart.data.datasets[0].data = [confVal, 100 - confVal];
    // Dynamic Color
    if (confVal < 60) confidenceChart.data.datasets[0].backgroundColor = ['#cf222e', '#1a2233'];
    else if (confVal < 80) confidenceChart.data.datasets[0].backgroundColor = ['#d29922', '#1a2233'];
    else confidenceChart.data.datasets[0].backgroundColor = ['#2da44e', '#1a2233'];
    
    confidenceChart.update();
    centerTextEl.innerText = confVal + "%";
}


// --- 3. INIT & LISTENERS ---
startWebcam();

function startWebcam() {
    navigator.mediaDevices.getUserMedia({ video: true })
        .then(stream => { video.srcObject = stream; video.play(); })
        .catch(err => console.error(err));
}

qualitySlider.addEventListener('input', (e) => {
    currentQuality = e.target.value / 100;
    qualityVal.innerText = e.target.value + "%";
    const blur = (1 - currentQuality) * 15;
    const gray = (1 - currentQuality) * 100;
    video.style.filter = `blur(${blur}px) grayscale(${gray}%) brightness(${50 + (currentQuality * 50)}%)`;
});

sourceToggle.addEventListener('change', (e) => {
    isFileMode = e.target.checked;
    if (isFileMode) {
        sourceLabel.innerText = "Video File";
        sourceLabel.style.color = "#d29922";
        video.srcObject = null;
        uploadBtnContainer.classList.remove('hidden');
    } else {
        sourceLabel.innerText = "Webcam";
        sourceLabel.style.color = "#58a6ff";
        uploadBtnContainer.classList.add('hidden');
        startWebcam();
    }
});

fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        video.src = URL.createObjectURL(file);
        video.loop = true;
        video.play();
    }
});

rebaselineBtn.addEventListener('click', async () => {
    await fetch("http://127.0.0.1:8000/calibrate", { method: "POST" });
    qualitySlider.value = 100;
    currentQuality = 1.0;
    qualityVal.innerText = "100%";
    video.style.filter = "none";
    addLogEntry("INFO", "System Recalibrated", "Manual Action");
});


// --- 4. MAIN LOOP ---
setInterval(async () => {
    if (video.readyState === 4) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        ctx.drawImage(video, 0, 0);

        canvas.toBlob(async (blob) => {
            const formData = new FormData();
            formData.append("file", blob, "frame.jpg");

            try {
                // API Calls
                await fetch(`http://127.0.0.1:8000/process-frame?quality_flag=${currentQuality}`, { method: "POST", body: formData });
                const statusRes = await fetch("http://127.0.0.1:8000/status");
                const statusData = await statusRes.json();
                
                let explainData = {};
                if (statusData.risk_level !== "Low") {
                    const exRes = await fetch("http://127.0.0.1:8000/explainability");
                    explainData = await exRes.json();
                    updateExplainability(explainData);
                } else {
                    topCauseEl.innerText = "System Nominal";
                    topCauseEl.style.color = "#2da44e";
                    operatorMsgEl.innerText = "";
                }

                updateUI(statusData);
                updateGraphs(statusData, explainData);

            } catch (err) {}
        }, 'image/jpeg');
    }
}, 1000);

function updateUI(status) {
    driftScoreEl.innerText = status.global_drift_score.toFixed(1);
    budgetVal.innerText = Math.round(status.risk_budget) + "% Remaining";
    budgetFill.style.width = status.risk_budget + "%";

    if (status.risk_level === "CRITICAL") {
        setCriticalState(true, status.action_required);
    } else {
        setCriticalState(false);
        if (status.risk_level === "High") {
            riskLevelEl.innerText = "HIGH";
            riskLevelEl.style.color = "#d29922";
            budgetFill.style.background = "#d29922";
        } else {
            riskLevelEl.innerText = "LOW";
            riskLevelEl.style.color = "#2da44e";
            budgetFill.style.background = "#2da44e";
        }
    }
}

function updateExplainability(data) {
    if (data.status === "Success") {
        topCauseEl.innerText = data.top_driving_feature;
        topCauseEl.style.color = "#cf222e";
        operatorMsgEl.innerText = data.operator_message;
    }
}

let lastStateCritical = false;
function setCriticalState(isCritical, msg) {
    if (isCritical) {
        riskLevelEl.innerText = "CRITICAL";
        riskLevelEl.style.color = "#cf222e";
        globalStatus.innerText = "CRITICAL";
        globalStatus.style.backgroundColor = "#cf222e";
        lockdownOverlay.classList.remove('hidden');
        if (!lastStateCritical) {
            addLogEntry("CRITICAL", "Lockdown Initiated", "Threshold Exceeded");
            lastStateCritical = true;
        }
    } else {
        globalStatus.innerText = "ACTIVE";
        globalStatus.style.backgroundColor = "#2da44e";
        lockdownOverlay.classList.add('hidden');
        lastStateCritical = false;
    }
}

function addLogEntry(sev, act, cause) {
    const tbody = document.getElementById('event-log-body');
    const row = document.createElement('tr');
    row.innerHTML = `<td>${new Date().toLocaleTimeString()}</td><td><span class="severity ${sev === 'CRITICAL' ? 'critical' : 'info'}">${sev}</span></td><td>${act}</td><td>${cause}</td>`;
    tbody.prepend(row);
    if (tbody.children.length > 5) tbody.lastChild.remove();
}