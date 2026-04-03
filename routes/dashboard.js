const express = require("express");
const router = express.Router();
const { authenticate, authorize } = require("../middleware/auth");
const ctrl = require("../controllers/dashboardController");

// Dashboard analytics: analyst + admin (viewers get summary only)
router.use(authenticate);

router.get("/summary",         authorize("viewer", "analyst", "admin"), ctrl.getSummary);
router.get("/category-totals", authorize("analyst", "admin"),            ctrl.getCategoryTotals);
router.get("/monthly-trends",  authorize("analyst", "admin"),            ctrl.getMonthlyTrends);
router.get("/weekly-trends",   authorize("analyst", "admin"),            ctrl.getWeeklyTrends);
router.get("/recent-activity", authorize("analyst", "admin"),            ctrl.getRecentActivity);

module.exports = router;
