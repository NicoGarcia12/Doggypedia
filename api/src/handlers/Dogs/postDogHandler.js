const { UniqueConstraintError } = require("sequelize");
const {
  postDogController,
} = require("../../controllers/Dogs/postDogController");
const { validateDog } = require("../../utils/validateDog");
const postDogHandler = async (req, res) => {
  try {
    const { error, dog } = validateDog(req.body);
    if (error) {
      return res.status(400).json({ error });
    }
    const height = dog.height_min + " - " + dog.height_max;
    const weight = dog.weight_min + " - " + dog.weight_max;
    const life_span = dog.anios_min + " - " + dog.anios_max + " years";
    let response;
    response = await postDogController(
      dog.image,
      dog.name,
      height,
      weight,
      life_span,
      dog.temperaments
    );
    return res.status(200).json(response);
  } catch (error) {
    if (error instanceof UniqueConstraintError) {
      return res.status(409).json({ error: "name already exists" });
    }
    return res.status(500).json(error.message);
  }
};

module.exports = { postDogHandler };
