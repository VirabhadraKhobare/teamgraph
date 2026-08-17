const express = require("express");
const { runQuery, verifyConnectivity } = require("../db");
const Q = require("../queries");

const router = express.Router();

// Wraps a route handler so DB/connection errors become clean JSON
// responses instead of crashing the process or leaking stack traces.
function safeRoute(handler) {
  return async (req, res) => {
    try {
      await handler(req, res);
    } catch (err) {
      console.error(`[api] ${req.method} ${req.originalUrl} failed:`, err.message);
      res.status(503).json({
        error: "database_unreachable",
        message:
          "We couldn't reach the graph database right now. Please try again shortly.",
      });
    }
  };
}

router.get(
  "/health",
  safeRoute(async (req, res) => {
    await verifyConnectivity();
    res.json({ status: "ok" });
  })
);

router.get(
  "/stats",
  safeRoute(async (req, res) => {
    const rows = await runQuery(Q.GRAPH_STATS);
    res.json(rows[0] || { people: 0, skills: 0, projects: 0, relationships: 0 });
  })
);

router.get(
  "/people/search",
  safeRoute(async (req, res) => {
    const term = (req.query.q || "").trim();
    if (!term) return res.json([]);
    const rows = await runQuery(Q.SEARCH_PEOPLE, { term });
    res.json(rows.map((r) => r.person));
  })
);

router.get(
  "/people/:id",
  safeRoute(async (req, res) => {
    const rows = await runQuery(Q.PERSON_PROFILE, { personId: req.params.id });
    if (!rows.length || !rows[0].person) {
      return res.status(404).json({ error: "not_found", message: "Person not found." });
    }
    res.json(rows[0]);
  })
);

router.get(
  "/people/:id/recommendations",
  safeRoute(async (req, res) => {
    const rows = await runQuery(Q.RECOMMEND_COLLABORATORS, { personId: req.params.id });
    res.json(rows);
  })
);

router.get(
  "/people/:fromId/path/:toId",
  safeRoute(async (req, res) => {
    const { fromId, toId } = req.params;
    const rows = await runQuery(Q.SHORTEST_COLLAB_PATH, { fromId, toId });
    if (!rows.length) {
      return res.json({ connected: false, chain: [], hops: null });
    }
    res.json({ connected: true, chain: rows[0].chain, hops: rows[0].hops });
  })
);

router.get(
  "/skills",
  safeRoute(async (req, res) => {
    const rows = await runQuery(Q.ALL_SKILLS);
    res.json(rows.map((r) => r.skill));
  })
);

router.get(
  "/skills/:id/experts",
  safeRoute(async (req, res) => {
    const rows = await runQuery(Q.EXPERTS_BY_SKILL, { skillId: req.params.id });
    res.json(rows);
  })
);

module.exports = router;
