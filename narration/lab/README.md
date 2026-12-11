# Grade 1 classroom library verification

Copy the HTML, JavaScript and stylesheet into the root of the existing private Narration Lab. Copy the Python verifier into the Lab's `scripts` directory. Run it with the Lab environment and pass the Grade 1 platform worktree as its sole argument. It reads the local review manifests, queries the isolated profile read-only, and decodes MP3 files using macOS Core Audio. NumPy is required. The local output is a private `reports/classroom-library-verification` directory containing source text, integrity results, and a symlink to the existing review audio. Keep it outside Git. Serve the private Lab on loopback only.

The dashboard displays the technical results and reads prior Peshawari review decisions from the same browser. Review decisions, acoustic flags and approval are separate. No scripts here generate narration or change the database.
