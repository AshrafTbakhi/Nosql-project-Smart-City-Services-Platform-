# Requirement Analysis & Database Selection

## Main Entities

- Citizen: account data, contact information, preferred language, notification channels, and home location.
- Location: area, zone, and geographic coordinates.
- Service: waste collection, traffic congestion, street lights, and similar municipal services.
- Department: responsible city unit that handles service requests.
- Service Request: citizen report, status, priority, timestamps, updates, and resolution data.
- Session/Cache Entry: active user sessions and frequently accessed services or locations.
- Urban Relationship: citizen lives in location, citizen submits request, request belongs to service, request is assigned to department, request occurs at location.

## Database Selection

### MongoDB

MongoDB stores citizen profiles because citizen data is document-oriented and may change over time. Preferences can be embedded inside the citizen document without forcing a rigid schema.

### Cassandra

Cassandra stores service requests and status updates because the platform can receive a high volume of reports from many areas. It is suitable for write-heavy time-series access patterns such as requests by location, status, or creation date.

### Neo4j

Neo4j stores the urban network because the project needs relationships between citizens, services, departments, requests, and locations. Graph queries can answer questions such as which department handles the most reports in a zone, or what services are connected to a citizen.

### Redis

Redis stores active sessions, frequently accessed services, and hot locations. It improves performance for repeated reads and short-lived data.

## Justification Summary

The system uses polyglot persistence: each data type is stored in the database that best matches its structure and query pattern. This improves performance and clarity but increases integration complexity.

