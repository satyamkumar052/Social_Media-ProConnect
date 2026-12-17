import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import express from "express";
import mongoose from "mongoose";
import messages from "../routes/messages.routes.js";
import { acceptConnectionRequest } from "../controller/user.controller.js";
import User from "../models/user.model.js";
import Connection from "../models/connections.model.js";
import Message from "../models/message.model.js";

test("private conversations", { skip: !process.env.TEST_MONGO_URL && "Set TEST_MONGO_URL to run MongoDB integration tests" }, async t => {
    const dbName = "dm_test_" + randomUUID().replaceAll("-", "");
    await mongoose.connect(process.env.TEST_MONGO_URL, { dbName });
    t.after(async () => {
        if (mongoose.connection.name === dbName) await mongoose.connection.dropDatabase();
        await mongoose.disconnect();
    });
    await Message.init();
    const app = express();
    app.use(express.json());
    app.use("/messages", messages);
    app.post("/accept", acceptConnectionRequest);
    const server = app.listen(0, "127.0.0.1");
    await once(server, "listening");
    t.after(() => server.close());
    const [a, b, c] = await User.create(["a", "b", "c"].map(name => ({
        name, username: name, email: name + "@example.com", password: "test-only", token: name.repeat(64)
    })));
    async function request(user, path, body, status = 200) {
        const result = await fetch("http://127.0.0.1:" + server.address().port + path, {
            method: body ? "POST" : "GET",
            headers: { "Content-Type": "application/json", Authorization: "Bearer " + (user?.token ?? "") },
            body: JSON.stringify(body)
        });
        const data = await result.json();
        assert.equal(result.status, status, JSON.stringify(data));
        return data;
    }
    const toB = "/messages/" + b.id;
    const toA = "/messages/" + a.id;
    const connection = await Connection.create({ userId: a._id, connectionId: b._id });
    const payload = { clientId: randomUUID(), body: " hello ", sender: c.id };
    await t.test("authentication, pending relationships and recipient-only approval", async () => {
        await request(null, toB, undefined, 401);
        await request(a, toA, payload, 400);
        await request(a, toB, payload, 403);
        await request(b, toA, undefined, 403);
        const accept = { requestId: connection.id, action_type: "accept" };
        await request(a, "/accept", { ...accept, token: a.token }, 404);
        await request(c, "/accept", { ...accept, token: c.token }, 404);
        await request(b, "/accept", { ...accept, token: b.token });
    });
    await t.test("two-way delivery, sender identity, validation and retries", async () => {
        await request(a, toB, { ...payload, body: "   " }, 400);
        await request(a, toB, { ...payload, body: "x".repeat(2001) }, 400);
        const { message } = await request(a, toB, payload);
        assert.equal(message.sender, a.id);
        assert.equal(message.body, "hello");
        assert.ok(message.createdAt);
        assert.deepEqual((await request(a, toB, payload)).message, message);
        await request(a, toB, { ...payload, body: "changed" }, 409);
        assert.deepEqual((await request(b, toA)).messages, [message]);
        const reply = await request(b, toA, { body: "reply", clientId: randomUUID() });
        assert.deepEqual((await request(a, toB + "?after=" + message._id)).messages, [reply.message]);
    });
    await t.test("third parties cannot access another pair's messages", async () => {
        await request(c, toB, undefined, 403);
        await Connection.create({ userId: c._id, connectionId: b._id, status_accepted: true });
        assert.deepEqual((await request(c, toB)).messages, []);
        await Connection.create({ userId: b._id, connectionId: a._id, status_accepted: true });
        const inbox = await request(a, "/messages?q=b");
        assert.equal(inbox.conversations.length, 1);
        assert.equal(inbox.conversations[0].latest.body, "reply");
        assert.equal(inbox.conversations[0].peer.token, undefined);
        assert.equal((await request(a, "/messages?q=.*")).conversations.length, 0);
    });
    await t.test("history pagination and revoked access", async () => {
        await Message.insertMany(Array.from({ length: 40 }, (_, i) => ({
            sender: a.id, thread: [a.id,b.id].sort().join(":"), clientId: randomUUID(), body: String(i)
        })));
        const page = await request(a, toB);
        assert.equal(page.messages.length, 40);
        assert.equal(page.more, true);
        assert.equal((await request(a, toB + "?before=" + page.messages[0]._id)).messages.length, 2);
        await Connection.updateMany({}, { status_accepted: false });
        await request(a, toB, undefined, 403);
        await request(a, toB, payload, 403);
        assert.deepEqual((await request(b, "/messages")).conversations, []);
    });
});
