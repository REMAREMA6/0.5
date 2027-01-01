# Spec Delta

## Purpose

One OpenCode shared with the terminal, and room for other agent servers.

## ADDED Requirements

### Requirement: Same as the terminal
Chat, settings and operations SHALL use the same OpenCode service the terminal uses, with no version or program path fixed in 0.5.

#### Scenario: Same as the terminal
- **WHEN** the owner changes a setting or starts a chat in the terminal
- **THEN** 0.5 shows the same setting and chat

### Requirement: Other agent servers
An agent server SHALL be usable from the same chat screen once it answers the engine contract.

#### Scenario: Other agent servers
- **WHEN** the owner switches to Perch
- **THEN** the chat, stop, approvals and past chats work the same way

### Requirement: Honest gaps
The app SHALL say when the chosen engine cannot do something.

#### Scenario: Honest gaps
- **WHEN** the owner opens an action the engine does not have
- **THEN** the app says it is not available there
