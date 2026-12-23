# Spec Delta

## Purpose

The Claude-like chat: tasks go to OpenCode, everything it does is visible, and no work is lost.

## ADDED Requirements

### Requirement: Send and watch
The app SHALL start and continue chats and show replies as they arrive, with every action the agent takes openable.

#### Scenario: Send and watch
- **WHEN** a task makes the agent run a command and edit a file
- **THEN** both appear as they happen and can be opened

### Requirement: Stop
The owner SHALL be able to stop running work from the message box.

#### Scenario: Stop
- **WHEN** the owner presses stop during a long command
- **THEN** the work stops and the chat says it was stopped

### Requirement: Past chats
Past chats SHALL be listed, opened, renamed and deleted.

#### Scenario: Past chats
- **WHEN** the owner opens a chat from yesterday
- **THEN** the whole chat is there

### Requirement: Nothing lost on reconnect
Work SHALL continue on the server when the phone is closed or offline.

#### Scenario: Nothing lost on reconnect
- **WHEN** the phone loses network mid task and returns
- **THEN** the app shows what happened meanwhile, without duplicates
