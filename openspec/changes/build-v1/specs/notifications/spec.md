# Spec Delta

## Purpose

Tells the owner on his phone when to come back, and keeps the machine awake while it is working.

## ADDED Requirements

### Requirement: Notify on finish and need
The phone SHALL get a notification when a task finishes, fails, or waits for approval or an answer, with the app closed.

#### Scenario: Notify on finish and need
- **WHEN** a task finishes while the app is closed
- **THEN** a notification arrives and opens that chat

### Requirement: Not paused mid task
The machine SHALL not be paused for idleness while a task is working.

#### Scenario: Not paused mid task
- **WHEN** a task waits silently on a model for over 30 minutes
- **THEN** the machine is still running

### Requirement: Idle again afterwards
The machine SHALL be left to pause when nothing is working; a task waiting for the owner holds it for at most 30 minutes.

#### Scenario: Idle again afterwards
- **WHEN** an approval is left unanswered for an hour
- **THEN** the machine pauses, and after waking the approval is still there
