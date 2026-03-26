export type GameId = "tictactoe" | "connect4" | "chess" | "checkers" | "reversi";

export type MPStatus =
  | "idle"
  | "connecting"
  | "connected"
  | "in_room"
  | "waiting"
  | "playing"
  | "disconnected"
  | "error";

export interface RoomInfo {
  code: string;
  gameId: GameId;
  playerIndex: 0 | 1;
  opponentName: string;
}

export type MPMessage = Record<string, unknown>;

type MessageHandler = (msg: MPMessage) => void;

class MultiplayerClient {
  private ws: WebSocket | null = null;
  private handlers: Set<MessageHandler> = new Set();
  private pingInterval: ReturnType<typeof setInterval> | null = null;
  public status: MPStatus = "idle";
  public room: RoomInfo | null = null;
  public playerId: string | null = null;
  public playerName: string = "Player";

  connect(): Promise<void> {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      return Promise.resolve();
    }

    this.status = "connecting";
    this.notifyStatus();

    return new Promise((resolve, reject) => {
      const proto = window.location.protocol === "https:" ? "wss" : "ws";
      const url = `${proto}://${window.location.host}/ws`;
      this.ws = new WebSocket(url);

      this.ws.onopen = () => {
        this.status = "connected";
        this.notifyStatus();
        this.startPing();
        resolve();
      };

      this.ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data) as MPMessage;
          this.handleServerMessage(msg);
        } catch {
          /* ignore */
        }
      };

      this.ws.onclose = () => {
        this.status = "disconnected";
        this.room = null;
        this.stopPing();
        this.notifyStatus();
      };

      this.ws.onerror = () => {
        this.status = "error";
        this.notifyStatus();
        reject(new Error("WebSocket connection failed"));
      };
    });
  }

  private handleServerMessage(msg: MPMessage) {
    const type = msg.type as string;

    if (type === "ROOM_CREATED") {
      this.playerId = msg.playerId as string;
      this.room = {
        code: msg.code as string,
        gameId: msg.gameId as GameId,
        playerIndex: msg.playerIndex as 0 | 1,
        opponentName: "",
      };
      this.status = "waiting";
      this.notifyStatus();
    }

    if (type === "ROOM_JOINED") {
      this.playerId = msg.playerId as string;
      this.room = {
        code: msg.code as string,
        gameId: msg.gameId as GameId,
        playerIndex: msg.playerIndex as 0 | 1,
        opponentName: msg.opponentName as string,
      };
      this.status = "playing";
      this.notifyStatus();
    }

    if (type === "PLAYER_JOINED") {
      if (this.room) {
        this.room.opponentName = msg.playerName as string;
        this.status = "playing";
        this.notifyStatus();
      }
    }

    if (type === "PLAYER_LEFT") {
      this.status = "waiting";
      if (this.room) this.room.opponentName = "";
      this.notifyStatus();
    }

    if (type === "REMATCH_START") {
      this.status = "playing";
      this.notifyStatus();
    }

    for (const handler of this.handlers) {
      handler(msg);
    }
  }

  private notifyStatus() {
    for (const handler of this.handlers) {
      handler({ type: "__STATUS__", status: this.status, room: this.room });
    }
  }

  send(msg: MPMessage) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    }
  }

  createRoom(gameId: GameId) {
    this.send({ type: "CREATE_ROOM", gameId, playerName: this.playerName });
  }

  joinRoom(code: string) {
    this.send({ type: "JOIN_ROOM", code, playerName: this.playerName });
  }

  sendMove(move: Record<string, unknown>) {
    this.send({ type: "GAME_MOVE", move });
  }

  sendChat(text: string) {
    this.send({ type: "CHAT_MESSAGE", text });
  }

  requestRematch() {
    this.send({ type: "REMATCH_REQUEST" });
  }

  acceptRematch() {
    this.send({ type: "REMATCH_ACCEPT" });
  }

  subscribe(handler: MessageHandler) {
    this.handlers.add(handler);
    return () => this.handlers.delete(handler);
  }

  disconnect() {
    this.stopPing();
    this.ws?.close();
    this.ws = null;
    this.room = null;
    this.status = "idle";
    this.notifyStatus();
  }

  private startPing() {
    this.pingInterval = setInterval(() => {
      this.send({ type: "PING" });
    }, 20000);
  }

  private stopPing() {
    if (this.pingInterval) {
      clearInterval(this.pingInterval);
      this.pingInterval = null;
    }
  }
}

export const mpClient = new MultiplayerClient();
