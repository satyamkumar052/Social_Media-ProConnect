import assert from "node:assert/strict";
import test from "node:test";
import bcrypt from "bcrypt";
import { login, register } from "../controller/user.controller.js";
import User from "../models/user.model.js";
import Profile from "../models/profile.model.js";

async function submit(handler, password) {
    const body = { name: "Test", username: "tester", email: "test@example.com", password };
    const response = {
        statusCode: 200,
        status(code) { this.statusCode = code; return this; },
        json(data) { this.body = data; },
    };
    await handler({ body }, response);
    return response;
}

test("registration rejects invalid passwords before querying the database", async (t) => {
    const lookup = t.mock.method(User, "findOne", async () => null);
    for (const password of [undefined, "", 123456, ["abcdef"], "abcde", "abcd\u{1F600}"]) {
        const response = await submit(register, password);
        assert.equal(response.statusCode, 400);
        if (password) assert.match(response.body.message, /at least 6 characters/);
    }
    assert.equal(lookup.mock.callCount(), 0);
});

test("registration accepts six or more characters and hashes the full password", async (t) => {
    t.mock.method(User, "findOne", async () => null);
    const save = t.mock.method(User.prototype, "save", async () => {});
    const profile = t.mock.method(Profile.prototype, "save", async () => {});
    for (const password of ["abcdef", "abcdefg", "abcde\u{1F600}"]) {
        const response = await submit(register, password);
        assert.equal(response.statusCode, 200);
        const user = save.mock.calls.at(-1).this;
        assert.ok(await bcrypt.compare(password, user.password));
        assert.equal(String(profile.mock.calls.at(-1).this.userId), String(user._id));
    }
});

test("existing accounts can still sign in with a shorter password", async (t) => {
    const user = new User({ password: await bcrypt.hash("abcde", 4) });
    t.mock.method(User, "findOne", async () => user);
    t.mock.method(User, "updateOne", async () => ({}));
    const response = await submit(login, "abcde");
    assert.equal(response.statusCode, 200);
    assert.ok(response.body.token);
});
