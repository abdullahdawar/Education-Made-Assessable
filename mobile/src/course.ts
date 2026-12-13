export const pack = {
  course: "g1-mathematics",
  revision: 1,
  title: "Grade 1 · Mathematics",
  units: [
    {
      id: "counting",
      title: "Counting collections",
      lesson:
        "Start with zero. Add a dot and count it once. The last number you say tells you how many dots there are. Move the dots around. The total stays the same.",
      challenge: "Make 8 dots. Move them around and count again.",
      target: 8,
      forms: [
        {
          id: "a",
          question: "How many dots are in an empty box?",
          choices: ["0", "1", "2"],
          correct: "0",
        },
        {
          id: "b",
          question: "You spread 12 dots apart. How many are there now?",
          choices: ["10", "12", "14"],
          correct: "12",
        },
      ],
    },
    {
      id: "names",
      title: "Number names and estimates",
      lesson:
        "Five dots fill one row. Two full rows make ten. Look quickly and guess how many you see. Then count to check. Ten and four more make fourteen.",
      challenge: "Make fourteen dots. Look for two rows of five and four more.",
      target: 14,
      forms: [
        {
          id: "a",
          question: "Which number is sixteen?",
          choices: ["6", "10", "16"],
          correct: "16",
        },
        {
          id: "b",
          question:
            "You see nearly two full rows of five dots. Which estimate is closest?",
          choices: ["2", "10", "20"],
          correct: "10",
        },
      ],
    },
  ],
};
