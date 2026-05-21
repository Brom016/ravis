const API_BASE = '../api';

let typeChart = null;
let severityChart = null;

// Navigation
document.querySelectorAll('.nav-links li').forEach(item => {
    item.addEventListener('click', function (e) {
        e.preventDefault();
        document.querySelectorAll('.nav-links li').forEach(l => l.classList.remove('active'));
        this.classList.add('active');

        const page = this.dataset.page;
        document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
        document.getElementById('page-' + page).classList.add('active');
        document.getElementById('page-title').textContent =
            page.charAt(0).toUpperCase() + page.slice(1);

        if (page === 'dashboard') loadDashboard();
        if (page === 'videos') loadVideos();
        if (page === 'results') loadResultsPage();
    });
});

// Dashboard
async function loadDashboard() {
    try {
        const res = await fetch(`${API_BASE}/get_stats.php`);
        const data = await res.json();
        if (data.status !== 'success') return;

        const s = data.stats;
        document.getElementById('stat-total-videos').textContent = s.total_videos;
        document.getElementById('stat-total-detections').textContent = s.total_detections;
        document.getElementById('stat-avg-confidence').textContent =
            (s.avg_confidence * 100).toFixed(1) + '%';

        const doneVideo = (s.videos_by_status || []).find(v => v.status === 'done');
        document.getElementById('stat-done-videos').textContent =
            doneVideo ? doneVideo.count : 0;

        updateTypeChart(s.detections_by_type || []);
        updateSeverityChart(s.detections_by_severity || []);
        updateRecentVideos(data.recent_videos || []);

        document.getElementById('last-update').textContent =
            'Updated: ' + new Date().toLocaleTimeString();

    } catch (err) {
        console.error('Dashboard load error:', err);
    }
}

function updateTypeChart(data) {
    const labels = {
        'retak': 'Retak',
        'lubang': 'Lubang',
        'tidak_rata': 'Tidak Rata',
        'normal': 'Normal',
        'tidak_teridentifikasi': '?'
    };
    const colors = {
        'retak': '#ff0000',
        'lubang': '#ffdd00',
        'tidak_rata': '#ffa500',
        'normal': '#27ae60',
        'tidak_teridentifikasi': '#95a5a6'
    };

    const ctx = document.getElementById('chart-type').getContext('2d');
    if (typeChart) typeChart.destroy();

    typeChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: data.map(d => labels[d.damage_type] || d.damage_type),
            datasets: [{
                data: data.map(d => parseInt(d.count)),
                backgroundColor: data.map(d => colors[d.damage_type] || '#95a5a6'),
                borderWidth: 0,
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: { position: 'bottom' }
            }
        }
    });
}

function updateSeverityChart(data) {
    const labels = { 'ringan': 'Ringan', 'sedang': 'Sedang', 'berat': 'Berat' };
    const colors = { 'ringan': '#27ae60', 'sedang': '#f39c12', 'berat': '#e74c3c' };

    const ctx = document.getElementById('chart-severity').getContext('2d');
    if (severityChart) severityChart.destroy();

    severityChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: data.map(d => labels[d.severity] || d.severity),
            datasets: [{
                label: 'Count',
                data: data.map(d => parseInt(d.count)),
                backgroundColor: data.map(d => colors[d.severity] || '#95a5a6'),
                borderRadius: 6,
            }]
        },
        options: {
            responsive: true,
            plugins: { legend: { display: false } },
            scales: {
                y: { beginAtZero: true, ticks: { precision: 0 } }
            }
        }
    });
}

function updateRecentVideos(videos) {
    const tbody = document.getElementById('recent-videos-body');
    if (!videos.length) {
        tbody.innerHTML = '<tr><td colspan="5">No videos found</td></tr>';
        return;
    }

    tbody.innerHTML = videos.map(v => {
        const totalDamage = parseInt(v.total_damage) || 0;
        const statusClass = v.status || 'pending';
        return `<tr>
            <td>${v.id}</td>
            <td>${escapeHtml(v.original_name)}</td>
            <td><span class="badge ${statusClass}">${v.status}</span></td>
            <td><strong>${totalDamage}</strong></td>
            <td>${formatDate(v.uploaded_at)}</td>
        </tr>`;
    }).join('');
}

