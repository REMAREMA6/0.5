# Spec Delta

## Purpose

Keeps the app usable only by its owner, installed on a phone, without any server or service key reaching the phone.

## ADDED Requirements

### Requirement: Installable on the phone
The app SHALL be installable from the phone browser and open like an app.

#### Scenario: Installable on the phone
- **WHEN** the owner adds it to the home screen
- **THEN** it opens full screen with the 0.5 name and icon

### Requirement: One owner login
Every page and request SHALL require one strong password (16 characters or more), after which the phone stays signed in.

#### Scenario: One owner login
- **WHEN** someone without the password calls any app address
- **THEN** they are refused and get no data

### Requirement: No keys on the phone
Server, InstaBox and provider keys SHALL stay on the server side.

#### Scenario: No keys on the phone
- **WHEN** the app files and network traffic on the phone are inspected
- **THEN** no key or server password is found
