const citizens = [
  {
    id: "cit-1",
    name: "Ahmad Nasser",
    email: "ahmad@example.com",
    phone: "+970599111222",
    locationId: "loc-1",
    preferences: { language: "Arabic", channels: ["SMS", "Email"], topics: ["Waste", "Traffic"] }
  },
  {
    id: "cit-2",
    name: "Mariam Saleh",
    email: "mariam@example.com",
    phone: "+970599333444",
    locationId: "loc-2",
    preferences: { language: "Arabic", channels: ["App"], topics: ["Street Lights"] }
  },
  {
    id: "cit-3",
    name: "Yousef Khalil",
    email: "yousef@example.com",
    phone: "+970599555666",
    locationId: "loc-3",
    preferences: { language: "English", channels: ["Email"], topics: ["Traffic"] }
  }
];

const locations = [
  { id: "loc-1", name: "Old City - Hebron", arabicName: "البلدة القديمة", zone: "Central Hebron", coordinates: { lat: 31.5246, lng: 35.1099 } },
  { id: "loc-2", name: "Ein Sara", arabicName: "عين سارة", zone: "Central Hebron", coordinates: { lat: 31.5402, lng: 35.1008 } },
  { id: "loc-3", name: "Al-Haras", arabicName: "الحرس", zone: "Hebron City", coordinates: { lat: 31.5327, lng: 35.0966 } },
  { id: "loc-4", name: "Ras Al-Joura", arabicName: "راس الجورة", zone: "Northern Hebron", coordinates: { lat: 31.5463, lng: 35.0982 } },
  { id: "loc-5", name: "Al-Salam Street", arabicName: "شارع السلام", zone: "Hebron City", coordinates: { lat: 31.5298, lng: 35.1034 } },
  { id: "loc-6", name: "Halhul", arabicName: "حلحول", zone: "North Hebron Governorate", coordinates: { lat: 31.5803, lng: 35.1016 } },
  { id: "loc-7", name: "Kharas", arabicName: "خراس", zone: "Northwest Hebron Governorate", coordinates: { lat: 31.6128, lng: 35.0436 } },
  { id: "loc-8", name: "Dura", arabicName: "دورا", zone: "Southwest Hebron Governorate", coordinates: { lat: 31.5078, lng: 35.0293 } },
  { id: "loc-9", name: "Surif", arabicName: "صوريف", zone: "Northwest Hebron Governorate", coordinates: { lat: 31.6508, lng: 35.0646 } },
  { id: "loc-10", name: "Al-Fawwar Camp", arabicName: "مخيم الفوار", zone: "South Hebron Governorate", coordinates: { lat: 31.4774, lng: 35.0714 } },
  { id: "loc-11", name: "Yatta", arabicName: "يطا", zone: "South Hebron Governorate", coordinates: { lat: 31.4459, lng: 35.0938 } },
  { id: "loc-12", name: "As-Samu", arabicName: "السموع", zone: "South Hebron Governorate", coordinates: { lat: 31.3967, lng: 35.0668 } },
  { id: "loc-13", name: "Hawooz", arabicName: "حاووز", zone: "Hebron City", coordinates: { lat: 31.5361, lng: 35.0949 } },
  { id: "loc-14", name: "Tahrir Roundabout", arabicName: "دوار التحرير", zone: "Hebron City", coordinates: { lat: 31.5322, lng: 35.0991 } },
  { id: "loc-15", name: "Dura Manara", arabicName: "دورا منارة", zone: "Dura Area", coordinates: { lat: 31.5086, lng: 35.0314 } }
];

const services = [
  { id: "srv-1", name: "Waste Collection", category: "Environment" },
  { id: "srv-2", name: "Traffic Congestion", category: "Mobility" },
  { id: "srv-3", name: "Street Lights", category: "Infrastructure" }
];

const departments = [
  { id: "dep-1", name: "Environment Department", serviceIds: ["srv-1"] },
  { id: "dep-2", name: "Traffic Department", serviceIds: ["srv-2"] },
  { id: "dep-3", name: "Infrastructure Department", serviceIds: ["srv-3"] }
];

const serviceRequests = [
  {
    id: "req-1",
    citizenId: "cit-1",
    serviceId: "srv-1",
    locationId: "loc-1",
    departmentId: "dep-1",
    title: "Overflowing waste container in Old City",
    description: "Waste container near the market has not been collected for two days.",
    status: "Resolved",
    priority: "High",
    createdAt: "2026-04-01T08:30:00.000Z",
    resolvedAt: "2026-04-01T16:30:00.000Z",
    updates: [
      { status: "Submitted", at: "2026-04-01T08:30:00.000Z", note: "Report received" },
      { status: "In Progress", at: "2026-04-01T10:00:00.000Z", note: "Team assigned" },
      { status: "Resolved", at: "2026-04-01T16:30:00.000Z", note: "Container collected" }
    ]
  },
  {
    id: "req-2",
    citizenId: "cit-2",
    serviceId: "srv-3",
    locationId: "loc-2",
    departmentId: "dep-3",
    title: "Street light outage in Ein Sara",
    description: "Three street lights are down on a busy section of Ein Sara.",
    status: "In Progress",
    priority: "Medium",
    createdAt: "2026-04-03T18:15:00.000Z",
    resolvedAt: null,
    updates: [
      { status: "Submitted", at: "2026-04-03T18:15:00.000Z", note: "Report received" },
      { status: "In Progress", at: "2026-04-04T08:00:00.000Z", note: "Maintenance scheduled" }
    ]
  },
  {
    id: "req-3",
    citizenId: "cit-3",
    serviceId: "srv-2",
    locationId: "loc-3",
    departmentId: "dep-2",
    title: "Heavy traffic near Al-Haras",
    description: "Congestion during morning school and work movement.",
    status: "Resolved",
    priority: "High",
    createdAt: "2026-04-05T06:45:00.000Z",
    resolvedAt: "2026-04-05T09:15:00.000Z",
    updates: [
      { status: "Submitted", at: "2026-04-05T06:45:00.000Z", note: "Report received" },
      { status: "Resolved", at: "2026-04-05T09:15:00.000Z", note: "Traffic patrol redirected vehicles" }
    ]
  },
  {
    id: "req-4",
    citizenId: "cit-1",
    serviceId: "srv-2",
    departmentId: "dep-2",
    locationId: "loc-14",
    title: "Traffic signal timing issue at Tahrir Roundabout",
    description: "Green signal is too short during rush hour.",
    status: "Submitted",
    priority: "Medium",
    createdAt: "2026-04-07T13:20:00.000Z",
    resolvedAt: null,
    updates: [{ status: "Submitted", at: "2026-04-07T13:20:00.000Z", note: "Report received" }]
  }
];

const sessions = [
  { sessionId: "sess-1001", citizenId: "cit-1", ttlSeconds: 1800 },
  { sessionId: "sess-1002", citizenId: "cit-2", ttlSeconds: 1800 }
];

const frequentLocationViews = [
  { locationId: "loc-1", name: "البلدة القديمة / Old City - Hebron", views: 124 },
  { locationId: "loc-2", name: "عين سارة / Ein Sara", views: 96 },
  { locationId: "loc-14", name: "دوار التحرير / Tahrir Roundabout", views: 88 },
  { locationId: "loc-4", name: "راس الجورة / Ras Al-Joura", views: 82 },
  { locationId: "loc-8", name: "دورا / Dura", views: 75 },
  { locationId: "loc-11", name: "يطا / Yatta", views: 64 }
];

module.exports = {
  citizens,
  departments,
  locations,
  serviceRequests,
  services,
  sessions,
  frequentLocationViews
};
