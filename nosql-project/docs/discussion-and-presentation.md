# Discussion & 20-Minute Presentation

## Trade-Offs

- Polyglot persistence improves fit between data and database type, but the application must handle synchronization between systems.
- Cassandra is strong for writes and time-based access, but queries must be designed around partition keys.
- Neo4j makes relationship queries simple, but it should not be the main store for all request history.
- Redis is very fast, but cached data can expire or become stale.
- MongoDB gives schema flexibility, but indexes and validation are still needed for consistent data quality.

## Scaling

- Add indexes on MongoDB fields such as `email` and `locationId`.
- Partition Cassandra requests by `location_id` and optionally by month for very large data.
- Use Neo4j indexes on `Citizen.id`, `Request.id`, `Location.id`, and `Department.id`.
- Use Redis TTL for sessions and sorted sets for frequently accessed locations/services.
- Separate read-heavy analytics from write-heavy operational paths.

## Suggested 20-Minute Presentation

| Time | Content |
|---|---|
| 2 min | Problem overview and platform goal |
| 3 min | Main entities and requirements |
| 4 min | Database selection and justification |
| 4 min | Architecture and data flow |
| 4 min | Data models and important queries |
| 2 min | Prototype demo |
| 1 min | Trade-offs and future improvements |

## Demo Script

1. Open the web interface.
2. Show citizens and existing service requests.
3. Create a new service request.
4. Show that analytics changes after the insert.
5. Open the citizen graph JSON and explain how it maps to Neo4j relationships.

