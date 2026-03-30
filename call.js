// ============================================
// SecureWatch - Security Camera Alarm System
// ============================================

// Global State
const appState = {
    ownerName: '',
    country: '',
    phoneNumber: '',
    cameras: [],
    selectedCamera: null,
    selectedCameras: [],
    alarmTypes: {
        fire: { enabled: true, icon: '🔥', title: 'Fire Detection', description: 'Detect flames and smoke' },
        intruder: { enabled: true, icon: '👤', title: 'Intruder Detection', description: 'Detect unauthorized movement' },
        weapons: { enabled: true, icon: '🔫', title: 'Weapons Detection', description: 'Detect weapons and dangerous objects' },
        fall: { enabled: true, icon: '🤕', title: 'Fall Detection', description: 'Detect falls and accidents' },
        violence: { enabled: true, icon: '⚠️', title: 'Violence Detection', description: 'Detect violent behavior' },
        smoke: { enabled: true, icon: '💨', title: 'Smoke Detection', description: 'Detect smoke and gas' },
        flood: { enabled: true, icon: '🌊', title: 'Flood Detection', description: 'Detect water leaks and floods' },
        glass: { enabled: true, icon: '🪟', title: 'Glass Break', description: 'Detect glass breaking' }
    },
    alarmHistory: [],
    recordings: [],
    alarmSoundEnabled: true,
    energySaverMode: false,
    storageUsed: 3.5,
    storageTotal: 10,
    smartStorage: true,
    map: null,
    userLocation: null
};

// ============================================
// Initialization
// ============================================

document.addEventListener('DOMContentLoaded', () => {
    initializeDefaultCameras();
    setupEventListeners();
});

function initializeDefaultCameras() {
    appState.cameras = [
        { id: 1, name: 'Front Entrance', location: 'Main Building', angle: 45, resolution: '1080p', status: 'live' },
        { id: 2, name: 'Backyard', location: 'Garden Area', angle: 180, resolution: '1080p', status: 'live' },
        { id: 3, name: 'Parking Lot', location: 'West Side', angle: 270, resolution: '1080p', status: 'live' },
        { id: 4, name: 'Warehouse', location: 'Storage Building', angle: 90, resolution: '1080p', status: 'live' }
    ];
}

function setupEventListeners() {
    // Login Form
    document.getElementById('loginForm').addEventListener('submit', handleLogin);
    
    // Global Energy Saver
    document.getElementById('globalEnergySaver').addEventListener('change', (e) => {
        appState.energySaverMode = e.target.checked;
        showToast('Energy Saver Mode ' + (e.target.checked ? 'Enabled' : 'Disabled'), 'success');
    });
    
    // Smart Storage
    document.getElementById('smartStorage').addEventListener('change', (e) => {
        appState.smartStorage = e.target.checked;
        showToast('Smart Storage ' + (e.target.checked ? 'Enabled' : 'Disabled'), 'success');
    });
    
    // Video Analysis Drop Zone
    const dropZone = document.getElementById('dropZone');
    const videoInput = document.getElementById('videoInput');
    
    dropZone.addEventListener('click', () => videoInput.click());
    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.classList.add('dragover');
    });
    dropZone.addEventListener('dragleave', () => {
        dropZone.classList.remove('dragover');
    });
    dropZone.addEventListener('drop', handleVideoDrop);
    videoInput.addEventListener('change', handleVideoSelect);
    
    // Add Camera Form
    document.getElementById('addCameraForm').addEventListener('submit', handleAddCamera);
}

// ============================================
// Login System
// ============================================

function handleLogin(e) {
    e.preventDefault();
    
    const ownerName = document.getElementById('ownerName').value.trim();
    const country = document.getElementById('country').value;
    const phoneNumber = document.getElementById('phoneNumber').value.trim();
    
    if (!ownerName || !country || !phoneNumber) {
        showToast('Please fill in all fields', 'error');
        return;
    }
    
    // Get country emoji
    const countrySelect = document.getElementById('country');
    const countryText = countrySelect.options[countrySelect.selectedIndex].text;
    const countryEmoji = countryText.split(' ')[0];
    
    appState.ownerName = ownerName;
    appState.country = country;
    appState.phoneNumber = phoneNumber;
    
    // Update UI
    document.getElementById('displayOwnerName').textContent = ownerName;
    document.getElementById('displayCountry').textContent = countryEmoji + ' ' + country;
    
    // Switch screens
    document.getElementById('loginScreen').classList.remove('active');
    document.getElementById('dashboardScreen').classList.add('active');
    
    // Render dashboard
    renderCameraList();
    renderVideoGrid();
    renderAlarmTypes();
    renderAlarmHistory();
    
    showToast('Welcome to SecureWatch!', 'success');
    
    // Start alarm simulation
    startAlarmSimulation();
}

