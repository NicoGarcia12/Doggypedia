export default function errorMessage(error, fallback) {
  const { status, data } = error.response ?? {};
  if (status >= 400 && status < 500) {
    const message = data?.error ?? data;
    if (typeof message === "string") {
      return message;
    }
  }
  return fallback;
}
