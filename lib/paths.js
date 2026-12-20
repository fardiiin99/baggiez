export function href(value = "") {
  const parts = value.split("/");
  if (parts[0] === "product") parts[0] = "products";
  return (
    "/" +
    parts
      .filter((x) => x && x !== "." && x !== "..")
      .map(encodeURIComponent)
      .join("/")
  );
}
export const origin = "https://baggiez-alpha.vercel.app";
