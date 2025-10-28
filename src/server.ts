import express from "express";
import cors from "cors";
import bodyParser from "body-parser";
import { ApolloServer } from "@apollo/server";
import { expressMiddleware } from "@apollo/server/express4";
import { typeDefs } from "@app/schema";
import { resolvers } from "@app/resolvers";
import "dotenv/config";
import { port } from "@app/env.js";

// Start the Express server and Apollo GraphQL server
async function startServer() {
    const app = express();
    app.use(cors());
    app.use(bodyParser.json());

    const server = new ApolloServer({ typeDefs, resolvers });
    await server.start();

    app.use("/graphql", expressMiddleware(server));

    app.listen(port, () => {
        console.log(`Server ready at http://localhost:${port}/graphql`);
    });
}

startServer().catch(err => {
    console.error(err);
    process.exit(1);
});