/**
 * Central place for every Cypher query the app runs. Keeping them here
 * (instead of scattered in route handlers) makes them easy to review,
 * test, and reuse. All queries are parameterised.
 */

// ---- Simple lookups -------------------------------------------------

const SEARCH_PEOPLE = `
  MATCH (p:Person)
  WHERE toLower(p.name) CONTAINS toLower($term)
  RETURN p { .id, .name, .title, .team } AS person
  ORDER BY p.name
  LIMIT 20
`;

const PERSON_PROFILE = `
  MATCH (p:Person {id: $personId})
  OPTIONAL MATCH (p)-[:HAS_SKILL]->(s:Skill)
  OPTIONAL MATCH (p)-[:WORKED_ON]->(proj:Project)
  RETURN p { .id, .name, .title, .team } AS person,
         collect(DISTINCT s { .id, .name }) AS skills,
         collect(DISTINCT proj { .id, .name, .status }) AS projects
`;

// ---- The "awkward in SQL" query: transitive skill+collab recommendation
// 2-hop pattern: find people who (a) share a skill with me and
// (b) have collaborated (via a shared project) with someone I've
// already worked with directly — but are NOT people I've worked with
// myself. In SQL this is a multi-way self-join with de-duplication;
// here it's one pattern.
const RECOMMEND_COLLABORATORS = `
  MATCH (me:Person {id: $personId})-[:HAS_SKILL]->(s:Skill)<-[:HAS_SKILL]-(candidate:Person)
  WHERE candidate <> me
  MATCH (me)-[:WORKED_ON]->(:Project)<-[:WORKED_ON]-(bridge:Person)-[:WORKED_ON]->(:Project)<-[:WORKED_ON]-(candidate)
  WHERE NOT (me)-[:WORKED_ON]->(:Project)<-[:WORKED_ON]-(candidate)
  RETURN candidate { .id, .name, .title, .team } AS person,
         collect(DISTINCT s.name) AS sharedSkills,
         collect(DISTINCT bridge.name) AS connectedThrough
  ORDER BY size(sharedSkills) DESC
  LIMIT 10
`;

// ---- Multi-hop: shortest collaboration path between two people ------
// Uses variable-length path search, trivial in Cypher, painful (recursive
// CTE) in standard SQL.
const SHORTEST_COLLAB_PATH = `
  MATCH (a:Person {id: $fromId}), (b:Person {id: $toId})
  MATCH path = shortestPath((a)-[:WORKED_ON*..6]-(b))
  RETURN [n IN nodes(path) | CASE WHEN n:Person THEN n.name ELSE n.name END] AS chain,
         length(path) AS hops
`;

// ---- Experts by skill, ranked by number of related projects ---------
const EXPERTS_BY_SKILL = `
  MATCH (p:Person)-[:HAS_SKILL]->(s:Skill {id: $skillId})
  OPTIONAL MATCH (p)-[:WORKED_ON]->(proj:Project)
  RETURN p { .id, .name, .title, .team } AS person, count(DISTINCT proj) AS projectCount
  ORDER BY projectCount DESC
  LIMIT 20
`;

const ALL_SKILLS = `
  MATCH (s:Skill)
  RETURN s { .id, .name } AS skill
  ORDER BY s.name
`;

const GRAPH_STATS = `
  MATCH (p:Person) WITH count(p) AS people
  MATCH (s:Skill) WITH people, count(s) AS skills
  MATCH (pr:Project) WITH people, skills, count(pr) AS projects
  MATCH ()-[r]->() RETURN people, skills, projects, count(r) AS relationships
`;

module.exports = {
  SEARCH_PEOPLE,
  PERSON_PROFILE,
  RECOMMEND_COLLABORATORS,
  SHORTEST_COLLAB_PATH,
  EXPERTS_BY_SKILL,
  ALL_SKILLS,
  GRAPH_STATS,
};
