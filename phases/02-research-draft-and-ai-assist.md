# Phase 2 — Research Draft and AI Assistance

## Goal

Let a verified student prepare a complete submission in the native app without pretending a shared record exists before durable storage is available.

## Student fields

- Project title and short description
- Problem, motivation, proposed solution, intended beneficiaries, and limitations
- PDF paper
- Status: proposed, ongoing, or defended
- Sector and project-type tags
- Co-authors and affiliated institution
- Demo video link or live demo link; direct video upload is deferred unless an approved eGov storage service exists
- Visibility intent: private or public after approval

## Storage rule

Before eGovChain record storage is proven, drafts remain encrypted in the native app's protected local storage. The PDF stays on the device. Uninstalling or clearing app data may remove the draft, and the UI must say so. Serverless memory is never used as storage.

## eGovAI use

- Use the documented general AI Assistant only for optional tag and summary suggestions if its acceptable-use rules allow research documents.
- The student must review and accept suggestions.
- Do not label the result a plagiarism or similarity score. The supplied eGovAI documentation exposes generation and document-extraction endpoints but does not document corpus search, embeddings, or plagiarism detection.
- Near-duplicate detection remains blocked until an official similarity endpoint or authorized index exists.
- Do not send the full paper to eGovAI without an approved data-processing basis. Prefer title and abstract.

## Validation

- PDF type/signature, configurable size limit, page count, and malware-safe handling.
- HTTPS demo URLs only; reject local/network-dangerous schemes.
- At least one author; no duplicate co-author references.
- Institution selected from an approved directory, not arbitrary text, when such a directory becomes available.
- Clear consent before transmitting abstract content to eGovAI.

## Acceptance tests

- P2-01: Draft survives an app restart on the same device.
- P2-02: Invalid/oversized/non-PDF input is rejected.
- P2-03: AI outage or exhausted credits never blocks manual completion.
- P2-04: Suggested tags are visibly advisory and editable.
- P2-05: No unsupported plagiarism percentage or ownership conclusion appears.
- P2-06: Final preview exactly matches the fields selected for submission.

## Exit gate

A verified student can create, edit, preview, and locally retain a complete draft. Sending it into a shared workflow belongs to Phase 3 and requires durable eGovChain capability.

