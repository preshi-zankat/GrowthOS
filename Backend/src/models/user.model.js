import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
    username: {
        type: String,
        required: [ true, "Username is required" ],
        unique: [ true, "Username must be unique" ]
    },
    email: { 
        type: String,
        required: [ true, "Email is required" ],
        unique: [ true, "Email must be unique" ]
    },
    password: {
        type: String,
        required: [
            function () { return !this.googleId; },
            "Password is required"
        ]
    },
    googleId: {
        type: String,
        default: null,
        index: true,
        sparse: true
    },
    authProvider: {
        type: String,
        enum: [ "local", "google" ],
        default: "local"
    },
    verified: {
        type: Boolean,
        default: false
    },
    photoUrl: {
        type: String,
        default: ""
    },
    bio: {
        type: String,
        default: ""
    },
    timezone: {
        type: String,
        default: "UTC"
    },
    settings: {
        theme: {
            type: String,
            enum: ["light", "dark", "system"],
            default: "system"
        },
        notifications: {
            email: {
                type: Boolean,
                default: true
            },
            push: {
                type: Boolean,
                default: true
            }
        }
    }
})

const userModel = mongoose.model("users", userSchema)

export default userModel;