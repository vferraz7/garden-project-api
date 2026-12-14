const router = require("express").Router();
const authenticate = require("../infrastructure/authenticate");
const germinationsController = require("../controllers/germinations.controller");

router.use(authenticate);

router.get("/", germinationsController.list);
router.get("/:id", germinationsController.getById);
router.post("/", germinationsController.create);
router.patch("/:id", germinationsController.update);
router.delete("/:id", germinationsController.remove);
router.post("/:id/seeds/:seedId/promote", germinationsController.promote);

module.exports = router;
