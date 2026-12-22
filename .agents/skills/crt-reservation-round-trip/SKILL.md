---
name: crt-reservation-round-trip
description: Collect reservations on a current reality tree from customers and experts the way Goldratt describes it in the Goldratt Satellite Program (sessions 5 and 6), using the Review tab in index.html. Use when sending the tree out for feedback, processing a returned review, or changing how the review page asks its questions.
---

# Reservation round trip

The tree's job with an outside audience is the first layer of resistance: agreement on the problem. Goldratt's sessions on marketing and sales (GSP 5 and 6; timestamped transcripts in `/mnt/data/Videos/Goldratt/GSP/0N/en/GSP_N_wQandA_en_512_timestamped.txt`, plus session 1 for one point) give the procedure. Timestamps below are seconds into those transcripts.

**Layer numbers.** This file says "first layer" and "second layer" in the three-layer sense, which is the basic model. Goldratt-Ashlag's chapter on the subject (TOC Handbook 2010, ch. 20) numbers a finer list 0 to 9, and the two do not agree: in her numbering layer 1 is disagreement on the problem, layer 2 is "the problem is out of my control" (20830), and the direction of the solution is layer 3 (20849). Say "the basic three" or "layer 1 of the finer list" when it matters. The Review tab tests only the basic three.

## What Goldratt says, and where the page does it

| Goldratt | Where it is in the Review tab |
|---|---|
| Get agreement on the problem before showing any solution. Agreement on the problem is the first layer of resistance (GSP 6, 559–652). | The page states the tree stops before any solution. Nothing in it names the product. |
| "Never ever build current reality tree in a group. That's a recipe for fist fighting." (GSP 6, 2826). Check the tree "with one person or two just to get everything valid and then show it" (GSP 6, 3556; wording from `06/67_en/fullvideo/mp4/67-GSP6-EN_720p_transcription.json`, the timestamped text mis-hears it as "one personal tool"). | One reviewer per copy. The note for the sender says to start with one or two people. |
| Start from the audience's undesirable effects, in their terminology, not yours (GSP 6, 8342–8368). Your first list is usually "your undesirable effects dealing with the clients" (GSP 5, 2696–2716). | Section 1 asks what bothers them before they read the tree. Each symptom asks "We have this / Not on my team" and how they would say it. |
| Present the generic tree and listen to how they modify it: "let people express their identity, their uniqueness" (GSP 6, 7545–7563). | Every entity and link has a free-text reservation box and a "missing cause" box. |
| "Don't ask for praises. Ask for their reservations." (GSP 5, 4310) | No Agree buttons on causes or links. Silence means no reservation. |
| People raise reservations as "transatlantic arrows, some associations"; writing them as cause and effect is the owner's job (GSP 5, 3650–3673, 4333–4366). | Naming the kind of reservation (the CLR categories) is optional and folded away. The export tells the model to do the writing. |
| "Check the documented reservation with the originator… in half the cases he will tell you, no. I meant something totally different." When they say yes, their suggested fix is usually better (GSP 5, 4379–4414). | The model's JSON goes back to the reviewer, who loads it under **Check what we wrote** and answers yes / close / no. |
| Don't blame the person; blame the policies (GSP 6, 5225–5262; GSP 1, 1869). | Section 5 asks whether anything blames a person rather than a rule, measure or limit. |
| People push the direction of solution that favours the need their job protects (GSP 6, 1559–1660). This is the second layer. | The conflict card asks which need their role makes them protect first. |
| Layer 1 has passed when the buyer asks "can I have a copy of it?" (GSP 6, 5277–5303). | Section 5 asks whether they would hand the tree to their team or manager. |

## Running a round

1. Send `index.html` to one or two reviewers. Fix what they find before sending it wider.
2. When a review comes back, paste it into the model. The export carries its own instructions. For each reservation, the model writes it as cause and effect tied to entity and link IDs, says what change to the tree it implies, and ends with a JSON block. It must not change the tree yet.
3. Send the JSON block back to the same reviewer. They open the same file, paste it under **Check what we wrote**, mark each one, and copy the result back.
4. Change the tree only for reservations the reviewer confirmed. Where they said "close" or "no", rewrite the reservation from their comment and check it again.
5. After changing the tree, run `crt-data-check`, and run `tree-pitch-sync` for any link that was removed or reworded.

## Reading the results

- A symptom marked "Not on my team" by several reviewers is a so-what problem or a scope problem, not a wording problem (see `entity-formulation`).
- If the "in their words" answers cluster on different wording, use their wording in the pitch (`spin-video-script`).
- If reviewers protecting need 1 and need 2 both live with the conflict, the cloud holds across roles. If only one side recognises it, the cloud is drawn from that side's view (`evaporating-cloud`).
- Reservations on links go into `OPEN` with a settling measurement (`settling-measurement`), unless the reviewer's evidence closes or removes the link.

## Limits

Goldratt is describing live selling and internal change, using his own cases. He gives no study behind the "half the cases" figure. Treat it as his experience, not a measured rate.

Goldratt-Ashlag's chapter 20 adds two things this page does not do. Its Layer 0 is "there is no problem": a reviewer who says the queue is fine is not raising a reservation on the tree, and no amount of logic moves them until they accept that something is wrong. Its finer list also separates "we agree on the direction of the solution" from "we agree on its details" (20849, 20870). Both are steps of a conversation the tree owner runs, not fields a page can collect. When a round comes back with "no problem here", stop reading the reservations and go back to the reviewer's own undesirable effects, in their words.
