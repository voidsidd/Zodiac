"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.processEvent = processEvent;
exports.getStats = getStats;
exports.getTelemetry = getTelemetry;
exports.getRecentReports = getRecentReports;
const memory_1 = require("./memory");
const router_1 = require("./router");
const stats = {
    total_incidents: 0,
    total_cost_usd: 0,
    avg_latency_ms: 0,
    model_breakdown: {},
    memory_hits: 0,
    high_severity_incidents: 0
};
const telemetry = [];
const reports = [];
function parseModelOutput(text) {
    try {
        const jsonStart = text.indexOf("{");
        const jsonEnd = text.lastIndexOf("}");
        if (jsonStart >= 0 && jsonEnd > jsonStart) {
            const parsed = JSON.parse(text.slice(jsonStart, jsonEnd + 1));
            if (parsed.summary && parsed.pattern && parsed.action) {
                return {
                    summary: parsed.summary,
                    pattern: parsed.pattern,
                    action: parsed.action,
                    confidence: Math.max(0, Math.min(1, Number(parsed.confidence ?? 0.7)))
                };
            }
        }
    }
    catch {
        // fall through to regex parser
    }
    const summaryMatch = text.match(/SUMMARY\s*:\s*(.+)/i);
    const patternMatch = text.match(/PATTERN\s*:\s*(.+)/i);
    const actionMatch = text.match(/ACTION\s*:\s*(.+)/i);
    return {
        summary: summaryMatch?.[1]?.trim() ?? "Unable to extract summary.",
        pattern: patternMatch?.[1]?.trim() ?? "Unable to extract pattern.",
        action: actionMatch?.[1]?.trim() ?? "Escalate to on-site security supervisor.",
        confidence: 0.55
    };
}
async function processEvent(event) {
    const memory = await (0, memory_1.recallSimilarIncidents)(event);
    const prompt = [
        "You are Axon, a SOC intelligence analyst for physical security telemetry.",
        "Correlate incoming SIEM alerts with historical context.",
        "Return strict JSON with keys: summary, pattern, action, confidence.",
        "",
        `EVENT ID: ${event.id}`,
        `EVENT SOURCE: ${event.source}`,
        `EVENT TYPE: ${event.event_type}`,
        `SEVERITY: ${event.severity}`,
        `LOCATION: ${event.location}`,
        `TIMESTAMP: ${event.timestamp}`,
        `DESCRIPTION: ${event.description}`,
        `ACTOR ID: ${event.actor_id ?? "n/a"}`,
        `SENSOR ID: ${event.sensor_id ?? "n/a"}`,
        "",
        "MEMORY CONTEXT:",
        memory.context || "No prior correlated incidents found.",
        "",
        "Rules:",
        "- summary: one sentence with concrete risk.",
        "- pattern: explicitly state recurrence count or state no pattern.",
        "- action: provide operational steps with urgency.",
        "- confidence: number 0 to 1."
    ].join("\n");
    const completion = await (0, router_1.routedCompletion)(prompt, event.severity);
    const parsed = parseModelOutput(completion.text);
    const report = {
        event_id: event.id,
        severity: event.severity,
        summary: parsed.summary,
        pattern: parsed.pattern,
        recommended_action: parsed.action,
        model_used: completion.model_used,
        cost_usd: completion.cost_usd,
        latency_ms: completion.latency_ms,
        timestamp: new Date().toISOString(),
        memory_hits: memory.hits,
        memory_graph: memory.graph,
        memory_context: memory.context || "No prior correlated incidents found.",
        confidence: parsed.confidence
    };
    const priorCount = stats.total_incidents;
    stats.total_incidents += 1;
    stats.total_cost_usd += report.cost_usd;
    stats.avg_latency_ms =
        priorCount === 0
            ? report.latency_ms
            : (stats.avg_latency_ms * priorCount + report.latency_ms) / stats.total_incidents;
    stats.model_breakdown[report.model_used] = (stats.model_breakdown[report.model_used] ?? 0) + 1;
    if (memory.hits.length > 0) {
        stats.memory_hits += 1;
    }
    if (event.severity === "high") {
        stats.high_severity_incidents += 1;
    }
    telemetry.push({
        timestamp: report.timestamp,
        latency_ms: report.latency_ms,
        cost_usd: report.cost_usd
    });
    while (telemetry.length > 120) {
        telemetry.shift();
    }
    reports.unshift(report);
    while (reports.length > 80) {
        reports.pop();
    }
    await (0, memory_1.storeIncident)(event, report);
    return report;
}
function getStats() {
    return { ...stats, model_breakdown: { ...stats.model_breakdown } };
}
function getTelemetry() {
    return [...telemetry];
}
function getRecentReports() {
    return [...reports];
}
