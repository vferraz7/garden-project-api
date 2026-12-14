const gardens = require("./gardens");
const logs = require("./logs");
const inventory = require("./inventory");
const auth = require("./auth");
const germinations = require("./germinations");

module.exports = {
  ...gardens,
  ...logs,
  ...inventory,
  ...auth,
  ...germinations,
};
