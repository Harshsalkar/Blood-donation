/* ==========================================================================
   LIFEPULSE - UNIFIED FULL-STACK APPLICATION SCRIPT
   ========================================================================== */

const CITIES = {
  mumbai: { name: 'Mumbai Metro', lat: 19.0760, lng: 72.8777, zoom: 12 },
  delhi: { name: 'Delhi NCR', lat: 28.6139, lng: 77.2090, zoom: 12 },
  bangalore: { name: 'Bengaluru Tech Hub', lat: 12.9716, lng: 77.5946, zoom: 12 }
};

const BLOOD_COMPATIBILITY = {
  'O-': { giveTo: ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'], receiveFrom: ['O-'] },
  'O+': { giveTo: ['O+', 'A+', 'B+', 'AB+'], receiveFrom: ['O-', 'O+'] },
  'A-': { giveTo: ['A-', 'A+', 'AB-', 'AB+'], receiveFrom: ['O-', 'A-'] },
  'A+': { giveTo: ['A+', 'AB+'], receiveFrom: ['O-', 'O+', 'A-', 'A+'] },
  'B-': { giveTo: ['B-', 'B+', 'AB-', 'AB+'], receiveFrom: ['O-', 'B-'] },
  'B+': { giveTo: ['B+', 'AB+'], receiveFrom: ['O-', 'O+', 'B-', 'B+'] },
  'AB-': { giveTo: ['AB-', 'AB+'], receiveFrom: ['O-', 'A-', 'B-', 'AB-'] },
  'AB+': { giveTo: ['AB+'], receiveFrom: ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'] }
};

function isCompatible(donorType, recipientType) {
  const rules = BLOOD_COMPATIBILITY[donorType];
  return rules ? rules.giveTo.includes(recipientType) : false;
}

function haversineKm(lat1, lon1, lat2, lon2) {
  try {
    lat1 = parseFloat(lat1) || 0; lon1 = parseFloat(lon1) || 0;
    lat2 = parseFloat(lat2) || 0; lon2 = parseFloat(lon2) || 0;
    const R = 6371.0;
    const dlat = (lat2 - lat1) * Math.PI / 180;
    const dlon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dlat / 2) * Math.sin(dlat / 2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dlon / 2) * Math.sin(dlon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.round(R * c * 10) / 10;
  } catch (e) {
    return 0.0;
  }
}

// Web Audio Synthesizer
class SoundEffectsManager {
  constructor() { this.ctx = null; }
  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
  }
  playSiren() {
    this.init();
    if (!this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      gain.gain.setValueAtTime(0.15, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 1.2);
      osc.frequency.setValueAtTime(440, this.ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(880, this.ctx.currentTime + 0.3);
      osc.frequency.linearRampToValueAtTime(440, this.ctx.currentTime + 0.6);
      osc.frequency.linearRampToValueAtTime(880, this.ctx.currentTime + 0.9);
      osc.connect(gain); gain.connect(this.ctx.destination);
      osc.start(); osc.stop(this.ctx.currentTime + 1.2);
    } catch (e) {}
  }
  playSuccess() {
    this.init();
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      [523.25, 659.25, 783.99, 1046.50].forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine'; osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.1, now + idx * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.3);
        osc.connect(gain); gain.connect(this.ctx.destination);
        osc.start(now + idx * 0.08); osc.stop(now + idx * 0.08 + 0.3);
      });
    } catch (e) {}
  }
  playClick() {
    this.init();
    if (!this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine'; osc.frequency.setValueAtTime(800, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(400, this.ctx.currentTime + 0.05);
      gain.gain.setValueAtTime(0.05, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.05);
      osc.connect(gain); gain.connect(this.ctx.destination);
      osc.start(); osc.stop(this.ctx.currentTime + 0.05);
    } catch (e) {}
  }
}
const soundFx = new SoundEffectsManager();

// Leaflet Map Manager with Non-Flickering Marker Reconciliation
class MapManager {
  constructor(containerId) {
    this.containerId = containerId;
    this.map = null;
    this.markersMap = new Map();
    this.radiusCircle = null;
    this.userLocationMarker = null;
    this.currentCityKey = 'mumbai';
    this.userLat = CITIES.mumbai.lat;
    this.userLng = CITIES.mumbai.lng;
    this.radiusKm = 10;
    this.selectedBloodFilter = 'ALL';
  }

  init(initialCityKey = 'mumbai') {
    const city = CITIES[initialCityKey] || CITIES.mumbai;
    this.currentCityKey = initialCityKey;
    this.userLat = city.lat;
    this.userLng = city.lng;

    const el = document.getElementById(this.containerId);
    if (!el || typeof L === 'undefined') return;

    this.map = L.map(this.containerId).setView([city.lat, city.lng], city.zoom);
    const initialTheme = localStorage.getItem('lifepulse_theme') || 'dark';
    this.updateTileTheme(initialTheme);
  }

  updateTileTheme(themeName) {
    if (!this.map || typeof L === 'undefined') return;
    if (this.tileLayer) {
      this.map.removeLayer(this.tileLayer);
    }
    const tileUrl = themeName === 'light'
      ? 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png'
      : 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png';

    this.tileLayer = L.tileLayer(tileUrl, {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; CARTO',
      subdomains: 'abcd',
      maxZoom: 19
    }).addTo(this.map);
  }

