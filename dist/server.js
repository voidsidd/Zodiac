"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const cors_1 = __importDefault(require("cors"));
const express_1 = __importDefault(require("express"));
const path_1 = __importDefault(require("path"));
const agent_1 = require("./agent");
const demo_events_1 = require("./demo-events");
const app = (0, express_1.default)();
app.use((0, cors_1.default)());
app.use(express_1.default.json());
app.use(express_1.default.static(path_1.default.join(__dirname, "..", "public")));
const clients = new Set();
let processingChain = Promise.resolve();
function streamWrite(res, envelope) {
    res.write(`event: ${envelope.type}\n`);
    res.write(`data: ${JSON.stringify(envelope)}\n\n`);
}
function broadcast(type, payload) {
    const envelope = {
        type,
        timestamp: new Date().toISOString(),
        payload
    };
    for (const client of clients) {
        streamWrite(client, envelope);
    }
}
setInterval(() => {
    broadcast("heartbeat", { ok: true });
}, 15000);
app.get("/", (_req, res) => {
    res.sendFile(path_1.default.join(__dirname, "..", "public", "index.html"));
});
app.get("/api/events", (_req, res) => {
    res.json(demo_events_1.demoEvents);
});
app.get("/api/stats", (_req, res) => {
    res.json((0, agent_1.getStats)());
});
app.get("/api/telemetry", (_req, res) => {
    res.json((0, agent_1.getTelemetry)());
});
app.get("/api/reports", (_req, res) => {
    res.json((0, agent_1.getRecentReports)());
});
app.get("/api/stream", (req, res) => {
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    clients.add(res);
    streamWrite(res, {
        type: "heartbeat",
        timestamp: new Date().toISOString(),
        payload: { connected: true }
    });
    req.on("close", () => {
        clients.delete(res);
    });
});
async function processAndBroadcast(eventId) {
    const event = demo_events_1.demoEvents.find((entry) => entry.id === eventId);
    if (!event) {
        broadcast("error", { eventId, message: "Event not found" });
        return;
    }
    broadcast("ingest", { event });
    broadcast("processing", { eventId, stage: "memory_recall" });
    try {
        const report = await (0, agent_1.processEvent)(event);
        broadcast("report", { report, event });
        broadcast("stats", { stats: (0, agent_1.getStats)(), telemetry: (0, agent_1.getTelemetry)() });
    }
    catch (error) {
        broadcast("error", {
            eventId,
            message: error instanceof Error ? error.message : "Unknown processing failure"
        });
    }
}
app.post("/api/process", async (req, res) => {
    const { eventId } = req.body;
    if (!eventId) {
        res.status(400).json({ error: "eventId is required" });
        return;
    }
    const event = demo_events_1.demoEvents.find((entry) => entry.id === eventId);
    if (!event) {
        res.status(404).json({ error: "Event not found" });
        return;
    }
    broadcast("processing", { eventId, stage: "queued" });
    processingChain = processingChain.then(async () => {
        await processAndBroadcast(eventId);
    });
    await processingChain;
    const report = (0, agent_1.getRecentReports)().find((entry) => entry.event_id === eventId);
    if (!report) {
        res.status(500).json({ error: "Failed to generate report" });
        return;
    }
    res.json(report);
});
app.post("/api/process-all", async (_req, res) => {
    broadcast("processing", { stage: "batch_start", count: demo_events_1.demoEvents.length });
    processingChain = processingChain.then(async () => {
        for (let index = 0; index < demo_events_1.demoEvents.length; index += 1) {
            const event = demo_events_1.demoEvents[index];
            broadcast("processing", { eventId: event.id, stage: "queued", index: index + 1, total: demo_events_1.demoEvents.length });
            await processAndBroadcast(event.id);
            if (index < demo_events_1.demoEvents.length - 1) {
                await new Promise((resolve) => {
                    setTimeout(() => resolve(), 650);
                });
            }
        }
        broadcast("processing", { stage: "batch_complete" });
    });
    await processingChain;
    res.json({ ok: true });
});
exports.default = app;
