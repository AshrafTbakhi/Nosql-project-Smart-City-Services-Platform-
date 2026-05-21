const {
  citizens,
  departments,
  locations,
  serviceRequests,
  services
} = require("../mock/seedSmartCityData");

function getCitizenNetwork(citizenId) {
  const citizen = citizens.find((item) => item.id === citizenId);
  if (!citizen) return { citizenId, nodes: [], relationships: [] };

  const citizenRequests = serviceRequests.filter((request) => request.citizenId === citizenId);
  const nodes = [{ id: citizen.id, label: "Citizen", name: citizen.name }];
  const relationships = [];

  addNode(nodes, locations.find((location) => location.id === citizen.locationId), "Location");
  relationships.push({ from: citizen.id, to: citizen.locationId, type: "LIVES_IN" });

  for (const request of citizenRequests) {
    addNode(nodes, request, "Request", request.title);
    addNode(nodes, services.find((service) => service.id === request.serviceId), "Service");
    addNode(nodes, departments.find((department) => department.id === request.departmentId), "Department");
    addNode(nodes, locations.find((location) => location.id === request.locationId), "Location");

    relationships.push({ from: citizen.id, to: request.id, type: "SUBMITTED" });
    relationships.push({ from: request.id, to: request.serviceId, type: "ABOUT_SERVICE" });
    relationships.push({ from: request.id, to: request.departmentId, type: "ASSIGNED_TO" });
    relationships.push({ from: request.id, to: request.locationId, type: "REPORTED_AT" });
  }

  return { citizenId, nodes, relationships };
}

function addNode(nodes, entity, label, fallbackName) {
  if (!entity || nodes.some((node) => node.id === entity.id)) return;
  const name = entity.arabicName ? `${entity.arabicName} / ${entity.name}` : entity.name;
  nodes.push({ id: entity.id, label, name: name || fallbackName || entity.id });
}

module.exports = { getCitizenNetwork };
