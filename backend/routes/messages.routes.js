import { Router } from "express";
import User from "../models/user.model.js";
import Connection from "../models/connections.model.js";
import Message from "../models/message.model.js";

const router = Router();
const pageSize = 40;
const isId = value => typeof value === "string" && /^[a-f0-9]{24}$/.test(value);
const publicFields = "name username profilePicture";

router.use(async (req, res, next) => {
    res.set("Cache-Control", "private, no-store");
    const token = /^Bearer ([a-f0-9]{64})$/i.exec(req.get("authorization") ?? "")?.[1];
    const user = token && await User.findOne({ token, active: true }).select("_id").lean();
    if (!user) return res.status(401).json({ message: "Please sign in again." });
    res.locals.me = user._id;
    next();
});

// Deduplicate reciprocal connections and fetch only the latest preview per pair.
router.get("/", async (req, res) => {
    const { me } = res.locals;
    const { q = "", page = "0" } = req.query;
    if (typeof q !== "string" || q.length > 80 || typeof page !== "string" || !/^\d{1,5}$/.test(page)) {
        return res.status(400).json({ message: "Invalid search or page." });
    }
    const search = q.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const rows = await Connection.aggregate([
        { $match: { status_accepted: true, $or: [{ userId: me }, { connectionId: me }] } },
        { $group: { _id: { $cond: [{ $eq: ["$userId", me] }, "$connectionId", "$userId"] } } },
        { $match: { _id: { $ne: me } } },
        { $lookup: {
            from: User.collection.name, localField: "_id", foreignField: "_id", as: "peer",
            pipeline: [
                { $match: { active: true } },
                { $project: { name: 1, username: 1, profilePicture: 1 } }
            ]
        } },
        { $unwind: "$peer" },
        ...(search ? [{ $match: { $or: [
            { "peer.name": { $regex: search, $options: "i" } },
            { "peer.username": { $regex: search, $options: "i" } }
        ] } }] : []),
        { $set: { thread: { $cond: [
            { $lt: ["$_id", me] },
            { $concat: [{ $toString: "$_id" }, ":", String(me)] },
            { $concat: [String(me), ":", { $toString: "$_id" }] }
        ] } } },
        { $lookup: {
            from: Message.collection.name, localField: "thread", foreignField: "thread", as: "latest",
            pipeline: [
                { $sort: { _id: -1 } }, { $limit: 1 },
                { $project: { body: { $substrCP: ["$body", 0, 90] }, sender: 1, createdAt: 1 } }
            ]
        } },
        { $project: { _id: 0, peer: 1, latest: { $first: "$latest" } } },
        { $sort: { "latest._id": -1, "peer.name": 1, "peer._id": 1 } },
        { $skip: Number(page) * pageSize }, { $limit: pageSize + 1 }
    ]);
    res.json({ conversations: rows.slice(0, pageSize), more: rows.length > pageSize });
});

router.all("/:peer", async (req, res, next) => {
    const { me } = res.locals;
    const id = req.params.peer;
    if (!isId(id) || me.equals(id)) return res.status(400).json({ message: "Invalid recipient." });
    const accepted = await Connection.exists({
        status_accepted: true,
        $or: [{ userId: me, connectionId: id }, { userId: id, connectionId: me }]
    });
    const peer = accepted && await User.findOne({ _id: id, active: true }).select(publicFields).lean();
    if (!peer) return res.status(403).json({ message: "You can only message accepted connections." });
    res.locals.peer = peer;
    res.locals.thread = [String(me), id].sort().join(":");
    next();
});

router.get("/:peer", async (req, res) => {
    const { peer, thread } = res.locals;
    const { before, after } = req.query;
    if ((before !== undefined && !isId(before)) || (after !== undefined && !isId(after)) || (before && after)) {
        return res.status(400).json({ message: "Invalid message cursor." });
    }
    const filter = { thread };
    if (before) filter._id = { $lt: before };
    if (after) filter._id = { $gt: after };
    const rows = await Message.find(filter).select("sender body createdAt")
        .sort({ _id: after ? 1 : -1 }).limit(pageSize + 1).lean();
    const messages = rows.slice(0, pageSize);
    if (!after) messages.reverse();
    res.json({ peer, messages, more: rows.length > pageSize });
});

router.post("/:peer", async (req, res) => {
    const { me, thread } = res.locals;
    const { body, clientId } = req.body ?? {};
    if (typeof body !== "string" || !body.trim() || body.length > 2000 ||
        typeof clientId !== "string" || !/^[a-zA-Z0-9_-]{16,64}$/.test(clientId)) {
        return res.status(400).json({ message: "Invalid message. Use 1 to 2,000 characters." });
    }
    // Retrying a timed-out send with the same ID must not duplicate the message.
    const key = { thread, sender: me, clientId };
    const message = await Message.findOneAndUpdate(key, { $setOnInsert: { body: body.trim() } },
        { upsert: true, returnDocument: "after", runValidators: true })
        .select("sender body createdAt").lean();
    if (message.body !== body.trim()) return res.status(409).json({ message: "Message ID already used." });
    res.json({ message });
});

router.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    console.error("Messaging request failed", error.name);
    res.status(500).json({ message: "Messaging is temporarily unavailable." });
});

export default router;
