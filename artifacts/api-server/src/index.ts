import { createServer } from "http";
import { WebSocketServer } from "ws";
import app from "./app";
import { setupWebSocket } from "./ws/wsHandler";
import { logger } from "./lib/logger";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

const server = createServer(app);
const wss = new WebSocketServer({ server, path: "/ws" });

setupWebSocket(wss);

server.listen(port, () => {
  logger.info({ port }, "Server listening");
  logger.info({ wsPath: "/ws" }, "WebSocket server ready");
});
