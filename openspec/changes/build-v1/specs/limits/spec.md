# Spec Delta

## Purpose

When a free service refuses, the owner sees what happened and what to do next.

## ADDED Requirements

### Requirement: Explain server limits
Cooldown, monthly hours used up, and token-proxy waking SHALL be shown in plain words, with no retry loop.

#### Scenario: Explain server limits
- **WHEN** InstaBox answers that monthly hours are used up
- **THEN** the app says so and stops retrying

### Requirement: Explain model limits
When a model refuses for a limit, the app SHALL say so and offer another model in the same chat.

#### Scenario: Explain model limits
- **WHEN** a model returns a limit error
- **THEN** the owner can switch and resend