  setCity(cityKey) {
    const city = CITIES[cityKey];
    if (city && this.map) {
      this.currentCityKey = cityKey;
      this.userLat = city.lat;
      this.userLng = city.lng;
      this.map.flyTo([city.lat, city.lng], city.zoom, { duration: 1.2 });
      this.drawRadiusCircle();
    }
  }

  setUserLocation(lat, lng) {
    this.userLat = lat;
    this.userLng = lng;
    if (this.map) {
      this.map.flyTo([lat, lng], 14, { duration: 1.2 });

      if (this.userLocationMarker) {
        this.userLocationMarker.setLatLng([lat, lng]);
      } else {
        const icon = L.divIcon({
          className: 'custom-marker-wrapper',
          html: `<div class="custom-leaflet-marker marker-user-location" style="width:24px;height:24px;">📍</div>`,
          iconSize: [24, 24], iconAnchor: [12, 12]
        });
        this.userLocationMarker = L.marker([lat, lng], { icon }).addTo(this.map);
        this.userLocationMarker.bindPopup('<strong style="color:#38BDF8;">📍 Your Current Location</strong>');
      }
      this.drawRadiusCircle();
    }
  }

  setRadius(radiusKm) {
    this.radiusKm = parseFloat(radiusKm) || 10;
    this.drawRadiusCircle();
  }

  setBloodFilter(type) {
    this.selectedBloodFilter = type;
  }

  drawRadiusCircle() {
    if (!this.map) return;
    if (this.radiusCircle) this.map.removeLayer(this.radiusCircle);

    this.radiusCircle = L.circle([this.userLat, this.userLng], {
      color: '#38BDF8', fillColor: '#38BDF8', fillOpacity: 0.08, radius: this.radiusKm * 1000
    }).addTo(this.map);
  }

