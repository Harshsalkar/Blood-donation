/* ==========================================================================
   LIFEPULSE - MOCK DATA & STORAGE LAYER
   Provides rich default datasets for cities, hospitals, requests, and donors.
   ========================================================================== */

export const CITIES = {
  mumbai: { name: 'Mumbai Metro', lat: 19.0760, lng: 72.8777, zoom: 12 },
  delhi: { name: 'Delhi NCR', lat: 28.6139, lng: 77.2090, zoom: 12 },
  bangalore: { name: 'Bengaluru Tech Hub', lat: 12.9716, lng: 77.5946, zoom: 12 },
  ny: { name: 'New York Metro', lat: 40.7128, lng: -74.0060, zoom: 12 }
};

export const INITIAL_HOSPITALS = [
  {
    id: 'hosp-1',
    name: 'Metro Emergency Medical Center',
    city: 'mumbai',
    lat: 19.0825,
    lng: 72.8800,
    address: 'Bandra-Kurla Complex, Mumbai',
    phone: '+91 22 5551 9000',
    stock: { 'O-': 2, 'O+': 18, 'A-': 4, 'A+': 22, 'B-': 1, 'B+': 15, 'AB-': 3, 'AB+': 9 }
  },
  {
    id: 'hosp-2',
    name: 'St. Jude Blood Bank & Research Institute',
    city: 'mumbai',
    lat: 19.0550,
    lng: 72.8320,
    address: 'Hill Road, Bandra West, Mumbai',
    phone: '+91 22 5552 4100',
    stock: { 'O-': 8, 'O+': 25, 'A-': 6, 'A+': 30, 'B-': 5, 'B+': 28, 'AB-': 4, 'AB+': 12 }
  },
  {
    id: 'hosp-3',
    name: 'Apex Trauma & Critical Care Center',
    city: 'mumbai',
    lat: 19.1100,
    lng: 72.9050,
    address: 'Powai Central, Mumbai',
    phone: '+91 22 5558 7722',
    stock: { 'O-': 1, 'O+': 9, 'A-': 2, 'A+': 14, 'B-': 0, 'B+': 8, 'AB-': 1, 'AB+': 4 }
  },
  {
    id: 'hosp-4',
    name: 'Delhi AIIMS Emergency Wing',
    city: 'delhi',
    lat: 28.5672,
    lng: 77.2100,
    address: 'Ansari Nagar, New Delhi',
    phone: '+91 11 2658 8500',
    stock: { 'O-': 3, 'O+': 40, 'A-': 5, 'A+': 35, 'B-': 2, 'B+': 45, 'AB-': 2, 'AB+': 18 }
  },
  {
    id: 'hosp-5',
    name: 'Manipal Emergency & Transfusion Center',
    city: 'bangalore',
    lat: 12.9592,
    lng: 77.6433,
    address: 'HAL Airport Road, Bengaluru',
    phone: '+91 80 2502 4444',
    stock: { 'O-': 4, 'O+': 22, 'A-': 3, 'A+': 19, 'B-': 3, 'B+': 31, 'AB-': 2, 'AB+': 10 }
  }
];

export const INITIAL_REQUESTS = [
  {
    id: 'req-101',
    patientName: 'Priya Sharma (ICU Bed 14)',
    bloodType: 'O-',
    unitsNeeded: 3,
    unitsFulfilled: 1,
    hospitalName: 'Metro Emergency Medical Center',
    city: 'mumbai',
    lat: 19.0810,
    lng: 72.8790,
    urgency: 'CRITICAL',
    phone: '+91 98200 11223',
    timeAgo: '12 mins ago',
    notes: 'Severe trauma recovery, universal donor urgently required.'
  },
  {
    id: 'req-102',
    patientName: 'Rahul Verma (Cardiac Surgery)',
    bloodType: 'A-',
    unitsNeeded: 2,
    unitsFulfilled: 0,
    hospitalName: 'Apex Trauma & Critical Care Center',
    city: 'mumbai',
    lat: 19.1080,
    lng: 72.9020,
    urgency: 'URGENT',
    phone: '+91 98190 44556',
    timeAgo: '45 mins ago',
    notes: 'Open heart bypass surgery scheduled at 2:30 PM.'
  },
  {
    id: 'req-103',
    patientName: 'Vikram Mehta (Thalassemia Care)',
    bloodType: 'B+',
    unitsNeeded: 2,
    unitsFulfilled: 2,
    hospitalName: 'St. Jude Blood Bank',
    city: 'mumbai',
    lat: 19.0560,
    lng: 72.8350,
    urgency: 'MODERATE',
    phone: '+91 98330 77889',
    timeAgo: '2 hours ago',
    notes: 'Routine monthly blood transfusion required.'
  }
];

export const INITIAL_DONORS = [
  {
    id: 'dnr-201',
    name: 'Alex Morgan',
    bloodType: 'O-',
    city: 'mumbai',
    lat: 19.0790,
    lng: 72.8720,
    phone: '+91 98765 43210',
    distanceKm: 1.2,
    eligible: true,
    lastDonatedDaysAgo: 95,
    donationsCount: 8,
    livesSaved: 24
  },
  {
    id: 'dnr-202',
    name: 'Rohan Gupta',
    bloodType: 'O-',
    city: 'mumbai',
    lat: 19.0880,
    lng: 72.8850,
    phone: '+91 98765 11223',
    distanceKm: 2.4,
    eligible: true,
    lastDonatedDaysAgo: 120,
    donationsCount: 5,
    livesSaved: 15
  },
  {
    id: 'dnr-203',
    name: 'Dr. Ananya Deshmukh',
    bloodType: 'A-',
    city: 'mumbai',
    lat: 19.1020,
    lng: 72.8980,
    phone: '+91 98211 99887',
    distanceKm: 3.1,
    eligible: true,
    lastDonatedDaysAgo: 70,
    donationsCount: 12,
    livesSaved: 36
  },
  {
    id: 'dnr-204',
    name: 'David Miller',
    bloodType: 'B+',
    city: 'mumbai',
    lat: 19.0620,
    lng: 72.8410,
    phone: '+91 98111 22334',
    distanceKm: 4.5,
    eligible: true,
    lastDonatedDaysAgo: 180,
    donationsCount: 3,
    livesSaved: 9
  },
  {
    id: 'dnr-205',
    name: 'Siddharth Nair',
    bloodType: 'AB+',
    city: 'mumbai',
    lat: 19.0710,
    lng: 72.8650,
    phone: '+91 98922 33445',
    distanceKm: 2.8,
    eligible: true,
    lastDonatedDaysAgo: 60,
    donationsCount: 6,
    livesSaved: 18
  }
];

/* Persistence helpers */
export function getStoredData(key, fallback) {
  try {
    const item = localStorage.getItem(`lifepulse_${key}`);
    return item ? JSON.parse(item) : fallback;
  } catch (e) {
    return fallback;
  }
}

export function saveStoredData(key, data) {
  try {
    localStorage.setItem(`lifepulse_${key}`, JSON.stringify(data));
  } catch (e) {
    console.error('Failed to save to localStorage:', e);
  }
}
