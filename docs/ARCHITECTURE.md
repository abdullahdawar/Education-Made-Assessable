# System architecture

```mermaid
flowchart LR
  B[React classroom] -->|same-origin Vite proxy locally| A[Go net/http REST API]
  A -->|database/sql over Unix socket| D[(MySQL 8)]
  A -->|access-checked reads| F[Private PDFs and MP3s]
  C[Curriculum bundle] -->|Go import CLI| D
  C --> G[Python narration generator]
  L[Independent Lab adapters and weights] --> G
  G --> F
  G -->|versioned manifest import| D
```

The frontend holds route, language and audio preferences. The Go API owns learner identity, authoritative assessment state and unit access. The local launcher binds both web servers to loopback. MySQL uses a profile-specific data directory and socket. The hierarchy is grade → course for a subject → ordered unit → localized lessons, objectives, links, activities and resources. The unit payload is JSON. Assessments and recordings have their own relational records.

```mermaid
sequenceDiagram
  participant R as React
  participant A as Go API
  participant D as MySQL
  R->>A: Start or resume assessment
  A->>D: Resolve anonymous learner, check unit, pin version
  A-->>R: Public questions and attempt ID
  R->>A: Submit responses
  A->>D: Lock learner and attempt, score and persist
  A->>D: Count distinct completed assessment slots and persist unlocks
  A-->>R: Objective result and subjective marks awaiting review
  R->>A: Reload course progress
```

The anonymous cookie identifies a server-stored learner. It is separate from the browser's language preference. Unit content, media and downloads pass learner access checks. Two different submitted **unit** assessments unlock the next published unit. Repeated submissions to one test and cumulative exams do not satisfy that requirement. Unit definitions are versioned so an outstanding attempt retains the grading snapshot it started with.

English and Pashto presentation are chosen independently of the subject narration policy. RTL and mixed-script instruction are handled at rendering. Audio is generated offline, validated and registered against the lesson source hash. The private API serves byte ranges after checking source, policy, publication state and unit access. [Narration details](TTS_ARCHITECTURE.md)

Frontend unit tests exercise curriculum UI logic and activities. Go tests exercise domain code plus API/database integration with a disposable instance. Browser checks use fresh sessions to verify desktop/mobile rendering, navigation, assessment submission and audio. [Codebase map](CODEBASE_GUIDE.md)
