"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GameManager = void 0;
const messages_1 = require("./messages");
const Game_1 = require("./Game");
const ws_1 = require("ws");
class GameManager {
    constructor() {
        this.games = [];
        this.pendingUser = null;
        this.users = [];
    }
    addUser(socket) {
        this.users.push(socket);
        this.addHandler(socket);
    }
    removeUser(socket) {
        this.users = this.users.filter(user => user !== socket);
        if (this.pendingUser === socket)
            this.pendingUser = null;
        const game = this.games.find(item => item.player1 === socket || item.player2 === socket);
        if (game) {
            const opponent = game.player1 === socket ? game.player2 : game.player1;
            if (opponent.readyState === ws_1.WebSocket.OPEN) {
                opponent.send(JSON.stringify({ type: "game_over", payload: { reason: "opponent_disconnected", winner: "opponent" } }));
            }
            this.games = this.games.filter(item => item !== game);
        }
    }
    addHandler(socket) {
        socket.on("message", (data) => {
            var _a;
            let message;
            try {
                message = JSON.parse(data.toString());
            }
            catch (_b) {
                socket.send(JSON.stringify({ type: "error", payload: { message: "Invalid message" } }));
                return;
            }
            if (message.type === messages_1.INIT_GAME) {
                if (socket === this.pendingUser)
                    return;
                if (this.pendingUser) {
                    const game = new Game_1.Game(this.pendingUser, socket);
                    this.games.push(game);
                    this.pendingUser = null;
                }
                else {
                    this.pendingUser = socket;
                    socket.send(JSON.stringify({ type: "waiting_for_opponent" }));
                }
            }
            else if (message.type === messages_1.MOVE) {
                const game = this.games.find(item => item.player1 === socket || item.player2 === socket);
                if (game)
                    game.makeMove(socket, (_a = message.payload) === null || _a === void 0 ? void 0 : _a.move);
            }
        });
    }
}
exports.GameManager = GameManager;
