const express = require("express");
const {
  connectMongo,
  connectRedis,
  connectNeo4j,
  connectCassandra,
  ensureCassandraSchema
} = require("./db");
const {
  citizens: sampleCitizens,
  serviceRequests: sampleServiceRequests,
  locations,
  services,
  departments
} = require("./sampleData");

const app = express();
const port = Number(process.env.PORT || 3000);

app.use(express.json());

app.get("/", (req, res) => {
  res.type("html").send(renderDashboard());
});

app.get("/api/health", async (req, res, next) => {
  try {
    res.json(await getHealth());
  } catch (error) {
    next(error);
  }
});

app.get("/api/locations", (req, res) => {
  res.json(locations);
});

app.get("/api/services", (req, res) => {
  res.json(services);
});

app.get("/api/departments", (req, res) => {
  res.json(departments);
});

app.get("/api/citizens", async (req, res, next) => {
  try {
    const { citizens } = await getMongoData();
    res.json(citizens.length ? citizens : sampleCitizens);
  } catch (error) {
    next(error);
  }
});

app.post("/api/citizens", async (req, res, next) => {
  const { client, db } = await connectMongo();
  try {
    const citizen = normalizeCitizen(req.body);
    await db.collection("citizens").insertOne(citizen);
    await upsertCitizenGraph(citizen);
    res.status(201).json(citizen);
  } catch (error) {
    next(error);
  } finally {
    await client.close();
  }
});

app.put("/api/citizens/:citizenId", async (req, res, next) => {
  const { client, db } = await connectMongo();
  try {
    const patch = {
      name: req.body.name,
      email: req.body.email,
      phone: req.body.phone || "",
      locationId: req.body.locationId,
      preferences: parsePreferences(req.body.preferences)
    };
    await db.collection("citizens").updateOne({ citizenId: req.params.citizenId }, { $set: patch });
    const citizen = await db.collection("citizens").findOne({ citizenId: req.params.citizenId });
    if (!citizen) return res.status(404).json({ error: "Citizen not found" });
    await upsertCitizenGraph(citizen);
    res.json(citizen);
  } catch (error) {
    next(error);
  } finally {
    await client.close();
  }
});

app.delete("/api/citizens/:citizenId", async (req, res, next) => {
  const { client, db } = await connectMongo();
  try {
    const result = await db.collection("citizens").deleteOne({ citizenId: req.params.citizenId });
    await deleteCitizenGraph(req.params.citizenId);
    res.json({ deleted: result.deletedCount });
  } catch (error) {
    next(error);
  } finally {
    await client.close();
  }
});

app.get("/api/service-requests", async (req, res, next) => {
  try {
    const { requests } = await getMongoData();
    res.json(requests.length ? requests : sampleServiceRequests);
  } catch (error) {
    next(error);
  }
});

app.get("/api/requests", async (req, res, next) => {
  try {
    const { requests } = await getMongoData();
    res.json(requests.length ? requests : sampleServiceRequests);
  } catch (error) {
    next(error);
  }
});

app.post("/api/service-requests", async (req, res, next) => {
  await createServiceRequest(req, res, next);
});

app.post("/api/requests", async (req, res, next) => {
  await createServiceRequest(req, res, next);
});

app.patch("/api/service-requests/:requestId/status", async (req, res, next) => {
  await updateRequestStatus(req, res, next);
});

app.patch("/api/requests/:requestId/status", async (req, res, next) => {
  await updateRequestStatus(req, res, next);
});

app.delete("/api/service-requests/:requestId", async (req, res, next) => {
  await deleteServiceRequest(req, res, next);
});

app.delete("/api/requests/:requestId", async (req, res, next) => {
  await deleteServiceRequest(req, res, next);
});

async function createServiceRequest(req, res, next) {
  const { client, db } = await connectMongo();
  try {
    const request = normalizeRequest(req.body);
    await db.collection("service_requests").insertOne(request);
    await Promise.all([
      updateRequestCache(request),
      upsertRequestGraph(request),
      appendStatusLog(request.requestId, request.status, request.departmentId, "Request created from dashboard")
    ]);
    res.status(201).json(request);
  } catch (error) {
    next(error);
  } finally {
    await client.close();
  }
}

async function deleteServiceRequest(req, res, next) {
  const { client, db } = await connectMongo();
  try {
    const result = await db.collection("service_requests").deleteOne({ requestId: req.params.requestId });
    await Promise.all([
      deleteRequestGraph(req.params.requestId),
      deleteStatusLogs(req.params.requestId)
    ]);
    res.json({ deleted: result.deletedCount });
  } catch (error) {
    next(error);
  } finally {
    await client.close();
  }
}

app.get("/api/analytics/summary", async (req, res, next) => {
  try {
    res.json(await getDemoSummary());
  } catch (error) {
    next(error);
  }
});

app.get("/api/analytics", async (req, res, next) => {
  try {
    res.json(await getDemoSummary());
  } catch (error) {
    next(error);
  }
});

app.get("/api/cassandra/status/:requestId", async (req, res, next) => {
  const client = await connectCassandra();
  try {
    const result = await client.execute(
      "SELECT request_id, logged_at, status, actor, note FROM request_status_logs WHERE request_id = ?",
      [req.params.requestId],
      { prepare: true }
    );
    res.json(result.rows);
  } catch (error) {
    next(error);
  } finally {
    await client.shutdown();
  }
});

