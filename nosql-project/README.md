# Smart City Citizen Services System

## Run

```powershell
docker compose up --build
```

```powershell
docker compose ps
docker compose logs app
```

Open:

```text
http://localhost:3000
```

API checks:

```powershell
curl http://localhost:3000/api/health
curl http://localhost:3000/api/citizens
curl http://localhost:3000/api/service-requests
curl http://localhost:3000/api/analytics/summary
curl http://localhost:3000/api/neo4j/network
curl http://localhost:3000/api/cassandra/status/REQ-2001
```

If Cassandra was unhealthy from an older run, clean the old containers and volumes once:

```powershell
docker compose down -v
docker compose up --build
```

Run seed manually:

```powershell
docker compose exec app npm run seed
```

## MongoDB

Enter:

```powershell
docker compose exec mongo mongosh
```

CRUD:

```javascript
use smart_city
db.citizens.insertOne({ citizenId: "CIT-9999", name: "Test Citizen", email: "test@example.com", phone: "+972-50-000-9999", locationId: "loc-001", preferences: ["waste"] })
db.citizens.find({ citizenId: "CIT-9999" })
db.citizens.updateOne({ citizenId: "CIT-9999" }, { $set: { name: "Updated Citizen" } })
db.citizens.deleteOne({ citizenId: "CIT-9999" })
```

Complex query:

```javascript
db.service_requests.aggregate([
  { $group: { _id: "$issueType", count: { $sum: 1 } } },
  { $sort: { count: -1 } }
])
```

## Redis

Enter:

```powershell
docker compose exec redis redis-cli
```

CRUD:

```text
HSET session:CIT-9999 citizenId CIT-9999 token token-9999 status active
HGETALL session:CIT-9999
HSET session:CIT-9999 status expired
DEL session:CIT-9999
```

Complex query:

```text
ZREVRANGE popular:services 0 10 WITHSCORES
ZREVRANGE popular:locations 0 10 WITHSCORES
KEYS *
```

## Neo4j

Enter:

```powershell
docker compose exec neo4j cypher-shell -u neo4j -p password
```

CRUD:

```cypher
CREATE (:Citizen {citizenId: "CIT-9999", name: "Graph Citizen", email: "graph@example.com"});
MATCH (c:Citizen {citizenId: "CIT-9999"}) RETURN c;
MATCH (c:Citizen {citizenId: "CIT-9999"}) SET c.name = "Updated Graph Citizen";
MATCH (c:Citizen {citizenId: "CIT-9999"}) DETACH DELETE c;
```

Complex query:

```cypher
MATCH (c:Citizen)-[:REQUESTED]->(r:Request)-[:FOR_SERVICE]->(s:Service)-[:HANDLED_BY]->(d:Department),
      (r)-[:LOCATED_IN]->(l:Location)
RETURN c.name AS citizen, r.requestId AS request, r.issueType AS issue, d.name AS department, l.name AS location
ORDER BY request;
```

## Cassandra

Enter:

```powershell
docker compose exec cassandra cqlsh
```

CRUD:

```sql
USE smart_city;
INSERT INTO request_status_logs (request_id, logged_at, status, actor, note)
VALUES ('REQ-9999', toTimestamp(now()), 'open', 'citizen', 'Manual test request opened');
SELECT * FROM request_status_logs WHERE request_id = 'REQ-9999';
UPDATE request_status_logs SET note = 'Updated manual note'
WHERE request_id = 'REQ-9999' AND logged_at = '2026-05-17 10:00:00+0000';
DELETE FROM request_status_logs WHERE request_id = 'REQ-9999' AND logged_at = '2026-05-17 10:00:00+0000';
```

Complex query:

```sql
USE smart_city;
SELECT request_id, logged_at, status, actor, note
FROM request_status_logs
WHERE request_id = 'REQ-2001';
```

For Cassandra update/delete, first copy the exact `logged_at` value returned by the SELECT query.