  renderMarkers(requests = [], donors = [], hospitals = []) {
    if (!this.map) return;

    const currentMarkerKeys = new Set();

    // 1. Emergency Blood Requests (🔴 Pulsing Red / Orange / Yellow Pins)
    requests.forEach(req => {
      const btype = req.blood_type || req.bloodType;
      if (this.selectedBloodFilter !== 'ALL' && btype !== this.selectedBloodFilter) return;

      const lat = parseFloat(req.lat) || 19.0825;
      const lng = parseFloat(req.lng) || 72.8800;
      const dist = haversineKm(this.userLat, this.userLng, lat, lng);
      if (this.radiusKm > 0 && dist > this.radiusKm && req.city === this.currentCityKey) return;

      const markerId = `req_${req.id}`;
      currentMarkerKeys.add(markerId);

      const urgency = (req.urgency || 'CRITICAL').toUpperCase();
      let markerClass = 'marker-sos-critical';
      if (urgency === 'URGENT') markerClass = 'marker-sos-urgent';
      if (urgency === 'MODERATE') markerClass = 'marker-sos-moderate';

      const popupHtml = `
        <div style="padding:0.4rem; color:#fff; min-width:210px;">
          <div class="urgency-tag urgency-${urgency.toLowerCase()}" style="margin-bottom:0.4rem; display:inline-block;">${urgency} SOS</div>
          <h4 style="margin:2px 0 4px 0; font-size:1rem; color:#fff;">${req.patient_name || req.patientName}</h4>
          <p style="margin:0; font-size:0.85rem; color:#94A3B8;">Needed: <strong style="color:#E63946;">${req.units_needed || req.unitsNeeded} Units of ${btype}</strong></p>
          <p style="margin:2px 0; font-size:0.8rem; color:#64748B;">📍 ${req.hospital_name || req.hospitalName}</p>
          <p style="margin:0 0 0.5rem 0; font-size:0.75rem; color:#38BDF8;">📏 ${dist} km away</p>
          <button class="btn btn-sm btn-sos btn-respond-sos" data-id="${req.id}" style="width:100%; font-size:0.8rem; padding:0.4rem;">
            Respond & Donate
          </button>
        </div>
      `;

      if (this.markersMap.has(markerId)) {
        const existing = this.markersMap.get(markerId);
        existing.setLatLng([lat, lng]);
        existing.setPopupContent(popupHtml);
      } else {
        const icon = L.divIcon({
          className: 'custom-marker-wrapper',
          html: `<div class="custom-leaflet-marker ${markerClass}" style="width:34px;height:34px;">🚨</div>`,
          iconSize: [34, 34], iconAnchor: [17, 17]
        });
        const marker = L.marker([lat, lng], { icon }).addTo(this.map);
        marker.bindPopup(popupHtml);
        this.markersMap.set(markerId, marker);
      }
    });

    // 2. Verified Donors (🟢 Green Pins)
    donors.forEach(donor => {
      const bgroup = donor.blood_group || donor.bloodType;
      if (this.selectedBloodFilter !== 'ALL' && !isCompatible(bgroup, this.selectedBloodFilter)) return;

      const lat = parseFloat(donor.latitude || donor.lat) || 19.0760;
      const lng = parseFloat(donor.longitude || donor.lng) || 72.8777;
      const dist = haversineKm(this.userLat, this.userLng, lat, lng);
      if (this.radiusKm > 0 && dist > this.radiusKm) return;

      const markerId = `dnr_${donor.id}`;
      currentMarkerKeys.add(markerId);

      const dispName = donor.display_name || donor.first_name || `Donor #${donor.id}`;
      const avail = (donor.availability || 'available').replace('_', ' ');

      const popupHtml = `
        <div style="padding:0.4rem; color:#fff; min-width:180px;">
          <div style="background:#10B981; color:#fff; padding:2px 6px; border-radius:4px; font-weight:bold; font-size:0.75rem; display:inline-block; margin-bottom:0.3rem;">
            ✓ VERIFIED DONOR
          </div>
          <h4 style="margin:2px 0; color:#fff;">${dispName}</h4>
          <p style="margin:0; font-size:0.85rem;">Blood Group: <strong style="color:#10B981;">${bgroup}</strong></p>
          <p style="margin:2px 0; font-size:0.78rem; color:#94A3B8;">📍 ~${dist} km away (${donor.city || 'Metro'})</p>
          <p style="margin:0; font-size:0.75rem; color:#FCD34D;">🟢 Status: ${avail.toUpperCase()}</p>
        </div>
      `;

      if (this.markersMap.has(markerId)) {
        const existing = this.markersMap.get(markerId);
        existing.setLatLng([lat, lng]);
        existing.setPopupContent(popupHtml);
      } else {
        const icon = L.divIcon({
          className: 'custom-marker-wrapper',
          html: `<div class="custom-leaflet-marker marker-donor" style="width:30px;height:30px;">${bgroup}</div>`,
          iconSize: [30, 30], iconAnchor: [15, 15]
        });
        const marker = L.marker([lat, lng], { icon }).addTo(this.map);
        marker.bindPopup(popupHtml);
        this.markersMap.set(markerId, marker);
      }
    });

    // 3. Hospitals (🔵 Blue Pins)
    hospitals.forEach(hosp => {
      const lat = parseFloat(hosp.lat) || 19.0825;
      const lng = parseFloat(hosp.lng) || 72.8800;
      const dist = haversineKm(this.userLat, this.userLng, lat, lng);

      const markerId = `hosp_${hosp.id}`;
      currentMarkerKeys.add(markerId);

      const stock = hosp.stock || {};
      const oMinus = stock['O-'] || 0;

      const popupHtml = `
        <div style="padding:0.4rem; color:#fff; min-width:200px;">
          <div style="background:#38BDF8; color:#0B0F19; padding:2px 6px; border-radius:4px; font-weight:bold; font-size:0.75rem; display:inline-block; margin-bottom:0.3rem;">
            🏥 HOSPITAL BLOOD BANK
          </div>
          <h4 style="margin:2px 0; color:#fff;">${hosp.name}</h4>
          <p style="margin:0; font-size:0.85rem; color:#94A3B8;">O- Reserve: <strong style="${oMinus < 3 ? 'color:#F87171;' : 'color:#10B981;'}">${oMinus} Units</strong></p>
          <p style="margin:2px 0; font-size:0.78rem; color:#64748B;">📍 ${hosp.address}</p>
          <p style="margin:0 0 0.4rem 0; font-size:0.75rem; color:#38BDF8;">📞 ${hosp.phone} (${dist} km away)</p>
        </div>
      `;

      if (this.markersMap.has(markerId)) {
        const existing = this.markersMap.get(markerId);
        existing.setLatLng([lat, lng]);
        existing.setPopupContent(popupHtml);
      } else {
        const icon = L.divIcon({
          className: 'custom-marker-wrapper',
          html: `<div class="custom-leaflet-marker marker-hospital" style="width:32px;height:32px;">🏥</div>`,
          iconSize: [32, 32], iconAnchor: [16, 16]
        });
        const marker = L.marker([lat, lng], { icon }).addTo(this.map);
        marker.bindPopup(popupHtml);
        this.markersMap.set(markerId, marker);
      }
    });

    // Remove deleted markers
    for (const [key, marker] of this.markersMap.entries()) {
      if (!currentMarkerKeys.has(key)) {
        this.map.removeLayer(marker);
        this.markersMap.delete(key);
      }
    }

    this.drawRadiusCircle();
  }
}

// AI Engine
class AiBotEngine {
  generateResponse(query) {
    const qLower = query.toLowerCase();
    if (qLower.includes('eligible') || qLower.includes('weight') || qLower.includes('age')) {
      return "<strong>LifePulse AI:</strong> Donor Guidelines: Age 18–65, weight >50 kg, 56 days between donations.";
    }
    if (qLower.includes('o-') || qLower.includes('universal')) {
      return "<strong>LifePulse AI:</strong> O- is the universal donor group, compatible with all recipients in emergencies.";
    }
    return `<strong>LifePulse AI:</strong> Regarding "<em>${query}</em>", please consult local blood bank medical staff.`;
  }
}

// Simulation Runner for Hackathon Judges
class SimulationRunner {
  constructor(app) { this.app = app; }
  
  async runUrgentSosScenario() {
    const simReq = {
      patientName: 'Karan Patel (ICU Trauma Bay 1)',
      bloodType: 'O-',
      unitsNeeded: 2,
      hospitalName: 'Metro Emergency Medical Center',
      city: 'mumbai', lat: 19.0825, lng: 72.8800,
      urgency: 'CRITICAL', phone: '+91 98200 99887',
      notes: 'Hemorrhagic shock. Universal O- donor urgently required.'
    };

    let savedReq = simReq;
    try {
      const res = await fetch('/api/requests', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(simReq) });
      if (res.ok) {
        const data = await res.json();
        if (data.request) savedReq = data.request;
      }
    } catch (e) {}

