import type { Store } from "./store.ts";
import type { pack } from "./course.ts";
type Course = typeof pack;
type Submission = {
  id: string;
  course: string;
  revision: number;
  unit: string;
  form: string;
  version: number;
  choice: string;
};
export async function install(store: Store, bundle: Course) {
  const key = "package:" + bundle.course + ":" + bundle.revision;
  const snapshot = JSON.stringify({ key, bundle });
  let rows = await store.all();
  if (!rows.includes(snapshot)) {
    try {
      await store.add(key, snapshot);
    } catch (error) {
      if (!(await store.all()).includes(snapshot)) throw error;
    }
    rows = await store.all();
  }
  const course: Course = JSON.parse(
    rows.find((row) => row === snapshot)!,
  ).bundle;
  const pending: Submission[] = [];
  const completed = course.units.map(() => new Set<string>());
  function grade(e: Submission) {
    const i = course.units.findIndex((u) => u.id === e.unit);
    const form = course.units[i]?.forms.find((f) => f.id === e.form);
    if (
      !form ||
      e.course !== course.course ||
      e.revision !== course.revision ||
      e.version !== 1 ||
      !form.choices.includes(e.choice)
    )
      throw Error("Invalid practice response");
    return { i, score: Number(form.correct === e.choice) };
  }
  function apply(e: Submission) {
    const { i } = grade(e);
    completed[i].add(e.form);
    pending.push(e);
  }
  for (const raw of rows) {
    const row = JSON.parse(raw);
    if (
      row.event?.course === course.course &&
      row.event.revision === course.revision
    )
      apply(row.event);
  }
  function unlocked(i: number) {
    return (
      !!course.units[i] &&
      completed.slice(0, i).every((forms) => forms.size >= 2)
    );
  }
  return {
    course,
    pending,
    completed,
    unlocked,
    async submit(unit: string, form: string, choice: string) {
      const event = {
        id: crypto.randomUUID(),
        course: course.course,
        revision: course.revision,
        unit,
        form,
        version: 1,
        choice,
      };
      const { i, score } = grade(event);
      if (!unlocked(i)) throw Error("Unit locked");
      await store.add("event:" + event.id, JSON.stringify({ event, score }));
      apply(event);
      return score;
    },
  };
}
