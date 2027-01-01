# Spec Delta

## Purpose

Lets the owner switch agent and model in the same chat and use his own model providers, including a free model on the machine.

## ADDED Requirements

### Requirement: Switch agent
The owner SHALL switch agent for the next message and call helper agents.

#### Scenario: Switch agent
- **WHEN** the owner picks plan and sends
- **THEN** the plan agent answers

### Requirement: Switch model
The owner SHALL switch model in the same chat; a new chat SHALL start with the model used last.

#### Scenario: Switch model
- **WHEN** the owner switches model, closes the app and starts a new chat
- **THEN** that model is selected

### Requirement: Own providers, key entered once
The owner SHALL add a provider's key once and use its models without any proxy service in between.

#### Scenario: Own providers, key entered once
- **WHEN** the owner saves a key and gives a task needing a file edit with one of that provider's models
- **THEN** the model edits the file, or the app says why it cannot

### Requirement: Account and paid key kept apart
The owner's OpenCode account and an OpenCode Go key SHALL be separate providers.

#### Scenario: Account and paid key kept apart
- **WHEN** a Go key is saved while the account is signed in
- **THEN** both are listed and each uses only its own sign-in

### Requirement: Free model on the machine
A small open model SHALL run on the machine, start by itself, and be listed as free.

#### Scenario: Free model on the machine
- **WHEN** the machine is restarted and the owner opens the model picker
- **THEN** "InstaBox (free)" is listed and answers a message