    await this.app.syncWithBackend();
    this.app.switchTab('radar');
    this.app.showEmergencyAlertToast(savedReq);
  }

  async runHospitalDepletionScenario() {
    soundFx.playSiren();
    await fetch('/api/hospitals/update', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: 'hosp-1', stock: { 'O-': -2, 'A-': -4 } })
    }).catch(() => {});
    await this.app.syncWithBackend();
    this.app.switchTab('inventory');
    alert('⚠️ CRITICAL HOSPITAL STOCK WARNING!\n\nMetro Emergency Center reserve dropped below threshold!');
  }

  async fulfillRequest(reqId) {
    await fetch(`/api/requests/${reqId}/fulfill`, { method: 'POST' }).catch(() => {});
    await this.app.syncWithBackend();
    soundFx.playSuccess();
    if (window.confetti) window.confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
  }

  async resetData() {
    soundFx.playClick();
    await fetch('/api/reset', { method: 'POST' }).catch(() => {});
    location.reload();
  }
}

// Main Application Class
class LifePulseApp {
  constructor() {
    this.hospitals = [];
    this.requests = [];
    this.donors = [];
    this.logs = [];
    this.activeRole = 'patient';
    this.currentCity = 'mumbai';
    this.currentStep = 1;
    this.mapManager = new MapManager('map-container');
    this.aiEngine = new AiBotEngine();
    this.simulator = new SimulationRunner(this);
  }

  async init() {
    this.mapManager.init(this.currentCity);
    await this.syncWithBackend();

    this.setupNavigation();
    this.setupRoleSwitcher();
    this.setupThemeSwitcher();
    this.setupCityAndFilters();
    this.setupUseMyLocation();
    this.setupDonorRegistrationWizard();
    this.setupSosModal();
    this.setupScreenerQuiz();
    this.setupCompatibilityMatrix();
    this.setupAiChat();
    this.setupDemoBar();

    this.renderAll();

    // 4-second background loop
    setInterval(() => this.syncWithBackend(), 4000);
  }

  async syncWithBackend() {
    try {
      const [hRes, rRes, dRes, lRes] = await Promise.all([
        fetch('/api/hospitals'),
        fetch('/api/requests'),
        fetch(`/api/donors?latitude=${this.mapManager.userLat}&longitude=${this.mapManager.userLng}&radius=${this.mapManager.radiusKm}`),
        fetch('/api/logs')
      ]);

      if (hRes.ok) this.hospitals = await hRes.json();
      if (rRes.ok) this.requests = await rRes.json();
      if (dRes.ok) this.donors = await dRes.json();
      if (lRes.ok) this.logs = await lRes.json();

      this.renderAll();
    } catch (e) {}
  }

  renderAll() {
    this.renderMap();
    this.renderActiveRequests();
    this.renderHospitalInventory();
    this.renderDonorDashboardCard();
    this.renderCompatibilityView('O-');
    this.renderActivityLogs();
    this.renderSosMatchSummary();

    const activeReqs = this.requests.filter(r => (r.units_fulfilled || 0) < (r.units_needed || 1));
    const countBadge = document.getElementById('sos-count');
    if (countBadge) countBadge.textContent = activeReqs.length;

    const radarActive = document.getElementById('radar-active-requests');
    if (radarActive) radarActive.textContent = activeReqs.length;

    const availDonors = document.getElementById('radar-available-donors');
    if (availDonors) availDonors.textContent = this.donors.length;

    const hospCount = document.getElementById('radar-hospitals');
    if (hospCount) hospCount.textContent = this.hospitals.length;

    if (window.lucide) window.lucide.createIcons();
  }

  setupNavigation() {
    const tabs = document.querySelectorAll('.nav-tab');
    tabs.forEach(tab => {
      tab.onclick = () => {
        soundFx.playClick();
        this.switchTab(tab.dataset.tab);
      };
    });
  }

