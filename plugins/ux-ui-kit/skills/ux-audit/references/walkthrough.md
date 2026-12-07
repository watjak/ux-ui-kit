# Walking a task

How `ux-audit` walks one task. The project's personas, tasks and budgets come from its own files;
this page is only the method.

## Counting actions

- A tap or click, choosing from a list, a key chord, or typing one whole value counts **1**.
- Scrolling counts **0**, but note it: anything below the first screen at the smallest viewport and the
  largest text counts as hidden for the walk.
- An action that triggers another (a button that opens a sheet and focuses a field) counts once.
- A step the test harness stubs (a system file dialog, a share picker the walk stops at) is added by
  hand, and the report says so.
- Count from the task's start to its done point exactly as the tasks table words them.
- An adapter walk is the count of record. A hand count is evidence until a walk exists.

## The five walkthrough questions

Ask all five at every step, as the persona walking it. A "no" is a finding; name the question in it.

1. **Will they try this?** Do they know this step brings them closer to what they want?
2. **Will they see it?** Is the control visible without scrolling or hovering, labelled in their words,
   readable at their text size?
3. **Will they know it is the right one?** Does the label match their goal, in their words rather than
   the product's?
4. **Will they see that it worked?** Does the screen say what was saved or changed, for what, by whom
   and when?
5. **Can they get back?** If it was wrong, is the way back obvious and cheap (undo before confirm)?

Answer as that person, not as yourself: a persona who never types does not type; a persona who has never
seen the product does not know its words; a reader with ten seconds reads only what is on top.

## One mistake per task

Try the one mistake this person is most likely to make on this task: the wrong item, the wrong time, a
double tap, closing halfway, opening the wrong place. Then count:

- whether the product noticed (a duplicate guard, a warning, a confirm that names the object);
- the actions to get back to the state before the mistake;
- whether anything wrong was written meanwhile (that is a P1).

Report the count in the task table's recovery column.

Two mistakes every form gets, whatever else you try:

- **An unreadable value.** Type into each field something it cannot read (a time like `25:99`, letters in a number). A
  field that silently puts back its old value, or says nothing until a later save, is a finding: the person believes the
  new value was kept.
- **A change that lands somewhere else.** After a save, check where it applies: the item shown, the open period, or only
  new ones. If applying it where the person expects needs a follow-up action, check that action outlives the toast that
  offers it; a way forward that exists only in a toast that disappears is a finding.
- **Trace every write.** For every button or chip on a surface you judge from code (a card, a notification, a message
  with no render), trace the handler to what it writes. List each tap's writes before you judge it. Never assume what
  a tap excludes.
- **Same facts on every surface.** The same item shown on two surfaces shows the same facts (amount, dose, time, who).
  A fact dropped on one surface is a finding.

## Walking a journey

A journey is a task whose result reaches someone else or crosses surfaces (another screen, a message, a
file, paper).

1. Start at the trigger the journey file names, not at the first screen.
2. Walk to the visible end: the moment the last person sees the result.
3. Count each person apart, in their own row.
4. For each receiver: what reaches them, can they read and act on it without the product, and what stops
   them.
5. Walk every failure branch the file lists and check each known gap still holds.
6. When the code changed a step, update the journey file's rows in the same change.

## When a task cannot be run

Walk the code path or the design board step by step, count from that, and mark the task **UNVERIFIED**
in the summary and the task table. A board with no state for a step is itself a finding ("no state for
<step>").
