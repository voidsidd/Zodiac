"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.demoEvents = void 0;
exports.demoEvents = [
    {
        id: "SOC-001",
        timestamp: "2026-05-19T08:12:00Z",
        source: "badge_reader",
        location: "Loading Dock B",
        event_type: "tailgating",
        severity: "medium",
        description: "Two entries detected within 1.2 seconds on single credential at restricted gate",
        actor_id: "BADGE-1182",
        sensor_id: "BR-DOCKB-02",
        ticket_ref: "TKT-3412"
    },
    {
        id: "SOC-002",
        timestamp: "2026-05-19T11:34:00Z",
        source: "motion_sensor",
        location: "Server Room Corridor",
        event_type: "after_hours_motion",
        severity: "high",
        description: "Persistent movement for 18 minutes without corresponding badge event",
        sensor_id: "MOT-SR-17",
        ticket_ref: "TKT-3417"
    },
    {
        id: "SOC-003",
        timestamp: "2026-05-19T15:09:00Z",
        source: "door_contact",
        location: "Finance Office Side Door",
        event_type: "door_ajar_timeout",
        severity: "low",
        description: "Side door remained unlatched beyond configured 45-second threshold",
        sensor_id: "DC-FIN-04",
        ticket_ref: "TKT-3429"
    },
    {
        id: "SOC-004",
        timestamp: "2026-05-20T09:05:00Z",
        source: "door_contact",
        location: "Loading Dock B",
        event_type: "door_forced_open",
        severity: "medium",
        description: "Door remained ajar for 64 seconds during controlled-delivery window",
        sensor_id: "DC-DOCKB-01",
        ticket_ref: "TKT-3440"
    },
    {
        id: "SOC-005",
        timestamp: "2026-05-20T14:22:00Z",
        source: "camera_metadata",
        location: "Loading Dock B",
        event_type: "loitering_cluster",
        severity: "medium",
        description: "Metadata flag indicates repeated loitering pattern near access lane",
        sensor_id: "CAM-META-DOCKB-03",
        ticket_ref: "TKT-3448"
    },
    {
        id: "SOC-006",
        timestamp: "2026-05-20T23:48:00Z",
        source: "access_control",
        location: "Executive Floor Turnstile",
        event_type: "credential_replay_suspected",
        severity: "high",
        description: "Same credential hash presented at two readers 22 seconds apart on different floors",
        actor_id: "BADGE-4410",
        sensor_id: "AC-EXE-01",
        ticket_ref: "TKT-3460"
    },
    {
        id: "SOC-007",
        timestamp: "2026-05-21T02:15:00Z",
        source: "perimeter_sensor",
        location: "East Perimeter Gate",
        event_type: "gate_breach_attempt",
        severity: "high",
        description: "Perimeter vibration + contact mismatch suggests attempted forced entry",
        sensor_id: "PER-EAST-09",
        ticket_ref: "TKT-3473"
    },
    {
        id: "SOC-008",
        timestamp: "2026-05-21T06:41:00Z",
        source: "motion_sensor",
        location: "Archive Basement",
        event_type: "unexpected_presence",
        severity: "medium",
        description: "Motion sequence triggered in basement while no authorized shift schedule exists",
        sensor_id: "MOT-ARC-02",
        ticket_ref: "TKT-3481"
    },
    {
        id: "SOC-009",
        timestamp: "2026-05-21T08:55:00Z",
        source: "badge_reader",
        location: "Server Room Corridor",
        event_type: "escort_policy_violation",
        severity: "high",
        description: "Unescorted contractor badge entered restricted corridor with no escort token",
        actor_id: "VENDOR-77",
        sensor_id: "BR-SR-06",
        ticket_ref: "TKT-3492"
    },
    {
        id: "SOC-010",
        timestamp: "2026-05-21T12:33:00Z",
        source: "camera_metadata",
        location: "Visitor Lobby",
        event_type: "crowd_density_spike",
        severity: "low",
        description: "Lobby occupancy exceeded normal lunch baseline by 42 percent for 9 minutes",
        sensor_id: "CAM-META-LOB-01",
        ticket_ref: "TKT-3504"
    },
    {
        id: "SOC-011",
        timestamp: "2026-05-21T16:11:00Z",
        source: "access_control",
        location: "R&D Lab Entrance",
        event_type: "after_hours_access_request",
        severity: "medium",
        description: "Repeated denied access attempts outside approved R&D schedule",
        actor_id: "BADGE-9012",
        sensor_id: "AC-RND-03",
        ticket_ref: "TKT-3512"
    },
    {
        id: "SOC-012",
        timestamp: "2026-05-21T21:27:00Z",
        source: "door_contact",
        location: "Loading Dock B",
        event_type: "door_forced_open",
        severity: "high",
        description: "Forced-open pattern repeated with longer hold time and no linked delivery manifest",
        sensor_id: "DC-DOCKB-01",
        ticket_ref: "TKT-3520"
    }
];
