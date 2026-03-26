import { WebSocketServer, WebSocket } from "ws";
import type { IncomingMessage } from "http";
import {
  createRoom, joinRoom, removePlayer, getRoomByPlayer,
  broadcast, sendTo, cleanupOldRooms, type GameId,
} from "./roomManager.js";

function generatePlayerId(): string {
  return `p_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export function setupWebSocket(wss: WebSocketServer) {
  setInterval(cleanupOldRooms, 30 * 60 * 1000);

  wss.on("connection", (ws: WebSocket, _req: IncomingMessage) => {
    const playerId = generatePlayerId();
    let playerName = "Anonymous";

    ws.on("message", (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(raw.toString());
      } catch {
        return;
      }

      const type = msg.type as string;

      if (type === "PING") {
        ws.send(JSON.stringify({ type: "PONG" }));
        return;
      }

      if (type === "CREATE_ROOM") {
        playerName = (msg.playerName as string) || "Player 1";
        const gameId = (msg.gameId as GameId) || "tictactoe";
        const room = createRoom(ws, playerId, playerName, gameId);
        ws.send(JSON.stringify({
          type: "ROOM_CREATED",
          code: room.code,
          playerId,
          playerIndex: 0,
          gameId: room.gameId,
        }));
        return;
      }

      if (type === "JOIN_ROOM") {
        playerName = (msg.playerName as string) || "Player 2";
        const code = (msg.code as string || "").trim().toUpperCase();
        const result = joinRoom(ws, code, playerId, playerName);
        if ("error" in result) {
          ws.send(JSON.stringify({ type: "ERROR", message: result.error }));
          return;
        }
        const { room, player } = result;
        ws.send(JSON.stringify({
          type: "ROOM_JOINED",
          code: room.code,
          playerId,
          playerIndex: player.index,
          gameId: room.gameId,
          opponentName: room.players[0].name,
        }));
        broadcast(room, {
          type: "PLAYER_JOINED",
          playerName,
          playerIndex: 1,
          players: room.players.map(p => ({ name: p.name, index: p.index })),
        }, playerId);
        return;
      }

      if (type === "GAME_MOVE") {
        const room = getRoomByPlayer(playerId);
        if (!room) return;
        broadcast(room, { type: "GAME_MOVE", move: msg.move, from: playerId }, playerId);
        return;
      }

      if (type === "GAME_STATE") {
        const room = getRoomByPlayer(playerId);
        if (!room) return;
        broadcast(room, { type: "GAME_STATE", state: msg.state }, playerId);
        return;
      }

      if (type === "CHAT_MESSAGE") {
        const room = getRoomByPlayer(playerId);
        if (!room) return;
        broadcast(room, { type: "CHAT_MESSAGE", text: msg.text, from: playerName }, playerId);
        return;
      }

      if (type === "REMATCH_REQUEST") {
        const room = getRoomByPlayer(playerId);
        if (!room) return;
        broadcast(room, { type: "REMATCH_REQUEST", from: playerName }, playerId);
        return;
      }

      if (type === "REMATCH_ACCEPT") {
        const room = getRoomByPlayer(playerId);
        if (!room) return;
        room.state = "playing";
        broadcast(room, { type: "REMATCH_START" });
        return;
      }
    });

    ws.on("close", () => {
      const room = removePlayer(playerId);
      if (room) {
        broadcast(room, { type: "PLAYER_LEFT", playerName });
      }
    });

    ws.on("error", () => {
      removePlayer(playerId);
    });
  });
}