app.get("/api/neo4j/network", async (req, res, next) => {
  const driver = connectNeo4j();
  const session = driver.session();
  try {
    const result = await session.run(networkQuery());
    const rows = result.records.map((record) => record.toObject());
    res.json(rows.length ? rows : await buildNetworkFromMongo());
  } catch (error) {
    try {
      res.json(await buildNetworkFromMongo());
    } catch (fallbackError) {
      next(error);
    }
  } finally {
    await session.close();
    await driver.close();
  }
});

app.get("/api/graph/citizen/:citizenId", async (req, res, next) => {
  const driver = connectNeo4j();
  const session = driver.session();
  try {
    const result = await session.run(
      `
      MATCH (c:Citizen {citizenId: $citizenId})-[:REQUESTED]->(r:Request)-[:FOR_SERVICE]->(s:Service)-[:HANDLED_BY]->(d:Department),
            (c)-[:LIVES_IN]->(home:Location),
            (r)-[:LOCATED_IN]->(l:Location)
      RETURN c.name AS citizen, c.citizenId AS citizenId, home.name AS homeLocation,
             r.requestId AS requestId, r.title AS requestTitle, r.issueType AS issueType,
             s.name AS service, d.name AS department, l.name AS location
      ORDER BY r.requestId
      `,
      { citizenId: req.params.citizenId }
    );
    res.json(result.records.map((record) => record.toObject()));
  } catch (error) {
    next(error);
  } finally {
    await session.close();
    await driver.close();
  }
});

async function updateRequestStatus(req, res, next) {
  const { client, db } = await connectMongo();
  try {
    const current = await db.collection("service_requests").findOne({ requestId: req.params.requestId });
    if (!current) return res.status(404).json({ error: "Request not found" });

    const status = req.body.status || current.status;
    const patch = { status };
    if (status === "resolved" && !current.resolvedAt) {
      patch.resolvedAt = new Date();
      patch.responseMinutes = Math.max(1, Math.round((patch.resolvedAt.getTime() - new Date(current.createdAt).getTime()) / 60000));
    }

    await db.collection("service_requests").updateOne({ requestId: req.params.requestId }, { $set: patch });
    const updated = await db.collection("service_requests").findOne({ requestId: req.params.requestId });
    await Promise.all([
      upsertRequestGraph(updated),
      appendStatusLog(updated.requestId, updated.status, updated.departmentId, req.body.note || "Status updated from dashboard")
    ]);
    res.json(updated);
  } catch (error) {
    next(error);
  } finally {
    await client.close();
  }
}

async function getMongoData() {
  const { client, db } = await connectMongo();
  try {
    await ensureMongoSeedData(db);
    const citizens = await db.collection("citizens").find({}).sort({ citizenId: 1 }).toArray();
    const requests = await db.collection("service_requests").find({}).sort({ requestId: 1 }).toArray();
    return { citizens, requests };
  } finally {
    await client.close();
  }
}

async function ensureMongoSeedData(db) {
  const citizensCount = await db.collection("citizens").countDocuments();
  if (citizensCount === 0) {
    await db.collection("citizens").insertMany(sampleCitizens);
  }

  const requestsCount = await db.collection("service_requests").countDocuments();
  if (requestsCount === 0) {
    await db.collection("service_requests").insertMany(sampleServiceRequests);
  }
}

async function getHealth() {
  const health = {};

  try {
    const mongo = await connectMongo();
    await mongo.db.command({ ping: 1 });
    await mongo.client.close();
    health.MongoDB = "ok";
  } catch (error) {
    health.MongoDB = "error";
  }

  try {
    const redis = await connectRedis();
    await redis.ping();
    await redis.quit();
    health.Redis = "ok";
  } catch (error) {
    health.Redis = "error";
  }

  try {
    const neo4j = connectNeo4j();
    await neo4j.verifyConnectivity();
    await neo4j.close();
    health.Neo4j = "ok";
  } catch (error) {
    health.Neo4j = "error";
  }

  try {
    const cassandra = await ensureCassandraSchema();
    await cassandra.execute("SELECT now() FROM system.local");
    await cassandra.shutdown();
    health.Cassandra = "ok";
  } catch (error) {
    health.Cassandra = "error";
  }

  return health;
}

