# Spec Delta

## Purpose

The agent works on its own but stops for the owner before deleting, installing, or changing settings or ports.

## ADDED Requirements

### Requirement: Runs on its own
Ordinary actions SHALL run without asking.

#### Scenario: Runs on its own
- **WHEN** the agent reads files or edits project code
- **THEN** no approval is asked

### Requirement: Asks before risky actions
The agent SHALL ask before deleting, installing, or changing settings or ports.

#### Scenario: Asks before risky actions
- **WHEN** it tries to delete a file, install a package, edit a settings file or open a port
- **THEN** it waits and the app shows exactly what it wants to do

### Requirement: Answer from the phone
The owner SHALL approve once, approve always, or reject, and answer the agent's questions.

#### Scenario: Answer from the phone
- **WHEN** the owner rejects a delete
- **THEN** nothing is deleted and the agent is told
