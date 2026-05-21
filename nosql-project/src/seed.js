const {
  retry,
  connectMongo,
  connectRedis,
  connectNeo4j,
  ensureCassandraSchema
} = require("./db");
const {
  citizens,
  locations,
  departments,
  services,
  serviceRequests,
  statusLogs
} = require("./sampleData");

async function seedMongo() {
  const { client, db } = await retry("MongoDB", connectMongo);
  await db.collection("citizens").createIndex({ citizenId: 1 }, { unique: true });
  await db.collection("service_requests").createIndex({ requestId: 1 }, { unique: true });
  await db.collection("service_requests").createIndex({ issueType: 1, locationId: 1 });

  await db.collection("citizens").deleteMany({});
  await db.collection("service_requests").deleteMany({});
  await db.collection("citizens").insertMany(citizens);
  await db.collection("service_requests").insertMany(serviceRequests);
  await client.close();
}

async function seedRedis() {
  const client = await retry("Redis", connectRedis);
  await client.flushDb();

  await client.hSet("session:CIT-1001", {
    citizenId: "CIT-1001",
    token: "session-token-1001",
    status: "active"
  });
  await client.expire("session:CIT-1001", 3600);

  await client.hSet("session:CIT-1002", {
    citizenId: "CIT-1002",
    token: "session-token-1002",
    status: "active"
  });
  await client.expire("session:CIT-1002", 3600);

  for (const service of services) {
    await client.hSet(`service:${service.id}`, service);
    await client.zAdd("popular:services", {
      score: service.id === "svc-001" ? 22 : service.id === "svc-002" ? 18 : 11,
      value: service.id
    });
  }

  for (const location of locations) {
    await client.hSet(`location:${location.id}`, {
      ...location,
      latitude: String(location.latitude),
      longitude: String(location.longitude)
    });
    await client.zAdd("popular:locations", {
      score: location.id === "loc-001" ? 25 : location.id === "loc-003" ? 19 : 9,
      value: location.id
    });
  }

  await client.quit();
}

async function seedNeo4j() {
  const driver = connectNeo4j();
  await retry("Neo4j", () => driver.verifyConnectivity());
  const session = driver.session();

  try {
    await session.run("MATCH (n) DETACH DELETE n");
    await session.run("CREATE CONSTRAINT citizen_id IF NOT EXISTS FOR (c:Citizen) REQUIRE c.citizenId IS UNIQUE");
    await session.run("CREATE CONSTRAINT service_id IF NOT EXISTS FOR (s:Service) REQUIRE s.serviceId IS UNIQUE");
    await session.run("CREATE CONSTRAINT department_id IF NOT EXISTS FOR (d:Department) REQUIRE d.departmentId IS UNIQUE");
    await session.run("CREATE CONSTRAINT location_id IF NOT EXISTS FOR (l:Location) REQUIRE l.locationId IS UNIQUE");
    await session.run("CREATE CONSTRAINT request_id IF NOT EXISTS FOR (r:Request) REQUIRE r.requestId IS UNIQUE");

    for (const location of locations) {
      await session.run(
        "MERGE (:Location {locationId: $id, name: $name, type: $type})",
        { id: location.id, name: location.name, type: location.type }
      );
    }

    for (const department of departments) {
      await session.run(
        "MERGE (:Department {departmentId: $id, name: $name, phone: $phone})",
        { id: department.id, name: department.name, phone: department.phone }
      );
    }

    for (const service of services) {
      await session.run(
        `
        MATCH (d:Department {departmentId: $departmentId})
        MERGE (s:Service {serviceId: $id, name: $name, issueType: $issueType})
        MERGE (s)-[:HANDLED_BY]->(d)
        `,
        service
      );
    }

    for (const citizen of citizens) {
      await session.run(
        `
        MATCH (l:Location {locationId: $locationId})
        MERGE (c:Citizen {citizenId: $citizenId, name: $name, email: $email})
        MERGE (c)-[:LIVES_IN]->(l)
        `,
        citizen
      );
    }

    for (const request of serviceRequests) {
      await session.run(
        `
        MATCH (c:Citizen {citizenId: $citizenId})
        MATCH (s:Service {serviceId: $serviceId})
        MATCH (l:Location {locationId: $locationId})
        MERGE (r:Request {
          requestId: $requestId,
          title: $title,
          issueType: $issueType,
          status: $status,
          priority: $priority
        })
        MERGE (c)-[:REQUESTED]->(r)
        MERGE (r)-[:FOR_SERVICE]->(s)
        MERGE (r)-[:LOCATED_IN]->(l)
        `,
        request
      );
    }
  } finally {
    await session.close();
    await driver.close();
  }
}

async function seedCassandra() {
  const client = await ensureCassandraSchema();
  await client.execute("TRUNCATE request_status_logs");

  const query = `
    INSERT INTO request_status_logs (request_id, logged_at, status, actor, note)
    VALUES (?, ?, ?, ?, ?)
  `;
  for (const log of statusLogs) {
    await client.execute(query, [log.requestId, log.loggedAt, log.status, log.actor, log.note], { prepare: true });
  }
  await client.shutdown();
}

async function seedAll() {
  console.log("Seeding Smart City NoSQL databases...");
  await seedMongo();
  await seedRedis();
  await seedNeo4j();
  await seedCassandra();
  console.log("Seed completed successfully.");
}

if (require.main === module) {
  seedAll().catch((error) => {
    console.error("Seed failed:", error);
    process.exit(1);
  });
}

module.exports = { seedAll };
