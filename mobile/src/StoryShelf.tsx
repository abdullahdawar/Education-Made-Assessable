import type { Locale } from "./vault.ts";

const names: Record<string, Record<Locale, string>> = {
  mathematics: { en: "Mathematics", ps: "ریاضي", ur: "ریاضی" },
  english: { en: "English", ps: "انګلیسي", ur: "انگریزی" },
  science: { en: "Science", ps: "ساینس", ur: "سائنس" },
  urdu: { en: "Urdu", ps: "اردو", ur: "اردو" },
  "pakistan-studies": {
    en: "Pakistan Studies",
    ps: "پاکستان پېژندنه",
    ur: "مطالعہ پاکستان",
  },
  islamiyat: { en: "Islamiyat", ps: "اسلامیات", ur: "اسلامیات" },
  "computer-science": {
    en: "Computer Science",
    ps: "کمپیوټر ساینس",
    ur: "کمپیوٹر سائنس",
  },
};
export const subjectName = (id: string, lang: Locale) =>
  names[id]?.[lang] ?? id;

function Sketch({ subject }: { subject: string }) {
  const paths: Record<string, string> = {
    "computer-science":
      "M4 7h40v27H4zM24 34v7M14 42h20M19 15l-6 6 6 6M29 15l6 6-6 6",
    mathematics:
      "M5 12h14M12 5v14M28 12h14M6 29l12 12M18 29 6 41M28 31h14M28 38h14",
    english:
      "M24 14Q14 6 4 10v27q10-4 20 4 10-8 20-4V10q-10-4-20 4v27M10 18l8 2M10 25l8 2M30 20l8-2M30 27l8-2",
    science:
      "M17 5h14M20 5v15L7 38q-2 5 4 5h26q6 0 4-5L28 20V5M15 28q6-4 12 0l7 1M19 36h.1M26 32h.1M32 38h.1",
    urdu: "M5 42l5-15L33 4q3-3 11 6L20 35 5 42M10 27l10 8M28 10l10 6M28 42h15",
    "pakistan-studies":
      "M4 40h40M3 34l12-18 7 9 9-16 14 25M25 19l6 3 5-4M9 10h.1M5 8a4 4 0 1 0 8 0 4 4 0 1 0-8 0",
    islamiyat:
      "M31 41A19 19 0 0 1 16 6q-5 26 25 25-3 7-10 10ZM33 4l2 6 7 1-5 5 1 7-6-4-6 3 2-7-5-5 7 0Z",
  };
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 48 48"
      width="38"
      height="38"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    >
      <path d={paths[subject]} />
    </svg>
  );
}

export function StoryShelf({
  subjects,
  selected,
  lang,
  choose,
}: {
  subjects: string[];
  selected: string;
  lang: Locale;
  choose: (id: string) => void;
}) {
  return (
    <div
      className="storyShelf"
      role="group"
      aria-label="Subject"
      lang={lang}
      dir={lang === "en" ? "ltr" : "rtl"}
    >
      {subjects.map((id) => (
        <button
          key={id}
          aria-label={subjectName(id, lang)}
          data-subject={id}
          aria-pressed={selected === id}
          onClick={() => choose(id)}
        >
          <Sketch subject={id} />
          <span>{subjectName(id, lang)}</span>
        </button>
      ))}
    </div>
  );
}

export function BookFriend() {
  return (
    <svg className="friend" viewBox="0 0 180 164" aria-hidden="true">
      <path fill="#7971d5" d="M0 145Q39 73 117 95T180 65V164H0Z" />
      <path
        fill="#ffdb72"
        d="m23 23 3 10 10 3-10 3-3 10-3-10-10-3 10-3Zm128 41 3 8 8 3-8 3-3 8-3-8-8-3 8-3Z"
      />
      <g
        transform="rotate(6 93 84)"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <path
          fill="#ef733d"
          stroke="#ffdfac"
          strokeWidth="6"
          d="M47 60Q27-4 77 36L110 36Q165-7 140 66"
        />
        <path fill="#713844" d="M54 54Q43 21 67 40M122 42Q147 18 134 57" />
        <path
          fill="#f38345"
          d="M38 72Q40 30 92 29T148 72Q160 100 125 110H59Q28 99 38 72"
        />
        <path
          fill="#fff1cc"
          d="M36 82Q50 47 77 74L92 83 107 74Q135 49 150 82Q154 111 92 115T36 82"
        />
        <path
          fill="#914338"
          d="M49 97Q60 60 78 73L66 103M119 103 107 73Q126 61 137 97"
        />
        <path
          stroke="#ffebc0"
          strokeWidth="7"
          fill="none"
          d="M57 56l10-4M118 52l10 4"
        />
        <g fill="#302547">
          <circle cx="69" cy="75" r="5" />
          <circle cx="116" cy="75" r="5" />
          <path d="M84 84q8-5 16 0-8 14-16 0" />
        </g>
        <path
          stroke="#302547"
          strokeWidth="3"
          fill="none"
          d="M84 93q8 8 16 0"
        />
      </g>
      <path
        fill="#fff4d1"
        stroke="#ffcf70"
        strokeWidth="4"
        d="M31 101q34-8 61 11 30-19 60-11v43l-60 12-61-12Z"
      />
      <path fill="#56d8bf" d="M25 104l67 12 67-12v44l-67 13-67-13Z" />
      <path stroke="#217b7a" strokeWidth="4" d="M92 116v45" />
      <path fill="#fff2a5" d="m120 120 3 7 8 1-6 5 1 8-6-4-7 4 2-8-6-5 8-1Z" />
      <g fill="#613745">
        <ellipse cx="30" cy="129" rx="14" ry="11" />
        <ellipse cx="155" cy="129" rx="14" ry="11" />
      </g>
    </svg>
  );
}

export function Horizon() {
  return (
    <svg
      aria-hidden="true"
      className="horizon"
      viewBox="0 0 240 155"
      fill="none"
    >
      <circle cx="163" cy="67" r="39" fill="#ffd48e" />
      <path
        stroke="#adbff0"
        strokeWidth="2"
        strokeLinecap="round"
        d="m83 36 9 5 10-8m-45 21 7 3 7-5"
      />
      <path fill="#547598" d="M16 155 113 59 166 101 218 70 240 87V155Z" />
      <path fill="#d7f4fb" d="m82 90 31-31 35 28-23-7-7 8-13-10z" />
      <path fill="#247c83" d="m51 155 51-47 49 12 55-34 34 18v51Z" />
      <path fill="#50c8b8" d="m58 155 83-28 29 6 70-27v49z" />
      <path fill="#163a56" d="m144 155 96-31v31z" />
    </svg>
  );
}
