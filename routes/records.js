const express = require("express");
const router = express.Router();
const { authenticate, authorize } = require("../middleware/auth");
const ctrl = require("../controllers/recordController");

// All record routes require authentication
router.use(authenticate);

// Read access: analyst + admin (viewers cannot see raw records)
router.get("/",     authorize("analyst", "admin"), ctrl.listRecords);
router.get("/:id",  authorize("analyst", "admin"), ctrl.getRecord);

// Write access: admin only
router.post("/",        authorize("admin"), ctrl.createRecord);
router.patch("/:id",    authorize("admin"), ctrl.updateRecord);
router.delete("/:id",   authorize("admin"), ctrl.deleteRecord);

module.exports = router;
