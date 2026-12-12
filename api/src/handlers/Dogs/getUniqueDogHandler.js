const {
  getUniqueDogAPIController,
  getUniqueDogBDController,
} = require("../../controllers/Dogs/getUniqueDogController");
const integerId = /^\d+$/;
const uuidId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const getUniqueDogHandler = async (req, res) => {
  try {
    const { id } = req.params;
    let response;
    if (integerId.test(id)) {
      response = await getUniqueDogAPIController(id);
    } else if (uuidId.test(id)) {
      response = await getUniqueDogBDController(id);
    } else {
      return res.status(400).json("Invalid id: it must be an integer or a UUID");
    }
    return res.status(200).json(response);
  } catch (error) {
    if (error.message === "Dog not found") {
      return res.status(404).json(error.message);
    } else {
      return res.status(500).json(error.message);
    }
  }
};

module.exports = { getUniqueDogHandler };
