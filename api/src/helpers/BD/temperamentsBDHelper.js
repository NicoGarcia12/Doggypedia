const { Temperament } = require("../../db");

const relationsDogsTemperaments = async (newDog, temperaments) => {
  const foundTemperaments = await Temperament.findAll({
    where: { name: temperaments },
  });
  await newDog.addTemperament(foundTemperaments);
};

const saveTemperamentsBDHelper = async (temperaments) => {
  await Temperament.bulkCreate(
    temperaments.map((name) => ({ name })),
    { ignoreDuplicates: true }
  );
};

const loadTemperamentsBDHelper = async () => {
  let temperaments = await Temperament.findAll();
  temperaments = temperaments.map((temperament) => temperament.dataValues.name);
  return temperaments;
};

module.exports = {
  relationsDogsTemperaments,
  saveTemperamentsBDHelper,
  loadTemperamentsBDHelper,
};
