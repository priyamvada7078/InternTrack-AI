const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
    name: {
        type: String,
        
        required: true,
        trim: true,
    },

    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true,
    },

    password: {
        type: String,
        required: true,
        minlength: 6,
    },
    role: {
        type: String,
        enum: ["user", "admin"],
        default: "user",
    },
    headline: {
        type: String,
        default: "",
        trim: true,
        maxlength: 120,
    },
    education: {
        type: String,
        default: "",
        trim: true,
        maxlength: 120,
    },
    college: {
        type: String,
        default: "",
        trim: true,
        maxlength: 150,
    },
    graduationYear: {
        type: String,
        default: "",
        trim: true,
        maxlength: 20,
    },
    skills: {
        type: [String],
        default: [],
    },
    preferredRoles: {
        type: [String],
        default: [],
    },
    preferredLocation: {
        type: String,
        default: "",
        trim: true,
        maxlength: 100,
    },
    linkedinUrl: {
        type: String,
        default: "",
        trim: true,
        maxlength: 250,
    },
    githubUrl: {
        type: String,
        default: "",
        trim: true,
        maxlength: 250,
    },
}, {
    timestamps: true,
});

const User = mongoose.model("User", userSchema);

module.exports = User;