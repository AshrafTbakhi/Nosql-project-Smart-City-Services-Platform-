const { MongoClient } = require("mongodb");
const redis = require("redis");
const neo4j = require("neo4j-driver");
const cassandra = require("cassandra-driver");

const config = {
  mongoUri: process.env.MONGO_URI || "mongodb://mongo:27017/smart_city",
  redisUrl: process.env.REDIS_URL || "redis://redis:6379",
  neo4jUri: process.env.NEO4J_URI || "bolt://neo4j:7687",
  neo4jUser: process.env.NEO4J_USER || "neo4j",
  neo4jPassword: process.env.NEO4J_PASSWORD || "password",
  cassandraHost: process.env.CASSANDRA_HOST || "cassandra",
  cassandraKeyspace: process.env.CASSANDRA_KEYSPACE || "smart_city"
};

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function retry(name, fn, attempts = 60, delayMs = 5000) {
  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      console.log(`${name} not ready (${attempt}/${attempts}): ${error.message}`);
      await wait(delayMs);
    }
  }
  throw lastError;
}

async function connectMongo() {
  const client = new MongoClient(config.mongoUri);
  await client.connect();
  return { client, db: client.db("smart_city") };
}

async function connectRedis() {
  const client = redis.createClient({ url: config.redisUrl });
  client.on("error", (error) => console.error("Redis error:", error.message));
  await client.connect();
  return client;
}

function connectNeo4j() {
  return neo4j.driver(
    config.neo4jUri,
    neo4j.auth.basic(config.neo4jUser, config.neo4jPassword)
  );
}

async function connectCassandraWithoutKeyspace() {
  const client = new cassandra.Client({
    contactPoints: [config.cassandraHost],
    localDataCenter: "datacenter1"
  });
  await client.connect();
  return client;
}

async function connectCassandra() {
  const client = new cassandra.Client({
    contactPoints: [config.cassandraHost],
    localDataCenter: "datacenter1",
    keyspace: config.cassandraKeyspace
  });
  await client.connect();
  return client;
}

async function ensureCassandraSchema() {
  const rootClient = await retry("Cassandra root connection", connectCassandraWithoutKeyspace);
  await rootClient.execute(`
    CREATE KEYSPACE IF NOT EXISTS smart_city
    WITH replication = {'class': 'SimpleStrategy', 'replication_factor': 1}
  `);
  await rootClient.shutdown();

  const client = await retry("Cassandra keyspace connection", connectCassandra);
  await client.execute(`
    CREATE TABLE IF NOT EXISTS request_status_logs (
      request_id text,
      logged_at timestamp,
      status text,
      actor text,
      note text,
      PRIMARY KEY ((request_id), logged_at)
    ) WITH CLUSTERING ORDER BY (logged_at ASC)
  `);
  return client;
}

module.exports = {
  config,
  retry,
  connectMongo,
  connectRedis,
  connectNeo4j,
  connectCassandra,
  ensureCassandraSchema
};
