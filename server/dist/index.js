import "dotenv/config";
import express from "express";
import mongoose from "mongoose";
import pino from "pino";
import pinoHttp from "pino-http";
import { readEnv } from "./env.js";
import { LocationModel } from "./models.js";
import { LocationPayloadSchema, parseISODate } from "./validation.js";
import { authInfoFromTokenPayload, verifyGoogleIdToken } from "./auth.js";
const log = pino({ level: process.env.LOG_LEVEL || "info" });
async function main() {
    const env = readEnv();
    mongoose.set("strictQuery", true);
    await mongoose.connect(env.MONGODB_URI, env.MONGODB_DB ? { dbName: env.MONGODB_DB } : undefined);
    log.info({ mongo: { uri: redactMongoUri(env.MONGODB_URI), db: env.MONGODB_DB } }, "Connected to MongoDB");
    const app = express();
    app.disable("x-powered-by");
    app.use(express.json({ limit: "256kb" }));
    app.use(pinoHttp({
        logger: log,
        serializers: {
            req(req) {
                return { method: req.method, url: req.url };
            }
        }
    }));
    app.get("/health", (_req, res) => res.status(200).json({ ok: true }));
    // Matches the iOS app default: http://localhost:8787/location
    app.post("/location", async (req, res) => {
        try {
            const parsed = LocationPayloadSchema.safeParse(req.body);
            if (!parsed.success) {
                return res.status(400).json({ ok: false, error: "Invalid JSON body", details: parsed.error.issues });
            }
            const payload = parsed.data;
            let authPayload;
            try {
                const verified = await verifyGoogleIdToken({
                    authorizationHeader: req.header("authorization") ?? undefined,
                    googleClientId: env.GOOGLE_CLIENT_ID
                });
                authPayload = verified.payload;
            }
            catch (e) {
                if (env.AUTH_MODE === "required") {
                    return res.status(401).json({ ok: false, error: e.message || "Unauthorized" });
                }
                // AUTH_MODE=optional: token verification failure shouldn't drop data on the floor
                req.log.warn({ err: e }, "Auth verification failed; continuing due to AUTH_MODE=optional");
            }
            if (env.AUTH_MODE === "required" && !authPayload) {
                return res.status(401).json({ ok: false, error: "Missing Authorization: Bearer <google_id_token>" });
            }
            const timestamp = (() => {
                try {
                    return parseISODate(payload.timestampISO8601);
                }
                catch {
                    return null;
                }
            })();
            if (!timestamp) {
                return res.status(400).json({ ok: false, error: "Invalid timestampISO8601" });
            }
            const doc = await LocationModel.create({
                ...payload,
                timestamp,
                auth: authInfoFromTokenPayload(authPayload)
            });
            return res.status(200).json({ ok: true, insertedId: doc._id.toString() });
        }
        catch (e) {
            req.log.error({ err: e }, "Unhandled error in POST /location");
            return res.status(500).json({ ok: false, error: "Internal server error" });
        }
    });
    app.use((_req, res) => res.status(404).json({ ok: false, error: "Not found" }));
    app.listen(env.PORT, "0.0.0.0", () => {
        log.info({ port: env.PORT }, "Server listening");
    });
}
function redactMongoUri(uri) {
    // Best-effort: hide credentials if present.
    return uri.replace(/\/\/([^:/?#]+):([^@]+)@/g, "//$1:***@");
}
main().catch((e) => {
    log.error({ err: e }, "Fatal startup error");
    process.exit(1);
});
