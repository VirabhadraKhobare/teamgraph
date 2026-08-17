/**
 * Loads realistic seed data into CognoDB: People, Skills, Projects and
 * the relationships between them. Safe to re-run (clears prior TeamGraph
 * data first, scoped by a marker property so we never wipe unrelated data).
 */
const neo4j = require("neo4j-driver");
require("dotenv").config();

const { COGNODB_URI, COGNODB_USER, COGNODB_PASSWORD } = process.env;

const driver = neo4j.driver(
  COGNODB_URI,
  neo4j.auth.basic(COGNODB_USER, COGNODB_PASSWORD)
);

const TEAMS = ["Platform", "Payments", "Growth", "Data", "Design", "Mobile"];
const TITLES = ["Engineer", "Senior Engineer", "Staff Engineer", "Product Manager", "Designer", "Data Scientist"];
const FIRST_NAMES = ["Amara","Liam","Noor","Kenji","Priya","Diego","Yara","Mateo","Freya","Omar","Ines","Tobias","Chidi","Sana","Lukas","Mei","Anika","Rafael","Elena","Kofi","Hana","Viktor","Ana","Emeka","Nadia","Sven","Zainab","Tomas","Aiko","Bilal"];
const LAST_NAMES = ["Okafor","Chen","Nasser","Sato","Sharma","Reyes","Kilo","Costa","Berg","Haddad","Moreau","Fischer","Adeyemi","Iqbal","Nowak","Wong","Kapoor","Silva","Popescu","Mensah"];

const SKILLS = [
  "GraphQL","React","Kubernetes","Python","Cypher","Machine Learning",
  "Figma","Postgres","Rust","TypeScript","Data Modeling","Terraform",
  "Product Analytics", "UX Research", "Distributed Systems", "Go",
];

const PROJECT_NAMES = [
  "Checkout Revamp","Onboarding Redesign","Fraud Detection Engine","Mobile Offline Mode",
  "Search Relevance v2","Internal Design System","Data Warehouse Migration","Realtime Notifications",
  "A/B Testing Platform","API Gateway Rewrite","Recommendation Service","Localization Rollout",
];
const PROJECT_STATUSES = ["active", "completed", "planned"];

function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function pickN(arr, n) {
  const shuffled = [...arr].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, n);
}

async function seed() {
  const session = driver.session();
  try {
    console.log("[seed] Clearing prior TeamGraph demo data...");
    await session.run(`MATCH (n) WHERE n.demoSource = 'teamgraph' DETACH DELETE n`);

    console.log("[seed] Creating uniqueness constraints...");
    await session.run(`CREATE CONSTRAINT person_id IF NOT EXISTS FOR (p:Person) REQUIRE p.id IS UNIQUE`);
    await session.run(`CREATE CONSTRAINT skill_id IF NOT EXISTS FOR (s:Skill) REQUIRE s.id IS UNIQUE`);
    await session.run(`CREATE CONSTRAINT project_id IF NOT EXISTS FOR (pr:Project) REQUIRE pr.id IS UNIQUE`);

    // --- Skills ---
    console.log("[seed] Creating skills...");
    const skillIds = [];
    for (const name of SKILLS) {
      const id = "skill_" + name.toLowerCase().replace(/[^a-z0-9]+/g, "_");
      skillIds.push({ id, name });
      await session.run(
        `MERGE (s:Skill {id: $id}) SET s.name = $name, s.demoSource = 'teamgraph'`,
        { id, name }
      );
    }

    // --- Projects ---
    console.log("[seed] Creating projects...");
    const projectIds = [];
    for (let i = 0; i < PROJECT_NAMES.length; i++) {
      const id = "proj_" + (i + 1);
      const name = PROJECT_NAMES[i];
      const status = pick(PROJECT_STATUSES);
      projectIds.push({ id, name });
      await session.run(
        `MERGE (p:Project {id: $id}) SET p.name = $name, p.status = $status, p.demoSource = 'teamgraph'`,
        { id, name, status }
      );
    }

    // --- People ---
    console.log("[seed] Creating people...");
    const NUM_PEOPLE = 80;
    const peopleIds = [];
    const usedNames = new Set();
    for (let i = 0; i < NUM_PEOPLE; i++) {
      let name;
      do {
        name = `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`;
      } while (usedNames.has(name));
      usedNames.add(name);

      const id = "person_" + (i + 1);
      const title = pick(TITLES);
      const team = pick(TEAMS);
      peopleIds.push(id);

      await session.run(
        `MERGE (p:Person {id: $id})
         SET p.name = $name, p.title = $title, p.team = $team, p.demoSource = 'teamgraph'`,
        { id, name, title, team }
      );

      // Each person has 2-5 skills
      const personSkills = pickN(skillIds, 2 + Math.floor(Math.random() * 4));
      for (const s of personSkills) {
        await session.run(
          `MATCH (p:Person {id: $pid}), (s:Skill {id: $sid})
           MERGE (p)-[:HAS_SKILL]->(s)`,
          { pid: id, sid: s.id }
        );
      }

      // Each person worked on 1-3 projects
      const personProjects = pickN(projectIds, 1 + Math.floor(Math.random() * 3));
      for (const proj of personProjects) {
        await session.run(
          `MATCH (p:Person {id: $pid}), (pr:Project {id: $prid})
           MERGE (p)-[:WORKED_ON]->(pr)`,
          { pid: id, prid: proj.id }
        );
      }
    }

    console.log(`[seed] Done. Created ${peopleIds.length} people, ${skillIds.length} skills, ${projectIds.length} projects.`);
  } finally {
    await session.close();
    await driver.close();
  }
}

seed().catch((err) => {
  console.error("[seed] Failed:", err.message);
  process.exit(1);
});
