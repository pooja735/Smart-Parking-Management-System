const neo4j = require('./backend/node_modules/neo4j-driver');
require('dotenv').config({ path: './backend/.env' });

async function wipeNeo4j() {
    const driver = neo4j.driver(process.env.NEO4J_URI, neo4j.auth.basic(process.env.NEO4J_USER, process.env.NEO4J_PASSWORD));
    const session = driver.session();
    try {
        await session.run('MATCH (n) DETACH DELETE n');
        console.log('Neo4j completely wiped!');
    } catch (e) {
        console.error(e);
    } finally {
        await session.close();
        await driver.close();
    }
}
wipeNeo4j();
