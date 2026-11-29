import { INIT_GAME, MOVE } from "./messages";
import { Game } from "./Game";
import { WebSocket } from "ws";

export class GameManager {
    private games: Game[] = [];
    private pendingUser: WebSocket | null = null;
    private users: WebSocket[] = [];

    addUser(socket: WebSocket) {
        this.users.push(socket);
        this.addHandler(socket);
    }

    removeUser(socket: WebSocket) {
        this.users = this.users.filter(user => user !== socket);
        if (this.pendingUser === socket) this.pendingUser = null;

        const game = this.games.find(item => item.player1 === socket || item.player2 === socket);
        if (game) {
            const opponent = game.player1 === socket ? game.player2 : game.player1;
            if (opponent.readyState === WebSocket.OPEN) {
                opponent.send(JSON.stringify({ type: "game_over", payload: { reason: "opponent_disconnected", winner: "opponent" } }));
            }
            this.games = this.games.filter(item => item !== game);
        }
    }

    private addHandler(socket: WebSocket) {
        socket.on("message", (data) => {
            let message: any;
            try {
                message = JSON.parse(data.toString());
            } catch {
                socket.send(JSON.stringify({ type: "error", payload: { message: "Invalid message" } }));
                return;
            }

            if (message.type === INIT_GAME) {
                if (socket === this.pendingUser) return;
                if (this.pendingUser) {
                    const game = new Game(this.pendingUser, socket);
                    this.games.push(game);
                    this.pendingUser = null;
                } else {
                    this.pendingUser = socket;
                    socket.send(JSON.stringify({ type: "waiting_for_opponent" }));
                }
            } else if (message.type === MOVE) {
                const game = this.games.find(item => item.player1 === socket || item.player2 === socket);
                if (game) game.makeMove(socket, message.payload?.move);
            }
        });
    }
}