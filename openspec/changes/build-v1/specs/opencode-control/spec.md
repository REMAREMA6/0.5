# Spec Delta

## Purpose

Gives the owner control of everything on the OpenCode server from the app, not a chosen few actions.

## ADDED Requirements

### Requirement: Common actions have controls
Commands, changed files, to-do list, undo, branch, shorten, terminal, settings, plug-ins and update SHALL each have a control.

#### Scenario: Common actions have controls
- **WHEN** the owner changes a setting in the app
- **THEN** the server uses the new value

### Requirement: Nothing is out of reach
Every operation the running server lists SHALL be usable from the app, including ones without their own control.

#### Scenario: Nothing is out of reach
- **WHEN** the server gains or has an operation with no control
- **THEN** the owner can still find it, fill it in and run it

### Requirement: Confirm destructive actions
Delete and settings changes made in the app SHALL ask for confirmation.

#### Scenario: Confirm destructive actions
- **WHEN** the owner taps delete
- **THEN** nothing happens until confirmed
