"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.recallSimilarIncidents = recallSimilarIncidents;
exports.storeIncident = storeIncident;
exports.isMemorySimulationMode = isMemorySimulationMode;
const hindsight_client_1 = require("@vectorize-io/hindsight-client");
const apiKey = process.env.HINDSIGHT_API_KEY ?? "";
const simulationMode = apiKey.trim().length === 0;
const hindsight = simulationMode
    ? null
    : new hindsight_client_1.HindsightClient({
        baseUrl: process.env.HINDSIGHT_API_URL ?? "https://api.hindsight.vectorize.io",
        apiKey
    });
const bankId = process.env.HINDSIGHT_BANK_ID ?? "axon-soc";
let bankInitialized = false;
const simMemoryStore = [
    {
        id: "SIM-HIST-001",
        content: "Incident HIST-001 | Source: badge_reader | Location: Loading Dock B | Type: tailgating | Severity: medium | Summary: Dual entry on one badge during morning receiving shift | Pattern: Similar entry timing seen in prior shift handovers | Action: Temporary escort checkpoint deployed at dock vestibule",
        timestamp: "2026-05-12T08:21:00Z",
        location: "Loading Dock B",
        source: "badge_reader",
        event_type: "tailgating",
        severity: "medium"
    },
    {
        id: "SIM-HIST-002",
        content: "Incident HIST-002 | Source: motion_sensor | Location: Server Room Corridor | Type: after_hours_motion | Severity: high | Summary: Corridor motion persisted without badge activity for 14 minutes | Pattern: Repeated after-hours movement tied to maintenance vendor window | Action: Vendor escort policy tightened and overnight access list reduced",
        timestamp: "2026-05-14T01:42:00Z",
        location: "Server Room Corridor",
        source: "motion_sensor",
        event_type: "after_hours_motion",
        severity: "high"
    },
    {
        id: "SIM-HIST-003",
        content: "Incident HIST-003 | Source: door_contact | Location: East Perimeter Gate | Type: gate_breach_attempt | Severity: high | Summary: Contact bounce pattern and vibration spike indicated manual tamper attempt | Pattern: Similar tamper signature observed during low-visibility weather periods | Action: Perimeter patrol cadence increased and tamper-sensitive alarm threshold tuned",
        timestamp: "2026-05-16T22:11:00Z",
        location: "East Perimeter Gate",
        source: "perimeter_sensor",
        event_type: "gate_breach_attempt",
        severity: "high"
    },
    {
        id: "SIM-HIST-004",
        content: "Incident HIST-004 | Source: camera_metadata | Location: Loading Dock B | Type: loitering_cluster | Severity: medium | Summary: Metadata cluster detected repeated dwell events near restricted lane | Pattern: Loitering peaks aligned with carrier shift changes | Action: Added active watchlist and lane barrier enforcement during shift overlap",
        timestamp: "2026-05-18T14:05:00Z",
        location: "Loading Dock B",
        source: "camera_metadata",
        event_type: "loitering_cluster",
        severity: "medium"
    }
];
function parseSeverity(value) {
    if (!value)
        return undefined;
    if (value === "low" || value === "medium" || value === "high")
        return value;
    return undefined;
}
function tokenize(input) {
    return new Set(input
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, " ")
        .split(/\s+/)
        .filter((token) => token.length > 2));
}
function similarity(query, text) {
    const q = tokenize(query);
    const t = tokenize(text);
    if (!q.size || !t.size)
        return 0;
    let overlap = 0;
    for (const token of q) {
        if (t.has(token))
            overlap += 1;
    }
    return overlap / Math.max(q.size, 1);
}
function mapRecallResult(result, score) {
    return {
        id: result.id,
        text: result.text,
        timestamp: result.occurred_start ?? result.mentioned_at,
        location: result.metadata?.location,
        source: result.metadata?.source,
        severity: parseSeverity(result.metadata?.severity),
        similarity: score
    };
}
function mapSimMemory(mem, score) {
    return {
        id: mem.id,
        text: mem.content,
        timestamp: mem.timestamp,
        location: mem.location,
        source: mem.source,
        severity: mem.severity,
        similarity: score
    };
}
function buildGraph(event, hits) {
    const nodes = [
        {
            id: event.id,
            label: `${event.event_type} @ ${event.location}`,
            timestamp: event.timestamp,
            severity: event.severity,
            source: event.source,
            location: event.location,
            is_current: true
        },
        ...hits.map((hit) => ({
            id: hit.id,
            label: hit.text.slice(0, 80),
            timestamp: hit.timestamp,
            severity: hit.severity,
            source: hit.source,
            location: hit.location,
            is_current: false
        }))
    ];
    const edges = hits.map((hit, index) => ({
        id: `${event.id}-${hit.id}`,
        source: event.id,
        target: hit.id,
        weight: Math.max(0.25, 1 - index * 0.15),
        reason: "event correlation"
    }));
    for (let i = 0; i < hits.length; i += 1) {
        for (let j = i + 1; j < hits.length; j += 1) {
            edges.push({
                id: `${hits[i].id}-${hits[j].id}`,
                source: hits[i].id,
                target: hits[j].id,
                weight: 0.35,
                reason: "historical linkage"
            });
        }
    }
    return { nodes, edges };
}
async function ensureBank() {
    if (simulationMode || bankInitialized || !hindsight)
        return;
    try {
        await hindsight.createBank(bankId, {
            reflectMission: "You are a SOC memory bank. Retain physical security and facility incident facts with accurate timestamps, locations, and actor behavior patterns.",
            retainMission: "Capture recurring patterns, escalation signs, and operational response outcomes for incident correlation.",
            enableObservations: true,
            observationsMission: "Synthesize recurring physical security risk patterns and deviations over time."
        });
        bankInitialized = true;
    }
    catch (error) {
        console.error("Failed to initialize Hindsight bank:", error);
    }
}
function formatContext(hits) {
    if (!hits.length)
        return "No prior correlated incidents found.";
    return hits
        .slice(0, 5)
        .map((hit, index) => {
        const when = hit.timestamp ?? "unknown-time";
        const where = hit.location ?? "unknown-location";
        const source = hit.source ?? "unknown-source";
        return `${index + 1}. [${when}] (${source}) ${where}: ${hit.text}`;
    })
        .join("\n");
}
function recallSimulated(event) {
    const query = `${event.location} ${event.event_type} ${event.source} ${event.description}`;
    const hits = simMemoryStore
        .map((mem) => ({ mem, score: similarity(query, `${mem.content} ${mem.location} ${mem.event_type}`) }))
        .filter((item) => item.score >= 0.1)
        .sort((a, b) => b.score - a.score)
        .slice(0, 5)
        .map((item) => mapSimMemory(item.mem, item.score));
    return {
        context: formatContext(hits),
        hits,
        graph: buildGraph(event, hits)
    };
}
async function recallSimilarIncidents(event) {
    if (simulationMode || !hindsight) {
        return recallSimulated(event);
    }
    await ensureBank();
    try {
        const query = `${event.location} ${event.event_type} ${event.source} ${event.description}`;
        const response = await hindsight.recall(bankId, query, {
            budget: event.severity === "high" ? "high" : "mid",
            maxTokens: 1400,
            tags: [event.location, event.event_type],
            tagsMatch: "any",
            includeSourceFacts: true
        });
        const hits = response.results
            .slice(0, 5)
            .map((result) => mapRecallResult(result, similarity(query, result.text)));
        return {
            context: formatContext(hits),
            hits,
            graph: buildGraph(event, hits)
        };
    }
    catch (error) {
        console.error("Failed to recall incidents, falling back to simulation:", error);
        return recallSimulated(event);
    }
}
async function storeIncident(event, report) {
    const content = [
        `Incident ${event.id}`,
        `Source: ${event.source}`,
        `Location: ${event.location}`,
        `Type: ${event.event_type}`,
        `Severity: ${event.severity}`,
        `Summary: ${report.summary}`,
        `Pattern: ${report.pattern}`,
        `Action: ${report.recommended_action}`
    ].join(" | ");
    if (simulationMode || !hindsight) {
        simMemoryStore.unshift({
            id: `${event.id}-sim-${Date.now()}`,
            content,
            timestamp: event.timestamp,
            location: event.location,
            source: event.source,
            event_type: event.event_type,
            severity: event.severity
        });
        while (simMemoryStore.length > 200) {
            simMemoryStore.pop();
        }
        return;
    }
    await ensureBank();
    try {
        await hindsight.retain(bankId, content, {
            timestamp: event.timestamp,
            metadata: {
                location: event.location,
                source: event.source,
                event_type: event.event_type,
                severity: event.severity,
                report_id: report.event_id
            },
            tags: [event.location, event.event_type, event.source],
            observationScopes: "all_combinations"
        });
    }
    catch (error) {
        console.error("Failed to store incident in Hindsight, storing in simulation memory:", error);
        simMemoryStore.unshift({
            id: `${event.id}-sim-${Date.now()}`,
            content,
            timestamp: event.timestamp,
            location: event.location,
            source: event.source,
            event_type: event.event_type,
            severity: event.severity
        });
    }
}
function isMemorySimulationMode() {
    return simulationMode;
}
