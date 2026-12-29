// Exact build-time cohorts. Folder discovery and file metadata never grant access.
const five = [
  "g1-science",
  "g1-pakistan-studies",
  "g1-urdu",
  "g2-science",
  "g4-mathematics",
];
const eight = [...five, "g2-mathematics", "g3-mathematics", "g3-science"];
const ten = [...eight, "g5-mathematics", "g6-mathematics"];
const seventeen = [
  ...ten,
  "g4-computer-science",
  "g4-pakistan-studies",
  "g4-science",
  "g5-computer-science",
  "g5-pakistan-studies",
  "g5-science",
  "g6-computer-science",
];

export function privateWrittenSet(
  name: string | undefined,
): readonly string[] | undefined {
  switch (name) {
    case "private-five-v1":
      return five;
    case "private-eight-v1":
      return eight;
    case "private-ten-v1":
      return ten;
    case "private-seventeen-v1":
      return seventeen;
  }
}