// Videos Page
let videosPage = 1;

async function loadVideos(page = 1) {
    videosPage = page;
    const search = document.getElementById('search-video').value;
    const status = document.getElementById('filter-status').value;

    try {
        const params = new URLSearchParams({
            action: 'list',
            page: page,
            per_page: 20,
        });
        if (search) params.append('search', search);
        if (status) params.append('status', status);

        const res = await fetch(`${API_BASE}/get_results.php?${params}`);
        const data = await res.json();
        if (data.status !== 'success') return;

        const tbody = document.getElementById('videos-table-body');
        if (!data.videos.length) {
            tbody.innerHTML = '<tr><td colspan="8">No videos found</td></tr>';
            return;
        }

        tbody.innerHTML = data.videos.map(v => {
            const statusClass = v.status || 'pending';
            return `<tr>
                <td>${v.id}</td>
                <td>${escapeHtml(v.original_name)}</td>
                <td>${formatSize(v.file_size)}</td>
                <td>${v.duration ? formatDuration(v.duration) : '-'}</td>
                <td>${escapeHtml(v.location || '-')}</td>
                <td><span class="badge ${statusClass}">${v.status}</span></td>
                <td>${formatDate(v.uploaded_at)}</td>
                <td><button onclick="showResult(${v.id})" class="badge" style="background:var(--primary);cursor:pointer;">View</button></td>
            </tr>`;
        }).join('');

        renderPagination('videos-pagination', data.pagination, (p) => loadVideos(p));

    } catch (err) {
        console.error('Videos load error:', err);
    }
}

// Results Page
async function loadResultsPage() {
    try {
        const res = await fetch(`${API_BASE}/get_results.php?action=list&per_page=100`);
        const data = await res.json();
        if (data.status !== 'success') return;

        const select = document.getElementById('result-video-select');
        select.innerHTML = '<option value="">Select a video...</option>' +
            (data.videos || []).map(v =>
                `<option value="${v.id}">${escapeHtml(v.original_name)}</option>`
            ).join('');
    } catch (err) {
        console.error('Results load error:', err);
    }
}

let resultDetectionsPage = 1;

async function showResult(videoId) {
    resultDetectionsPage = 1;
    await loadResultDetail(videoId);
}

async function loadResultDetail(videoId, page = 1) {
    resultDetectionsPage = page;
    const typeFilter = document.getElementById('filter-damage-type').value;

    try {
        const params = new URLSearchParams({
            video_id: videoId,
            page: page,
            per_page: 50,
        });
        if (typeFilter) params.append('damage_type', typeFilter);

        const res = await fetch(`${API_BASE}/get_results.php?${params}`);
        const data = await res.json();
        if (data.status !== 'success') return;

        document.getElementById('result-detail').style.display = 'block';

        const v = data.video;
        document.getElementById('rd-filename').textContent = v.original_name;
        document.getElementById('rd-status').textContent = v.status;
        document.getElementById('rd-status').className = 'badge ' + (v.status || 'pending');
        document.getElementById('rd-total').textContent =
            (parseInt(v.total_retak) + parseInt(v.total_lubang) + parseInt(v.total_tidak_rata));
        document.getElementById('rd-confidence').textContent =
            (parseFloat(v.avg_confidence) * 100).toFixed(1) + '%';

        document.getElementById('rd-retak').textContent = v.total_retak || 0;
        document.getElementById('rd-lubang').textContent = v.total_lubang || 0;
        document.getElementById('rd-tidak-rata').textContent = v.total_tidak_rata || 0;
        document.getElementById('rd-normal').textContent = v.total_normal || 0;

        const tbody = document.getElementById('detections-table-body');
        if (!data.detections.length) {
            tbody.innerHTML = '<tr><td colspan="6">No detections</td></tr>';
            return;
        }

        tbody.innerHTML = data.detections.map(d => {
            const typeClass = d.damage_type || 'tidak_teridentifikasi';
            const confidence = (parseFloat(d.confidence) * 100).toFixed(1);
            return `<tr>
                <td>${d.frame_number}</td>
                <td>${d.timestamp_sec ? d.timestamp_sec.toFixed(1) + 's' : '-'}</td>
                <td><span class="badge ${typeClass}">${d.damage_type}</span></td>
                <td>${confidence}%</td>
                <td>${parseInt(d.contour_area)} px</td>
                <td>${d.severity || '-'}</td>
            </tr>`;
        }).join('');

        renderPagination('detections-pagination', data.pagination, (p) =>
            loadResultDetail(videoId, p));

        document.getElementById('page-title').textContent = 'Results';
        document.querySelectorAll('.nav-links li').forEach(l => l.classList.remove('active'));
        document.querySelector('[data-page="results"]').classList.add('active');
        document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
        document.getElementById('page-results').classList.add('active');

    } catch (err) {
        console.error('Result detail error:', err);
    }
}

