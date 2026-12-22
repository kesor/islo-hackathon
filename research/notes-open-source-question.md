# Where the open-source question belongs

Three claims arrived together. They have different homes.

## 1. Vendors market agents as a substitute for buying software

This is a condition outside the team. It explains where the build-versus-buy
belief (R8) comes from, not what the belief does.

It can be drawn as C13 -> R8. It is not worth drawing:

- It explains the origin of a belief that the tree already uses.
- It is hard to evidence. Vendor marketing is observable, its effect on a
  particular team's decisions is not.
- It adds a political claim to a diagnosis that does not need one.

Keep it in the pitch, labelled as an interpretation. Keep it out of the tree.

## 2. Engineers fear becoming obsolete

This is a consequence for a different system: the labour market for engineers,
or a team's retention. It is not a cause of the review bottleneck.

One possible link into this tree: anxiety drives visible output, so engineers
run more threads and open more pull requests to look productive. That would make
it a cause of E13 or E1. It is plausible and unverified. Do not add it without
evidence that anxiety moves output, not the other way round.

## 3. Open source versus commercial for the future solution

This is not a branch of the current reality tree. It is a decision inside a
future reality tree.

The thinking-process split:

- **Current reality tree**: what to change. The team's review system as it is.
- **Future reality tree**: what to change to. A proposed change, the effects it
  should produce, and the negative branches it creates.
- **Prerequisite tree**: how to cause the change. Obstacles and the order to
  overcome them.

The licensing model is a property of an injection. It is judged by whether the
injection produces the effects the diagnosis says are needed, and whether it
creates new undesirable effects. That test comes after the diagnosis is accepted.

## The real bridge, and why it is a trap

R8 says the customer compares build price with purchase price and ignores the
cost of ownership. That belief is:

- a cause of the customer's problem (they build tools they cannot maintain), and
- the customer's objection to buying your fix.

An open or source-available model answers the objection: the customer can change
the software, so lock-in and fit are no longer reasons to build. It also feeds
the same belief: if the source is available and an agent can modify it, "we could
build this" becomes easier to say.

That tension is real and belongs in the pitch. It does not belong in the
diagnosis, because it is about the solution.

## The "cheap clones" claim

What is documented: a run of license changes from open to source-available, and
forks created in response. Elastic to SSPL in 2021 and the OpenSearch fork.
HashiCorp to BUSL in 2023 and the OpenTofu fork. Redis to RSALv2/SSPL in 2024 and
the Valkey fork. These are public events. I did not open primary sources for them
in this session, so treat them as background.

What is not documented: that this wave is disrupting commercial software
generally. That is a market narrative. The evidence for it would be buyer
behaviour: procurement shifting from licenses to support contracts, or
willingness-to-pay studies. I found none.

For the solution decision, the relevant evidence is about the buyer, not the
market story: how they buy, what they can maintain, what they cannot change.
That is a different tree, with the buyer as the system.
