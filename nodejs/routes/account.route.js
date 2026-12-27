const express = require("express");
const authMiddleware = require("../middleware/auth.middleware");
const { exportAccount, deleteAccount } = require("../controllers/account.controller");

const router = express.Router();

router.get("/account/export", authMiddleware, exportAccount);
router.delete("/account", authMiddleware, deleteAccount);

module.exports = router;
