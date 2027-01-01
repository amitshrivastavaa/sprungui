# Approvals

## Pick by how many and how bad

| Situation | Use |
|---|---|
| One request, inside a conversation or a run | `ApprovalPrompt` |
| One request that cannot be undone | High-risk approval block |
| A queue | Approval deck block, or `NeedsYouInbox` that opens each one |
| A file change | `DiffReview`, never an approval with the diff described in words |
| A question with no risk | `QuestionCard` |

## What to show, in this order

1. The exact action: the command, the query, the message to be sent. Never a paraphrase alone.
2. What it touches, and how far that reaches.
3. Whether it can be undone, and how.
4. Why the agent wants it, in one or two sentences, marked as the agent's words.
5. The buttons.

## Risk

- **Low:** easy to undo, stays in a branch or a draft.
- **Medium:** changes something shared, can be undone.
- **High:** reaches customers, money or production data, or cannot be undone.

When unsure, choose the higher one. Say what makes it high: "Removes 2.4M rows" beats a red label.

## Answers

- "Allow once" and "Deny" carry equal weight in size and are never more than one press apart.
- After Deny, tell the person what the agent will do instead.
- Give a few seconds to take an answer back before it is sent, when the action allows it.
- When a prompt appears while someone types, announce it politely and leave the focus alone.
- Record who decided, when, and what they could see.
- Decide what happens when nobody answers, and say so. Pausing with the work saved is the safe default. Never let silence mean yes.

## Fewer questions, not faster ones

If someone allows the same thing twenty times in a row, offer to stop asking. Show the record that supports it, and make it as easy to ask again.
