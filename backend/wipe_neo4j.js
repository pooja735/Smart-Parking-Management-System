const neo4j = require('neo4j-driver');
require('dotenv').config({ path: './.env' });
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
