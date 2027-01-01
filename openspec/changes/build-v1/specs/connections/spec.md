# Spec Delta

## Purpose

Services the owner signs in to once, used by agents without seeing the keys.

## ADDED Requirements

### Requirement: Connect once
The owner SHALL connect a service by sign-in or key from the app.

#### Scenario: Connect once
- **WHEN** he connects GitHub and closes the app
- **THEN** it stays connected

### Requirement: Keys stay behind the gateway
An agent SHALL use a connected service through the gateway and SHALL NOT receive its token.

#### Scenario: Keys stay behind the gateway
- **WHEN** the agent lists his repositories
- **THEN** the list returns and no GitHub token is on the machine

### Requirement: Only that service
A connection SHALL reach only its own service host.

#### Scenario: Only that service
- **WHEN** a request tries another host through a connection
- **THEN** it is refused
