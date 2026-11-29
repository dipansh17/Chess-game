import { WebSocket } from "ws";
import { Chess } from "chess.js";
import { GAME_OVER, INIT_GAME, MOVE } from "./messages";

export class Game {
    public player1: WebSocket;
    public player2: WebSocket;
    private board: Chess;
    private moveCount = 0;

    constructor(player1: WebSocket, player2: WebSocket) {
        this.player1 = player1;
        this.player2 = player2;
        this.board = new Chess();

        this.player1.send(JSON.stringify({ type: INIT_GAME, payload: { color: "w" } }));
        this.player2.send(JSON.stringify({ type: INIT_GAME, payload: { color: "b" } }));
    }

    makeMove(socket: WebSocket, move: { from: string; to: string; promotion?: string }) {
        if (!move) return;
        if (this.moveCount % 2 === 0 && socket !== this.player1) return;
        if (this.moveCount % 2 === 1 && socket !== this.player2) return;

        try {
            const applied = this.board.move(move);
            if (!applied) return;
        } catch {
            socket.send(JSON.stringify({ type: "invalid_move", payload: { message: "That move is not legal" } }));
            return;
        }

        this.moveCount++;

        const opponent = socket === this.player1 ? this.player2 : this.player1;
        opponent.send(JSON.stringify({ type: MOVE, payload: move }));

        if (this.board.isGameOver()) {
            const winner = this.board.isCheckmate()
                ? (this.board.turn() === "w" ? "b" : "w")
                : "draw";
            const result = JSON.stringify({ type: GAME_OVER, payload: { winner } });
            this.player1.send(result);
            this.player2.send(result);
        }
    }
}