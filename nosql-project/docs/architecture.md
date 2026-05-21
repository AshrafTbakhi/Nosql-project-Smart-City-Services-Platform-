# Smart City NoSQL Architecture

## Objective

The system demonstrates a Smart City Citizen Services platform that integrates four NoSQL database types through one Docker Compose prototype.

## Components

- Express app: demo UI and API on `http://localhost:3000`.
- MongoDB: document database for citizen profiles and service requests.
- Redis: cache for active sessions, popular services, and popular locations.
- Neo4j: graph database for relationships between citizens, requests, services, departments, and locations.
- Cassandra: wide-column database for request status timelines and write-heavy logs.

## Docker Service Names

The application runs inside Docker and connects by service name:

- MongoDB: `mongodb://mongo:27017/smart_city`
- Redis: `redis://redis:6379`
- Neo4j: `bolt://neo4j:7687`
- Cassandra: `cassandra`

## Data Distribution

### MongoDB

Collections:

- `citizens`
- `service_requests`

MongoDB is used for flexible user-facing documents because citizens and reports can contain nested preferences, location references, status fields, and changing metadata.

### Redis

Keys:

- `session:<citizenId>`
- `service:<serviceId>`
- `location:<locationId>`
- `popular:services`
- `popular:locations`

Redis provides fast reads for sessions and frequently accessed service/location data.

### Neo4j

Nodes:

- `Citizen`
- `Request`
- `Service`
- `Department`
- `Location`

Relationships:

- `REQUESTED`
- `LIVES_IN`
- `FOR_SERVICE`
- `HANDLED_BY`
- `LOCATED_IN`

Neo4j is used because the demo needs relationship traversal, such as citizen to request to responsible department and location.

### Cassandra

Keyspace:

- `smart_city`

Table:

- `request_status_logs`

Cassandra stores the chronological status history for each service request using `request_id` as the partition key and `logged_at` as the clustering key.

## Demo Flow

1. `docker compose up --build` starts all databases and the app.
2. The app command runs `npm run seed` before `npm start`.
3. The seed script inserts the same Smart City sample domain into all databases.
4. The browser demo and API aggregate data across MongoDB, Redis, Neo4j, and Cassandra.
5. Each database can also be entered from CMD/PowerShell for direct CRUD queries.
