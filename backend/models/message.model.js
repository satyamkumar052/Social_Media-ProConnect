import mongoose from "mongoose";

const messageSchema = new mongoose.Schema({
    thread: { type: String, required: true },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    body: { type: String, required: true, maxlength: 2000 },
    clientId: { type: String, required: true },
    createdAt: { type: Date, default: Date.now }
});

messageSchema.index({ thread: 1, _id: -1 });
messageSchema.index({ thread: 1, sender: 1, clientId: 1 }, { unique: true });

export default mongoose.model("Message", messageSchema);
