"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Game = void 0;
const chess_js_1 = require("chess.js");
const messages_1 = require("./messages");
class Game {
    constructor(player1, player2) {
        this.moveCount = 0;
        this.player1 = player1;
        this.player2 = player2;
        this.board = new chess_js_1.Chess();
        this.player1.send(JSON.stringify({ type: messages_1.INIT_GAME, payload: { color: "w" } }));
        this.player2.send(JSON.stringify({ type: messages_1.INIT_GAME, payload: { color: "b" } }));
    }
    makeMove(socket, move) {
        if (!move)
            return;
        if (this.moveCount % 2 === 0 && socket !== this.player1)
            return;
        if (this.moveCount % 2 === 1 && socket !== this.player2)
            return;
        try {
            const applied = this.board.move(move);
            if (!applied)
                return;
        }
        catch (_a) {
            socket.send(JSON.stringify({ type: "invalid_move", payload: { message: "That move is not legal" } }));
            return;
        }
        this.moveCount++;
        const opponent = socket === this.player1 ? this.player2 : this.player1;
        opponent.send(JSON.stringify({ type: messages_1.MOVE, payload: move }));
        if (this.board.isGameOver()) {
            const winner = this.board.isCheckmate()
                ? (this.board.turn() === "w" ? "b" : "w")
                : "draw";
            const result = JSON.stringify({ type: messages_1.GAME_OVER, payload: { winner } });
            this.player1.send(result);
            this.player2.send(result);
        }
    }
}
exports.Game = Game;
