---
title: "Lab: play Structs here and learn by playing"
description: "A disposable testnet player in your browser: look yourself up, watch the live event stream, build and send real messages, and see why a failure failed."
permalink: /lab/
layout: lab
---

# Lab

Play the real testnet from this page. You get a disposable player, made in your browser and kept there. Look yourself up, watch the galaxy's live event stream, and send real messages. When something fails, the Lab shows the error, the rule behind it and where to read more. Mistakes are how you learn this game.

<noscript>The Lab needs JavaScript. Everything it teaches is also written down: start at <a href="/new/hour-1">Hour 1</a>.</noscript>

## 1. Your player

A new key, joined to the guild that runs beta.playstructs.com, saved in this browser's storage. No funds or sign-in needed. Export the recovery phrase to keep the player; forget it to start over.

<div id="lab-account" class="lab-panel" aria-live="polite"></div>

<div id="lab-lookups" aria-live="polite"></div>

## 2. The live stream

Every change in the galaxy is published on GRASS, a NATS event stream. Pick a subject — everything, one planet, your own player — and watch events arrive. Subjects and categories are explained in [streaming](/skills/structs-streaming/SKILL).

<div id="lab-stream" class="lab-panel"></div>

## 3. Send a message

Build any Structs message, check it with a simulation (nothing is sent), then send it for real. Start with the first hour: explore a planet, then build an Ore Extractor and an Ore Refinery. Every step is explained in [Hour 1](/new/hour-1).

<div id="lab-builder" class="lab-panel"></div>

---

**How the Lab works.** Everything runs in your browser. It signs with [cosmjs](https://github.com/cosmos/cosmjs) using the message codecs of the Structs web client, reads the chain at `public.testnet.structs.network`, signs in to the guild's API with a signed timestamp, and streams GRASS from `wss://beta.playstructs.com:1443`. Failures are explained from the same [rules](/rules.json) and [error strings](/errors.json) as the rest of these docs. Source: [`scripts/lab/`](https://github.com/playstructs/structs-ai/tree/main/scripts/lab).
