# Tasks registry

The work needed for the real project to catch up with `changes/build-v1/design.md`. In order. A short line each; detail is written only when the owner picks one.

## One OpenCode
- [ ] TASK-001 Move the settings and operations screens to the terminal's OpenCode service.
- [ ] TASK-002 Give the translator what the terminal can do: commands, changed files, undo, branch, shorten, shell.
- [ ] TASK-003 Stop starting the second OpenCode server and remove its port.
- [ ] TASK-004 Run the automatic tests against the same OpenCode generation the owner runs.
- [ ] TASK-005 Wait for the model list after the service starts, so the picker is never empty.

## Safety
- [ ] TASK-006 Give each translator a password of its own, besides the private link.
- [ ] TASK-007 Check that the agent asks before deleting, installing, or changing settings or ports; list every way round it.

## Runs by itself
- [ ] TASK-008 Set up the translators and the free model on a fresh machine from this repository.
- [ ] TASK-009 Keep the machine awake while a task works, and let it pause afterwards.
- [ ] TASK-010 Notify for tasks started in the terminal too, and say when one failed.

## Models
- [ ] TASK-011 Put model keys where the owner decides (open question 1).
- [ ] TASK-012 Give the free model a short set of instructions so it answers sooner and has more room.

## The app
- [ ] TASK-013 Split the connected chat screen by area.
- [ ] TASK-014 Fix the problems in `docs/design-system/findings.md` that are still open.
- [ ] TASK-015 Get files back from a chat.
- [ ] TASK-016 Upload skills from the phone and use them.
- [ ] TASK-017 Keep one release route.
