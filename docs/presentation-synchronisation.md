# Presentation synchronisation report

## Workspace and source selection

Use the existing parent project directory `~/Desktop/Abdullah Workspace/Education Made Assessable`. The main Git checkout is `Source/Education-Made-Assessable`. The demonstration branch was created in the existing `Worktrees/Education-Made-Assessable-platform-v2` checkout. The existing `Narration-Lab` is the second root in `EMA.code-workspace`.

```text
Education Made Assessable/
├── EMA.code-workspace
├── Source/Education-Made-Assessable/    original Git checkout
├── Worktrees/
│   ├── Education-Made-Assessable-platform-v2/
│   │   ├── frontend/
│   │   ├── backend/cmd/api/migrations/
│   │   ├── curriculum/
│   │   ├── narration/
│   │   ├── scripts/
│   │   ├── tests/
│   │   ├── docs/
│   │   ├── presentation/
│   │   └── output/local/              ignored fixtures, media, DBs and logs
│   └── other EMA feature worktrees/
├── Narration-Lab/                     independent code, hidden media and models
│   └── archive/                       private historical research
└── Outputs/                           existing project materials
```

The workspace opens the two non-overlapping source roots. Explorer and search hide local databases, virtual environments, dependencies, build caches, weights, generated media, archives and sensitive local configuration. The files remain available on the local filesystem. Explorer exclusions are cosmetic. Git worktrees, migration SQL and curricula retain their existing paths.

| Implementation | Source history |
| --- | --- |
| Shared V2 platform and migration checks | `feature/platform-v2-architecture`, `a14f330` |
| Protected narration transport | `feature/v2-bilingual-narration`, `e1ac1ce` |
| Course exams and complete Grade 1 review | `44bab90`, `e1e028f` |
| Acceptance audit and duplicate-prompt corrections | `5d20b71`, `bb7e40a` |
| Written/narration language policy and Urdu pilots | `022067f` |
| Rejected Mangal and Peshawari research | `feature/complete-grade-1-v2`, `f1757d5` |

All local committed branch tips were already reachable from the selected V2 base. The legacy Science worktree has six modified or untracked paths. Original and detached worktree drafts, and the independent narration research, remain in place. No merge was needed. The current milestone adds launcher, local docs, demos and the explicit rejection of the PakhtoVoice research sample for classroom use. The 14 Peshawari comparison passages remain drafts under the approved written direction. The secure Grade 1 review bundle remains the source for the six classroom subjects.

## GitHub and release review

Anonymous HTTPS ref inspection showed `main` at `e5af09187174810d3f313e09a3d611dffc9a8a85` and the latest published V2 base `feature/platform-v2-architecture` at `a14f3306bc35f6a20c13cf390432ad8e635b47f8`. Nine pull request head refs were present. [Repository](https://github.com/abdullahdawar/Education-Made-Assessable) · [Pull requests](https://github.com/abdullahdawar/Education-Made-Assessable/pulls)

The historical exposure survives independently of this branch. Anonymous GitHub still resolves the old answer-key commit, which is outside the presentation ancestry. Keep the current assessment manuscripts and all media, model weights and voice datasets in private storage. Any old-object takedown or history rewrite requires a separately approved scope. The audit excludes answer values from its output. [Internal remediation plan](answer-key-removal-plan.md)

GitHub SSH authentication was denied with `Permission denied (publickey)`. Authenticate using a repository-authorized SSH key, then verify the identity and push only the presentation branch after rechecking the outgoing range.

```sh
# Use the filename of your existing GitHub-authorized key, after adding its public key to GitHub.
ssh -i "$HOME/.ssh/id_ed25519_github_ema" -o IdentitiesOnly=yes -T git@github.com
git -c core.sshCommand="ssh -i $HOME/.ssh/id_ed25519_github_ema -o IdentitiesOnly=yes" \
  push -u origin feature/presentation-readiness
git ls-remote origin refs/heads/feature/presentation-readiness
```

If you need a dedicated key, create one using `ssh-keygen -t ed25519 -f ~/.ssh/id_ed25519_github_ema` after checking that the path is unused. Add only the `.pub` file in GitHub **Settings → SSH and GPG keys**. The presentation branch remains separate from main. [GitHub SSH authentication](https://docs.github.com/en/authentication/connecting-to-github-with-ssh)

The audited presentation payload through `9735c06` contained nine outgoing commits, 121 blobs and 87 paths. The review found no credential-shaped values, private assessment definitions in the tracked Grade 1 authoring JSON, restricted audio/models, unrelated project files or large binary additions. Student activity correct-choice fields are separate from the private assessment definitions. A read-only check also confirmed anonymous access to both historical key PDFs. HTTPS push preflight could not read a GitHub username with terminal prompts disabled. The branch stays local until authentication is restored and the outgoing range is rechecked.
