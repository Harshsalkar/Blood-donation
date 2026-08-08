/* ==========================================================================
   LIFEPULSE - AI KNOWLEDGE ASSISTANT
   Smart knowledge engine answering medical eligibility queries,
   compatibility rules, donor prep guidelines, and emergency workflow.
   ========================================================================== */

export class AiBotEngine {
  constructor() {
    this.knowledgeBase = [
      {
        keywords: ['eligible', 'eligibility', 'can i donate', 'weight', 'age'],
        response: `<strong>Donor Eligibility Guidelines:</strong><br>
        • <strong>Age:</strong> Must be between 18 and 65 years old.<br>
        • <strong>Weight:</strong> Minimum 50 kg (110 lbs).<br>
        • <strong>Interval:</strong> At least 56 days (8 weeks) between whole blood donations.<br>
        • <strong>Health:</strong> Free of cold, flu, or active infections on donation day.`
      },
      {
        keywords: ['universal', 'o negative', 'o-', 'o+'],
        response: `<strong>Universal Blood Group Facts:</strong><br>
        • <strong>O Negative (O-)</strong> is the universal donor type. Its red blood cells can be safely given to patients of ANY blood group (A, B, AB, O).<br>
        • <strong>AB Positive (AB+)</strong> is the universal recipient type, meaning AB+ patients can receive blood from any group during emergencies.`
      },
      {
        keywords: ['prepare', 'before donating', 'eat', 'drink', 'water'],
        response: `<strong>Pre-Donation Checklist:</strong><br>
        1. 💧 Drink 500ml (2 cups) of water or fruit juice before donating.<br>
        2. 🥗 Eat a healthy, iron-rich meal 2–3 hours prior (avoid fatty foods).<br>
        3. 😴 Get a solid 7-8 hours of sleep the night before.<br>
        4. 🪪 Bring a valid Photo ID or your LifePulse Digital Donor Pass.`
      },
      {
        keywords: ['emergency', 'dispatch', 'sos', 'how it works', 'flow'],
        response: `<strong>LifePulse Emergency Workflow:</strong><br>
        1. 🚨 <strong>SOS Broadcast:</strong> Patient or hospital submits emergency request specifying blood type & units.<br>
        2. 🛰️ <strong>Geo-Matching:</strong> LifePulse calculates donor proximity & Rh-compatibility within 10km.<br>
        3. 📲 <strong>Instant Alert:</strong> SMS & push notifications are sent to eligible donors.<br>
        4. 🩸 <strong>Fulfillment:</strong> Donors accept, route to hospital, and complete donation!`
      },
      {
        keywords: ['tattoo', 'piercing', 'medication', 'surgery'],
        response: `<strong>Temporary Deferrals:</strong><br>
        • <strong>Tattoo/Piercing:</strong> Wait 4 months after getting a tattoo or piercing.<br>
        • <strong>Antibiotics:</strong> Wait 7 days after completing course of antibiotics.<br>
        • <strong>Minor Surgery:</strong> Wait 4 to 8 weeks depending on recovery.`
      }
    ];
  }

  generateResponse(query) {
    const qLower = query.toLowerCase().trim();

    for (const item of this.knowledgeBase) {
      if (item.keywords.some(kw => qLower.includes(kw))) {
        return item.response;
      }
    }

    // Default intelligent fall-through response
    return `LifePulse AI: Regarding "<em>${query}</em>", blood donation requires meeting standard safety guidelines (Age 18-65, >50kg, 56-day gap between donations). If you have specific medical conditions, please check our <strong>Donor Health & Screener</strong> tab or consult a physician at your nearest blood bank.`;
  }
}
