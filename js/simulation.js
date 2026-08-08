/* ==========================================================================
   LIFEPULSE - HACKATHON DEMO SIMULATOR
   1-Click automation scripts for hackathon judging & live presentations.
   ========================================================================== */

import { soundFx } from './sound.js';

export class SimulationRunner {
  constructor(appInstance) {
    this.app = appInstance;
  }

  runUrgentSosScenario() {
    soundFx.playSiren();

    // 1. Create a simulated urgent O- emergency request
    const simReq = {
      id: `req-sim-${Date.now()}`,
      patientName: 'Karan Patel (ICU Trauma Bay 1)',
      bloodType: 'O-',
      unitsNeeded: 2,
      unitsFulfilled: 0,
      hospitalName: 'Metro Emergency Medical Center',
      city: 'mumbai',
      lat: 19.0825,
      lng: 72.8800,
      urgency: 'CRITICAL',
      phone: '+91 98200 99887',
      timeAgo: 'Just now',
      notes: 'Hemorrhagic shock. Universal O- donor urgently required within 30 mins.'
    };

    // Add request to app state
    this.app.requests.unshift(simReq);
    this.app.saveData();

    // 2. Switch to Map tab and filter O-
    this.app.switchTab('radar');
    this.app.mapManager.setBloodFilter('O-');
    this.app.renderAll();

    // 3. Trigger SMS Toast alert simulation for volunteer donor
    setTimeout(() => {
      const toast = document.getElementById('sms-toast');
      const toastMsg = document.getElementById('toast-message');
      if (toast && toastMsg) {
        toastMsg.innerHTML = `🚨 <strong>CRITICAL MATCH ALERT</strong>: 2 units of <strong>O- blood</strong> urgently needed at Metro Emergency Center! You are matched as a nearby eligible donor (1.2 km away).`;
        toast.classList.remove('hidden');

        // Bind action
        const actionBtn = document.getElementById('toast-action');
        if (actionBtn) {
          actionBtn.onclick = () => {
            toast.classList.add('hidden');
            this.fulfillRequest(simReq.id);
          };
        }
      }
    }, 800);
  }

  runHospitalDepletionScenario() {
    soundFx.playSiren();

    // Deplete O- and A- stock for Metro hospital to 0
    const hosp = this.app.hospitals.find(h => h.id === 'hosp-1');
    if (hosp) {
      hosp.stock['O-'] = 0;
      hosp.stock['A-'] = 0;
      this.app.saveData();
    }

    // Switch to Inventory tab
    this.app.switchTab('inventory');
    this.app.renderAll();

    setTimeout(() => {
      alert('⚠️ CRITICAL HOSPITAL STOCK WARNING!\n\nMetro Emergency Center reserve for O- and A- has reached 0 UNITS!\nAutomated inter-hospital dispatch recommended.');
    }, 400);
  }

  fulfillRequest(reqId) {
    const req = this.app.requests.find(r => r.id === reqId);
    if (req) {
      req.unitsFulfilled = req.unitsNeeded;
      this.app.saveData();
      this.app.renderAll();

      soundFx.playSuccess();

      // Trigger Confetti Celebration!
      if (window.confetti) {
        window.confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 }
        });
      }
    }
  }

  resetData() {
    localStorage.clear();
    soundFx.playClick();
    location.reload();
  }
}
