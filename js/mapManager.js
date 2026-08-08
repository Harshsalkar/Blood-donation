/* ==========================================================================
   LIFEPULSE - LEAFLET MAP MANAGER
   Manages interactive geolocation radar, pulsing emergency pins,
   donor locations, and hospital inventory popups.
   ========================================================================== */

import { CITIES } from './mockData.js';
import { isCompatible } from './compatibility.js';

export class MapManager {
  constructor(containerId) {
    this.containerId = containerId;
    this.map = null;
    this.markersGroup = null;
    this.radiusCircle = null;
    this.currentCityKey = 'mumbai';
    this.radiusKm = 10;
    this.selectedBloodFilter = 'ALL';
    this.onMarkerActionCallback = null;
  }

  init(initialCityKey = 'mumbai') {
    const city = CITIES[initialCityKey] || CITIES.mumbai;
    this.currentCityKey = initialCityKey;

    if (!document.getElementById(this.containerId)) return;

    // Initialize Leaflet map
    this.map = L.map(this.containerId).setView([city.lat, city.lng], city.zoom);

    const initialTheme = localStorage.getItem('lifepulse_theme') || 'dark';
    this.updateTileTheme(initialTheme);

    this.markersGroup = L.layerGroup().addTo(this.map);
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
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/">CARTO</a>',
      subdomains: 'abcd',
      maxZoom: 19
    }).addTo(this.map);
  }

  setCity(cityKey) {
    const city = CITIES[cityKey];
    if (city && this.map) {
      this.currentCityKey = cityKey;
      this.map.flyTo([city.lat, city.lng], city.zoom, { duration: 1.5 });
    }
  }

  setRadius(radiusKm) {
    this.radiusKm = radiusKm;
    this.drawRadiusCircle();
  }

  setBloodFilter(type) {
    this.selectedBloodFilter = type;
  }

  drawRadiusCircle() {
    if (!this.map) return;
    const city = CITIES[this.currentCityKey];

    if (this.radiusCircle) {
      this.map.removeLayer(this.radiusCircle);
    }

    this.radiusCircle = L.circle([city.lat, city.lng], {
      color: '#E63946',
      fillColor: '#E63946',
      fillOpacity: 0.08,
      radius: this.radiusKm * 1000
    }).addTo(this.map);
  }

  renderMarkers(requests = [], donors = [], hospitals = []) {
    if (!this.markersGroup) return;
    this.markersGroup.clearLayers();

    // 1. Render Active Emergency Requests (Pulsing Red Markers)
    requests.forEach(req => {
      if (this.selectedBloodFilter !== 'ALL' && req.bloodType !== this.selectedBloodFilter) {
        return;
      }

      const icon = L.divIcon({
        className: 'custom-marker-wrapper',
        html: `<div class="custom-leaflet-marker marker-sos" style="width:36px;height:36px;">🚨</div>`,
        iconSize: [36, 36],
        iconAnchor: [18, 18]
      });

      const marker = L.marker([req.lat, req.lng], { icon }).addTo(this.markersGroup);

      const popupHtml = `
        <div style="padding:0.4rem; font-family:sans-serif;">
          <div style="background:#E63946; color:#fff; padding:0.2rem 0.5rem; border-radius:4px; font-weight:bold; font-size:0.75rem; display:inline-block; margin-bottom:0.3rem;">
            🚨 EMERGENCY ALERT
          </div>
          <h4 style="margin:0 0 0.2rem 0; font-size:1rem; color:#fff;">${req.patientName}</h4>
          <p style="margin:0; font-size:0.85rem; color:#94A3B8;">Needed: <strong style="color:#E63946;">${req.unitsNeeded} Units of ${req.bloodType}</strong></p>
          <p style="margin:0.2rem 0 0.5rem 0; font-size:0.8rem; color:#64748B;">📍 ${req.hospitalName}</p>
          <button class="btn btn-sm btn-sos map-action-btn" data-action="respond-sos" data-id="${req.id}" style="width:100%; font-size:0.8rem; padding:0.4rem;">
            Respond & Donate
          </button>
        </div>
      `;

      marker.bindPopup(popupHtml);
    });

    // 2. Render Verified Available Donors (Green Markers)
    donors.forEach(donor => {
      if (this.selectedBloodFilter !== 'ALL' && !isCompatible(donor.bloodType, this.selectedBloodFilter)) {
        return;
      }

      const icon = L.divIcon({
        className: 'custom-marker-wrapper',
        html: `<div class="custom-leaflet-marker marker-donor" style="width:30px;height:30px;">${donor.bloodType}</div>`,
        iconSize: [30, 30],
        iconAnchor: [15, 15]
      });

      const marker = L.marker([donor.lat, donor.lng], { icon }).addTo(this.markersGroup);

      const popupHtml = `
        <div style="padding:0.4rem; font-family:sans-serif;">
          <div style="background:#10B981; color:#fff; padding:0.2rem 0.5rem; border-radius:4px; font-weight:bold; font-size:0.75rem; display:inline-block; margin-bottom:0.3rem;">
            VERIFIED DONOR
          </div>
          <h4 style="margin:0 0 0.2rem 0; font-size:0.95rem; color:#fff;">${donor.name}</h4>
          <p style="margin:0; font-size:0.85rem; color:#94A3B8;">Blood Group: <strong style="color:#10B981;">${donor.bloodType}</strong> (${donor.distanceKm} km away)</p>
          <p style="margin:0.2rem 0 0.5rem 0; font-size:0.8rem; color:#64748B;">⭐ ${donor.donationsCount} Donations | ${donor.livesSaved} Lives Saved</p>
          <button class="btn btn-sm btn-primary map-action-btn" data-action="call-donor" data-phone="${donor.phone}" style="width:100%; font-size:0.8rem; padding:0.4rem;">
            📞 Call / Notify Donor
          </button>
        </div>
      `;

      marker.bindPopup(popupHtml);
    });

    // 3. Render Partner Hospitals (Blue Markers)
    hospitals.forEach(hosp => {
      const icon = L.divIcon({
        className: 'custom-marker-wrapper',
        html: `<div class="custom-leaflet-marker marker-hospital" style="width:32px;height:32px;">🏥</div>`,
        iconSize: [32, 32],
        iconAnchor: [16, 16]
      });

      const marker = L.marker([hosp.lat, hosp.lng], { icon }).addTo(this.markersGroup);

      const oMinusStock = hosp.stock['O-'] || 0;
      const popupHtml = `
        <div style="padding:0.4rem; font-family:sans-serif;">
          <div style="background:#38BDF8; color:#0B0F19; padding:0.2rem 0.5rem; border-radius:4px; font-weight:bold; font-size:0.75rem; display:inline-block; margin-bottom:0.3rem;">
            HOSPITAL BLOOD BANK
          </div>
          <h4 style="margin:0 0 0.2rem 0; font-size:0.95rem; color:#fff;">${hosp.name}</h4>
          <p style="margin:0; font-size:0.85rem; color:#94A3B8;">O- Reserve: <strong style="${oMinusStock < 3 ? 'color:#F87171;' : 'color:#10B981;'}">${oMinusStock} Units</strong></p>
          <p style="margin:0.2rem 0 0.5rem 0; font-size:0.8rem; color:#64748B;">📍 ${hosp.address}</p>
          <button class="btn btn-sm btn-secondary map-action-btn" data-action="view-hospital" data-id="${hosp.id}" style="width:100%; font-size:0.8rem; padding:0.4rem;">
            View Full Inventory
          </button>
        </div>
      `;

      marker.bindPopup(popupHtml);
    });

    this.drawRadiusCircle();
  }
}
