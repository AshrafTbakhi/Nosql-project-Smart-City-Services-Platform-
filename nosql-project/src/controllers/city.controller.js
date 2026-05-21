const {
  citizens,
  departments,
  locations,
  serviceRequests,
  services,
  sessions,
  frequentLocationViews
} = require("../mock/seedSmartCityData");
const { getCitizenNetwork } = require("../services/cityGraph.service");

async function handleApi(req, res, url) {
  const method = req.method || "GET";
  const path = url.pathname;

  if (method === "GET" && path === "/api/health") {
    sendJson(res, 200, {
      status: "ok",
      databases: ["MongoDB", "Cassandra", "Neo4j", "Redis"],
      mode: "prototype/mock"
    });
    return;
  }

  if (method === "GET" && path === "/api/citizens") {
    sendJson(res, 200, citizens);
    return;
  }

  if (method === "GET" && path === "/api/locations") {
    sendJson(res, 200, locations);
    return;
  }

  if (method === "POST" && path === "/api/citizens") {
    const body = await readJson(req);
    const citizen = {
      id: `cit-${citizens.length + 1}`,
      name: body.name,
      email: body.email,
      phone: body.phone || "",
      locationId: body.locationId,
      preferences: body.preferences || { language: "Arabic", channels: ["SMS"] }
    };
    citizens.push(citizen);
    sendJson(res, 201, citizen);
    return;
  }

  if (method === "GET" && path === "/api/requests") {
    sendJson(res, 200, serviceRequests);
    return;
  }

  if (method === "POST" && path === "/api/requests") {
    const body = await readJson(req);
    const request = {
      id: `req-${serviceRequests.length + 1}`,
      citizenId: body.citizenId,
      serviceId: body.serviceId,
      locationId: body.locationId,
      departmentId: body.departmentId,
      title: body.title,
      description: body.description || "",
      status: "Submitted",
      priority: body.priority || "Medium",
      createdAt: new Date().toISOString(),
      resolvedAt: null,
      updates: [{ status: "Submitted", at: new Date().toISOString(), note: "Citizen report created" }]
    };
    serviceRequests.push(request);
    incrementLocationView(request.locationId);
    sendJson(res, 201, request);
    return;
  }

  const statusMatch = path.match(/^\/api\/requests\/([^/]+)\/status$/);
  if (method === "PATCH" && statusMatch) {
    const request = serviceRequests.find((item) => item.id === statusMatch[1]);
    if (!request) {
      sendJson(res, 404, { error: "Request not found" });
      return;
    }
    const body = await readJson(req);
    request.status = body.status || request.status;
    request.resolvedAt = request.status === "Resolved" ? new Date().toISOString() : request.resolvedAt;
    request.updates.push({
      status: request.status,
      at: new Date().toISOString(),
      note: body.note || "Status updated"
    });
    sendJson(res, 200, request);
    return;
  }

  if (method === "GET" && path === "/api/analytics") {
    sendJson(res, 200, getAnalytics());
    return;
  }

  const graphMatch = path.match(/^\/api\/graph\/citizen\/([^/]+)$/);
  if (method === "GET" && graphMatch) {
    sendJson(res, 200, getCitizenNetwork(graphMatch[1]));
    return;
  }

  sendJson(res, 404, { error: "API route not found" });
}

function getAnalytics() {
  return {
    mostReportedIssues: countBy(serviceRequests, "serviceId").map((item) => ({
      service: services.find((service) => service.id === item.key)?.name || item.key,
      count: item.count
    })),
    busiestAreas: countBy(serviceRequests, "locationId").map((item) => ({
      location: formatLocationName(locations.find((location) => location.id === item.key)) || item.key,
      count: item.count
    })),
    averageResponseHours: averageResolvedHours(),
    activeSessions: sessions.length,
    cachedHotLocations: [...frequentLocationViews].sort((a, b) => b.views - a.views)
  };
}

function countBy(items, field) {
  const counts = new Map();
  for (const item of items) {
    counts.set(item[field], (counts.get(item[field]) || 0) + 1);
  }
  return [...counts.entries()]
    .map(([key, count]) => ({ key, count }))
    .sort((a, b) => b.count - a.count);
}

function averageResolvedHours() {
  const resolved = serviceRequests.filter((request) => request.createdAt && request.resolvedAt);
  if (!resolved.length) return 0;

  const totalHours = resolved.reduce((sum, request) => {
    const created = new Date(request.createdAt).getTime();
    const resolvedAt = new Date(request.resolvedAt).getTime();
    return sum + (resolvedAt - created) / 36e5;
  }, 0);

  return Number((totalHours / resolved.length).toFixed(2));
}

function incrementLocationView(locationId) {
  const cached = frequentLocationViews.find((item) => item.locationId === locationId);
  if (cached) cached.views += 1;
}

function formatLocationName(location) {
  if (!location) return "";
  return location.arabicName ? `${location.arabicName} / ${location.name}` : location.name;
}

function readJson(req) {
  return new Promise((resolve) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
    });
    req.on("end", () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        resolve({});
      }
    });
  });
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(payload, null, 2));
}

module.exports = { handleApi, getAnalytics };
