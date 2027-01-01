# Spec Delta

## Purpose

Speak instead of typing.

## ADDED Requirements

### Requirement: Speak into the box
The app SHALL turn speech into text in the message box for reading before it is sent.

#### Scenario: Speak into the box
- **WHEN** the owner records a sentence
- **THEN** the words appear and nothing is sent until he sends

### Requirement: Still works when one service fails
Voice typing SHALL fall back to a second service.

#### Scenario: Still works when one service fails
- **WHEN** the first service refuses
- **THEN** the words still appear
