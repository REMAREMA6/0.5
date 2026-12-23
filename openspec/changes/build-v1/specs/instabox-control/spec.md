# Spec Delta

## Purpose

Gives the owner control of his InstaBox machine from the app without depending on OpenCode.

## ADDED Requirements

### Requirement: Machine control
The app SHALL show the machine and start, pause, resume it, run commands, work with files and manage ports.

#### Scenario: Machine control
- **WHEN** the owner publishes a port from the app
- **THEN** it appears on InstaBox

### Requirement: Works when OpenCode is broken
InstaBox control SHALL not depend on OpenCode running.

#### Scenario: Works when OpenCode is broken
- **WHEN** OpenCode is stopped
- **THEN** the owner can see it, restart it and run commands

### Requirement: Nothing is out of reach
Every InstaBox operation the account allows SHALL be usable from the app.

#### Scenario: Nothing is out of reach
- **WHEN** an operation has no control of its own
- **THEN** the owner can still run it

### Requirement: Confirm destructive actions
Delete, port and settings changes SHALL ask for confirmation; deleting the machine SHALL require typing its name.

#### Scenario: Confirm destructive actions
- **WHEN** the owner taps delete machine
- **THEN** nothing is deleted without the typed name