async function getDemoSummary() {
  const { client, db } = await connectMongo();
  let redis;
  try {
    await ensureMongoSeedData(db);
    const mongoCitizens = await db.collection("citizens").find({}).sort({ citizenId: 1 }).toArray();
    const mongoRequests = await db.collection("service_requests").find({}).sort({ requestId: 1 }).toArray();
    const citizens = mongoCitizens.length ? mongoCitizens : sampleCitizens;
    const requests = mongoRequests.length ? mongoRequests : sampleServiceRequests;
    const mostReportedIssues = mongoRequests.length ? await db.collection("service_requests").aggregate([
      { $group: { _id: "$issueType", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $project: { _id: 0, issueType: "$_id", label: "$_id", count: 1 } }
    ]).toArray() : countByField(sampleServiceRequests, "issueType").map((item) => ({
      issueType: item.key,
      label: item.key,
      count: item.count
    }));
    const busiestAreas = mongoRequests.length ? await db.collection("service_requests").aggregate([
      { $group: { _id: "$locationId", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $project: { _id: 0, locationId: "$_id", count: 1 } }
    ]).toArray() : countByField(sampleServiceRequests, "locationId").map((item) => ({
      locationId: item.key,
      count: item.count
    }));
    let redisPopularServices = [];
    let redisPopularLocations = [];
    let sessions = [];
    try {
      redis = await connectRedis();
      redisPopularServices = await redis.zRangeWithScores("popular:services", 0, 10, { REV: true });
      redisPopularLocations = await redis.zRangeWithScores("popular:locations", 0, 10, { REV: true });
      sessions = await redis.keys("session:*");
    } catch (error) {
      redisPopularLocations = busiestAreas.map((area) => ({ value: area.locationId, score: area.count }));
    }
    const responseTimes = requests.map((request) => request.responseMinutes).filter((minutes) => typeof minutes === "number");
    const averageResponseMinutes = responseTimes.length
      ? Math.round(responseTimes.reduce((sum, minutes) => sum + minutes, 0) / responseTimes.length)
      : 0;

    return {
      counts: {
        citizens: citizens.length,
        requests: requests.length,
        openRequests: requests.filter((request) => request.status !== "resolved").length
      },
      citizens,
      requests,
      mostReportedIssues: mostReportedIssues.map((item) => ({
        ...item,
        label: serviceLabelByIssue(item.issueType)
      })),
      busiestAreas: busiestAreas.map((item) => ({
        ...item,
        label: locationLabel(item.locationId)
      })),
      mongoTopIssue: mostReportedIssues[0] || {},
      redisPopularServices,
      redisPopularLocations: redisPopularLocations.map((item) => ({
        ...item,
        label: locationLabel(item.value)
      })),
      activeSessions: sessions.length,
      averageResponseMinutes,
      averageResponseHours: Number((averageResponseMinutes / 60).toFixed(2))
    };
  } finally {
    await client.close();
    if (redis) await redis.quit();
  }
}

function normalizeCitizen(body) {
  return {
    citizenId: body.citizenId || `CIT-${Date.now()}`,
    name: body.name || "New Citizen",
    email: body.email || "citizen@example.com",
    phone: body.phone || "",
    locationId: body.locationId || locations[0].id,
    preferences: parsePreferences(body.preferences)
  };
}

function normalizeRequest(body) {
  const service = services.find((item) => item.id === body.serviceId) || services[0];
  return {
    requestId: body.requestId || `REQ-${Date.now()}`,
    citizenId: body.citizenId,
    serviceId: service.id,
    departmentId: body.departmentId || service.departmentId,
    locationId: body.locationId || locations[0].id,
    issueType: body.issueType || service.issueType,
    title: body.title || "New public service issue",
    description: body.description || "",
    status: body.status || "open",
    priority: body.priority || "medium",
    createdAt: new Date(),
    resolvedAt: null,
    responseMinutes: null
  };
}

function parsePreferences(value) {
  if (Array.isArray(value)) return value;
  if (typeof value === "string" && value.trim()) {
    return value.split(",").map((item) => item.trim()).filter(Boolean);
  }
  return ["waste", "traffic"];
}

async function updateRequestCache(request) {
  const redis = await connectRedis();
  try {
    await redis.zIncrBy("popular:services", 1, request.serviceId);
    await redis.zIncrBy("popular:locations", 1, request.locationId);
    await redis.hSet(`service:${request.serviceId}`, services.find((item) => item.id === request.serviceId) || {});
    await redis.hSet(`location:${request.locationId}`, stringifyObject(locations.find((item) => item.id === request.locationId) || {}));
  } finally {
    await redis.quit();
  }
}

async function appendStatusLog(requestId, status, actor, note) {
  const cassandra = await ensureCassandraSchema();
  try {
    await cassandra.execute(
      "INSERT INTO request_status_logs (request_id, logged_at, status, actor, note) VALUES (?, ?, ?, ?, ?)",
      [requestId, new Date(), status, actor || "system", note || "Status updated"],
      { prepare: true }
    );
  } finally {
    await cassandra.shutdown();
  }
}

async function deleteStatusLogs(requestId) {
  const cassandra = await ensureCassandraSchema();
  try {
    await cassandra.execute("DELETE FROM request_status_logs WHERE request_id = ?", [requestId], { prepare: true });
  } finally {
    await cassandra.shutdown();
  }
}

async function upsertCitizenGraph(citizen) {
  const driver = connectNeo4j();
  const session = driver.session();
  try {
    await session.run(
      `
      MERGE (l:Location {locationId: $locationId})
      ON CREATE SET l.name = $locationName
      MERGE (c:Citizen {citizenId: $citizenId})
      SET c.name = $name, c.email = $email
      MERGE (c)-[:LIVES_IN]->(l)
      `,
      {
        citizenId: citizen.citizenId,
        name: citizen.name,
        email: citizen.email,
        locationId: citizen.locationId,
        locationName: locationLabel(citizen.locationId)
      }
    );
  } finally {
    await session.close();
    await driver.close();
  }
}

async function deleteCitizenGraph(citizenId) {
  const driver = connectNeo4j();
  const session = driver.session();
  try {
    await session.run("MATCH (c:Citizen {citizenId: $citizenId}) DETACH DELETE c", { citizenId });
  } finally {
    await session.close();
    await driver.close();
  }
}

async function upsertRequestGraph(request) {
  const service = services.find((item) => item.id === request.serviceId) || services[0];
  const department = departments.find((item) => item.id === request.departmentId) || departments[0];
  const driver = connectNeo4j();
  const session = driver.session();
  try {
    await session.run(
      `
      MERGE (c:Citizen {citizenId: $citizenId})
      MERGE (l:Location {locationId: $locationId})
      ON CREATE SET l.name = $locationName
      MERGE (d:Department {departmentId: $departmentId})
      SET d.name = $departmentName
      MERGE (s:Service {serviceId: $serviceId})
      SET s.name = $serviceName, s.issueType = $issueType
      MERGE (r:Request {requestId: $requestId})
      SET r.title = $title, r.issueType = $issueType, r.status = $status, r.priority = $priority
      MERGE (c)-[:REQUESTED]->(r)
      MERGE (r)-[:FOR_SERVICE]->(s)
      MERGE (s)-[:HANDLED_BY]->(d)
      MERGE (r)-[:LOCATED_IN]->(l)
      `,
      {
        citizenId: request.citizenId,
        locationId: request.locationId,
        locationName: locationLabel(request.locationId),
        departmentId: department.id,
        departmentName: department.name,
        serviceId: service.id,
        serviceName: service.name,
        requestId: request.requestId,
        title: request.title,
        issueType: request.issueType,
        status: request.status,
        priority: request.priority
      }
    );
  } finally {
    await session.close();
    await driver.close();
  }
}

async function deleteRequestGraph(requestId) {
  const driver = connectNeo4j();
  const session = driver.session();
  try {
    await session.run("MATCH (r:Request {requestId: $requestId}) DETACH DELETE r", { requestId });
  } finally {
    await session.close();
    await driver.close();
  }
}

function networkQuery() {
  return `
    MATCH (c:Citizen)-[:REQUESTED]->(r:Request)-[:FOR_SERVICE]->(s:Service)-[:HANDLED_BY]->(d:Department),
          (r)-[:LOCATED_IN]->(l:Location)
    RETURN c.name AS citizen, c.citizenId AS citizenId, r.requestId AS requestId,
           r.title AS title, r.issueType AS issueType, r.status AS status,
           s.name AS service, d.name AS department, l.name AS location
    ORDER BY r.requestId
  `;
}

async function buildNetworkFromMongo() {
  const { citizens, requests } = await getMongoData();
  return requests.map((request) => {
    const citizen = citizens.find((item) => item.citizenId === request.citizenId) || {};
    const service = services.find((item) => item.id === request.serviceId) || {};
    const department = departments.find((item) => item.id === request.departmentId) || {};
    return {
      citizen: citizen.name || request.citizenId,
      citizenId: request.citizenId,
      requestId: request.requestId,
      title: request.title,
      issueType: request.issueType,
      status: request.status,
      service: service.name || request.serviceId,
      department: department.name || request.departmentId,
      location: locationLabel(request.locationId)
    };
  });
}

function stringifyObject(object) {
  return Object.fromEntries(Object.entries(object).map(([key, value]) => [key, String(value)]));
}

function serviceLabelByIssue(issueType) {
  return services.find((service) => service.issueType === issueType)?.name || issueType;
}

function countByField(items, field) {
  const counts = new Map();
  for (const item of items) {
    counts.set(item[field], (counts.get(item[field]) || 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([key, count]) => ({ key, count }))
    .sort((a, b) => b.count - a.count);
}

function locationLabel(locationId) {
  const location = locations.find((item) => item.id === locationId);
  return location ? location.name : locationId;
}

function htmlEscape(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function safeJson(value) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

function renderDashboard() {
  const initialLocationOptions = locations
    .map((location) => `<option value="${htmlEscape(location.id)}">${htmlEscape(location.name)}</option>`)
    .join("");
  const initialServiceOptions = services
    .map((service) => `<option value="${htmlEscape(service.id)}">${htmlEscape(service.name)}</option>`)
    .join("");
  const initialCitizenOptions = sampleCitizens
    .map((citizen) => `<option value="${htmlEscape(citizen.citizenId)}">${htmlEscape(citizen.name)}</option>`)
    .join("");
  const initialStateJson = safeJson({
    citizens: sampleCitizens,
    requests: sampleServiceRequests,
    locations,
    services
  });

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Smart City Services Platform</title>
  <style>
    :root {
      color-scheme: light;
      --ink: #17212b;
      --muted: #607282;
      --line: #d7e0e6;
      --panel: #ffffff;
      --page: #eef4f7;
      --teal: #0f7f74;
      --teal-dark: #123f43;
      --teal-soft: #e7f4f2;
      --blue: #2563eb;
      --orange: #b45309;
      --red: #b42318;
      --green: #087443;
    }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: Arial, Helvetica, sans-serif; color: var(--ink); background: var(--page); font-size: 14px; }
    header { background: #113f43; color: #fff; border-bottom: 4px solid #128577; }
    .hero { width: min(900px, 92vw); margin: 0 auto; padding: 24px 0 19px; display: grid; grid-template-columns: 1.55fr .85fr; gap: 42px; align-items: center; }
    h1 { margin: 0 0 10px; font-size: 40px; line-height: 1.05; letter-spacing: 0; }
    header p { margin: 0; color: #e6f0f1; line-height: 1.6; font-size: 14px; }
    .hero-card { border: 1px solid rgba(255,255,255,.22); background: rgba(255,255,255,.08); border-radius: 6px; padding: 13px 14px; }
    .hero-card span, .hint { color: var(--muted); font-size: 12px; line-height: 1.45; }
    .hero-card span { color: #d7e6e8; display: block; margin-bottom: 6px; }
    .hero-card strong { display: block; font-size: 16px; margin-bottom: 5px; }
    .hero-card p { font-size: 12px; line-height: 1.45; }
    main { width: min(900px, 92vw); margin: 18px auto 44px; display: grid; gap: 14px; }
    .metrics, .db-grid, .analytics-grid, .split, .network-grid { display: grid; gap: 14px; }
    .metrics, .db-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); }
    .analytics-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .split { grid-template-columns: .85fr 1.25fr; align-items: start; }
    .network-grid { grid-template-columns: 1fr 1fr; }
    .panel, .metric, .db-card, form { background: var(--panel); border: 1px solid #cfd9df; border-radius: 6px; padding: 13px; box-shadow: none; }
    .analytics-grid .panel { min-height: 176px; }
    h2 { margin: 0 0 11px; font-size: 16px; line-height: 1.2; }
    h3 { margin: 0 0 9px; font-size: 14px; }
    .metric { min-height: 70px; display: flex; flex-direction: column; justify-content: center; }
    .metric strong { display: block; font-size: 22px; color: var(--teal); margin-bottom: 6px; }
    .metric span, .db-card p { color: var(--muted); font-size: 11px; line-height: 1.55; }
    .db-card { min-height: 112px; }
    .db-card strong { display: block; margin-bottom: 11px; font-size: 14px; }
    .tag { display: inline-flex; margin-top: 12px; padding: 4px 7px; border-radius: 5px; background: var(--teal-soft); color: #0f5d55; font-size: 10px; font-weight: 700; }
    label { display: block; font-size: 11px; color: var(--muted); margin: 10px 0 5px; }
    input, select, textarea, button { width: 100%; min-height: 30px; border: 1px solid #cbd6dd; border-radius: 5px; padding: 6px 9px; font: inherit; background: #fff; font-size: 13px; }
    textarea { min-height: 58px; resize: vertical; }
    button { background: var(--teal); color: #fff; border-color: var(--teal); font-weight: 700; cursor: pointer; }
    button:hover { background: #0d6f66; }
    .row-actions { display: flex; gap: 6px; align-items: center; }
    .row-actions button, .inline-btn { width: auto; min-height: 28px; padding: 5px 10px; margin: 0; font-size: 11px; }
    .row-actions select { width: 118px; min-height: 28px; font-size: 11px; }
    .secondary { background: #eef5ff; color: var(--blue); border-color: #bfd4ff; }
    .danger { background: #fff1f0; color: var(--red); border-color: #ffc9c4; }
    .link-danger { background: transparent; border: 0; color: var(--red); padding: 0; min-height: 0; font-weight: 700; }
    .ghost { background: #f7fafc; color: var(--ink); border-color: var(--line); }
    table { width: 100%; border-collapse: collapse; }
    th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid #d7dee4; vertical-align: middle; font-size: 12px; }
    th { position: sticky; top: 0; z-index: 1; background: #e6f1ef; color: #263f43; font-size: 10px; }
    .table-scroll { max-height: 280px; overflow: auto; border: 1px solid var(--line); border-radius: 6px; }
    .status { display: inline-flex; padding: 3px 0; border-radius: 0; font-size: 12px; font-weight: 700; background: transparent !important; }
    .status.open { background: #eff6ff; color: var(--blue); }
    .status.in_progress { background: #fff7ed; color: var(--orange); }
    .status.resolved { background: #ecfdf3; color: var(--green); }
    .bar-row { display: grid; gap: 5px; margin: 10px 0; }
    .bar-meta { display: flex; justify-content: space-between; gap: 10px; font-size: 11px; }
    .bar { height: 7px; background: #dde8ee; border-radius: 999px; overflow: hidden; }
    .bar span { display: block; height: 100%; width: 0; background: var(--teal); border-radius: 999px; transition: width .25s ease; }
    .node, .edge { border: 1px solid var(--line); border-radius: 5px; padding: 9px; margin-bottom: 3px; background: #fbfdff; font-size: 11px; }
    .edge { background: #fffaf0; }
    .node strong, .edge strong { display: block; margin-bottom: 4px; }
    .mono { color: var(--muted); font-family: Consolas, "Courier New", monospace; font-size: 10px; }
    .network-panel { min-height: 245px; }
    .graph-scroll { max-height: 160px; overflow: auto; padding-right: 5px; }
    .toast { position: fixed; right: 18px; bottom: 18px; background: #102f33; color: #fff; padding: 12px 14px; border-radius: 8px; opacity: 0; transform: translateY(8px); pointer-events: none; transition: .2s ease; }
    .toast.show { opacity: 1; transform: translateY(0); }
    @media (max-width: 980px) {
      .hero, .split, .network-grid { grid-template-columns: 1fr; }
      .metrics, .db-grid, .analytics-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    @media (max-width: 640px) {
      .metrics, .db-grid, .analytics-grid { grid-template-columns: 1fr; }
      th:nth-child(4), td:nth-child(4) { display: none; }
      .row-actions { flex-wrap: wrap; }
    }
  </style>
</head>
<body>
  <header>
    <div class="hero">
      <div>
        <h1>Smart City Services Platform</h1>
        <p>Operational NoSQL prototype for citizen profiles, city service requests, department routing, urban relationship analysis, analytics, and Redis-backed hot locations.</p>
      </div>
      <div class="hero-card">
        <span>Integrated Databases</span>
        <strong>MongoDB + Cassandra + Neo4j + Redis</strong>
        <p>Prototype runs locally with real NoSQL data, while the design documents map each part to the real database.</p>
      </div>
    </div>
  </header>
  <main>
    <section class="metrics" id="metrics"></section>
    <section class="db-grid" id="dbCards"></section>
    <section class="split">
      <div class="panel">
        <h2>Submit Service Request</h2>
        <form id="requestForm">
          <label>Citizen</label>
          <select name="citizenId" id="requestCitizen">${initialCitizenOptions}</select>
          <label>Service</label>
          <select name="serviceId" id="requestService">${initialServiceOptions}</select>
          <label>Location</label>
          <select name="locationId" id="requestLocation">${initialLocationOptions}</select>
          <label>Priority</label>
          <select name="priority">
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>
          <label>Title</label>
          <input name="title" value="New public service issue" required>
          <label>Description</label>
          <textarea name="description">Short description of the issue.</textarea>
          <button type="submit">Create Request</button>
        </form>
      </div>
      <div class="panel">
        <h2>Service Requests</h2>
        <div class="table-scroll">
          <table>
            <thead><tr><th>Title</th><th>Status</th><th>Priority</th><th>Created</th><th>Action</th></tr></thead>
            <tbody id="requestsBody"></tbody>
          </table>
        </div>
      </div>
    </section>
    <section class="analytics-grid">
      <div class="panel"><h2>Most Reported Issues</h2><div id="issueBars"></div></div>
      <div class="panel"><h2>Busiest Areas</h2><div id="areaBars"></div></div>
      <div class="panel"><h2>Redis Cache View</h2><div id="cacheBars"></div></div>
    </section>
    <section class="split">
      <div class="panel">
        <h2>Add Citizen</h2>
        <form id="citizenForm">
          <input type="hidden" name="citizenId">
          <label>Name</label>
          <input name="name" value="New Citizen" required>
          <label>Email</label>
          <input name="email" type="email" value="citizen@example.com" required>
          <label>Phone</label>
          <input name="phone" value="+970599000000">
          <label>Home Location</label>
          <select name="locationId" id="citizenLocation">${initialLocationOptions}</select>
          <label>Preferences</label>
          <input name="preferences" value="waste, traffic">
          <button type="submit" id="citizenSubmit">Add Citizen</button>
          <button type="button" class="ghost" id="citizenCancel">Cancel Edit</button>
        </form>
      </div>
      <div class="panel">
        <h2>Citizen Directory</h2>
        <div class="table-scroll">
          <table>
            <thead><tr><th>Name</th><th>Email</th><th>Location</th><th>Action</th></tr></thead>
            <tbody id="citizensBody"></tbody>
          </table>
        </div>
      </div>
    </section>
    <section class="panel network-panel">
      <h2>Citizen Urban Network</h2>
      <p class="hint">This section represents the Neo4j graph query result for citizens and service requests.</p>
      <div class="network-grid">
        <div><h3>Nodes</h3><div class="graph-scroll" id="graphNodes"></div></div>
        <div><h3>Relationships</h3><div class="graph-scroll" id="graphEdges"></div></div>
      </div>
    </section>
  </main>
  <div class="toast" id="toast"></div>
  <script>
    const initialState = ${initialStateJson};
    const state = {
      citizens: initialState.citizens || [],
      requests: initialState.requests || [],
      locations: initialState.locations || [],
      services: initialState.services || [],
      analytics: {},
      network: [],
      health: {}
    };

    async function api(path, options) {
      const response = await fetch(path, options);
      if (!response.ok) {
        const error = await response.json().catch(() => ({ error: "Request failed" }));
        throw new Error(error.error || "Request failed");
      }
      return response.json();
    }

    async function apiOr(path, fallback) {
      try {
        return await api(path);
      } catch (error) {
        console.error(path, error);
        toast("Could not load " + path);
        return fallback;
      }
    }

    async function load() {
      setLoading();
      const [locations, services] = await Promise.all([
        apiOr("/api/locations", state.locations),
        apiOr("/api/services", state.services)
      ]);
      Object.assign(state, { locations, services });
      renderSelects();

      const [citizens, requests] = await Promise.all([
        apiOr("/api/citizens", state.citizens),
        apiOr("/api/service-requests", state.requests)
      ]);
      Object.assign(state, { citizens, requests });
      renderAll();

      apiOr("/api/health", {}).then((health) => {
        state.health = health;
        renderDbCards();
      });

      const [analytics, network] = await Promise.all([
        apiOr("/api/analytics/summary", fallbackAnalytics()),
        apiOr("/api/neo4j/network", [])
      ]);
      Object.assign(state, { citizens, requests, locations, services, analytics, network });
      renderAll();
    }

    function setLoading() {
      document.getElementById("requestsBody").innerHTML = '<tr><td colspan="5" class="hint">Loading service requests...</td></tr>';
      document.getElementById("citizensBody").innerHTML = '<tr><td colspan="4" class="hint">Loading citizens...</td></tr>';
      document.getElementById("issueBars").innerHTML = '<p class="hint">Loading analytics...</p>';
      document.getElementById("areaBars").innerHTML = '<p class="hint">Loading analytics...</p>';
      document.getElementById("cacheBars").innerHTML = '<p class="hint">Loading Redis cache...</p>';
      document.getElementById("graphNodes").innerHTML = '<p class="hint">Loading graph nodes...</p>';
      document.getElementById("graphEdges").innerHTML = '<p class="hint">Loading relationships...</p>';
    }

    function fallbackAnalytics() {
      const issueCounts = countBy(state.requests, "issueType").map((item) => ({ label: item.key, count: item.count }));
      const areaCounts = countBy(state.requests, "locationId").map((item) => ({ label: locationName(item.key), count: item.count }));
      return {
        counts: {
          citizens: state.citizens.length,
          requests: state.requests.length,
          openRequests: state.requests.filter((request) => request.status !== "resolved").length
        },
        mostReportedIssues: issueCounts,
        busiestAreas: areaCounts,
        redisPopularLocations: areaCounts.map((item) => ({ label: item.label, score: item.count })),
        averageResponseHours: 0
      };
    }

    function countBy(rows, key) {
      const counts = new Map();
      rows.forEach((row) => counts.set(row[key], (counts.get(row[key]) || 0) + 1));
      return Array.from(counts.entries()).map(([key, count]) => ({ key, count })).sort((a, b) => b.count - a.count);
    }

    function renderAll() {
      renderMetrics();
      renderDbCards();
      renderSelects();
      renderRequests();
      renderCitizens();
      renderAnalytics();
      renderNetwork();
    }

    function renderMetrics() {
      const hours = state.analytics.averageResponseHours || 0;
      const open = state.analytics.counts?.openRequests || 0;
      const cards = [
        ["Citizens", state.citizens.length],
        ["Total Requests", state.requests.length],
        ["Open Requests", open],
        ["Avg Response Hours", hours]
      ];
      document.getElementById("metrics").innerHTML = cards.map(([label, value]) => '<div class="metric"><strong>' + value + '</strong><span>' + label + '</span></div>').join("");
    }

    function renderDbCards() {
      const cards = [
        ["MongoDB", "Citizen profiles and service request documents.", "Document DB"],
        ["Cassandra", "Request status history and timeline logs.", "Wide Column"],
        ["Neo4j", "Citizen, request, service, department, and location graph.", "Graph DB"],
        ["Redis", "Sessions, popular services, and hot location counters.", "Cache"]
      ];
      document.getElementById("dbCards").innerHTML = cards.map(([name, text, tag]) => {
        const status = state.health[name] || "checking";
        return '<div class="db-card"><strong>' + name + ' <span class="tag">' + status + '</span></strong><p>' + text + '</p><span class="tag">' + tag + '</span></div>';
      }).join("");
    }

    function renderSelects() {
      const citizenOptions = state.citizens.map((citizen) => '<option value="' + esc(citizen.citizenId) + '">' + esc(citizen.name) + '</option>').join("");
      const locationOptions = state.locations.map((location) => '<option value="' + esc(location.id) + '">' + esc(location.name) + '</option>').join("");
      const serviceOptions = state.services.map((service) => '<option value="' + esc(service.id) + '">' + esc(service.name) + '</option>').join("");
      document.getElementById("requestCitizen").innerHTML = citizenOptions || '<option value="">No citizens loaded</option>';
      document.getElementById("requestLocation").innerHTML = locationOptions || '<option value="">No locations loaded</option>';
      document.getElementById("citizenLocation").innerHTML = locationOptions || '<option value="">No locations loaded</option>';
      document.getElementById("requestService").innerHTML = serviceOptions || '<option value="">No services loaded</option>';
    }

    function renderRequests() {
      document.getElementById("requestsBody").innerHTML = state.requests.length ? state.requests.map((request) => {
        const action = request.status === "resolved"
          ? '<span class="hint">Closed</span> <button class="link-danger" data-delete-request="' + esc(request.requestId) + '">Delete</button>'
          : '<button class="secondary inline-btn" data-resolve="' + esc(request.requestId) + '">Mark Resolved</button> <button class="link-danger" data-delete-request="' + esc(request.requestId) + '">Delete</button>';
        return '<tr><td><strong>' + esc(request.title) + '</strong><br><span class="hint">' + esc(locationName(request.locationId)) + '</span></td><td><span class="status ' + esc(request.status) + '">' + labelStatus(request.status) + '</span></td><td>' + esc(priorityLabel(request.priority)) + '</td><td>' + dateLabel(request.createdAt) + '</td><td>' + action + '</td></tr>';
      }).join("") : '<tr><td colspan="5" class="hint">No service requests found. Create the first request from the form.</td></tr>';

      document.querySelectorAll("[data-resolve]").forEach((button) => button.addEventListener("click", resolveRequest));
      document.querySelectorAll("[data-delete-request]").forEach((button) => button.addEventListener("click", deleteRequest));
    }

    function renderCitizens() {
      document.getElementById("citizensBody").innerHTML = state.citizens.length ? state.citizens.map((citizen) => {
        return '<tr><td><strong>' + esc(citizen.name) + '</strong><br><span class="mono">' + esc(citizen.citizenId) + '</span></td><td>' + esc(citizen.email) + '</td><td>' + esc(locationName(citizen.locationId)) + '</td><td><div class="row-actions"><button class="secondary inline-btn" data-edit-citizen="' + esc(citizen.citizenId) + '">Edit</button><button class="danger inline-btn" data-delete-citizen="' + esc(citizen.citizenId) + '">Delete</button></div></td></tr>';
      }).join("") : '<tr><td colspan="4" class="hint">No citizens found. Add a citizen from the form.</td></tr>';
      document.querySelectorAll("[data-edit-citizen]").forEach((button) => button.addEventListener("click", editCitizen));
      document.querySelectorAll("[data-delete-citizen]").forEach((button) => button.addEventListener("click", deleteCitizen));
    }

    function renderAnalytics() {
      renderBars("issueBars", state.analytics.mostReportedIssues || [], "label");
      renderBars("areaBars", state.analytics.busiestAreas || [], "label");
      renderBars("cacheBars", state.analytics.redisPopularLocations || [], "label", "score");
    }

    function renderBars(id, rows, labelKey, countKey = "count") {
      const max = Math.max(...rows.map((row) => Number(row[countKey] || 0)), 1);
      document.getElementById(id).innerHTML = rows.map((row) => {
        const count = Number(row[countKey] || 0);
        const width = Math.max(7, Math.round((count / max) * 100));
        return '<div class="bar-row"><div class="bar-meta"><strong>' + esc(row[labelKey] || row.value) + '</strong><span>' + count + '</span></div><div class="bar"><span style="width:' + width + '%"></span></div></div>';
      }).join("") || '<p class="hint">No data yet.</p>';
    }

    function renderNetwork() {
      const rows = state.network || [];
      const nodes = [];
      const edges = [];
      rows.forEach((row) => {
        nodes.push(["Citizen", row.citizen, row.citizenId]);
        nodes.push(["Request", row.title, row.requestId]);
        nodes.push(["Service", row.service, row.issueType]);
        nodes.push(["Department", row.department, row.department]);
        nodes.push(["Location", row.location, row.location]);
        edges.push(["REQUESTED", row.citizenId, row.requestId]);
        edges.push(["FOR_SERVICE", row.requestId, row.service]);
        edges.push(["HANDLED_BY", row.service, row.department]);
        edges.push(["LOCATED_IN", row.requestId, row.location]);
      });
      const seen = new Set();
      document.getElementById("graphNodes").innerHTML = nodes.filter((node) => {
        const key = node.join(":");
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      }).slice(0, 28).map(([type, name, id]) => '<div class="node"><strong>' + esc(type) + '</strong>' + esc(name || "Unknown") + '<br><span class="mono">' + esc(id || "") + '</span></div>').join("") || '<p class="hint">No graph nodes found yet. Create a service request to sync the graph.</p>';
      document.getElementById("graphEdges").innerHTML = edges.slice(0, 32).map(([type, from, to]) => '<div class="edge"><strong>' + esc(type) + '</strong><span class="mono">' + esc(from || "") + ' -> ' + esc(to || "") + '</span></div>').join("") || '<p class="hint">No relationships found yet.</p>';
    }

    document.getElementById("requestForm").addEventListener("submit", async (event) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      await api("/api/service-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(form.entries()))
      });
      toast("Service request created");
      await load();
    });

    document.getElementById("citizenForm").addEventListener("submit", async (event) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      const citizenId = form.get("citizenId");
      const payload = Object.fromEntries(form.entries());
      const path = citizenId ? "/api/citizens/" + encodeURIComponent(citizenId) : "/api/citizens";
      await api(path, {
        method: citizenId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      resetCitizenForm();
      toast(citizenId ? "Citizen updated" : "Citizen added");
      await load();
    });

    document.getElementById("citizenCancel").addEventListener("click", resetCitizenForm);

    async function resolveRequest(event) {
      const requestId = event.currentTarget.dataset.resolve;
      await api("/api/service-requests/" + encodeURIComponent(requestId) + "/status", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "resolved", note: "Resolved from dashboard" })
      });
      toast("Request marked as resolved");
      await load();
    }

    async function deleteRequest(event) {
      const requestId = event.currentTarget.dataset.deleteRequest;
      await api("/api/service-requests/" + encodeURIComponent(requestId), { method: "DELETE" });
      toast("Request deleted");
      await load();
    }

    function editCitizen(event) {
      const citizen = state.citizens.find((item) => item.citizenId === event.currentTarget.dataset.editCitizen);
      if (!citizen) return;
      const form = document.getElementById("citizenForm");
      form.citizenId.value = citizen.citizenId;
      form.name.value = citizen.name || "";
      form.email.value = citizen.email || "";
      form.phone.value = citizen.phone || "";
      form.locationId.value = citizen.locationId || "";
      form.preferences.value = Array.isArray(citizen.preferences) ? citizen.preferences.join(", ") : "";
      document.getElementById("citizenSubmit").textContent = "Update Citizen";
      form.scrollIntoView({ behavior: "smooth", block: "center" });
    }

    async function deleteCitizen(event) {
      const citizenId = event.currentTarget.dataset.deleteCitizen;
      await api("/api/citizens/" + encodeURIComponent(citizenId), { method: "DELETE" });
      toast("Citizen deleted");
      await load();
    }

    function resetCitizenForm() {
      const form = document.getElementById("citizenForm");
      form.reset();
      form.citizenId.value = "";
      document.getElementById("citizenSubmit").textContent = "Add Citizen";
    }

    function toast(message) {
      const el = document.getElementById("toast");
      el.textContent = message;
      el.classList.add("show");
      setTimeout(() => el.classList.remove("show"), 1800);
    }

    function labelStatus(status) {
      return { open: "Open", in_progress: "In Progress", resolved: "Resolved" }[status] || status;
    }

    function priorityLabel(priority) {
      return { medium: "Medium", high: "High", critical: "Critical" }[priority] || priority;
    }

    function locationName(id) {
      return state.locations.find((location) => location.id === id)?.name || id || "";
    }

    function dateLabel(value) {
      return value ? new Date(value).toLocaleString() : "";
    }

    function esc(value) {
      return String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
    }

    function cssEsc(value) {
      return String(value).replace(/"/g, "");
    }

    renderAll();
    load().catch((error) => toast(error.message));
  </script>
</body>
</html>`;
}

app.use((error, req, res, next) => {
  console.error(error);
  res.status(500).json({ error: error.message });
});

app.listen(port, () => {
  console.log(`Smart City app listening on http://localhost:${port}`);
});