function logout() {
    appState.ownerName = '';
    appState.country = '';
    appState.phoneNumber = '';
    appState.selectedCamera = null;
    appState.selectedCameras = [];
    
    document.getElementById('loginForm').reset();
    document.getElementById('dashboardScreen').classList.remove('active');
    document.getElementById('loginScreen').classList.add('active');
    
    showToast('Logged out successfully', 'success');
}

// ============================================
// Camera Management
// ============================================

function renderCameraList() {
    const cameraList = document.getElementById('cameraList');
    cameraList.innerHTML = appState.cameras.map(camera => `
        <div class="camera-item ${appState.selectedCamera === camera.id ? 'selected' : ''}" 
             onclick="selectCamera(${camera.id})">
            <div class="camera-name">${camera.name}</div>
            <div class="camera-location">${camera.location}</div>
            <div class="camera-status recording"></div>
            <label class="switch camera-select">
                <input type="checkbox" ${appState.selectedCameras.includes(camera.id) ? 'checked' : ''} 
                       onchange="toggleCameraSelection(event, ${camera.id})">
                <span class="slider"></span>
            </label>
        </div>
    `).join('');
}

function selectCamera(cameraId) {
    if (appState.selectedCamera === cameraId) {
        appState.selectedCamera = null;
    } else {
        appState.selectedCamera = cameraId;
    }
    renderCameraList();
    renderVideoGrid();
}

function toggleCameraSelection(e, cameraId) {
    e.stopPropagation();
    if (appState.selectedCameras.includes(cameraId)) {
        appState.selectedCameras = appState.selectedCameras.filter(id => id !== cameraId);
    } else {
        appState.selectedCameras.push(cameraId);
    }
    renderVideoGrid();
}

// ============================================
// Video Grid
// ============================================

function renderVideoGrid() {
    const videoGrid = document.getElementById('videoGrid');
    const camerasToShow = appState.selectedCameras.length > 0 
        ? appState.cameras.filter(c => appState.selectedCameras.includes(c.id))
        : appState.cameras;
    
    if (camerasToShow.length === 0) {
        videoGrid.innerHTML = '<p style="color: var(--text-secondary); text-align: center; grid-column: 1/-1;">No cameras selected. Add cameras or select from the sidebar.</p>';
        return;
    }
    
    videoGrid.innerHTML = camerasToShow.map(camera => `
        <div class="video-panel ${appState.selectedCamera === camera.id ? 'selected' : ''}">
            <div class="video-header">
                <h4><i class="fas fa-video"></i> ${camera.name}</h4>
                <div class="video-status">
                    <i class="fas fa-circle"></i> LIVE
                </div>
            </div>
            <div class="video-container" onclick="selectCamera(${camera.id})">
                <div class="video-placeholder">
                    <i class="fas fa-video"></i>
                    <p>${camera.location}</p>
                    <p style="font-size: 0.8rem;">Angle: ${camera.angle}° | ${camera.resolution}</p>
                </div>
                <div class="video-overlay">
                    <div class="video-controls">
                        <button class="video-control-btn" onclick="toggleRecording(event, ${camera.id})">
                            <i class="fas fa-record-vinyl"></i>
                        </button>
                        <button class="video-control-btn" onclick="captureSnapshot(event, ${camera.id})">
                            <i class="fas fa-camera"></i>
                        </button>
                        <button class="video-control-btn" onclick="showCameraSettings(event, ${camera.id})">
                            <i class="fas fa-cog"></i>
                        </button>
                    </div>
                </div>
            </div>
            <div class="video-footer">
                <span><i class="fas fa-map-marker-alt"></i> ${camera.location}</span>
                <span>${camera.resolution}</span>
            </div>
        </div>
    `).join('');
}

function toggleRecording(e, e) {
    e.stopPropagation();
    showToast('Recording started for camera', 'success');
}

