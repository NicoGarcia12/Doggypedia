const { ValidationError } = require("sequelize");
const { Dog, conn } = require("../../src/db.js");
const { expect } = require("chai");

const PUG_IMAGE = "https://example.com/dogs/pug.jpg";

describe("Dog model", () => {
  before(() => conn.authenticate());
  after(() => conn.close());
  describe("Validators", () => {
    beforeEach(() => conn.sync({ force: true }));
    describe("name", () => {
      it("should throw an error if name is null", async () => {
        const error = await Dog.create({ image: PUG_IMAGE }).then(
          () => null,
          (err) => err
        );
        expect(error).to.be.instanceOf(ValidationError);
        expect(error.errors.map((item) => item.path)).to.include("name");
      });
      it("should work when its a valid name", async () => {
        const dog = await Dog.create({ name: "Pug", image: PUG_IMAGE });
        expect(dog.name).to.equal("Pug");
        expect(await Dog.count()).to.equal(1);
      });
    });
  });
});
