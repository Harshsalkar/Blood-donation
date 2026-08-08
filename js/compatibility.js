/* ==========================================================================
   LIFEPULSE - BLOOD COMPATIBILITY LOGIC
   Rule set for Universal Donors (O-), Universal Recipients (AB+),
   and precise Rh-factor compatibility.
   ========================================================================== */

export const BLOOD_COMPATIBILITY = {
  'O-': {
    giveTo: ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'], // Universal Donor
    receiveFrom: ['O-']
  },
  'O+': {
    giveTo: ['O+', 'A+', 'B+', 'AB+'],
    receiveFrom: ['O-', 'O+']
  },
  'A-': {
    giveTo: ['A-', 'A+', 'AB-', 'AB+'],
    receiveFrom: ['O-', 'A-']
  },
  'A+': {
    giveTo: ['A+', 'AB+'],
    receiveFrom: ['O-', 'O+', 'A-', 'A+']
  },
  'B-': {
    giveTo: ['B-', 'B+', 'AB-', 'AB+'],
    receiveFrom: ['O-', 'B-']
  },
  'B+': {
    giveTo: ['B+', 'AB+'],
    receiveFrom: ['O-', 'O+', 'B-', 'B+']
  },
  'AB-': {
    giveTo: ['AB-', 'AB+'],
    receiveFrom: ['O-', 'A-', 'B-', 'AB-']
  },
  'AB+': {
    giveTo: ['AB+'],
    receiveFrom: ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'] // Universal Recipient
  }
};

/**
 * Checks if donorType can safely donate blood to recipientType
 */
export function isCompatible(donorType, recipientType) {
  if (!donorType || !recipientType) return false;
  const rules = BLOOD_COMPATIBILITY[donorType];
  return rules ? rules.giveTo.includes(recipientType) : false;
}

/**
 * Returns array of blood types compatible for a given target type
 */
export function getCompatibleDonors(recipientType) {
  const rules = BLOOD_COMPATIBILITY[recipientType];
  return rules ? rules.receiveFrom : [];
}

export function getCompatibleRecipients(donorType) {
  const rules = BLOOD_COMPATIBILITY[donorType];
  return rules ? rules.giveTo : [];
}