// Pagination Helper
function renderPagination(containerId, pagination, callback) {
    const container = document.getElementById(containerId);
    if (!pagination || pagination.total_pages <= 1) {
        container.innerHTML = '';
        return;
    }

    let html = '';
    const current = pagination.page;
    const total = pagination.total_pages;

    if (current > 1) {
        html += `<button onclick="callback(${current - 1})">Prev</button>`;
    }

    for (let i = 1; i <= total; i++) {
        if (i === 1 || i === total || Math.abs(i - current) <= 2) {
            html += `<button class="${i === current ? 'active' : ''}" onclick="callback(${i})">${i}</button>`;
        } else if (html.endsWith('...</span>') === false && (i === current - 3 || i === current + 3)) {
            html += `<button disabled>...</button>`;
        }
    }

    if (current < total) {
        html += `<button onclick="callback(${current + 1})">Next</button>`;
    }

    container.innerHTML = html;
}

// Event Listeners
document.getElementById('search-video').addEventListener('input', debounce(() => {
    loadVideos(1);
}, 500));

document.getElementById('filter-status').addEventListener('change', () => {
    loadVideos(1);
});

document.getElementById('result-video-select').addEventListener('change', function () {
    const videoId = parseInt(this.value);
    if (videoId) {
        loadResultDetail(videoId, 1);
    } else {
        document.getElementById('result-detail').style.display = 'none';
    }
});

document.getElementById('filter-damage-type').addEventListener('change', function () {
    const select = document.getElementById('result-video-select');
    const videoId = parseInt(select.value);
    if (videoId) {
        loadResultDetail(videoId, 1);
    }
});

// Utility Functions
function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function formatDate(dateStr) {
    if (!dateStr) return '-';
    const d = new Date(dateStr);
    return d.toLocaleDateString('id-ID', {
        year: 'numeric', month: 'short', day: 'numeric',
        hour: '2-digit', minute: '2-digit'
    });
}

function formatSize(bytes) {
    if (!bytes) return '-';
    const units = ['B', 'KB', 'MB', 'GB'];
    let i = 0;
    let size = parseFloat(bytes);
    while (size >= 1024 && i < units.length - 1) { size /= 1024; i++; }
    return size.toFixed(1) + ' ' + units[i];
}

function formatDuration(seconds) {
    if (!seconds) return '-';
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return m + 'm ' + s + 's';
}

function debounce(fn, delay) {
    let timer;
    return function (...args) {
        clearTimeout(timer);
        timer = setTimeout(() => fn.apply(this, args), delay);
    };
}

// Make callback accessible globally
window.callback = function () { };
window.showResult = showResult;

// Init
document.addEventListener('DOMContentLoaded', () => {
    loadDashboard();

    // Auto-refresh dashboard every 30s
    setInterval(() => {
        if (document.getElementById('page-dashboard').classList.contains('active')) {
            loadDashboard();
        }
    }, 30000);
});