function captureSnapshot(e, cameraId) {
    e.stopPropagation();
    showToast('Snapshot captured', 'success');
}

function showCameraSettings(e, cameraId) {
    e.stopPropagation();
    showToast('Camera settings opened', 'success');
}

// ============================================
// Tab Navigation
// ============================================

function showTab(tabName) {
    // Update tab buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    event.target.closest('.tab-btn').classList.add('active');
    
    // Update tab content
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
    });
    document.getElementById(tabName + 'Tab').classList.add('active');
}

// ============================================
// Alarm System
// ============================================

function renderAlarmTypes() {
    const alarmTypesGrid = document.querySelector('.alarm-types-grid');
    const alarmTypes = appState.alarmTypes;
    
    alarmTypesGrid.innerHTML = Object.entries(alarmTypes).map(([key, alarm]) => `
        <div class="alarm-type-card ${alarm.enabled ? 'active' : ''}" onclick="toggleAlarmType('${key}')">
            <div class="icon">${alarm.icon}</div>
            <h4>${alarm.title}</h4>
            <p>${alarm.description}</p>
            <div class="toggle-label">
                <label class="switch">
                    <input type="checkbox" ${alarm.enabled ? 'checked' : ''} onchange="toggleAlarmType('${key}')">
                    <span class="slider"></span>
                </label>
                <span>${alarm.enabled ? 'Enabled' : 'Disabled'}</span>
            </div>
        </div>
    `).join('');
}

function toggleAlarmType(alarmType) {
    appState.alarmTypes[alarmType].enabled = !appState.alarmTypes[alarmType].enabled;
    renderAlarmTypes();
    showToast(`${appState.alarmTypes[alarmType].title} ${appState.alarmTypes[alarmType].enabled ? 'Enabled' : 'Disabled'}`, 'success');
}

function renderAlarmHistory() {
    const alarmHistoryList = document.getElementById('alarmHistoryList');
    
    // Generate sample alarm history if empty
    if (appState.alarmHistory.length === 0) {
        appState.alarmHistory = [
            { id: 1, type: 'fire', icon: '🔥', title: 'Fire Detected', camera: 'Front Entrance', time: '2 min ago', severity: 'danger' },
            { id: 2, type: 'intruder', icon: '👤', title: 'Motion Detected', camera: 'Backyard', time: '15 min ago', severity: 'warning' },
            { id: 3, type: 'glass', icon: '🪟', title: 'Glass Break', camera: 'Warehouse', time: '1 hour ago', severity: 'danger' },
            { id: 4, type: 'fall', icon: '🤕', title: 'Fall Detected', camera: 'Front Entrance', time: '3 hours ago', severity: 'info' }
        ];
    }
    
    alarmHistoryList.innerHTML = `
        <div class="alarm-history-list">
            ${appState.alarmHistory.map(alarm => `
                <div class="alarm-history-item ${alarm.severity}">
                    <div class="icon">${alarm.icon}</div>
                    <div class="details">
                        <h4>${alarm.title}</h4>
                        <p>${alarm.camera}</p>
                    </div>
                    <div class="time">${alarm.time}</div>
                </div>
            `).join('')}
        </div>
    `;
}

// ============================================
// Alarm Simulation
// ============================================

function startAlarmSimulation() {
    // Random alarm every 30-60 seconds for demo
    const simulateAlarm = () => {
        const delay = 30000 + Math.random() * 30000;
        setTimeout(() => {
            triggerRandomAlarm();
            simulateAlarm();
        }, delay);
    };
    simulateAlarm();
}

function triggerRandomAlarm() {
    const enabledAlarms = Object.entries(appState.alarmTypes)
        .filter(([_, alarm]) => alarm.enabled)
        .map(([key, alarm]) => ({ key, ...alarm }));
    
    if (enabledAlarms.length === 0) return;
    
    const randomAlarm = enabledAlarms[Math.floor(Math.random() * enabledAlarms.length)];
    const randomCamera = appState.cameras[Math.floor(Math.random() * appState.cameras.length)];
    
    triggerAlarm(randomAlarm, randomCamera);
}

function triggerAlarm(alarm, camera) {
    // Add to history
    const newAlarm = {
        id: Date.now(),
        type: alarm.key,
        icon: alarm.icon,
        title: alarm.title,
        camera: camera.name,
        time: 'Just now',
        severity: 'danger'
    };
    
    appState.alarmHistory.unshift(newAlarm);
    if (appState.alarmHistory.length > 10) {
        appState.alarmHistory.pop();
    }
    
    // Update UI
    renderAlarmHistory();
    
    // Show alarm popup
    showAlarmPopup(alarm, camera);
}

