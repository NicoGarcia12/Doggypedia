const STRING_MAX_LENGTH = 255;

const REQUIRED_FIELDS = [
  "image",
  "name",
  "height_min",
  "height_max",
  "weight_min",
  "weight_max",
  "anios_min",
  "anios_max",
  "temperaments",
];

// Mismas reglas que client/src/utils/validation.js
const RANGES = [
  { min: "height_min", max: "height_max", lowest: 1, allowEqual: true },
  { min: "weight_min", max: "weight_max", lowest: 1, allowEqual: true },
  { min: "anios_min", max: "anios_max", lowest: 0, allowEqual: false },
];

const isMissing = (value) =>
  value === undefined || value === null || value === "";

const toNumber = (value) => {
  if (typeof value === "number") return value;
  if (typeof value === "string" && value.trim() !== "") return Number(value);
  return NaN;
};

const isHttpUrl = (value) => {
  try {
    const { protocol } = new URL(value);
    return protocol === "http:" || protocol === "https:";
  } catch (error) {
    return false;
  }
};

const validateDog = (body) => {
  const missing = REQUIRED_FIELDS.find((field) => isMissing(body[field]));
  if (missing) return { error: `${missing} is required` };

  const { image, name, temperaments } = body;

  if (
    typeof name !== "string" ||
    name.trim() === "" ||
    name.length > STRING_MAX_LENGTH
  ) {
    return {
      error: `name must be a non-empty text of up to ${STRING_MAX_LENGTH} characters`,
    };
  }

  if (
    typeof image !== "string" ||
    image.length > STRING_MAX_LENGTH ||
    !isHttpUrl(image)
  ) {
    return {
      error: `image must be an http or https URL of up to ${STRING_MAX_LENGTH} characters`,
    };
  }

  const numbers = {};
  for (const { min, max, lowest, allowEqual } of RANGES) {
    for (const field of [min, max]) {
      const value = toNumber(body[field]);
      if (!Number.isFinite(value) || value < lowest) {
        return {
          error: `${field} must be a number greater than or equal to ${lowest}`,
        };
      }
      numbers[field] = value;
    }
    if (allowEqual ? numbers[max] < numbers[min] : numbers[max] <= numbers[min]) {
      return {
        error: `${max} must be greater than ${allowEqual ? "or equal to " : ""}${min}`,
      };
    }
  }

  if (
    !Array.isArray(temperaments) ||
    temperaments.length === 0 ||
    !temperaments.every(
      (temperament) => typeof temperament === "string" && temperament.trim() !== ""
    )
  ) {
    return {
      error: "temperaments must be a non-empty array of temperament names",
    };
  }

  return { dog: { image, name, ...numbers, temperaments } };
};

module.exports = { validateDog };
