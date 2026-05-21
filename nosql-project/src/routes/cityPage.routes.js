function renderHomePage() {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Smart City Services Platform</title>
  <style>
    :root {
      color-scheme: light;
      --ink: #18212f;
      --muted: #64748b;
      --line: #d7dee8;
      --surface: #ffffff;
      --band: #f4f7fa;
      --soft: #eef6f4;
      --accent: #0f766e;
      --accent-dark: #115e59;
      --warning: #b45309;
      --blue: #1d4ed8;
      --red: #b91c1c;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: Arial, Helvetica, sans-serif;
      color: var(--ink);
      background: var(--band);
    }
    header {
      background: #12343b;
      color: #fff;
      padding: 26px min(6vw, 64px) 24px;
      border-bottom: 5px solid #1f8a7a;
    }
    .hero {
      display: grid;
      grid-template-columns: 1.4fr .8fr;
      gap: 24px;
      align-items: end;
      width: min(1180px, 92vw);
      margin: 0 auto;
    }
    header h1 {
      margin: 0 0 10px;
      font-size: clamp(30px, 4vw, 50px);
      letter-spacing: 0;
    }
    header p {
      margin: 0;
      max-width: 830px;
      color: #d6e4e5;
      line-height: 1.65;
    }
    .stack {
      display: grid;
      gap: 8px;
      background: rgba(255,255,255,.09);
      border: 1px solid rgba(255,255,255,.18);
      border-radius: 8px;
      padding: 14px;
    }
    .stack span { color: #d6e4e5; font-size: 13px; }
    .stack strong { font-size: 18px; }
    main {
      width: min(1180px, 92vw);
      margin: 22px auto 48px;
      display: grid;
      gap: 18px;
    }
    .metrics, .db-grid, .split, .analytics-grid {
      display: grid;
      gap: 14px;
    }
    .metrics { grid-template-columns: repeat(4, minmax(0, 1fr)); }
    .db-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); }
    .split { grid-template-columns: .95fr 1.35fr; align-items: start; }
    .analytics-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .citizen-tools { grid-template-columns: .85fr 1.15fr; align-items: start; }
    .panel, .metric, .db-card, form {
      background: var(--surface);
      border: 1px solid var(--line);
      border-radius: 8px;
      padding: 16px;
    }
    .metric strong {
      display: block;
      font-size: 28px;
      color: var(--accent);
      margin-bottom: 4px;
    }
    .metric span, .db-card p, .small {
      color: var(--muted);
      font-size: 13px;
      line-height: 1.5;
    }
    .db-card strong {
      display: block;
      margin-bottom: 6px;
      font-size: 16px;
    }
    .tag {
      display: inline-block;
      margin-top: 10px;
      padding: 4px 8px;
      border-radius: 999px;
      background: var(--soft);
      color: var(--accent-dark);
      font-size: 12px;
      font-weight: 700;
    }
    h2 { margin: 0 0 12px; font-size: 20px; }
    h3 { margin: 0 0 10px; font-size: 16px; }
    label { display: block; font-size: 13px; color: var(--muted); margin: 10px 0 5px; }
    input, select, textarea, button {
      width: 100%;
      min-height: 38px;
      border: 1px solid var(--line);
      border-radius: 6px;
      padding: 8px 10px;
      font: inherit;
    }
    textarea { min-height: 76px; resize: vertical; }
    button {
      margin-top: 12px;
      background: var(--accent);
      color: #fff;
      border-color: var(--accent);
      cursor: pointer;
      font-weight: 700;
    }
    button.secondary {
      margin: 0;
      min-height: 34px;
      background: #eff6ff;
      color: var(--blue);
      border-color: #bfdbfe;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      background: var(--surface);
      border-radius: 8px;
      overflow: hidden;
    }
    th, td {
      text-align: left;
      padding: 11px 12px;
      border-bottom: 1px solid var(--line);
      vertical-align: top;
      font-size: 14px;
    }
    th { background: #e9f2f1; font-size: 13px; color: #234044; }
    .table-scroll {
      max-height: 430px;
      overflow-y: auto;
      border: 1px solid var(--line);
      border-radius: 8px;
    }
    .table-scroll table { border-radius: 0; }
    .table-scroll thead th {
      position: sticky;
      top: 0;
      z-index: 1;
    }
    .directory-scroll { max-height: 320px; }
    .graph-scroll {
      max-height: 460px;
      overflow-y: auto;
      padding-right: 4px;
    }
    .status { font-weight: 700; color: var(--warning); }
    .resolved { color: var(--accent); }
    .submitted { color: var(--blue); }
    .bar-row { display: grid; gap: 6px; margin: 12px 0; }
    .bar-meta { display: flex; justify-content: space-between; gap: 10px; font-size: 13px; }
    .bar {
      height: 10px;
      border-radius: 999px;
      background: #e2e8f0;
      overflow: hidden;
    }
    .bar > span {
      display: block;
      height: 100%;
      background: var(--accent);
      border-radius: 999px;
    }
    .graph {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }
    .node, .edge {
      border: 1px solid var(--line);
      border-radius: 7px;
      padding: 10px;
      background: #fbfdff;
      font-size: 13px;
    }
    .node strong, .edge strong { display: block; margin-bottom: 4px; }
    .edge { background: #fffaf0; }
    .endpoint {
      color: var(--muted);
      font-family: Consolas, "Courier New", monospace;
      font-size: 12px;
    }
    .notice {
      padding: 12px 14px;
      border: 1px solid #bfdbfe;
      background: #eff6ff;
      color: #1e3a8a;
      border-radius: 8px;
      font-size: 14px;
      line-height: 1.55;
    }
    @media (max-width: 980px) {
      .hero, .split { grid-template-columns: 1fr; }
      .metrics, .db-grid, .analytics-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    @media (max-width: 620px) {
      .metrics, .db-grid, .analytics-grid, .graph { grid-template-columns: 1fr; }
      th:nth-child(3), td:nth-child(3) { display: none; }
    }
  </style>
</head>
<body>
  <header>
    <div class="hero">
      <div>
        <h1>Smart City Services Platform</h1>
        <p>Operational NoSQL prototype for citizen profiles, city service requests, department routing, urban relationship analysis, analytics, and cache-backed hot locations.</p>
      </div>
      <div class="stack">
        <span>Integrated Databases</span>
        <strong>MongoDB + Cassandra + Neo4j + Redis</strong>
        <span>Prototype runs locally with mock data, while the design documents map each part to the real NoSQL database.</span>
      </div>
    </div>
  </header>
  <main>
    <section class="metrics" id="metrics"></section>

    <section class="db-grid">
      <div class="db-card"><strong>MongoDB</strong><p>Citizen profiles, locations, preferences, and flexible account documents.</p><span class="tag">Document DB</span></div>
      <div class="db-card"><strong>Cassandra</strong><p>High-volume service requests and status updates queried by area and time.</p><span class="tag">Wide Column</span></div>
      <div class="db-card"><strong>Neo4j</strong><p>Urban network: citizens, requests, services, departments, and locations.</p><span class="tag">Graph DB</span></div>
      <div class="db-card"><strong>Redis</strong><p>Active sessions, frequently accessed services, and hot location counters.</p><span class="tag">Cache</span></div>
    </section>

    <section class="split">
      <div class="panel">
        <h2>Submit Service Request</h2>
        <form id="requestForm">
          <label>Citizen</label>
          <select name="citizenId" id="citizenSelect"></select>
          <label>Service</label>
          <select name="serviceId">
            <option value="srv-1" data-department="dep-1">Waste Collection</option>
            <option value="srv-2" data-department="dep-2">Traffic Congestion</option>
            <option value="srv-3" data-department="dep-3">Street Lights</option>
          </select>
          <label>Location</label>
          <select name="locationId" id="locationSelect"></select>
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
      <div class="panel">
        <h2>Most Reported Issues</h2>
        <div id="issueBars"></div>
      </div>
      <div class="panel">
        <h2>Busiest Areas</h2>
        <div id="areaBars"></div>
      </div>
      <div class="panel">
        <h2>Redis Cache View</h2>
        <div id="cacheBars"></div>
      </div>
    </section>

    <section class="split citizen-tools">
      <div class="panel">
        <h2>Add Citizen</h2>
        <form id="citizenForm">
          <label>Name</label>
          <input name="name" value="New Citizen" required>
          <label>Email</label>
          <input name="email" type="email" value="citizen@example.com" required>
          <label>Phone</label>
          <input name="phone" value="+970599000000">
          <label>Home Location</label>
          <select name="locationId" id="citizenLocationSelect"></select>
          <button type="submit">Add Citizen</button>
        </form>
      </div>

      <div class="panel">
        <h2>Citizen Directory</h2>
        <div class="table-scroll directory-scroll">
          <table>
            <thead><tr><th>Name</th><th>Email</th><th>Location</th></tr></thead>
            <tbody id="citizensBody"></tbody>
          </table>
        </div>
      </div>
    </section>

    <section class="panel">
      <h2>Citizen Urban Network</h2>
      <p class="small">This section represents the Neo4j graph query result for citizen <span class="endpoint">cit-1</span>.</p>
      <div class="graph">
        <div>
          <h3>Nodes</h3>
          <div class="graph-scroll" id="graphNodes"></div>
        </div>
        <div>
          <h3>Relationships</h3>
          <div class="graph-scroll" id="graphEdges"></div>
        </div>
      </div>
    </section>
  </main>
  <script>
    async function load() {
      const citizens = await fetch("/api/citizens").then((res) => res.json());
      const locations = await fetch("/api/locations").then((res) => res.json());
      const requests = await fetch("/api/requests").then((res) => res.json());
      const analytics = await fetch("/api/analytics").then((res) => res.json());
      const graph = await fetch("/api/graph/citizen/cit-1").then((res) => res.json());

      renderCitizens(citizens, locations);
      renderLocations(locations);
      renderMetrics(citizens, requests, analytics);
      renderRequests(requests);
      renderAnalytics(analytics);
      renderGraph(graph);
    }

    function renderCitizens(citizens, locations) {
      const locationMap = new Map(locations.map((location) => [location.id, location]));
      document.getElementById("citizenSelect").innerHTML = citizens
        .map((citizen) => '<option value="' + escapeHtml(citizen.id) + '">' + escapeHtml(citizen.name) + '</option>')
        .join("");

      document.getElementById("citizensBody").innerHTML = citizens
        .map((citizen) => {
          const location = locationMap.get(citizen.locationId);
          return '<tr><td>' + escapeHtml(citizen.name) + '</td><td>' + escapeHtml(citizen.email) + '</td><td>' + escapeHtml(locationLabel(location)) + '</td></tr>';
        })
        .join("");
    }

    function renderLocations(locations) {
      const options = locations
        .map((location) => '<option value="' + escapeHtml(location.id) + '">' + escapeHtml(locationLabel(location)) + '</option>')
        .join("");
      document.getElementById("locationSelect").innerHTML = options;
      document.getElementById("citizenLocationSelect").innerHTML = options;
    }

    function renderMetrics(citizens, requests, analytics) {
      const openRequests = requests.filter((request) => request.status !== "Resolved").length;
      document.getElementById("metrics").innerHTML = [
        ["Citizens", citizens.length],
        ["Total Requests", requests.length],
        ["Open Requests", openRequests],
        ["Avg Response Hours", analytics.averageResponseHours]
      ].map(([label, value]) => '<div class="metric"><strong>' + value + '</strong><span>' + label + '</span></div>').join("");
    }

    function renderRequests(requests) {
      document.getElementById("requestsBody").innerHTML = requests.map((request) => {
        const statusClass = request.status === "Resolved" ? "status resolved" : request.status === "Submitted" ? "status submitted" : "status";
        const canUpdate = request.status === "Resolved"
          ? '<span class="small">Closed</span>'
          : '<button class="secondary" data-id="' + escapeHtml(request.id) + '">Mark Resolved</button>';
        return '<tr><td>' + escapeHtml(request.title) + '</td><td class="' + statusClass + '">' + escapeHtml(request.status) + '</td><td>' + escapeHtml(request.priority) + '</td><td>' + new Date(request.createdAt).toLocaleString() + '</td><td>' + canUpdate + '</td></tr>';
      }).join("");

      document.querySelectorAll("button[data-id]").forEach((button) => {
        button.addEventListener("click", async () => {
          await fetch("/api/requests/" + button.dataset.id + "/status", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: "Resolved", note: "Resolved during live demo" })
          });
          await load();
        });
      });
    }

    function renderAnalytics(analytics) {
      renderBars("issueBars", analytics.mostReportedIssues, "service");
      renderBars("areaBars", analytics.busiestAreas, "location");
      renderBars("cacheBars", analytics.cachedHotLocations.map((item) => ({
        name: item.name,
        count: item.views
      })), "name");
    }

    function renderBars(id, rows, labelKey) {
      const max = Math.max(...rows.map((row) => row.count), 1);
      document.getElementById(id).innerHTML = rows.map((row) => {
        const label = row[labelKey];
        const width = Math.max(8, Math.round((row.count / max) * 100));
        return '<div class="bar-row"><div class="bar-meta"><strong>' + escapeHtml(label) + '</strong><span>' + row.count + '</span></div><div class="bar"><span style="width:' + width + '%"></span></div></div>';
      }).join("");
    }

    function renderGraph(graph) {
      document.getElementById("graphNodes").innerHTML = graph.nodes
        .map((node) => '<div class="node"><strong>' + escapeHtml(node.label) + '</strong>' + escapeHtml(node.name) + '<br><span class="endpoint">' + escapeHtml(node.id) + '</span></div>')
        .join("");
      document.getElementById("graphEdges").innerHTML = graph.relationships
        .map((edge) => '<div class="edge"><strong>' + escapeHtml(edge.type) + '</strong><span class="endpoint">' + escapeHtml(edge.from) + ' -> ' + escapeHtml(edge.to) + '</span></div>')
        .join("");
    }

    document.getElementById("citizenForm").addEventListener("submit", async (event) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      await fetch("/api/citizens", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.get("name"),
          email: form.get("email"),
          phone: form.get("phone"),
          locationId: form.get("locationId"),
          preferences: { language: "Arabic", channels: ["SMS", "App"], topics: ["Waste", "Traffic", "Street Lights"] }
        })
      });
      event.currentTarget.reset();
      await load();
    });

    document.getElementById("requestForm").addEventListener("submit", async (event) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      const selectedService = event.currentTarget.serviceId.selectedOptions[0];
      await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          citizenId: form.get("citizenId"),
          serviceId: form.get("serviceId"),
          departmentId: selectedService.dataset.department,
          locationId: form.get("locationId"),
          title: form.get("title"),
          description: form.get("description")
        })
      });
      await load();
    });

    function escapeHtml(value) {
      return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
    }

    function locationLabel(location) {
      if (!location) return "Unknown location";
      return location.arabicName + " / " + location.name;
    }

    load();
  </script>
</body>
</html>`;
}

module.exports = { renderHomePage };
