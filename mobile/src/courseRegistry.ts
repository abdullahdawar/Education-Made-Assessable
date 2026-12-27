import registry from "./courseRegistry.json" with { type: "json" };

// Inventory membership is never sufficient to download or open a course.
export function canonical(id: unknown): id is keyof typeof registry {
  return typeof id === "string" && Object.hasOwn(registry, id);
}
export function reviewable(id: unknown) {
  return canonical(id) && registry[id] === "review-required";
}
export const maxCourses = 39;
export const maxTransport = 66 * 1024 * 1024;
export const maxCatalogBytes = 3 * 1024 * 1024 * 1024;
