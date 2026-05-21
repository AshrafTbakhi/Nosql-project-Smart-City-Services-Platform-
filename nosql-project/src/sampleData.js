const locations = [
  { id: "loc-001", name: "Downtown", type: "district", latitude: 31.7683, longitude: 35.2137 },
  { id: "loc-002", name: "North Park", type: "neighborhood", latitude: 31.781, longitude: 35.218 },
  { id: "loc-003", name: "Central Market", type: "commercial_area", latitude: 31.776, longitude: 35.22 },
  { id: "loc-004", name: "University Quarter", type: "district", latitude: 31.789, longitude: 35.204 },
  { id: "loc-005", name: "South Gate", type: "neighborhood", latitude: 31.752, longitude: 35.209 }
];

const departments = [
  { id: "dep-001", name: "Sanitation Department", phone: "+972-2-555-1001" },
  { id: "dep-002", name: "Traffic Control Department", phone: "+972-2-555-1002" },
  { id: "dep-003", name: "Public Lighting Department", phone: "+972-2-555-1003" }
];

const services = [
  { id: "svc-001", name: "Waste Collection", issueType: "waste", departmentId: "dep-001" },
  { id: "svc-002", name: "Traffic Incident", issueType: "traffic", departmentId: "dep-002" },
  { id: "svc-003", name: "Street Lighting", issueType: "street_light", departmentId: "dep-003" },
  { id: "svc-004", name: "Road Maintenance", issueType: "road_damage", departmentId: "dep-002" }
];

const citizens = [
  {
    citizenId: "CIT-1001",
    name: "Maya Haddad",
    email: "maya@example.com",
    phone: "+972-50-111-1001",
    locationId: "loc-001",
    preferences: ["waste", "street_light"]
  },
  {
    citizenId: "CIT-1002",
    name: "Omar Nasser",
    email: "omar@example.com",
    phone: "+972-50-111-1002",
    locationId: "loc-002",
    preferences: ["traffic", "road_damage"]
  },
  {
    citizenId: "CIT-1003",
    name: "Lina Saleh",
    email: "lina@example.com",
    phone: "+972-50-111-1003",
    locationId: "loc-003",
    preferences: ["waste", "traffic"]
  },
  {
    citizenId: "CIT-1004",
    name: "Daniel Cohen",
    email: "daniel@example.com",
    phone: "+972-50-111-1004",
    locationId: "loc-004",
    preferences: ["street_light"]
  },
  {
    citizenId: "CIT-1005",
    name: "Sara Mansour",
    email: "sara@example.com",
    phone: "+972-50-111-1005",
    locationId: "loc-005",
    preferences: ["road_damage", "waste"]
  }
];

const serviceRequests = [
  {
    requestId: "REQ-2001",
    citizenId: "CIT-1001",
    serviceId: "svc-001",
    departmentId: "dep-001",
    locationId: "loc-001",
    issueType: "waste",
    title: "Overflowing public bin",
    description: "Waste bin near city hall needs urgent collection.",
    status: "resolved",
    priority: "high",
    createdAt: new Date("2026-05-12T08:15:00Z"),
    resolvedAt: new Date("2026-05-12T12:45:00Z"),
    responseMinutes: 270
  },
  {
    requestId: "REQ-2002",
    citizenId: "CIT-1002",
    serviceId: "svc-002",
    departmentId: "dep-002",
    locationId: "loc-002",
    issueType: "traffic",
    title: "Broken traffic signal",
    description: "Traffic light is stuck on red near North Park.",
    status: "in_progress",
    priority: "critical",
    createdAt: new Date("2026-05-13T06:40:00Z"),
    resolvedAt: null,
    responseMinutes: 95
  },
  {
    requestId: "REQ-2003",
    citizenId: "CIT-1003",
    serviceId: "svc-001",
    departmentId: "dep-001",
    locationId: "loc-003",
    issueType: "waste",
    title: "Illegal dumping",
    description: "Large bags dumped behind Central Market.",
    status: "open",
    priority: "medium",
    createdAt: new Date("2026-05-14T09:30:00Z"),
    resolvedAt: null,
    responseMinutes: 140
  },
  {
    requestId: "REQ-2004",
    citizenId: "CIT-1004",
    serviceId: "svc-003",
    departmentId: "dep-003",
    locationId: "loc-004",
    issueType: "street_light",
    title: "Street light outage",
    description: "Three lamps are off on the university road.",
    status: "resolved",
    priority: "medium",
    createdAt: new Date("2026-05-15T18:10:00Z"),
    resolvedAt: new Date("2026-05-16T01:10:00Z"),
    responseMinutes: 420
  },
  {
    requestId: "REQ-2005",
    citizenId: "CIT-1005",
    serviceId: "svc-004",
    departmentId: "dep-002",
    locationId: "loc-005",
    issueType: "road_damage",
    title: "Pothole at bus stop",
    description: "Deep pothole causes buses to swerve.",
    status: "in_progress",
    priority: "high",
    createdAt: new Date("2026-05-16T07:25:00Z"),
    resolvedAt: null,
    responseMinutes: 180
  }
];

const statusLogs = serviceRequests.flatMap((request) => {
  const logs = [
    {
      requestId: request.requestId,
      loggedAt: request.createdAt,
      status: "open",
      actor: "citizen",
      note: `Request submitted: ${request.title}`
    },
    {
      requestId: request.requestId,
      loggedAt: new Date(request.createdAt.getTime() + 45 * 60 * 1000),
      status: "assigned",
      actor: request.departmentId,
      note: "Assigned to responsible department"
    }
  ];

  if (request.status === "resolved") {
    logs.push({
      requestId: request.requestId,
      loggedAt: request.resolvedAt,
      status: "resolved",
      actor: request.departmentId,
      note: "Issue resolved and citizen notified"
    });
  } else {
    logs.push({
      requestId: request.requestId,
      loggedAt: new Date(request.createdAt.getTime() + request.responseMinutes * 60 * 1000),
      status: request.status,
      actor: request.departmentId,
      note: "Work update recorded by department"
    });
  }

  return logs;
});

module.exports = {
  locations,
  departments,
  services,
  citizens,
  serviceRequests,
  statusLogs
};