function showAlarmPopup(alarm, camera) {
    const alarmAlert = document.getElementById('alarmAlert');
    const alarmTypeIcon = document.getElementById('alarmTypeIcon');
    const alarmTypeTitle = document.getElementById('alarmTypeTitle');
    const alarmCamera = document.getElementById('alarmCamera');
    const alarmTime = document.getElementById('alarmTime');
    const alarmLocation = document.getElementById('alarmLocation');
    
    alarmTypeIcon.textContent = alarm.icon;
    alarmTypeTitle.textContent = alarm.title.toUpperCase();
    alarmCamera.textContent = `${camera.name} - ${camera.location}`;
    alarmTime.textContent = new Date().toLocaleString();
    alarmLocation.textContent = camera.location;
    
    alarmAlert.classList.remove('hidden');
    
    // Play alarm sound if enabled
    if (appState.alarmSoundEnabled) {
        playAlarmSound();
    }
}

function closeAlarm() {
    document.getElementById('alarmAlert').classList.add('hidden');
    stopAlarmSound();
}

function toggleAlarmSound() {
    appState.alarmSoundEnabled = !appState.alarmSoundEnabled;
    const btn = document.querySelector('.alarm-action-btn.sound');
    btn.innerHTML = `<i class="fas fa-volume-${appState.alarmSoundEnabled ? 'up' : 'off'}"></i> Sound: ${appState.alarmSoundEnabled ? 'ON' : 'OFF'}`;
    
    if (appState.alarmSoundEnabled) {
        playAlarmSound();
    } else {
        stopAlarmSound();
    }
}

let alarmAudioContext = null;
let alarmOscillator = null;

