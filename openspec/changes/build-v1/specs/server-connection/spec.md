# Spec Delta

## Purpose

Lets the owner reach the OpenCode server on InstaBox from the app and always know what state it is in.

## ADDED Requirements

### Requirement: Protected server
The OpenCode server SHALL require a password, held only by the server side of 0.5.

#### Scenario: Protected server
- **WHEN** the server is called without the password
- **THEN** it refuses

### Requirement: State is always shown
The app SHALL show whether the server is on, paused, waking, or unreachable, and why when known.

#### Scenario: State is always shown
- **WHEN** the server is paused and the owner opens the app
- **THEN** the app says so and shows waking until it is ready

### Requirement: No setup to connect
Opening the app SHALL wake and connect the server without any manual step, whether InstaBox paused it or it was paused by hand.

#### Scenario: No setup to connect
- **WHEN** the machine was paused by hand and the owner sends a message
- **THEN** the app resumes it and delivers the message once
