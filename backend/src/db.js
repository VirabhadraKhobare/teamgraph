const neo4j = require("neo4j-driver");
require("dotenv").config();

const { COGNODB_URI, COGNODB_USER, COGNODB_PASSWORD } = process.env;

if (!COGNODB_URI || !COGNODB_USER || !COGNODB_PASSWORD) {
  console.error(
    "[db] Missing CognoDB connection details. Set COGNODB_URI, COGNODB_USER, " +
      "COGNODB_PASSWORD in your .env file (see .env.example)."
  );
}

const driver = neo4j.driver(
  COGNODB_URI,
  neo4j.auth.basic(COGNODB_USER, COGNODB_PASSWORD),
  { maxConnectionPoolSize: 20 }
);

/**
 * Runs a parameterised Cypher query against CognoDB and returns plain
 * JS records. Never string-concatenate Cypher — always pass `params`.
 */
async function runQuery(cypher, params = {}) {
  const session = driver.session();
  try {
    const result = await session.run(cypher, params);
    return result.records.map((record) => record.toObject());
  } finally {
    await session.close();
  }
}

/** Quick connectivity check used by the health endpoint and startup log. */
async function verifyConnectivity() {
  await driver.verifyConnectivity();
}

async function closeDriver() {
  await driver.close();
}

module.exports = { driver, runQuery, verifyConnectivity, closeDriver };
