const { getDogsAPI } = require("../../helpers/API/dogsAPIHelper");
const {
  temperamentsBDHelper, loadTemperamentsBDHelper,
} = require("../../helpers/BD/temperamentsBDHelper");

const getTemperamentController = async () => {
  let dogs = (await getDogsAPI()).data;
  const temperaments = new Set();
  dogs.forEach((dog) => {
    if (dog.temperament) {
      const dogTemperaments = dog.temperament.split(",").map((t) => t.trim());
      dogTemperaments.forEach((temperament) => {
        temperaments.add(temperament);
      });
    }
  });
  await Promise.all(
    [...temperaments].map((temperament) => temperamentsBDHelper(temperament))
  );

  return await loadTemperamentsBDHelper();
};

module.exports = { getTemperamentController };
