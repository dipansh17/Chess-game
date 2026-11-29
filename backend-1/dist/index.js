"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const http_1 = __importDefault(require("http"));
const crypto_1 = require("crypto");
const ws_1 = require("ws");
const GameManager_1 = require("./GameManager");
const PORT = Number(process.env.PORT || 8080);
const HOST = process.env.HOST || "0.0.0.0";
const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:5173";
const BACKEND_URL = process.env.BACKEND_URL || `http://localhost:${PORT}`;
const states = new Map();
const server = http_1.default.createServer((req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _a, _b, _c;
    const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
    if (url.pathname === "/health") {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ status: "ok" }));
        return;
    }
    const oauthMatch = url.pathname.match(/^\/auth\/([^/]+)(\/callback)?$/);
    if (!oauthMatch) {
        res.writeHead(404);
        res.end("Not found");
        return;
    }
    const provider = oauthMatch[1];
    const isCallback = Boolean(oauthMatch[2]);
    const clientId = process.env[`${provider.toUpperCase()}_CLIENT_ID`];
    const clientSecret = process.env[`${provider.toUpperCase()}_CLIENT_SECRET`];
    if (!["google", "github", "meta"].includes(provider)) {
        res.writeHead(400);
        res.end("Unknown authentication provider");
        return;
    }
    if (!isCallback) {
        if (!clientId) {
            res.writeHead(503, { "Content-Type": "text/html" });
            res.end(`<h2>${provider} OAuth is not configured</h2><p>Set ${provider.toUpperCase()}_CLIENT_ID and ${provider.toUpperCase()}_CLIENT_SECRET in the backend environment.</p>`);
            return;
        }
        const state = (0, crypto_1.randomUUID)();
        states.set(state, { provider });
        const callback = `${BACKEND_URL}/auth/${provider}/callback`;
        let authorizeUrl = "";
        if (provider === "google") {
            authorizeUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${encodeURIComponent(clientId)}&redirect_uri=${encodeURIComponent(callback)}&response_type=code&scope=${encodeURIComponent("openid email profile")}&state=${state}`;
        }
        else if (provider === "github") {
            authorizeUrl = `https://github.com/login/oauth/authorize?client_id=${encodeURIComponent(clientId)}&redirect_uri=${encodeURIComponent(callback)}&scope=${encodeURIComponent("read:user user:email")}&state=${state}`;
        }
        else {
            authorizeUrl = `https://www.facebook.com/v20.0/dialog/oauth?client_id=${encodeURIComponent(clientId)}&redirect_uri=${encodeURIComponent(callback)}&scope=${encodeURIComponent("email public_profile")}&state=${state}`;
        }
        res.writeHead(302, { Location: authorizeUrl });
        res.end();
        return;
    }
    const code = url.searchParams.get("code");
    const state = url.searchParams.get("state") || "";
    if (!code || ((_a = states.get(state)) === null || _a === void 0 ? void 0 : _a.provider) !== provider) {
        res.writeHead(400);
        res.end("Invalid OAuth callback");
        return;
    }
    states.delete(state);
    try {
        const callback = `${BACKEND_URL}/auth/${provider}/callback`;
        let profile = null;
        if (provider === "google") {
            const tokenResponse = yield fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ code, client_id: clientId, client_secret: clientSecret || "", redirect_uri: callback, grant_type: "authorization_code" }) });
            const token = yield tokenResponse.json();
            if (token.access_token) {
                const userResponse = yield fetch("https://openidconnect.googleapis.com/v1/userinfo", { headers: { Authorization: `Bearer ${token.access_token}` } });
                const user = yield userResponse.json();
                profile = { id: user.sub || "google", name: user.name || "Google user", email: user.email, avatar: user.picture };
            }
        }
        else if (provider === "github") {
            const tokenResponse = yield fetch("https://github.com/login/oauth/access_token", { method: "POST", headers: { Accept: "application/json", "Content-Type": "application/json" }, body: JSON.stringify({ code, client_id: clientId, client_secret: clientSecret, redirect_uri: callback }) });
            const token = yield tokenResponse.json();
            if (token.access_token) {
                const userResponse = yield fetch("https://api.github.com/user", { headers: { Authorization: `Bearer ${token.access_token}`, "User-Agent": "Chess-Game" } });
                const user = yield userResponse.json();
                profile = { id: String(user.id || "github"), name: user.name || user.login || "GitHub user", email: user.email, avatar: user.avatar_url };
            }
        }
        else {
            const tokenResponse = yield fetch(`https://graph.facebook.com/v20.0/oauth/access_token?client_id=${encodeURIComponent(clientId)}&redirect_uri=${encodeURIComponent(callback)}&client_secret=${encodeURIComponent(clientSecret || "")}&code=${encodeURIComponent(code)}`);
            const token = yield tokenResponse.json();
            if (token.access_token) {
                const userResponse = yield fetch(`https://graph.facebook.com/me?fields=id,name,email,picture&access_token=${encodeURIComponent(token.access_token)}`);
                const user = yield userResponse.json();
                profile = { id: user.id || "meta", name: user.name || "Meta user", email: user.email, avatar: (_c = (_b = user.picture) === null || _b === void 0 ? void 0 : _b.data) === null || _c === void 0 ? void 0 : _c.url };
            }
        }
        if (!profile)
            throw new Error("Provider did not return a profile");
        const auth = encodeURIComponent(Buffer.from(JSON.stringify(Object.assign(Object.assign({}, profile), { provider }))).toString("base64"));
        res.writeHead(302, { Location: `${FRONTEND_URL}/?auth=${auth}` });
        res.end();
    }
    catch (error) {
        res.writeHead(502);
        res.end(`Authentication failed: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
}));
const wss = new ws_1.WebSocketServer({ noServer: true });
const gameManager = new GameManager_1.GameManager();
server.on("upgrade", (request, socket, head) => {
    wss.handleUpgrade(request, socket, head, (ws) => wss.emit("connection", ws, request));
});
wss.on("connection", (ws) => {
    gameManager.addUser(ws);
    ws.on("close", () => gameManager.removeUser(ws));
});
server.on("error", (error) => {
    if (error.code === "EADDRINUSE") {
        console.error(`Port ${PORT} is already in use. Stop the existing process or set PORT to a different port.`);
    }
    else {
        console.error(error);
    }
    process.exitCode = 1;
});
server.listen(PORT, HOST, () => console.log(`Server listening on ${BACKEND_URL}`));
