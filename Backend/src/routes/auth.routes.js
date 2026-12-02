const express = require("express");

const { register, login, getProfile, updateProfile, getMe } = require("../controllers/auth.controller");

const authMiddleware = require("../middleware/auth.middleware");
const validate = require("../middleware/validation.middleware");

const { registerValidation } = require("../validators/auth.validator");

const router = express.Router();

router.post(
    "/register",
    registerValidation,
    validate,
    register
);

router.post("/login", login);

router.get("/profile", authMiddleware, getProfile);
router.put("/profile", authMiddleware, updateProfile);
router.get("/me", authMiddleware, getMe);

module.exports = router;