  switchTab(tabId) {
    document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));

    const activeTab = document.querySelector(`.nav-tab[data-tab="${tabId}"]`);
    const activePane = document.getElementById(`tab-${tabId}`);

    if (activeTab) activeTab.classList.add('active');
    if (activePane) activePane.classList.add('active');

    if (tabId === 'radar' && this.mapManager.map) {
      setTimeout(() => this.mapManager.map.invalidateSize(), 150);
    }
  }

  setupRoleSwitcher() {
    const rolePills = document.querySelectorAll('.role-pill');
    rolePills.forEach(pill => {
      pill.onclick = () => {
        soundFx.playClick();
        rolePills.forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        this.activeRole = pill.dataset.role;
        if (this.activeRole === 'donor') this.switchTab('donor');
        else if (this.activeRole === 'hospital') this.switchTab('inventory');
        else if (this.activeRole === 'patient') this.switchTab('radar');
      };
    });
  }

  setupThemeSwitcher() {
    const themePills = document.querySelectorAll('.theme-pill');
    const savedTheme = localStorage.getItem('lifepulse_theme') || 'dark';

    this.applyTheme(savedTheme);

    themePills.forEach(pill => {
      if (pill.dataset.theme === savedTheme) {
        themePills.forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
      }

      pill.onclick = () => {
        soundFx.playClick();
        themePills.forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        const theme = pill.dataset.theme;
        this.applyTheme(theme);
        localStorage.setItem('lifepulse_theme', theme);
      };
    });
  }

  applyTheme(theme) {
    document.body.classList.remove('dark-theme', 'light-theme', 'slate-theme');
    if (theme === 'light') {
      document.body.classList.add('light-theme');
    } else if (theme === 'slate') {
      document.body.classList.add('slate-theme');
    } else {
      document.body.classList.add('dark-theme');
    }

    if (this.mapManager) {
      this.mapManager.updateTileTheme(theme);
    }
  }

  setupCityAndFilters() {
    const citySel = document.getElementById('city-selector');
    if (citySel) {
      citySel.onchange = (e) => {
        this.currentCity = e.target.value;
        this.mapManager.setCity(this.currentCity);
        this.syncWithBackend();
      };
    }

    const slider = document.getElementById('radius-slider');
    const lbl = document.getElementById('radius-val');
    if (slider && lbl) {
      slider.oninput = (e) => {
        lbl.textContent = `${e.target.value} km`;
        this.mapManager.setRadius(e.target.value);
        this.syncWithBackend();
      };
    }

    const presets = document.querySelectorAll('.preset-btn');
    presets.forEach(p => {
      p.onclick = () => {
        soundFx.playClick();
        presets.forEach(b => b.classList.remove('active'));
        p.classList.add('active');
        const r = p.dataset.r;
        if (slider) slider.value = r;
        if (lbl) lbl.textContent = `${r} km`;
        this.mapManager.setRadius(r);
        this.syncWithBackend();
      };
    });

    const chips = document.querySelectorAll('#blood-filter-chips .chip');
    chips.forEach(chip => {
      chip.onclick = () => {
        soundFx.playClick();
        chips.forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        const btype = chip.dataset.type;
        this.mapManager.setBloodFilter(btype);
        this.syncWithBackend();
      };
    });
  }

  setupUseMyLocation() {
    const btnLoc = document.getElementById('btn-use-my-location');
    if (btnLoc) {
      btnLoc.onclick = () => {
        soundFx.playClick();
        if ('geolocation' in navigator) {
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              const lat = pos.coords.latitude;
              const lng = pos.coords.longitude;
              this.mapManager.setUserLocation(lat, lng);
              this.syncWithBackend();
              alert(`📍 Location acquired: ${lat.toFixed(4)}, ${lng.toFixed(4)}.`);
            },
            () => alert('⚠️ Geolocation access denied or unavailable.')
          );
        }
      };
    }
  }

  setupDonorRegistrationWizard() {
    const modal = document.getElementById('modal-donor-reg');
    const openBtn = document.getElementById('btn-open-donor-reg');
    const closeBtn = document.getElementById('close-donor-modal');
    const prevBtn = document.getElementById('btn-wizard-prev');
    const nextBtn = document.getElementById('btn-wizard-next');
    const submitBtn = document.getElementById('btn-wizard-submit');
    const form = document.getElementById('donor-reg-form');
    const detectLocBtn = document.getElementById('btn-detect-reg-location');

    if (openBtn) {
      openBtn.onclick = () => {
        soundFx.playClick();
        this.currentStep = 1;
        this.updateWizardStepUI();
        modal.classList.remove('hidden');
      };
    }

    if (closeBtn) {
      closeBtn.onclick = () => {
        soundFx.playClick();
        modal.classList.add('hidden');
      };
    }

    if (detectLocBtn) {
      detectLocBtn.onclick = () => {
        soundFx.playClick();
        if ('geolocation' in navigator) {
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              document.getElementById('reg-lat').value = pos.coords.latitude.toFixed(4);
              document.getElementById('reg-lng').value = pos.coords.longitude.toFixed(4);
              alert('📍 Location coordinates detected!');
            }
          );
        }
      };
    }

    if (nextBtn) {
      nextBtn.onclick = () => {
        soundFx.playClick();
        this.currentStep++;
        this.updateWizardStepUI();
      };
    }

    if (prevBtn) {
      prevBtn.onclick = () => {
        soundFx.playClick();
        this.currentStep--;
        this.updateWizardStepUI();
      };
    }

    if (form) {
      form.onsubmit = async (e) => {
        e.preventDefault();
        soundFx.playSuccess();

        const payload = {
          first_name: document.getElementById('reg-first-name').value,
          last_name: document.getElementById('reg-last-name').value,
          date_of_birth: document.getElementById('reg-dob').value,
          gender: document.getElementById('reg-gender').value,
          phone: document.getElementById('reg-phone').value,
          email: document.getElementById('reg-email').value,
          blood_group: document.getElementById('reg-blood-group').value,
          city: document.getElementById('reg-city').value,
          state: document.getElementById('reg-state').value,
          pincode: document.getElementById('reg-pincode').value,
          latitude: parseFloat(document.getElementById('reg-lat').value) || 19.076,
          longitude: parseFloat(document.getElementById('reg-lng').value) || 72.877,
          weight: parseFloat(document.getElementById('reg-weight').value) || 68,
          previous_donor: true,
          last_donation_date: document.getElementById('reg-last-date').value || '2026-04-01',
          total_donations: parseInt(document.getElementById('reg-total-donations').value, 10) || 1,
          availability: document.getElementById('reg-availability').value
        };

        try {
          const res = await fetch('/api/donors', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
          const resData = await res.json();
          const donorId = (resData && resData.donor_id) ? resData.donor_id : Math.floor(100 + Math.random() * 900);
          document.getElementById('reg-assigned-id').textContent = `LP-000${donorId}`;
        } catch (e) {
          document.getElementById('reg-assigned-id').textContent = `LP-000123`;
        }

        this.currentStep = 5;
        this.updateWizardStepUI();
        await this.syncWithBackend();
        if (window.confetti) window.confetti({ particleCount: 120, spread: 80, origin: { y: 0.6 } });
      };
    }
  }

  updateWizardStepUI() {
    document.querySelectorAll('.wizard-step').forEach((s, idx) => {
      s.classList.toggle('active', (idx + 1) === this.currentStep);
    });

    document.querySelectorAll('.step-dot').forEach((d, idx) => {
      d.classList.toggle('active', (idx + 1) === this.currentStep);
    });

    const prevBtn = document.getElementById('btn-wizard-prev');
    const nextBtn = document.getElementById('btn-wizard-next');
    const submitBtn = document.getElementById('btn-wizard-submit');

    if (prevBtn) prevBtn.style.display = (this.currentStep > 1 && this.currentStep < 5) ? 'inline-flex' : 'none';
    if (nextBtn) nextBtn.style.display = (this.currentStep < 4) ? 'inline-flex' : 'none';
    if (submitBtn) submitBtn.style.display = (this.currentStep === 4) ? 'inline-flex' : 'none';
  }

  renderMap() {
    this.mapManager.renderMarkers(this.requests, this.donors, this.hospitals);
  }

  renderActiveRequests() {
    const container = document.getElementById('requests-container');
    const homeFeed = document.getElementById('home-sos-feed');

    if (this.requests.length === 0) {
      const emptyHtml = `<div class="card" style="grid-column: 1/-1;"><p>No active emergency requests right now.</p></div>`;
      if (container) container.innerHTML = emptyHtml;
      if (homeFeed) homeFeed.innerHTML = emptyHtml;
      return;
    }

    const cardsHtml = this.requests.map(req => {
      const needed = req.units_needed || 1;
      const fulfilled = req.units_fulfilled || 0;
      const pct = Math.min(100, Math.round((fulfilled / needed) * 100));
      const isDone = fulfilled >= needed;
      const name = req.patient_name;
      const btype = req.blood_type;
      const hosp = req.hospital_name;

      return `
        <div class="card sos-card">
          <div class="sos-header">
            <div>
              <span class="urgency-tag urgency-${(req.urgency||'critical').toLowerCase()}">${req.urgency||'CRITICAL'}</span>
              <h3 style="margin-top:0.4rem; color:#fff;">${name}</h3>
            </div>
            <div class="blood-type-badge">${btype}</div>
          </div>
          <div class="sos-body">
            <p style="margin: 0.3rem 0; font-size: 0.85rem; color: #38BDF8;"><i data-lucide="map-pin"></i> ${hosp} (${req.city || 'Metro'})</p>
            <p class="text-sm" style="color:var(--text-muted); margin-bottom:0.6rem;">${req.notes || 'Emergency blood transfusion required.'}</p>
            <div class="progress-bar-wrap">
              <div class="fill-bar-green" style="width: ${pct}%;"></div>
            </div>
            <p style="font-size:0.8rem; margin-top:0.3rem; color:var(--text-muted);">Fulfilled: <strong>${fulfilled}/${needed} Units</strong> (${pct}%)</p>
          </div>
          <div class="sos-actions" style="margin-top:1rem;">
            ${isDone ? `<button class="btn btn-secondary btn-full" disabled>✓ Fulfilled & Safe</button>` : `
              <button class="btn btn-emerald btn-full pulse-btn-green btn-respond-sos" data-id="${req.id}">
                <i data-lucide="heart"></i> 🩸 I Can Donate Now (1 Unit)
              </button>
            `}
          </div>
        </div>
      `;
    }).join('');

    if (container) container.innerHTML = cardsHtml;
    if (homeFeed) homeFeed.innerHTML = cardsHtml;

    document.querySelectorAll('.btn-respond-sos').forEach(btn => {
      btn.onclick = async () => {
        soundFx.playClick();
        const id = btn.dataset.id;
        await this.simulator.fulfillRequest(id);
      };
    });
  }

  renderHospitalInventory() {
    const container = document.getElementById('hospitals-container');
    if (!container) return;
    const types = ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'];

    container.innerHTML = this.hospitals.map(hosp => {
      const stock = hosp.stock || {};
      const stockHtml = types.map(t => {
        const count = stock[t] || 0;
        let cls = 'stock-safe';
        if (count < 3) cls = 'stock-critical';
        else if (count < 8) cls = 'stock-warning';
        return `<div class="stock-item ${cls}"><div class="type">${t}</div><div class="count">${count}</div></div>`;
      }).join('');

      return `
        <div class="card hospital-card">
          <h3 style="color:#fff;">${hosp.name}</h3>
          <p style="font-size:0.85rem; color:var(--text-muted); margin:0.3rem 0;"><i data-lucide="map-pin"></i> ${hosp.address} | 📞 ${hosp.phone}</p>
          <div class="stock-grid" style="margin-top:0.8rem;">${stockHtml}</div>
          <button class="btn btn-secondary btn-full btn-restock-hosp" data-id="${hosp.id}">
            <i data-lucide="plus-circle"></i> Restock +5 Units (SQLite)
          </button>
        </div>
      `;
    }).join('');

    document.querySelectorAll('.btn-restock-hosp').forEach(btn => {
      btn.onclick = async () => {
        soundFx.playClick();
        const id = btn.dataset.id;
        await fetch('/api/hospitals/update', {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, stock: { 'O-': 5, 'O+': 5, 'A+': 5, 'B+': 5 } })
        }).catch(() => {});
        await this.syncWithBackend();
      };
    });

    const btnRefresh = document.getElementById('btn-refresh-stock');
    if (btnRefresh) {
      btnRefresh.onclick = async () => {
        soundFx.playClick();
        await this.syncWithBackend();
      };
    }
  }

  renderDonorDashboardCard() {
    const d = document.getElementById('cd-days');
    const dateLbl = document.getElementById('cd-date');
    const fill = document.getElementById('timer-progress-fill');

    let lastDonationStr = '2026-04-01';
    if (this.donors.length > 0 && this.donors[0].last_donation_date) {
      lastDonationStr = this.donors[0].last_donation_date;
    }

    try {
      const lastDate = new Date(lastDonationStr);
      const nextDate = new Date(lastDate.getTime() + (56 * 24 * 60 * 60 * 1000));
      const today = new Date();
      const diffMs = nextDate.getTime() - today.getTime();
      const daysLeft = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));

      if (d) d.textContent = `${daysLeft}`;
      if (dateLbl) dateLbl.textContent = nextDate.toISOString().split('T')[0];
      const pct = Math.min(100, Math.round(((56 - daysLeft) / 56) * 100));
      if (fill) fill.style.width = `${pct}%`;
    } catch (e) {}

    const demoVerifyBtn = document.getElementById('btn-demo-verify-donor');
    if (demoVerifyBtn) {
      demoVerifyBtn.onclick = () => {
        soundFx.playClick();
        alert('✓ Demo Verification complete! Status: Verified & Eligible.');
      };
    }
  }

  renderSosMatchSummary() {
    const box = document.getElementById('match-summary-content');
    if (!box) return;

    if (this.requests.length === 0) {
      box.innerHTML = `<p class="text-sm">No active emergency requests.</p>`;
      return;
    }

    const topReq = this.requests[0];
    const btype = topReq.blood_type;
    const compatible = this.donors.filter(d => isCompatible(d.blood_group, btype));

    box.innerHTML = `
      <div style="font-size:0.85rem;">
        <span class="urgency-tag urgency-critical">TOP CASE</span>
        <h4 style="margin:4px 0; color:#fff;">${topReq.patient_name} (${btype})</h4>
        <p class="text-sm" style="color:var(--text-muted);">🏥 ${topReq.hospital_name}</p>
        <div style="margin-top:0.6rem; background:rgba(16,185,129,0.15); border:1px solid var(--accent-emerald); padding:0.5rem; border-radius:6px; color:var(--accent-emerald); font-weight:bold;">
          🩸 ${compatible.length} Compatible Verified Donors Nearby
        </div>
      </div>
    `;
  }

  renderActivityLogs() {
    const feed = document.getElementById('activity-feed-container');
    if (!feed) return;

    feed.innerHTML = this.logs.map(log => `
      <div class="log-item">
        <div>
          <span class="log-event-tag">${log.event_type || 'EVENT'}</span>
          <span style="margin-left:0.5rem;">${log.message || log.details}</span>
        </div>
        <span class="log-timestamp">${log.timestamp}</span>
      </div>
    `).join('');

    const btnRef = document.getElementById('btn-refresh-logs');
    if (btnRef) {
      btnRef.onclick = async () => {
        soundFx.playClick();
        await this.syncWithBackend();
      };
    }
  }

  setupScreenerQuiz() {
    const form = document.getElementById('screener-form');
    const resultBox = document.getElementById('screener-result');
    if (!form || !resultBox) return;

    form.onsubmit = async (e) => {
      e.preventDefault();
      soundFx.playClick();
      const payload = { q1: form.elements['q1'].value, q2: form.elements['q2'].value, q3: form.elements['q3'].value };
      const res = await fetch('/api/screener', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const data = await res.json();
      resultBox.classList.remove('hidden', 'eligible', 'ineligible');
      if (data.status === 'eligible') {
        soundFx.playSuccess();
        resultBox.classList.add('eligible');
        resultBox.innerHTML = `<h3>✓ ELIGIBLE FOR DONATION</h3><p>${data.message}</p>`;
      } else {
        resultBox.classList.add('ineligible');
        resultBox.innerHTML = `<h3>⚠️ TEMPORARY DEFERRAL</h3><p>${data.message}</p>`;
      }
    };
  }

  setupCompatibilityMatrix() {
    const btns = document.querySelectorAll('#matrix-type-buttons .blood-btn');
    btns.forEach(btn => {
      btn.onclick = () => {
        soundFx.playClick();
        btns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.renderCompatibilityView(btn.dataset.blood);
      };
    });
    this.renderFullCompatibilityTable();
  }

  renderCompatibilityView(bloodType) {
    const g = document.getElementById('can-give-tags');
    const r = document.getElementById('can-receive-tags');
    if (!g || !r) return;
    const rules = BLOOD_COMPATIBILITY[bloodType] || { giveTo: [], receiveFrom: [] };
    g.innerHTML = rules.giveTo.map(t => `<div class="blood-tag-large tag-emerald">${t}</div>`).join('');
    r.innerHTML = rules.receiveFrom.map(t => `<div class="blood-tag-large tag-cyan">${t}</div>`).join('');
  }

  renderFullCompatibilityTable() {
    const tbody = document.getElementById('matrix-table-body');
    if (!tbody) return;
    const types = ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'];
    tbody.innerHTML = types.map(rec => {
      const cells = types.map(don => {
        const ok = BLOOD_COMPATIBILITY[don]?.giveTo.includes(rec);
        return `<td class="${ok ? 'cell-yes' : 'cell-no'}">${ok ? '✓' : '—'}</td>`;
      }).join('');
      return `<tr><td><strong>${rec}</strong></td>${cells}</tr>`;
    }).join('');
  }

  setupAiChat() {
    const form = document.getElementById('chat-form');
    const input = document.getElementById('chat-input');
    const msgs = document.getElementById('chat-messages');
    if (!form || !input || !msgs) return;

    const handleSend = async (text) => {
      if (!text.trim()) return;
      soundFx.playClick();

      const userDiv = document.createElement('div');
      userDiv.className = 'message user-msg';
      userDiv.innerHTML = `<div class="msg-content">${text}</div>`;
      msgs.appendChild(userDiv);
      input.value = '';

      let reply = this.aiEngine.generateResponse(text);
      const res = await fetch('/api/ai', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query: text }) }).catch(() => {});
      if (res && res.ok) {
        const data = await res.json();
        if (data.response) reply = data.response;
      }

      setTimeout(() => {
        const botDiv = document.createElement('div');
        botDiv.className = 'message bot-msg';
        botDiv.innerHTML = `<div class="msg-content">${reply}</div>`;
        msgs.appendChild(botDiv);
        msgs.scrollTop = msgs.scrollHeight;
      }, 300);
    };

    form.onsubmit = (e) => { e.preventDefault(); handleSend(input.value); };
    document.querySelectorAll('.prompt-chip').forEach(chip => {
      chip.onclick = () => handleSend(chip.dataset.prompt);
    });
  }

  showEmergencyAlertToast(req) {
    soundFx.playSiren();

    const toast = document.getElementById('sms-toast');
    const toastMsg = document.getElementById('toast-message');
    const closeToast = document.getElementById('close-toast');
    const actionBtn = document.getElementById('toast-action');

    const patient = req.patient_name || req.patientName || 'Emergency Patient';
    const btype = req.blood_type || req.bloodType || 'O-';
    const units = req.units_needed || req.unitsNeeded || 2;
    const hosp = req.hospital_name || req.hospitalName || 'Metro Emergency Medical Center';

    if (toast && toastMsg) {
      toastMsg.innerHTML = `🚨 <strong>CRITICAL EMERGENCY BROADCAST LIVE</strong>: <strong>${units} units of ${btype} blood</strong> urgently requested for <strong>${patient}</strong> at ${hosp}!`;
      toast.classList.remove('hidden');

      if (closeToast) {
        closeToast.onclick = () => toast.classList.add('hidden');
      }

      if (actionBtn) {
        actionBtn.onclick = () => {
          toast.classList.add('hidden');
          this.switchTab('requests');
        };
      }
    }

    if (this.mapManager && this.mapManager.map) {
      const lat = parseFloat(req.lat) || CITIES[this.currentCity].lat;
      const lng = parseFloat(req.lng) || CITIES[this.currentCity].lng;
      this.mapManager.map.flyTo([lat, lng], 14, { duration: 1.2 });
    }
  }

  setupSosModal() {
    const modal = document.getElementById('modal-sos');
    const openBtns = [
      document.getElementById('btn-open-sos'),
      document.getElementById('btn-open-sos-2'),
      document.getElementById('btn-open-sos-home')
    ];
    const closeBtn = document.getElementById('close-sos-modal');
    const cancelBtn = document.getElementById('cancel-sos');
    const form = document.getElementById('sos-form');

    openBtns.forEach(b => { if (b) b.onclick = () => { soundFx.playClick(); modal.classList.remove('hidden'); }; });
    const closeModal = () => { soundFx.playClick(); modal.classList.add('hidden'); };
    if (closeBtn) closeBtn.onclick = closeModal;
    if (cancelBtn) cancelBtn.onclick = closeModal;

    if (form) {
      form.onsubmit = async (e) => {
        e.preventDefault();
        soundFx.playSiren();
        const payload = {
          patientName: document.getElementById('patient-name').value,
          bloodType: document.getElementById('required-blood').value,
          unitsNeeded: parseInt(document.getElementById('units-needed').value, 10),
          hospitalName: document.getElementById('target-hospital').value,
          city: this.currentCity,
          lat: CITIES[this.currentCity].lat,
          lng: CITIES[this.currentCity].lng,
          urgency: document.getElementById('urgency-level').value,
          phone: document.getElementById('contact-phone').value,
          notes: document.getElementById('additional-notes').value
        };

        let newReq = payload;
        try {
          const res = await fetch('/api/requests', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
          if (res.ok) {
            const data = await res.json();
            if (data.request) newReq = data.request;
          }
        } catch (err) {}

        await this.syncWithBackend();

        closeModal();
        this.switchTab('radar');
        this.showEmergencyAlertToast(newReq);
      };
    }
  }

  setupDemoBar() {
    const simSos = document.getElementById('demo-sim-sos');
    const simHosp = document.getElementById('demo-sim-hospital');
    const resetBtn = document.getElementById('demo-reset');

    if (simSos) simSos.onclick = () => this.simulator.runUrgentSosScenario();
    if (simHosp) simHosp.onclick = () => this.simulator.runHospitalDepletionScenario();
    if (resetBtn) resetBtn.onclick = () => this.simulator.resetData();
  }
}

// Bootstrap Application
document.addEventListener('DOMContentLoaded', () => {
  const app = new LifePulseApp();
  app.init();
});
