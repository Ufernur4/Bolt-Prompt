import type { WebSocket } from "ws";

export type GameId = "tictactoe" | "connect4" | "chess" | "checkers" | "reversi";

export interface Player {
  ws: WebSocket;
  id: string;
  name: string;
  index: 0 | 1;
}

export interface Room {
  code: string;
  gameId: GameId;
  players: Player[];
  state: "waiting" | "playing" | "finished";
  createdAt: number;
}

const rooms = new Map<string, Room>();

function generateCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

export function createRoom(ws: WebSocket, playerId: string, playerName: string, gameId: GameId): Room {
  let code = generateCode();
  while (rooms.has(code)) code = generateCode();

  const player: Player = { ws, id: playerId, name: playerName, index: 0 };
  const room: Room = { code, gameId, players: [player], state: "waiting", createdAt: Date.now() };
  rooms.set(code, room);
  return room;
}

export function joinRoom(ws: WebSocket, code: string, playerId: string, playerName: string): { room: Room; player: Player } | { error: string } {
  const room = rooms.get(code.toUpperCase());
  if (!room) return { error: "Room not found. Check the code and try again." };
  if (room.state !== "waiting") return { error: "This game has already started." };
  if (room.players.length >= 2) return { error: "Room is full." };
  if (room.players.some(p => p.id === playerId)) return { error: "Already in this room." };

  const player: Player = { ws, id: playerId, name: playerName, index: 1 };
  room.players.push(player);
  room.state = "playing";
  return { room, player };
}

export function getRoomByPlayer(playerId: string): Room | undefined {
  for (const room of rooms.values()) {
    if (room.players.some(p => p.id === playerId)) return room;
  }
}

export function removePlayer(playerId: string): Room | undefined {
  for (const [code, room] of rooms.entries()) {
    const idx = room.players.findIndex(p => p.id === playerId);
    if (idx !== -1) {
      room.players.splice(idx, 1);
      if (room.players.length === 0) {
        rooms.delete(code);
        return undefined;
      }
      room.state = "waiting";
      return room;
    }
  }
}

export function broadcast(room: Room, message: object, excludeId?: string) {
  const data = JSON.stringify(message);
  for (const player of room.players) {
    if (player.id !== excludeId && player.ws.readyState === 1) {
      player.ws.send(data);
    }
  }
}

export function sendTo(player: Player, message: object) {
  if (player.ws.readyState === 1) {
    player.ws.send(JSON.stringify(message));
  }
}

export function cleanupOldRooms() {
  const cutoff = Date.now() - 2 * 60 * 60 * 1000;
  for (const [code, room] of rooms.entries()) {
    if (room.createdAt < cutoff) rooms.delete(code);
  }
}