function playAlarmSound() {
    if (!alarmAudioContext) {
        alarmAudioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
    
    alarmOscillator = alarmAudioContext.createOscillator();
    const gainNode = alarmAudioContext.createGain();
    
    alarmOscillator.connect(gainNode);
    gainNode.connect(alarmAudioContext.destination);
    
    alarmOscillator.frequency.value = 800;
    alarmOscillator.type = 'square';
    
    gainNode.gain.setValueAtTime(0.3, alarmAudioContext.currentTime);
    
    // Create pulsing effect
    gainNode.gain.setValueAtTime(0.3, alarmAudioContext.currentTime);
    gainNode.gain.setValueAtTime(0.1, alarmAudioContext.currentTime + 0.2);
    gainNode.gain.setValueAtTime(0.3, alarmAudioContext.currentTime + 0.4);
    
    alarmOscillator.start();
    
    // Store reference for stopping
    window.alarmOscillator = alarmOscillator;
}

function stopAlarmSound() {
    if (window.alarmOscillator) {
        window.alarmOscillator.stop();
        window.alarmOscillator = null;
    }
}

function triggerEmergencyCall() {
    showToast('Calling emergency services...', 'warning');
    
    // Simulate making emergency call
    setTimeout(() => {
        showToast('Emergency call initiated. Stay calm and wait for help.', 'warning');
    }, 1500);
}

// ============================================
// Emergency Map
// ============================================

function showEmergencyMap() {
    const modal = document.getElementById('emergencyMapModal');
    modal.classList.remove('hidden');
    
    // Initialize map after modal is visible
    setTimeout(() => {
        initEmergencyMap();
    }, 100);
}

function closeEmergencyMap() {
    document.getElementById('emergencyMapModal').classList.add('hidden');
    if (appState.map) {
        appState.map.remove();
        appState.map = null;
    }
}

function initEmergencyMap() {
    const mapContainer = document.getElementById('mapContainer');
    
    // Default location (will be detected via geolocation)
    const defaultLat = 40.7128;
    const defaultLng = -74.0060;
    
    appState.map = L.map('mapContainer').setView([defaultLat, defaultLng], 14);
    
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
    }).addTo(appState.map);
    
    // Try to get user's location
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const { latitude, longitude } = position.coords;
                appState.userLocation = { lat: latitude, lng: longitude };
                appState.map.setView([latitude, longitude], 14);
                document.getElementById('userLocation').textContent = `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
                
                // Add user marker
                L.marker([latitude, longitude], {
                    icon: L.divIcon({
                        className: 'user-marker',
                        html: '<i class="fas fa-user-circle" style="color: var(--primary-color); font-size: 2rem;"></i>',
                        iconSize: [32, 32]
                    })
                }).addTo(appState.map).bindPopup('Your Location');
                
                // Find nearby emergency services
                findNearbyEmergencyServices(latitude, longitude);
            },
            () => {
                document.getElementById('userLocation').textContent = 'Location unavailable (using default)';
                findNearbyEmergencyServices(defaultLat, defaultLng);
            }
        );
    } else {
        document.getElementById('userLocation').textContent = 'Geolocation not supported';
        findNearbyEmergencyServices(defaultLat, defaultLng);
    }
}

function findNearbyEmergencyServices(lat, lng) {
    // Simulated emergency services data
    const services = [
        { name: 'Police Station', type: 'police', lat: lat + 0.005, lng: lng - 0.003, distance: '0.5 km' },
        { name: 'Fire Station', type: 'fire', lat: lat + 0.008, lng: lng + 0.002, distance: '0.8 km' },
        { name: 'Hospital', type: 'hospital', lat: lat - 0.003, lng: lng + 0.006, distance: '1.2 km' },
        { name: 'Emergency Clinic', type: 'medical', lat: lat - 0.007, lng: lng - 0.004, distance: '1.5 km' }
    ];
    
    const icons = {
        police: '🚔',
        fire: '🚒',
        hospital: '🏥',
        medical: '🏥'
    };
    
    const servicesList = document.getElementById('emergencyServicesList');
    servicesList.innerHTML = services.map(service => `
        <div class="emergency-service-item" onclick="openDirections(${service.lat}, ${service.lng}, '${service.name}')">
            <div class="service-icon">${icons[service.type]}</div>
            <div class="service-info">
                <h4>${service.name}</h4>
                <p>${service.type === 'police' ? 'Police Department' : 
                     service.type === 'fire' ? 'Fire Department' : 
                     'Medical Services'}</p>
            </div>
            <div class="distance">${service.distance}</div>
        </div>
    `).join('');
    
    // Add markers to map
    services.forEach(service => {
        L.marker([service.lat, service.lng], {
            icon: L.divIcon({
                className: 'emergency-marker',
                html: `<div style="font-size: 1.5rem;">${icons[service.type]}</div>`,
                iconSize: [30, 30]
            })
        }).addTo(appState.map).bindPopup(service.name);
    });
}

function openDirections(lat, lng, name) {
    const url = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
    window.open(url, '_blank');
    showToast(`Opening directions to ${name}`, 'success');
}

// ============================================
// Add Camera Modal
// ============================================

function showAddCameraModal() {
    document.getElementById('addCameraModal').classList.remove('hidden');
}

function closeAddCameraModal() {
    document.getElementById('addCameraModal').classList.add('hidden');
    document.getElementById('addCameraForm').reset();
}

function updateAngleDisplay() {
    const angle = document.getElementById('newCameraAngle').value;
    document.getElementById('angleDisplay').textContent = angle + '°';
}

function handleAddCamera(e) {
    e.preventDefault();
    
    const name = document.getElementById('newCameraName').value.trim();
    const location = document.getElementById('newCameraLocation').value.trim();
    const angle = parseInt(document.getElementById('newCameraAngle').value);
    const resolution = document.getElementById('newCameraResolution').value;
    
    if (!name || !location) {
        showToast('Please fill in all fields', 'error');
        return;
    }
    
    const newCamera = {
        id: Date.now(),
        name: name,
        location: location,
        angle: angle,
        resolution: resolution,
        status: 'live'
    };
    
    appState.cameras.push(newCamera);
    renderCameraList();
    renderVideoGrid();
    closeAddCameraModal();
    
    showToast(`Camera "${name}" added successfully!`, 'success');
}

// ============================================
// Video Analysis
// ============================================

function handleVideoDrop(e) {
    e.preventDefault();
    document.getElementById('dropZone').classList.remove('dragover');
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
        analyzeVideo(files[0]);
    }
}

function handleVideoSelect(e) {
    const files = e.target.files;
    if (files.length > 0) {
        analyzeVideo(files[0]);
    }
}

function analyzeVideo(file) {
    showToast('Analyzing video...', 'warning');
    
    // Simulate video analysis
    setTimeout(() => {
        const results = {
            totalFrames: Math.floor(Math.random() * 1000) + 500,
            duration: Math.floor(Math.random() * 60) + 10,
            detectedObjects: Math.floor(Math.random() * 20) + 5,
            alerts: Math.floor(Math.random() * 5),
            confidence: Math.floor(Math.random() * 20) + 80
        };
        
        renderAnalysisResults(results);
        showToast('Analysis complete!', 'success');
    }, 2000);
}

function renderAnalysisResults(results) {
    const analysisResults = document.getElementById('analysisResults');
    analysisResults.classList.remove('hidden');
    
    analysisResults.innerHTML = `
        <h3><i class="fas fa-chart-bar"></i> Analysis Results</h3>
        <div class="results-grid">
            <div class="result-card">
                <div class="icon">🎬</div>
                <h4>Total Frames</h4>
                <div class="value">${results.totalFrames}</div>
            </div>
            <div class="result-card">
                <div class="icon">⏱️</div>
                <h4>Duration</h4>
                <div class="value">${results.duration}s</div>
            </div>
            <div class="result-card">
                <div class="icon">📦</div>
                <h4>Objects Detected</h4>
                <div class="value">${results.detectedObjects}</div>
            </div>
            <div class="result-card">
                <div class="icon">⚠️</div>
                <h4>Alerts Found</h4>
                <div class="value">${results.alerts}</div>
            </div>
            <div class="result-card">
                <div class="icon">🎯</div>
                <h4>Confidence</h4>
                <div class="value">${results.confidence}%</div>
            </div>
        </div>
    `;
}

// ============================================
// Recordings Tab
// ============================================

function renderRecordingsList() {
    const recordingsList = document.getElementById('recordingsList');
    
    // Sample recordings
    const recordings = [
        { id: 1, name: 'Front Entrance - Fire Alarm', camera: 'Front Entrance', date: '2026-03-30', time: '14:35:22', duration: '2:34', type: 'alarm' },
        { id: 2, name: 'Backyard - Motion Detected', camera: 'Backyard', date: '2026-03-30', time: '14:20:15', duration: '1:45', type: 'alarm' },
        { id: 3, name: 'Warehouse - Glass Break', camera: 'Warehouse', date: '2026-03-30', time: '13:15:00', duration: '3:12', type: 'alarm' },
        { id: 4, name: 'Parking Lot - Fall Detection', camera: 'Parking Lot', date: '2026-03-29', time: '16:45:30', duration: '2:08', type: 'alarm' }
    ];
    
    if (recordings.length === 0) {
        recordingsList.innerHTML = '<p style="color: var(--text-secondary); text-align: center;">No alarm recordings saved.</p>';
        return;
    }
    
    recordingsList.innerHTML = recordings.map(recording => `
        <div class="recording-item">
            <div class="thumbnail">
                <i class="fas fa-video"></i>
            </div>
            <div class="info">
                <h4>${recording.name}</h4>
                <p>${recording.camera} | ${recording.date} ${recording.time}</p>
            </div>
            <div class="duration">
                <i class="fas fa-clock"></i> ${recording.duration}
            </div>
        </div>
    `).join('');
}

// Initialize recordings on tab switch
const originalShowTab = showTab;
showTab = function(tabName) {
    originalShowTab.apply(this, arguments);
    if (tabName === 'recordings') {
        renderRecordingsList();
    }
};

// ============================================
// Toast Notifications
// ============================================

function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    
    const icons = {
        success: 'fa-check-circle',
        error: 'fa-times-circle',
        warning: 'fa-exclamation-circle'
    };
    
    toast.className = `toast ${type}`;
    toast.innerHTML = `<i class="fas ${icons[type]}"></i> ${message}`;
    toast.classList.remove('hidden');
    
    // Auto-hide after 3 seconds
    setTimeout(() => {
        toast.classList.add('hidden');
    }, 3000);
}

// ============================================
// Storage Management
// ============================================

function updateStorageDisplay() {
    document.getElementById('storageUsed').style.width = 
        `${(appState.storageUsed / appState.storageTotal) * 100}%`;
    document.getElementById('storageText').textContent = 
        `${appState.storageUsed} GB / ${appState.storageTotal} GB`;
}

// Initialize storage display
updateStorageDisplay();