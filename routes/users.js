const express = require("express");
const router = express.Router();
const { authenticate, authorize } = require("../middleware/auth");
const ctrl = require("../controllers/userController");

// All user routes require authentication + admin role
router.use(authenticate, authorize("admin"));

router.get("/",     ctrl.listUsers);
router.get("/:id",  ctrl.getUser);
router.post("/",    ctrl.createUser);
router.patch("/:id", ctrl.updateUser);
router.delete("/:id", ctrl.deleteUser);

module.exports = router;
