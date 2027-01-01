# Spec Delta

## Purpose

Nothing goes live untested, and a fresh machine sets itself up.

## ADDED Requirements

### Requirement: Tested before live
A change SHALL pass every test, the build and every button in a real browser, against the OpenCode generation the owner runs.

#### Scenario: Tested before live
- **WHEN** a test fails
- **THEN** nothing new is published

### Requirement: Fresh machine
Opening the app SHALL set up on the machine whatever 0.5 needs, asking before it installs or downloads.

#### Scenario: Fresh machine
- **WHEN** the machine has none of 0.5 on it
- **THEN** after the owner approves, chat and the free model work

### Requirement: Design followed
Screens SHALL follow the design system and show no sample data once connected.

#### Scenario: Design followed
- **WHEN** a connected screen has nothing to list
- **THEN** it says so plainly
