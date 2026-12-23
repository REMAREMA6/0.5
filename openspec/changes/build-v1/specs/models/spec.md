# Spec Delta

## Purpose

Lets the owner switch agent and model in the same chat and use his own NVIDIA and Kilo models through token-proxy.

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

### Requirement: NVIDIA and Kilo through token-proxy
NVIDIA and Kilo models SHALL work through token-proxy so their real keys are not on the server.

#### Scenario: NVIDIA and Kilo through token-proxy
- **WHEN** the owner picks a Kilo model and then an NVIDIA model and gives a task needing a file edit
- **THEN** both reply and edit the file, or the app says which cannot

### Requirement: token-proxy as a plug-in
token-proxy SHALL be connected to OpenCode as a separate plug-in that can be turned off.

#### Scenario: token-proxy as a plug-in
- **WHEN** the owner turns it on and asks the agent to list his repositories
- **THEN** the agent does it through token-proxy
