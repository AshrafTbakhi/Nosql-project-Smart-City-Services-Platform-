# Data Models & Queries

## MongoDB: Citizens

```json
{
  "_id": "cit-1",
  "name": "Ahmad Nasser",
  "email": "ahmad@example.com",
  "phone": "+970599111222",
  "locationId": "loc-1",
  "preferences": {
    "language": "Arabic",
    "channels": ["SMS", "Email"],
    "topics": ["Waste", "Traffic"]
  }
}
```

### CRUD

```javascript
db.citizens.insertOne({ name: "Lina", email: "lina@example.com", locationId: "loc-1" });
db.citizens.find({ locationId: "loc-1" });
db.citizens.updateOne({ _id: "cit-1" }, { $set: { "preferences.language": "English" } });
db.citizens.deleteOne({ _id: "cit-4" });
```

### Complex Query

```javascript
db.citizens.aggregate([
  { $group: { _id: "$locationId", citizens: { $sum: 1 } } },
  { $sort: { citizens: -1 } }
]);
```

## Cassandra: Service Requests

```sql
CREATE TABLE service_requests_by_location (
  location_id text,
  created_at timestamp,
  request_id text,
  citizen_id text,
  service_id text,
  department_id text,
  status text,
  priority text,
  title text,
  resolved_at timestamp,
  PRIMARY KEY ((location_id), created_at, request_id)
) WITH CLUSTERING ORDER BY (created_at DESC);
```

### CRUD

```sql
INSERT INTO service_requests_by_location (...) VALUES (...);
SELECT * FROM service_requests_by_location WHERE location_id = 'loc-1';
UPDATE service_requests_by_location SET status = 'In Progress' WHERE location_id = 'loc-1' AND created_at = '2026-04-07T13:20:00Z' AND request_id = 'req-4';
DELETE FROM service_requests_by_location WHERE location_id = 'loc-1' AND created_at = '2026-04-07T13:20:00Z' AND request_id = 'req-4';
```

### Complex Query

```sql
SELECT location_id, created_at, request_id, status
FROM service_requests_by_location
WHERE location_id = 'loc-1'
AND created_at >= '2026-04-01T00:00:00Z';
```

## Neo4j: Urban Network

### Nodes

- `(:Citizen {id, name})`
- `(:Request {id, title, status})`
- `(:Service {id, name})`
- `(:Department {id, name})`
- `(:Location {id, name, zone})`

### Relationships

- `(Citizen)-[:LIVES_IN]->(Location)`
- `(Citizen)-[:SUBMITTED]->(Request)`
- `(Request)-[:ABOUT_SERVICE]->(Service)`
- `(Request)-[:ASSIGNED_TO]->(Department)`
- `(Request)-[:REPORTED_AT]->(Location)`

### Complex Query

```cypher
MATCH (d:Department)<-[:ASSIGNED_TO]-(r:Request)-[:REPORTED_AT]->(l:Location)
RETURN d.name AS department, l.zone AS zone, count(r) AS reports
ORDER BY reports DESC;
```

## Redis: Cache

### Keys

```text
session:sess-1001 -> citizen id and expiry
hot:locations -> sorted set of location views
hot:services -> sorted set of service views
```

### Commands

```redis
SETEX session:sess-1001 1800 cit-1
ZINCRBY hot:locations 1 loc-1
ZREVRANGE hot:locations 0 4 WITHSCORES
DEL session:sess-1001
```

