import mongoose, { Schema } from "mongoose";


const UserSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    username: {
        type: String,
        required: true,
        unique: true
    },
    email: {
        type: String,
        required: true,
        unique: true
    },
    active: {
        type: Boolean,
        default:true
    },
    password: {
        type : String,
        required: true
    },
    profilePicture: {
        type: String,
        default: 'default.jpg'
    },
    createdAt: {
        type:Date,
        default:Date.now()
    },
    updatedAt: {
        type:Date,
        default:Date.now()
    },
    token: {
        type: String,
        default: ''
    }
});


UserSchema.index({ token: 1 });

const User = mongoose.model("User", UserSchema);

export default User;
