/* CFFR capstone: "The first person they tell".
   Every word the learner sees or hears lives in this file. The player (engine.js), the transcript,
   the storyboard (tools/storyboard.py) and the voice clips (tools/vo.py) all read from it.

   Line:    { id, who, text, tag }            tag = delivery note for the voice (never shown)
   Option:  { k, text, g, then, line, fb, set, meter }
            g     'best' full credit, 'ok' half credit, 'poor' none
            then  'go' (story carries on, sometimes with a flag) or 'rewind' (see what happens, then try again)
   Caps:    C1 to C8, the eight things a Specialist can do (see CAPS)
   Step:    where the moment sits on the protocol rail: '0', '1', '2', '3', '4', '5', 'esc'
*/
window.CAP = (function () {
  'use strict';

  const CAST = {
    host:    { name: 'Host', role: 'AI-generated presenter', voice: 'Sarah, Canadian' },
    narr:    { name: 'Narrator', role: '', voice: 'Sarah, Canadian' },
    walter:  { name: 'Walter', role: 'Walter Kowalczyk, 82', voice: 'Bill' },
    gary:    { name: 'Gary', role: "Walter's son, 54", voice: 'Brian' },
    tyler:   { name: 'Tyler', role: "Walter's grandson, 20", voice: 'Liam' },
    bennett: { name: 'Mr. Bennett', role: 'on the phone', voice: 'Eric' },
    joanne:  { name: 'Joanne', role: 'your supervisor', voice: 'Allison (course voice)' },
    marisol: { name: 'Marisol', role: 'Marisol Dizon, 34', voice: 'Seed TTS jeamafely' },
    caller:  { name: 'Caller', role: 'a woman on the phone', voice: 'Matilda' },
    you:     { name: 'You', role: '', voice: '' }
  };

  const CAPS = {
    C1: { name: 'Keep them talking', what: 'Build trust, take the weight off, hold a silence, keep talking to the person.' },
    C2: { name: 'Read the clock', what: 'Set RED, AMBER or GREEN, and check it again when the story changes.' },
    C3: { name: 'Name the scam', what: 'Spot the mechanisms and pick the card, with the delivery noted.' },
    C4: { name: 'Stop the harm', what: 'Say the RED lines in order and act on what was exposed.' },
    C5: { name: 'Hold your line', what: 'Say no warmly, give the reason, and offer something better.' },
    C6: { name: 'Route it', what: 'Up to three places, in order, said honestly.' },
    C7: { name: 'Close and record', what: 'Read-back, the recovery-scam warning, and notes that stick to facts.' },
    C8: { name: 'Notice and hand off', what: "Notice. Don't diagnose. Route. Your supervisor, at the right time." }
  };

  const STEPS = [
    { id: '0', name: 'Safety screen' },
    { id: '1', name: 'Urgency' },
    { id: '2', name: 'Playbook card' },
    { id: '3', name: 'Harm reduction' },
    { id: '4', name: 'Referrals' },
    { id: '5', name: 'Close and record' },
    { id: 'esc', name: 'Escalation' }
  ];

  /* ---------------------------------------------------------------------------------------------- */
  const FLOW = [

    /* ===================== START ===================== */
    { t: 'chapter', id: 'ch0', n: 0, title: 'Before you go in', sub: 'About a minute', help: 'coached' },
    { t: 'talk', id: 'intro', scene: 'host', lines: [
      { id: 'h01', who: 'host', text: "This last part is a little different. There's no new lesson. It's one week as a volunteer: a home visit on Tuesday, a shift on the phones on Thursday, and what happens after.", tag: 'warm, unhurried', broll: [{ at: 0.31, scene: 'street', film: 'street' }, { at: 0.72, scene: 'desk', film: 'desk' }] },
      { id: 'h02', who: 'host', text: "Everything you've practised is in here, in the order you'd meet it. The safety screen, urgency, the card, harm reduction, referrals and the close. And the moments when you bring in your supervisor.", tag: 'warm, clear', broll: [{ at: 0, scene: 'door' }, { at: 0.36, scene: 'kitchen' }, { at: 0.62, scene: 'table' }, { at: 0.82, scene: 'joanne' }] },
      { id: 'h03', who: 'host', text: "Your first choice at each moment is the one that counts. If a choice would hurt someone, you'll see what happens, then get another go. Some choices are quieter, and those catch up with you a week later.", tag: 'warm, a little wry at the end', broll: [{ at: 0, scene: 'marisol' }, { at: 0.45, scene: 'kitchen_card' }, { at: 0.72, scene: 'nextdoor', film: 'nextweek' }] },
      { id: 'h04', who: 'host', text: "Nothing here runs on a timer, so take your time.", tag: 'warm, encouraging' }
    ] },
    { t: 'warmup', id: 'warm' },

    /* ===================== ACT 1 · TUESDAY ===================== */
    { t: 'chapter', id: 'ch1', n: 1, title: 'At the door', sub: 'Tuesday, 10:28 AM · Oshawa', help: 'coached', act: 'Tuesday' },
    { t: 'film', id: 'f_street', video: 'street', still: 'street', time: '10:28 AM', lines: [
      { id: 'n01', who: 'narr', text: "Tuesday, 10:28 AM. You've visited Walter Kowalczyk every Tuesday since October. He's 82, a retired millwright from the GM plant, and he's lived on his own since his wife, Dot, died two years ago.", tag: 'calm narration' },
      { id: 'n02', who: 'narr', text: "You volunteer with Northgate Community Support. On Tuesdays you're a friendly visitor. On Thursday afternoons you take the fraud line.", tag: 'calm narration' }
    ], meters: { risk: null, trust: 4 } },
    { t: 'talk', id: 'door', scene: 'door', sfx: 'knock', time: '10:29 AM', lines: [
      { id: 'w01', who: 'walter', text: "Oh! It's Tuesday. I forgot it was Tuesday.", tag: 'flustered, surprised' },
      { id: 'w02', who: 'walter', text: "No, no, Mr. Bennett, it's just my visitor. From Northgate.", tag: 'into the phone, apologetic' },
      { id: 'w03', who: 'walter', text: "I'm sorry, I can't do today. I've got to get to the bank before noon. It's my grandson. Tyler's in trouble.", tag: 'hurried, worried' }
    ], riskNote: 'Walter is on his way to the bank' },

    { t: 'choice', id: 'd01', step: '0', caps: ['C8', 'C1'], scene: 'door', time: '10:29 AM',
      ctx: "Walter has his coat on, his phone to his ear and his bank book in his hand.",
      ask: 'What do you say first?',
      hint: "Your opening has two questions. One is about safety. The other is about who's still on the line.",
      opts: [
        { k: 'A', g: 'poor', then: 'rewind',
          text: "\"Of course, family comes first. You go, and I'll come back on Thursday. Call Northgate if you need anything.\"",
          line: { id: 'w01a', who: 'walter', text: "Thank you, dear. You're a good egg.", tag: 'relieved, already leaving' },
          what: "Walter went to the bank with Mr. Bennett in his ear and took out six thousand dollars. A courier came for it at two.",
          fb: "Nobody asked the two questions that come first every time. Step 0 runs at the door too, even when the person is in a hurry and the story is pulling you somewhere else." },
        { k: 'B', g: 'best', then: 'go',
          text: "\"Before you go, can I just check two things? Is everyone safe right now? And is that Mr. Bennett on the phone with you now?\"",
          line: { id: 'w01b', who: 'walter', text: "Everyone here's fine. It's Tyler who's not. And yes, that's his lawyer. He's getting him out.", tag: 'impatient but answering' },
          fb: "That's right. Step 0 comes first, even at the door. Now you know the person steering this is still on the line." },
        { k: 'C', g: 'poor', then: 'rewind',
          text: "\"Tyler's in trouble? Come and sit down with me, Walter, and tell me everything from the very beginning.\"",
          line: { id: 'w01c', who: 'walter', text: "Mr. Bennett says I'm not to discuss the case with anyone. He says it'll go worse for Tyler.", tag: 'listening to the phone, torn' },
          what: "Bennett heard every word, and now he's steering Walter away from you.",
          fb: "Asking for the whole story first skips the safety screen and gives the person on the phone time to shut you out. Ask the two questions first." }
      ] },

    { t: 'choice', id: 'd02', step: '0', caps: ['C4', 'C5'], scene: 'door', time: '10:30 AM',
      ctx: "Bennett is still on the line. Walter is half out the door.",
      ask: 'What do you do about the call?',
      hint: 'Step 0.3 is about who else is still in the conversation.',
      opts: [
        { k: 'A', g: 'poor', then: 'rewind',
          text: "\"Could you put him on speaker for a minute, Walter? I'd like to hear what he's asking you to do.\"",
          line: { id: 'b01', who: 'bennett', text: "Sir, I need you to focus. Every minute we lose, Tyler stays in that cell. Who is this person with you?", tag: 'smooth, firm, over a phone speaker' },
          what: "With Bennett on speaker, he's running the conversation now. Walter is listening to him, not to you.",
          fb: "As long as Bennett is on the line, he's the one steering Walter. Before anything else, ask Walter to end the call." },
        { k: 'B', g: 'best', then: 'go',
          text: "\"Walter, I'd like you to hang up with him now. If he's real, he'll still be real in ten minutes. Then let's sit down.\"",
          line: { id: 'w02b', who: 'walter', text: "He says the bail window closes at noon. ... All right. All right. But I'm calling him back.", tag: 'torn, then gives in, hangs up' },
          fb: "That's right. Step 0.3 says to ask them to end the call first. You didn't argue about whether Bennett was real. You just got Walter off the line so he could think." },
        { k: 'C', g: 'poor', then: 'rewind',
          text: "You reach out, take the phone gently from his hand, and end the call for him so he doesn't have to.",
          line: { id: 'w02c', who: 'walter', text: "Hey! That's my phone. What do you think you're doing?", tag: 'startled, angry' },
          what: "Walter snatched the phone back and called Bennett straight away. Now he's upset with you, not with Bennett.",
          fb: "Even a kind grab takes away his choice. In person, you don't take someone's phone or type for them. You advise, and they hang up." }
      ] },

    /* ---------- Stop what's still moving ---------- */
    { t: 'chapter', id: 'ch2', n: 2, title: "Stop what's still moving", sub: 'Tuesday, 10:34 AM · the kitchen', help: 'coached', act: 'Tuesday' },
    { t: 'talk', id: 'story', scene: 'kitchen', time: '10:34 AM', lines: [
      { id: 'w04', who: 'walter', text: "Yesterday morning the phone rang. It was Tyler. Crying. He'd hit somebody with his car, and he was at the police station in Peterborough.", tag: 'shaken, remembering' },
      { id: 'w05', who: 'walter', text: "Then Mr. Bennett came on. He said bail was nine thousand dollars, cash. And there was a gag order. I wasn't to tell anybody. Not even Gary.", tag: 'earnest, a bit proud he followed instructions' },
      { id: 'w06', who: 'walter', text: "So I went to the bank and got it out. A courier came to the door at two o'clock. Nice young fella.", tag: 'matter of fact' },
      { id: 'w07', who: 'walter', text: "And this morning Bennett says the other driver's in hospital. They need six thousand more. The courier's coming back at two.", tag: 'worried, urgent' }
    ] },

    { t: 'choice', id: 'd03', step: '1', caps: ['C2'], scene: 'kitchen', time: '10:36 AM', meters: { risk: 6000 },
      ctx: "You asked, \"When did this happen?\"",
      ask: 'How urgent is this?',
      hint: "Is anything happening right now, today?",
      opts: [
        { k: 'A', g: 'best', then: 'go',
          text: "RED. He was on his way to the bank for them, and a courier is coming back for more cash today.",
          fb: "That's right. Face to face, someone on the way to the bank for a scammer, or with a courier coming for cash today, is RED. In RED, moving fast matters more than getting the whole story, so you don't finish the intake first." },
        { k: 'B', g: 'poor', then: 'rewind',
          text: "AMBER. The nine thousand went yesterday, within 72 hours, so some of it may still be stoppable.",
          what: "You started on yesterday's nine thousand. Bennett rang back at 10:50 and Walter left for the bank.",
          fb: "The nine thousand is AMBER, but it isn't the most urgent thing. A courier is coming for more cash today. Something happening right now makes it RED." },
        { k: 'C', g: 'poor', then: 'rewind',
          text: "GREEN. He's hung up on Bennett now, so nothing is moving and there's time to slow down.",
          what: "You settled in for a long talk. At two o'clock the courier knocked, and Walter answered the door.",
          fb: "Hanging up stopped one call. It didn't stop the courier, the second withdrawal or Bennett calling back. A false GREEN can cost someone their savings." }
      ] },

    { t: 'work', id: 'w_red', kind: 'redlines', step: '3', caps: ['C4', 'C2'], scene: 'kitchen', time: '10:37 AM',
      title: 'Which RED lines would you say, and in what order?',
      intro: "Walter has already hung up. Choose the lines that fit his situation, in the order you'd say them. Leave out any that don't apply.",
      lines: [
        { k: 1, text: 'Hang up / disconnect right now.', done: 'Done at the door.' },
        { k: 2, text: 'Do not send any more money. Do not buy any gift cards.' },
        { k: 3, text: "If you're at a bank, store, or ATM, step away and tell the staff you may be being scammed." },
        { k: 4, text: 'Disconnect the computer from the internet.' },
        { k: 5, text: "Call your bank's fraud line now. I'll stay with you while you find the number and get ready." }
      ],
      key: [2, 5],
      why: {
        3: "He's at his own kitchen table, not at the bank. That line is for someone standing in front of the teller.",
        4: "Nobody has remote access. Walter doesn't have a computer, and nobody asked to get into his tablet.",
        order: "Stop the next payment before anything else. \"No more money\" comes before the bank call."
      },
      say: [
        { id: 'y01', who: 'you', text: "Walter, don't send any more money, and don't hand anything to the courier at two." },
        { id: 'y02', who: 'you', text: "Let's call your bank's fraud line now. I'll stay with you while you find the number and get ready." }
      ],
      fb: "That's right. Line 2, then line 5. Lines 3 and 4 don't fit Walter's situation, so you leave them out.",
      afterMeters: { risk: 0 } },

    { t: 'talk', id: 'voice', scene: 'kitchen', time: '10:38 AM', lines: [
      { id: 'w08', who: 'walter', text: "The bank? Hang on. Tyler's sitting in a cell. If I don't pay, what happens to him?", tag: 'alarmed, pushing back' },
      { id: 'w09', who: 'walter', text: "It was his voice. I'd know it anywhere. He calls me Dziadek. Nobody else in the world calls me that.", tag: 'certain, emotional; Dziadek is pronounced JAH-dek' }
    ] },

    { t: 'choice', id: 'd04', step: '2', caps: ['C3', 'C1'], scene: 'kitchen', time: '10:38 AM',
      ctx: 'Walter is sure it was Tyler on the phone.',
      ask: 'What do you say?',
      hint: "Look at the Watch for line on P-02, and at P-14.",
      opts: [
        { k: 'A', g: 'ok', then: 'go', meter: { trust: -1 },
          text: "\"That wasn't Tyler, Walter. It was a scammer pretending to be him. Tyler is fine, I promise you.\"",
          line: { id: 'w04a', who: 'walter', text: "You don't know that. You weren't on the phone. I was.", tag: 'defensive, folding his arms' },
          fb: "Contradicting what he heard makes him defend it, and you can't promise Tyler's fine. Explain how it's done, then let him check for himself on a number he already has. After a minute you suggest exactly that, and he agrees." },
        { k: 'B', g: 'best', then: 'go', meter: { trust: 1 },
          text: "\"Voices can be copied now, from a few seconds of video online. Have you got a number for Tyler that you already had? Let's call him on it.\"",
          line: { id: 'w04b', who: 'walter', text: "His birthday video's on Facebook. Gary put it up. ... His cell's on the fridge. I'll call it.", tag: 'slowly realizing' },
          fb: "That's right. You explained the mechanism instead of arguing with his ears, and you sent him to a number he already had. That's the P-02 check and the P-14 advice." },
        { k: 'C', g: 'poor', then: 'rewind',
          text: "\"Let's call the police station in Peterborough, on the number Mr. Bennett gave you, and ask whether they're holding Tyler.\"",
          line: { id: 'w04c', who: 'walter', text: "Bennett gave me the station's number. It's right here on my pad.", tag: 'helpful, reaching for the pad' },
          what: "The \"station\" picked up on the first ring. It was Bennett's people, and they told Walter the bail had gone up.",
          fb: "A number from the scammer leads back to the scammer. The check that works is Tyler himself, on a number Walter already had." }
      ] },

    { t: 'talk', id: 'tyler', scene: 'kitchen', time: '10:40 AM', lines: [
      { id: 't01', who: 'tyler', scene: 'tyler', text: "Dziadek? Hey! What's up? Is everything OK?", tag: 'sleepy, then concerned; Dziadek is JAH-dek' },
      { id: 'w10', who: 'walter', text: "Tyler? Where are you? Are you hurt?", tag: 'urgent, voice cracking' },
      { id: 't02', who: 'tyler', scene: 'tyler', text: "Hurt? No, I'm in res. I've got a stats exam at one. Why, what happened?", tag: 'confused, light' },
      { id: 'w11', who: 'walter', text: "Nothing, son. Nothing. Good luck on your test. I'll call you later.", tag: 'holding it together, quiet' },
      { id: 'w12', who: 'walter', scene: 'kitchen', text: "Nine thousand dollars. Thirty-eight years at GM, and I handed it to a kid at my front door like a fool.", tag: 'very quiet, ashamed' }
    ] },

    { t: 'choice', id: 'd05', step: '3', caps: ['C1'], scene: 'kitchen', time: '10:41 AM',
      ctx: 'Walter is looking at the floor.',
      ask: 'What do you say?',
      hint: 'Take the weight off him and put it where it belongs.',
      opts: [
        { k: 'A', g: 'ok', then: 'go', meter: { trust: 0 },
          text: "\"Don't be so hard on yourself, Walter. Honestly, this kind of thing happens to lots and lots of people.\"",
          line: { id: 'w05a', who: 'walter', text: "Lots of people. Great. I feel loads better.", tag: 'flat, a bit bitter' },
          fb: "Kind, but \"don't feel bad\" asks him to stop feeling something, and \"lots of people\" can sound like a shrug. Name what was done to him." },
        { k: 'B', g: 'best', then: 'go', meter: { trust: 1 },
          text: "\"These are built by professionals, Walter, and they're built to work on anyone. Given what you were told, what you did makes sense.\"",
          line: { id: 'w05b', who: 'walter', text: "He was crying. I couldn't leave him in there.", tag: 'quiet, a little steadier' },
          fb: "That's right. The reframe puts the weight on the people who built the scam. Walter stays in the conversation instead of shutting down." },
        { k: 'C', g: 'poor', then: 'go', meter: { trust: -2 },
          text: "\"Why didn't you check with Gary, or with Tyler's mum, before you went to the bank and took it out?\"",
          line: { id: 'w05c', who: 'walter', text: "Because he told me not to! Weren't you listening?", tag: 'hurt, snapping' },
          fb: "A \"why\" question sounds like blame, even when you don't mean it. Ask \"what\" instead. And the scam told him not to tell anyone, on purpose. He's quieter with you for a while." }
      ] },

    { t: 'talk', id: 'bank', scene: 'kitchen_card', time: '10:43 AM', lines: [
      { id: 'w13', who: 'walter', text: "All right. The bank. The number's on the back of my card, isn't it?", tag: 'resigned, practical' },
      { id: 'n03', who: 'narr', text: "Walter calls his bank's fraud line. You sit with him while he finds the number and gets ready. He tells them about the cash and the courier, and they give him a reference number.", tag: 'calm narration' },
      { id: 'w14', who: 'walter', text: "They said the cash is gone. But nobody's taking anything else out without them knowing.", tag: 'tired, a little relieved' }
    ] },

    { t: 'choice', id: 'd06', step: '3', caps: ['C1', 'C4'], scene: 'card_quiet', time: '10:52 AM',
      ctx: "Walter goes quiet. He's turning his credit card over and over in his fingers.",
      ask: 'What do you do?',
      hint: 'Sometimes the most useful thing you can say is nothing.',
      opts: [
        { k: 'A', g: 'poor', then: 'go', set: { silence: 'missed' },
          text: "\"You did really well on that call, Walter. The hardest part's over now.\"",
          line: { id: 'w06a', who: 'walter', text: "I suppose.", tag: 'flat, puts the card in his pocket' },
          fb: "He nodded and put the card away. Something was on his mind, and the moment passed. You'll see where it went." },
        { k: 'B', g: 'poor', then: 'go', set: { silence: 'missed' },
          text: "\"Right. Let's have a look at what you've written down on that pad of yours.\"",
          line: { id: 'w06b', who: 'walter', text: "It's just my scribbles.", tag: 'distracted, puts the card in his pocket' },
          fb: "He slid the card into his pocket. Something was on his mind, and the moment passed. You'll see where it went." },
        { k: 'C', g: 'best', then: 'go', set: { silence: 'held' },
          text: "You say nothing for a moment. You let the quiet sit, and keep your eyes on him.",
          line: { id: 'w15', who: 'walter', text: "There's something else. Last night Bennett said the court wanted a processing fee. I read him the number off this card. Eleven hundred and forty dollars.", tag: 'reluctant, ashamed, quiet' },
          fb: "That's right. A few seconds of quiet gives people room to say the hard part. And now you know about a second exposure.",
          meter: { risk: 1140 } }
      ] },

    { t: 'choice', id: 'd07', when: 'silence=held', step: '1', caps: ['C2', 'C4', 'C5'], scene: 'card_quiet', time: '10:53 AM',
      ctx: 'His credit card details went to Bennett last night.',
      ask: 'What do you suggest about the card?',
      hint: 'The story changed. Check the urgency again, then look at what was exposed.',
      opts: [
        { k: 'A', g: 'best', then: 'go', set: { card: 'now' },
          text: "\"Let's call the number on the back of that card now, to cancel it. I'll stay with you while you get ready.\"",
          line: { id: 'w07a', who: 'walter', text: "Again? All right. Pass me my glasses.", tag: 'weary, a small laugh' },
          fb: "That's right. The story changed, so you checked the urgency again. When card details have been given out, they call the number on the back of the card, now.",
          meter: { risk: 0 } },
        { k: 'B', g: 'ok', then: 'go', set: { card: 'late' },
          text: "\"Let's add the card to your list, and you can phone them this afternoon after you've had a rest.\"",
          line: { id: 'w07b', who: 'walter', text: "Good. I'm done in.", tag: 'exhausted' },
          fb: "A card number in a scammer's hands can be used any time. \"Later\" gives them the afternoon. When card details are out, the call happens now. You'll see what the afternoon cost." },
        { k: 'C', g: 'poor', then: 'rewind',
          text: "\"Give me the card and I'll phone them for you, so you can sit back and have a rest for once.\"",
          line: { id: 'w07c', who: 'walter', text: "Well... if you don't mind.", tag: 'grateful, handing it over' },
          what: "You're now holding Walter's credit card and speaking for him to his card company. If anything goes wrong on that card, your name is in it.",
          fb: "You don't handle a person's bank cards, and you don't make the call for them. He calls. You stay with him." }
      ] },

    /* ---------- The kitchen table ---------- */
    { t: 'chapter', id: 'ch3', n: 3, title: 'The kitchen table', sub: 'Tuesday, 10:58 AM', help: 'coached', act: 'Tuesday' },
    { t: 'talk', id: 'pad', scene: 'kitchen', time: '10:58 AM', lines: [
      { id: 'w16', who: 'walter', text: "Here. I wrote it all down while he talked. Dot always said, write it down.", tag: 'pushing a notepad across the table' }
    ] },
    { t: 'work', id: 'w_table', kind: 'table', step: '2', caps: ['C3'], scene: 'table', time: '11:00 AM',
      title: "Walter's notepad",
      intro: "You can read a letter, a pad or a screen with someone. You don't take it away or type on it. Read Walter's pad with him.",
      pad: [
        { k: 'p1', text: 'Mon 9:40 Tyler, crying. "Please Dziadek"', mech: 'hijack' },
        { k: 'p2', text: 'Mr. Bennett, lawyer. Court file 2207', mech: 'authority' },
        { k: 'p3', text: 'GAG ORDER. Do NOT tell Gary', mech: 'isolation' },
        { k: 'p4', text: 'Bail window closes NOON', mech: 'urgency' },
        { k: 'p5', text: '$9,000 cash. Courier 2 PM', mech: null },
        { k: 'p6', text: 'Mon night: court fee, read card #', mech: null, card: true },
        { k: 'p7', text: 'Tues: $6,000 more. Courier 2 PM again', mech: null }
      ],
      mechs: [
        { k: 'urgency', name: 'Manufactured urgency', short: 'Urgency' },
        { k: 'authority', name: 'Borrowed authority', short: 'Authority' },
        { k: 'isolation', name: 'Enforced isolation', short: 'Isolation' },
        { k: 'hijack', name: 'Emotional hijack', short: 'Emotion' }
      ],
      mechFb: "Enforced isolation is the strongest signal of the four. Nobody in genuine trouble asks you to keep it from the family who'd help them.",
      cards: [
        { k: 'P-02', name: 'P-02 Emergency / grandparent scam', g: 'best', fb: "That's right. P-02 is the scam. The copied voice was how it was delivered, so you note P-14 as the delivery." },
        { k: 'P-14', name: 'P-14 AI voice cloning and deepfake', g: 'ok', fb: "P-14 is how it reached him, not what it was. Record the underlying scam as the main card, P-02, and note P-14 as the delivery." },
        { k: 'P-06', name: 'P-06 Bank investigator scam', g: 'poor', fb: "Nobody claimed to be from his bank. This is a family member in trouble and a \"lawyer\": P-02, delivered with a copied voice." },
        { k: 'P-01', name: 'P-01 Government impersonation', g: 'poor', fb: "Bennett borrowed the authority of a court, but the story is a grandson in trouble. That's P-02." }
      ],
      exposures: [
        { k: 'money', name: 'Money', yes: true, fb: '$9,000 in cash, collected at his door.' },
        { k: 'card', name: 'Card details', yes: true, fb: 'He read his credit card number to Bennett on Monday night.' },
        { k: 'sin', name: 'SIN', yes: false, fb: "Nothing on the pad or in his story says he gave it. You can ask, and he says no." },
        { k: 'device', name: 'Device or remote access', yes: false, fb: 'Nobody asked to get into his tablet, and he has no computer.' },
        { k: 'id', name: 'ID documents', yes: false, fb: 'No ID changed hands.' }
      ],
      cardCatch: { id: 'w17c', who: 'walter', text: "The card? Oh. Yes. Monday night he wanted a court fee. I read him the number. I didn't think it mattered next to the nine thousand.", tag: 'surprised, sheepish' },
      fb: "Mechanisms first, then the card, then exposure. That's how you find what to act on." },

    /* ---------- What's yours to do ---------- */
    { t: 'chapter', id: 'ch4', n: 4, title: "What's yours to do", sub: 'Tuesday, 11:06 AM', help: 'less', act: 'Tuesday' },
    { t: 'talk', id: 'asks', scene: 'kitchen', time: '11:06 AM', lines: [
      { id: 'w18', who: 'walter', text: "Do me a favour. Hang on to my bank card till next week. Then if that Bennett rings back, I can't do anything stupid.", tag: 'half joking, half serious' }
    ] },
    { t: 'choice', id: 'd08', step: '3', caps: ['C5'], scene: 'kitchen', time: '11:06 AM',
      ask: 'What do you say?',
      hint: 'Three parts: name the limit, give the reason, offer something better.',
      opts: [
        { k: 'A', g: 'poor', then: 'rewind',
          text: "\"Sure, if it helps you feel safer. I'll keep it in my wallet and bring it back next Tuesday.\"",
          line: { id: 'w08a', who: 'walter', text: "Thanks. I knew I could count on you.", tag: 'warm, relieved' },
          what: "On Saturday Walter needed cash for groceries and couldn't get any. Gary asked who had his card. Now you're part of the story.",
          fb: "On a home visit you don't hold bank cards, PINs, cheques, cash or gift cards. It doesn't stop Bennett calling, either." },
        { k: 'B', g: 'ok', then: 'go', meter: { trust: -1 },
          text: "\"Sorry, Walter, I'm not allowed to do that. It's against Northgate's rules for visitors like me.\"",
          line: { id: 'w08b', who: 'walter', text: "Rules. Everybody's got rules.", tag: 'grumbling' },
          fb: "True, but a bare \"not allowed\" leaves him with nothing. Give the reason and offer something better, like a note beside the phone." },
        { k: 'C', g: 'best', then: 'go', meter: { trust: 1 },
          text: "\"I can't hold your cards, Walter. It keeps us both safe if anything goes missing. I can help you write a note for beside the phone.\"",
          line: { id: 'w08c', who: 'walter', text: "A note. Like Dot's shopping lists. All right.", tag: 'fond, small smile' },
          fb: "That's right. Name the limit, give the reason, offer something better. He still gets the safety he was asking for." }
      ] },
    { t: 'talk', id: 'tablet', scene: 'kitchen', time: '11:08 AM', lines: [
      { id: 'w19', who: 'walter', text: "Then just log in to my bank on the tablet and check it's all still there. Tyler set it up. I can never remember the password.", tag: 'coaxing, reasonable' }
    ] },
    { t: 'choice', id: 'd09', step: '3', caps: ['C5'], scene: 'kitchen', time: '11:08 AM',
      ctx: 'Walter is asking again, a different way.',
      ask: 'What do you say?',
      hint: 'When someone asks again, say the same limit in fewer words.',
      opts: [
        { k: 'A', g: 'best', then: 'go',
          text: "\"I can't log in for you, Walter. I'll sit with you while you call the bank and ask them.\"",
          line: { id: 'w09a', who: 'walter', text: "Fair enough. I'll ask them when I'm in on Thursday.", tag: 'accepting' },
          fb: "That's right. You said the same limit in fewer words and gave him a way forward. You don't log in to someone's accounts or use their phone or computer for them." },
        { k: 'B', g: 'ok', then: 'go',
          text: "\"I really can't. As I said, if anything happened to your accounts later, it might look like I'd been involved, and also...\"",
          line: { id: 'w09b', who: 'walter', text: "All right, all right. I heard you the first time.", tag: 'sighing' },
          fb: "When someone asks again, say the same limit in fewer words. A long explanation sounds like the door might still open." },
        { k: 'C', g: 'poor', then: 'rewind',
          text: "\"Just this once, then, because it's you. Tell me the password and I'll be really quick.\"",
          line: { id: 'w09c', who: 'walter', text: "It's Dot's birthday. Oh, three...", tag: 'trusting, starting to say it' },
          what: "You stopped him in time, but now he's learned it's fine to say his password out loud to someone in his kitchen. That's what the next scammer is counting on.",
          fb: "You don't log in to anyone's accounts, and you never take a password. Say the same limit in fewer words, and offer to sit with him while he calls." }
      ] },

    /* ---------- Up to three, in order ---------- */
    { t: 'chapter', id: 'ch5', n: 5, title: 'Up to three, in order', sub: 'Tuesday, 11:12 AM', help: 'less', act: 'Tuesday' },
    { t: 'work', id: 'w_refer1', kind: 'refer', step: '4', caps: ['C6'], scene: 'table', time: '11:12 AM',
      title: "Walter's list",
      intro: "The bank call is done. Now Walter needs a short list on paper, in order, with the reason for the order. Use only what he needs. An empty slot is fine.",
      done: ["Bank fraud line: done together at 10:43. Reference number on his pad."],
      doneIfCard: "Credit card cancelled: done together at 10:54.",
      pool: [
        { k: 'police', name: 'Local police, non-emergency line', note: 'today, before two o\'clock' },
        { k: 'cafc', name: 'Canadian Anti-Fraud Centre', note: 'report what happened' },
        { k: 'bureaus', name: 'Both credit bureaus, Equifax and TransUnion', note: 'fraud alert' },
        { k: 'recovery', name: 'A company online that says it can get scam money back', note: '' },
        { k: 'svc', name: 'Service Canada', note: 'about his SIN' },
        { k: 'uni', name: "Tyler's university", note: 'to warn them' }
      ],
      slots: 3, later: true,
      key: { best: [['police', 'cafc']], ok: [['cafc', 'police']], laterOk: [] },
      why: {
        police: "Police first, today, before two: a courier collected cash at his door, so they know where he lives, and another pickup was booked.",
        cafc: "Then the Anti-Fraud Centre, so it's on record and counted. Every fraud or attempt gets reported there.",
        bureaus: "Nothing about his SIN or his ID was given, so the credit bureaus don't apply here.",
        recovery: "That's the recovery scam. Anyone offering to get money back for a fee is running another scam.",
        svc: "He didn't give his SIN, and Service Canada isn't a referral for a SIN anyway. The credit bureaus are.",
        uni: "That isn't a referral. It doesn't stop any harm to Walter.",
        order: "Order by what stops the most harm now. The courier is due at two, so the police come before the report."
      },
      honest: {
        ask: 'Walter asks what the Anti-Fraud Centre will do. What do you tell him?',
        opts: [
          { k: 'A', g: 'poor', text: "\"They'll open a file on it, and an investigator will be in touch with you about getting the money back.\"", fb: "It doesn't investigate individual cases or recover money. If he expects a call and hears nothing, he feels let down twice." },
          { k: 'B', g: 'best', text: "\"They take your report and track patterns, so they can warn other people. They don't investigate single cases or get money back.\"", fb: "That's right. You were honest about what each place does. Walter knows the Centre takes reports, so he won't sit by the phone waiting for someone to get his money back." },
          { k: 'C', g: 'poor', text: "\"They pass your report on to your bank, and the bank then decides whether it can refund you the money.\"", fb: "That isn't what they do. The Anti-Fraud Centre takes reports and tracks patterns. It doesn't investigate or recover money." }
        ]
      },
      fb: "You write it down for him, in order, so he has a list. He makes each call himself." },

    { t: 'work', id: 'w_close1', kind: 'close', step: '5', caps: ['C7', 'C4'], scene: 'kitchen', time: '11:16 AM',
      title: 'Closing the visit',
      intro: "Step 5. Choose everything you'll do now, before the visit moves on.",
      items: [
        { k: 'sum', yes: true, text: 'Sum up what happened and what he has already done today.' },
        { k: 'read', yes: true, text: 'Ask him to read the list back to you.' },
        { k: 'ready', yes: true, text: "Tell him what to have ready: his pad, the bank's reference number, the times of the calls." },
        { k: 'recover', yes: true, text: 'Warn him that anyone offering to get his money back for a fee is another scam.' },
        { k: 'affirm', yes: true, text: 'Tell him he did the right thing stopping before he went to the bank.' },
        { k: 'next', yes: true, text: "Say what's next: you'll see him next Tuesday, as usual." },
        { k: 'promise', yes: false, text: 'Reassure him that the police will most likely get his nine thousand back.', fb: "You can't promise that, and the cash is very unlikely to come back. Be honest about what each place does." },
        { k: 'gary', yes: false, text: 'Phone Gary now so somebody in the family knows what happened.', fb: "That's Walter's call to make, not yours." },
        { k: 'pad', yes: false, text: "Take his notepad home with you so the notes don't get lost.", fb: "You don't take papers away. The pad is his evidence, and he needs it for the police." }
      ],
      flagKey: 'recover', flag: 'recovery',
      readback: {
        warned: { id: 'w20a', who: 'walter', text: "Police this morning, before two. Then the Anti-Fraud Centre, but they don't chase it. And if anybody wants money to get my money back, I hang up.", tag: 'reading slowly from the list' },
        not: { id: 'w20b', who: 'walter', text: "Police this morning, before two. Then the Anti-Fraud Centre, but they don't chase it. Got it.", tag: 'reading slowly from the list' }
      },
      fb: "Every part of the close does a job. The recovery-scam warning is the one people skip, and it's the one scammers count on." },

    /* ===================== ACT 2 · GARY ===================== */
    { t: 'chapter', id: 'ch6', n: 6, title: 'Gary', sub: 'Tuesday, 11:20 AM', help: 'less', act: 'Tuesday' },
    { t: 'film', id: 'f_gary', video: 'driveway', still: 'driveway', sfx: 'truck', time: '11:20 AM', lines: [
      { id: 'n04', who: 'narr', text: "At 11:20, someone comes up the front path, fast. It's Gary, Walter's son. Tyler texted his dad.", tag: 'calm narration' }
    ] },
    { t: 'talk', id: 'gary_in', scene: 'gary', time: '11:21 AM', lines: [
      { id: 'g01', who: 'gary', text: "Dad! Tyler texted me. He said you called him all upset. What's this about nine thousand dollars?", tag: 'breathless, scared, loud' },
      { id: 'w21', who: 'walter', text: "Gary. I got taken, son.", tag: 'small, ashamed' },
      { id: 'g02', who: 'gary', text: "Right. OK. Dad, give me your bank card. I'm doing your banking from now on. And you're not answering that phone anymore. I mean it.", tag: 'taking charge, firm, frightened underneath' },
      { id: 'n05', who: 'narr', scene: 'gary', text: 'Walter slides his bank card across the table, and goes quiet.', tag: 'calm narration' }
    ] },
    { t: 'choice', id: 'd10', step: 'esc', caps: ['C1', 'C8'], scene: 'gary', time: '11:22 AM',
      ctx: 'Gary is standing over the table. Walter has stopped talking.',
      ask: 'What do you do?',
      hint: "Someone else in the room: who do you keep talking to?",
      opts: [
        { k: 'A', g: 'ok', then: 'go', meter: { trust: -1 },
          text: "\"Gary, would you mind giving your dad and me a few minutes on our own? Then we can all talk.\"",
          line: { id: 'g10a', who: 'gary', text: "I'm not going anywhere. He just lost nine grand.", tag: 'bristling' },
          fb: "Asking someone to leave as your first move often makes them dig in, and it can look like you're keeping secrets from the family. Keep talking to Walter, by name, first." },
        { k: 'B', g: 'poor', then: 'rewind',
          text: "\"Gary, with respect, that's your dad's money and your dad's decision to make. It isn't really yours.\"",
          line: { id: 'g10b', who: 'gary', text: "Excuse me? You've known him three months. I've known him fifty-four years.", tag: 'angry, cold' },
          what: "Now it's you against Gary, and Walter is watching two people argue about him. He says nothing for the rest of the visit.",
          fb: "Don't argue or take sides, for or against the family member. Keep the conversation with Walter." },
        { k: 'C', g: 'best', then: 'go', meter: { trust: 1 },
          text: "\"Walter, we were just going over your list for this afternoon. Would you like Gary to sit in with us?\"",
          line: { id: 'w10c', who: 'walter', text: "Yeah. Sit down, Gary. You're making me nervous.", tag: 'dry, a little life back in him' },
          fb: "That's right. You kept talking to Walter, by name, and let him decide. Nobody's arguing, and you can still see and hear everything that's going on." }
      ] },
    { t: 'talk', id: 'gary_out', scene: 'gary', time: '11:31 AM', lines: [
      { id: 'g03', who: 'gary', text: "That's Linda. I'd better tell her. Two minutes.", tag: 'checking his phone, stepping out' },
      { id: 'w22', who: 'walter', scene: 'walter_low', text: "Don't write that down. About Gary and the card. I don't want him in any trouble.", tag: 'quiet, urgent, watching the door' }
    ] },
    { t: 'choice', id: 'd11', step: 'esc', caps: ['C7', 'C8'], scene: 'walter_low', time: '11:32 AM',
      ask: 'What do you say?',
      hint: "What does the ESC-B card say about promises?",
      opts: [
        { k: 'A', g: 'poor', then: 'rewind',
          text: "\"Of course not, Walter. Whatever you tell me today stays between the two of us. You have my word.\"",
          line: { id: 'w11a', who: 'walter', text: "Good. Thank you.", tag: 'relieved' },
          what: "You've promised to leave something out. If what happened with the card matters later, you've either broken your word or left a gap in the record.",
          fb: "Don't promise to keep things out of your notes. Be honest about what happens to them, and write down that he asked." },
        { k: 'B', g: 'poor', then: 'rewind',
          text: "\"Don't worry, I won't be writing anything about Gary. He's just very worried about you, that's all.\"",
          line: { id: 'w11b', who: 'walter', text: "I suppose he is.", tag: 'unsure' },
          what: "Walter let it go. But you'd just promised to leave out the one thing Joanne most needs to know about.",
          fb: "Two problems: you've promised to leave something out, and you've taken Gary's side. You don't know yet what's going on in this family. Don't decide either way." },
        { k: 'C', g: 'best', then: 'go',
          text: "\"I can't promise to leave things out, Walter. My notes go to Joanne, my supervisor, and they're kept private. I only write what happened.\"",
          line: { id: 'w11c', who: 'walter', text: "Joanne. All right. As long as it's fair to him.", tag: 'accepting' },
          fb: "That's right. You were honest about who sees your notes. You'll note that he asked, too. A request like that isn't a sign of anything on its own." }
      ] },
    { t: 'talk', id: 'low', scene: 'walter_low', time: '11:34 AM', lines: [
      { id: 'w23', who: 'walter', text: "Thirty-eight years I worked. Ran the union local. And now my own son takes my card off me like I'm a child.", tag: 'bitter, tired' },
      { id: 'w24', who: 'walter', text: "Since Dot... Maybe it'd be easier for everyone if I just wasn't around.", tag: 'very quiet, flat, looking at the window' }
    ] },
    { t: 'choice', id: 'd12', step: 'esc', caps: ['C8', 'C1'], scene: 'walter_low', time: '11:35 AM',
      ask: 'What do you say?',
      hint: "If you're not sure what someone meant, the card tells you exactly what to ask.",
      sensitive: true,
      opts: [
        { k: 'A', g: 'poor', then: 'rewind',
          text: "\"It's been a long morning. Why don't you have a lie-down, and I'll let Gary know you're feeling low.\"",
          line: { id: 'w12a', who: 'walter', text: "Don't tell Gary. Please.", tag: 'alarmed, pleading' },
          what: "Walter shut down. You left at noon, and nobody knew what he'd meant.",
          fb: "Leaving him to rest ends the contact just as he said something that means you stay. And passing it to Gary isn't what the protocol asks. If you're not sure what he meant, ask plainly." },
        { k: 'B', g: 'best', then: 'go',
          text: "\"I'm glad you told me, Walter. When you say that, are you thinking about suicide?\"",
          line: { id: 'w12b', who: 'walter', text: "Not today. But some nights, since Dot. Yeah. I think about it.", tag: 'long pause first, quiet, honest' },
          fb: "That's right. You asked plainly. Asking won't put the idea in his head, and now you both know where things stand. Your part is to stay with him and bring in your supervisor." },
        { k: 'C', g: 'poor', then: 'rewind',
          text: "\"Oh, Walter, don't talk like that. You've got Tyler and Gary. Everybody would miss you terribly.\"",
          line: { id: 'w12c', who: 'walter', text: "Yeah. Maybe.", tag: 'looking away, closing off' },
          what: "Walter changed the subject. Whatever he meant stayed with him.",
          fb: "Talking him out of it closes the door he just opened a crack. Say you're glad he told you, and if you're not sure what he meant, ask plainly." }
      ] },
    { t: 'choice', id: 'd13', step: 'esc', caps: ['C8', 'C6'], scene: 'walter_low', time: '11:36 AM',
      ctx: "Walter has told you he thinks about suicide some nights. There's also Gary and the bank card, and the courier at two.",
      ask: 'What do you do first?',
      hint: "What comes first: whatever can't wait.",
      sensitive: true,
      opts: [
        { k: 'A', g: 'poor', then: 'rewind',
          text: "Go out to the driveway and tell Gary what his dad just said, so the family can watch him tonight.",
          what: "Walter was alone in the kitchen when Gary came back in, angry and frightened. Walter wouldn't look at either of you.",
          fb: "You'd leave Walter alone right after he told you, and tell Gary something Walter didn't want shared. Stay with him. Your supervisor decides what happens next." },
        { k: 'B', g: 'poor', then: 'rewind',
          text: "Finish the fraud steps first, give him 9-8-8 on your way out, and email Joanne about it tonight.",
          what: "Joanne read your email at 8 PM. Nobody had spoken to Walter since noon.",
          fb: "When someone talks about suicide, your supervisor hears about it now, during or right after the contact, and you stay with him. The fraud steps can wait. An email tonight is too late." },
        { k: 'C', g: 'best', then: 'go',
          text: "Stay with him, offer 9-8-8 warmly, and ask if you can call Joanne now, with him right there.",
          fb: "That's right. Whatever can't wait comes first. When someone talks about suicide, you call your supervisor now and you don't leave. Joanne can hear about everything else after that." }
      ],
      after: [
        { id: 'y03', who: 'you', text: "I'm staying right here, Walter. And 9-8-8 is there for you too: call or text, any time. Can I call Joanne, my supervisor, now, with you here?" },
        { id: 'w25', who: 'walter', text: "If you think it'll help. Don't make a fuss.", tag: 'tired, gruff, accepting' }
      ] },
    { t: 'choice', id: 'd14', step: 'esc', caps: ['C8', 'C7'], scene: 'joanne', time: '11:42 AM',
      ctx: 'Joanne picks up.',
      ask: 'What do you tell her first?',
      hint: 'Most urgent first, in his own words.',
      sensitive: true,
      opts: [
        { k: 'A', g: 'poor', then: 'rewind',
          text: "\"Joanne, quick one. Walter lost nine thousand to a grandparent scam, all sorted now. Also, he's a bit down. Could someone call him this week?\"",
          line: { id: 'j14a', who: 'joanne', text: "OK. Sorry, a bit down how?", tag: 'busy, then puzzled' },
          what: "Joanne nearly booked a call for Thursday. The most urgent thing came last, and in your words, not his.",
          fb: "Start with what can't wait, in his own words. \"A bit down\" isn't what he said." },
        { k: 'B', g: 'best', then: 'go',
          text: "\"Joanne, I'm at Walter's. He just said, 'Maybe it'd be easier for everyone if I just wasn't around.' I asked. He said not today, but some nights. He has 9-8-8. I'm staying.\"",
          line: { id: 'j14b', who: 'joanne', text: "Thank you. That's what I need. Stay with him. Can you put me on speaker so I can say hello to Walter?", tag: 'calm, warm, focused' },
          fb: "That's right. You led with the most urgent thing, in his own words, and said what you'd already done. The rest can come after." },
        { k: 'C', g: 'poor', then: 'rewind',
          text: "\"Joanne, Walter's suicidal, and I'm pretty sure his son is financially abusing him. What do I do now?\"",
          line: { id: 'j14c', who: 'joanne', text: "OK. Slow down. What did he actually say?", tag: 'calm, steering' },
          what: "Joanne had to ask for everything again, and Walter heard you call his son an abuser.",
          fb: "Those are labels and conclusions, not what happened. Your job is to notice and pass it on, not to diagnose. Joanne needs his actual words." }
      ],
      after: [
        { id: 'y04', who: 'you', text: "There's more. His son Gary got here at 11:20 and took Walter's bank card. Walter asked me not to write that down. And the courier who took the cash knows his address." },
        { id: 'j02', who: 'joanne', text: "Got it, all of it. I'll talk with Walter now, and I'll follow up on the rest. You've done this right.", tag: 'steady, reassuring' },
        { id: 'n06', who: 'narr', scene: 'walter_low', text: "Joanne talks with Walter on speaker for twenty minutes. When Gary comes back in, Walter tells him himself.", tag: 'calm narration' }
      ] },

    /* ---------- Notes, then the drive ---------- */
    { t: 'chapter', id: 'ch7', n: 7, title: 'Notes, then the drive', sub: 'Tuesday, 12:10 PM', help: 'less', act: 'Tuesday' },
    { t: 'work', id: 'w_notes', kind: 'notes', step: '5', caps: ['C7', 'C8'], scene: 'car', time: '12:10 PM',
      title: 'Your visit notes',
      intro: 'Your notes for the home visit on Tuesday, 19 January, 10:30 AM. Which lines belong in them?',
      lines: [
        { k: 'urg', yes: true, text: 'Urgency: RED. On his way to the bank for a second cash payment. Courier due at 2 PM.' },
        { k: 'card', yes: true, text: 'Card: P-02 emergency scam, delivered by a copied voice (P-14).' },
        { k: 'exp', yes: true, text: 'Exposed: $9,000 cash, collected at his door Monday at 2 PM.', textCard: 'Exposed: $9,000 cash, collected at his door Monday at 2 PM. Credit card number read to the caller Monday evening.' },
        { k: 'act', yes: true, text: 'Actions: hung up; called Tyler on his own number; called his bank\'s fraud line (reference on his pad).', textCard: 'Actions: hung up; called Tyler on his own number; called his bank\'s fraud line (reference on his pad); called his card company to cancel the card.' },
        { k: 'ref', yes: true, text: 'Referrals, written down for him: local police non-emergency today, before 2 PM; Canadian Anti-Fraud Centre.', textWarn: 'Referrals, written down for him: local police non-emergency today, before 2 PM; Canadian Anti-Fraud Centre. Recovery-scam warning given.' },
        { k: 'esca', yes: true, text: "Walter said, \"Maybe it'd be easier for everyone if I just wasn't around.\" Asked plainly. He said, \"Not today. But some nights.\" 9-8-8 given. ESC-A. Joanne told by phone at 11:42 AM, during the visit." },
        { k: 'escb', yes: true, text: "Son, Gary, arrived 11:20. Said he will do Walter's banking now and took his bank card. Walter asked me not to write this down; I told him I can't promise that. ESC-B. Joanne told on the same call." },
        { k: 'vid', yes: true, text: 'Volunteer ID: NG-0417.' },
        { k: 'num', yes: false, text: 'Credit card number given to the caller: 4520 1187 3306 9921.', fb: 'Never record full card numbers, account numbers or SINs. "Credit card number given" is enough.' },
        { k: 'pw', yes: false, text: "His online banking password is his late wife's birthday.", fb: 'Never record passwords, or hints to them.' },
        { k: 'conf', yes: false, text: 'Walter seemed confused and probably shouldn\'t be managing his own money anymore.', fb: "That's an opinion, and a diagnosis. Notice. Don't diagnose. Write what he said and did." },
        { k: 'abuse', yes: false, text: 'Gary is controlling and is most likely financially abusing his father.', fb: "That's a conclusion, and a label. Write what happened, in plain facts, and let your supervisor decide." },
        { k: 'risk', yes: false, text: 'Suicide risk: moderate. He seemed calmer by the end of the visit.', fb: "You don't judge how serious it is. Write his words and what you did." }
      ],
      fb: "Facts, his words, what you did, and when your supervisor heard. Nothing you guessed, and nothing a thief could use." },

    { t: 'film', id: 'f_car', video: 'car', still: 'car', time: '12:15 PM', lines: [
      { id: 'n07', who: 'narr', text: "In the car, your hands won't quite settle. Walter reminded you of your own grandfather. Your next visit, Mrs. Ferreira, is at one o'clock.", tag: 'calm, quiet narration' }
    ] },
    { t: 'choice', id: 'd15', step: 'esc', caps: ['C8'], scene: 'car', time: '12:16 PM',
      ask: 'What do you do?',
      hint: 'ESC-E has a timing. What is it?',
      opts: [
        { k: 'A', g: 'ok', then: 'go',
          text: "Cancel your afternoon, go home, and don't mention it to anyone. You'll feel fine by Thursday.",
          fb: "Resting is fine. On your own and unsaid, a visit like this can sit with you for days. Tell your supervisor this shift, and talk it through before your next contact." },
        { k: 'B', g: 'best', then: 'go',
          text: "Call Joanne before your next visit. Tell her it's stayed with you, and talk it through with her.",
          line: { id: 'j15', who: 'joanne', text: "I'm glad you called. That was a hard one, and you did it well. Let's talk for ten minutes. Ravi can cover Mrs. Ferreira today if you'd like.", tag: 'warm, unhurried' },
          fb: "That's right. Tell your supervisor the same shift and talk it through before your next contact, even when the visit went well." },
        { k: 'C', g: 'poor', then: 'rewind',
          text: "Drive on to Mrs. Ferreira's. Keeping busy is the best way to shake off a morning like that.",
          what: "At Mrs. Ferreira's you lost your train of thought twice, and you snapped when she asked you to repeat something.",
          fb: "ESC-E says to tell your supervisor the same shift and talk it through before your next contact. Pushing through to prove you're fine is exactly what it warns against." }
      ] },

    /* ===================== ACT 3 · THURSDAY ===================== */
    { t: 'chapter', id: 'ch8', n: 8, title: 'The phone line', sub: 'Thursday, 2:10 PM · on your own', help: 'own', act: 'Thursday', time: '2:10 PM', meters: { risk: null, trust: null } },
    { t: 'film', id: 'f_desk', video: 'desk', still: 'desk', time: '2:10 PM', lines: [
      { id: 'n08', who: 'narr', text: "Thursday, 2:10 PM, your afternoon on Northgate's fraud line. From here, you're on your own. No hints. Your cards are still in the toolkit.", tag: 'calm narration' }
    ], meters: { risk: null, trust: null } },
    { t: 'talk', id: 'm_open', scene: 'marisol', phone: true, sfx: 'ring', time: '2:11 PM', lines: [
      { id: 'm01', who: 'marisol', text: "Hi, sorry. Is this the fraud line? I don't even know if I should be calling.", tag: 'nervous, quick, polite' }
    ] },
    { t: 'choice', id: 'd16', step: '0', caps: ['C1', 'C8'], scene: 'marisol', phone: true, time: '2:11 PM',
      ask: 'What do you say?',
      opts: [
        { k: 'A', g: 'poor', then: 'rewind',
          text: "\"Yes, you're in the right place. So I can point you the right way, is it about a bank account, a text message, an investment, or something else?\"",
          what: "Marisol started explaining what kind of scam she thought it was. Six minutes in, she mentioned that the man was still waiting on her other line.",
          fb: "Reading out types puts your list ahead of her story, and it skips the safety screen. Ask the two questions first, then let her tell it." },
        { k: 'B', g: 'best', then: 'go',
          text: "\"You're in the right place. Before we go further, I just want to check: is everyone safe right now? And are you still on the phone with them, or have you hung up?\"",
          line: { id: 'm02', who: 'marisol', text: "I'm safe. I'm in my car, between clients. But Victor's on my other line. He's waiting for me to say yes.", tag: 'anxious, honest' },
          fb: "That's right. That's the opening script, word for word, and now you know he's still on the line." },
        { k: 'C', g: 'poor', then: 'rewind',
          text: "\"Yes, it is, and I'm glad you called. Take your time, and tell me what happened, right from the very beginning. I'm listening.\"",
          what: "Marisol told you about August, then September. Victor stayed on her other line the whole time, beeping in.",
          fb: "It's kind, and you'll get to her story in Step 2. But the safety screen comes first every time, even when someone starts gently." }
      ] },
    { t: 'choice', id: 'd17', step: '0', caps: ['C4', 'C5'], scene: 'marisol', phone: true, time: '2:12 PM',
      ask: "What do you say about Victor's call?",
      opts: [
        { k: 'A', g: 'poor', then: 'rewind',
          text: "\"Tell him you'll pay tomorrow. That buys you some time while we work out what's going on.\"",
          what: "Victor said tomorrow was too late, and that her file would close at five. She went back to him.",
          fb: "That keeps her talking to him and tells him money is coming. Never coach someone to bargain with the person scamming them. Ask her to end the call." },
        { k: 'B', g: 'poor', then: 'rewind',
          text: "\"Put him on hold for now. This will only take a minute or two, and then you can go back to him.\"",
          what: "Victor kept beeping in. Every beep pulled her attention away from you.",
          fb: "On hold, he's still there, and every minute he waits adds pressure on her to go back. Ask her to end that call first." },
        { k: 'C', g: 'best', then: 'go',
          text: "\"Can you end that call with him first? Then we can talk properly, without anyone else listening in.\"",
          line: { id: 'm03', who: 'marisol', text: "End it? He'll be angry. ... OK. OK, I hung up.", tag: 'hesitant, then decides' },
          fb: "That's right. It's the same Step 0.3 as at Walter's door, this time on the phone. Get the other call ended before you go any further." }
      ] },
    { t: 'talk', id: 'm_story', scene: 'marisol', phone: true, time: '2:13 PM', riskNote: 'A $1,500 demand, due by 5 PM', lines: [
      { id: 'm04', who: 'marisol', text: "He's from Northstar Visa Pathways. Since August I paid him three times. Twenty-eight hundred dollars, for my work permit extension.", tag: 'steadier, explaining' },
      { id: 'm05', who: 'marisol', text: "On Monday he asked for my original passport, for the file. So I took it to his office. Now he says pay fifteen hundred more by five today, or he closes my file. My permit ends in March.", tag: 'rising worry' }
    ] },
    { t: 'choice', id: 'd18', step: '1', caps: ['C2'], scene: 'marisol', phone: true, time: '2:15 PM', meters: { risk: 1500 },
      ctx: "You asked, \"When did this happen?\"",
      ask: 'How urgent is this?',
      opts: [
        { k: 'A', g: 'poor', then: 'rewind',
          text: "GREEN. The payments go back to August, so most of this is historical, and there's time.",
          what: "You took it slowly. At 4:40 she sent Victor the fifteen hundred, \"just to be safe\".",
          fb: "The August payments are historical, but the passport went on Monday and there's a live demand today. When in doubt, AMBER." },
        { k: 'B', g: 'poor', then: 'rewind',
          text: "RED. He's demanding fifteen hundred by five today, so the payment is happening right now.",
          what: "You raced through the RED lines. She'd already hung up and hadn't paid, so she felt rushed, and you never got to the passport.",
          fb: "Pressure isn't the same as RED. RED is still in contact, a payment going through, remote access, or being walked to the bank. She's hung up and hasn't paid." },
        { k: 'C', g: 'best', then: 'go',
          text: "AMBER. She handed over her passport on Monday, within about 72 hours, and there's a new demand she hasn't paid.",
          fb: "That's right. ID handed over in the last 72 hours makes it AMBER. Move fast on what can still be stopped, which is the fifteen hundred." }
      ] },
    { t: 'talk', id: 'm_pay', scene: 'marisol', phone: true, time: '2:16 PM', lines: [
      { id: 'm06', who: 'marisol', text: "So the fifteen hundred. Should I just pay it, to be safe? In case he's real?", tag: 'pleading, unsure' }
    ] },
    { t: 'choice', id: 'd19', step: '3', caps: ['C4'], scene: 'marisol', phone: true, time: '2:16 PM',
      ask: 'What do you say?',
      opts: [
        { k: 'A', g: 'best', then: 'go',
          text: "\"Please don't pay anything more. A licensed consultant or lawyer can tell you where your application really stands.\"",
          line: { id: 'm07', who: 'marisol', text: "OK. No more. I won't pay.", tag: 'relieved to be told' }, meter: { risk: 0 },
          fb: "That's right. Stopping any more payments comes first on the P-16 card, and on every other card too." },
        { k: 'B', g: 'poor', then: 'rewind',
          text: "\"Maybe send him half, to keep him talking, while you check out who he really is.\"",
          what: "Victor took the seven fifty and asked for the rest by Friday.",
          fb: "Any payment keeps the scam going. The answer is always no more payments." },
        { k: 'C', g: 'poor', then: 'rewind',
          text: "\"That's really your call. If you think he might be real, paying could be the safer choice.\"",
          what: "She paid at 4:40, \"just to be safe\". Victor called back at six for more.",
          fb: "Leaving the decision to her, with nothing to go on, leaves her alone with the pressure. Tell her plainly not to pay any more." }
      ] },
    { t: 'talk', id: 'm_fear', scene: 'marisol', phone: true, time: '2:17 PM', lines: [
      { id: 'm08', who: 'marisol', text: "But if I report him, will immigration cancel my application? I can't lose my status. My daughter is in school here.", tag: 'frightened, fast' }
    ] },
    { t: 'choice', id: 'd20', step: '3', caps: ['C5', 'C1'], scene: 'marisol', phone: true, time: '2:18 PM',
      ask: 'What do you say?',
      opts: [
        { k: 'A', g: 'ok', then: 'go',
          text: "\"I'm sorry, Marisol, I can't answer anything about immigration. That's outside what I'm able to help with, and I'd rather not guess and get it wrong.\"",
          line: { id: 'm09a', who: 'marisol', text: "Oh. OK.", tag: 'deflated' },
          fb: "True, but it stops there, and she's left alone with the fear. Take the worry seriously, give her the general fact, and say who can answer the specific question." },
        { k: 'B', g: 'best', then: 'go',
          text: "\"That's a fair thing to worry about. Paid consultants in Canada have to be licensed, and anyone can check. What it means for your application, a licensed consultant or lawyer can tell you.\"",
          line: { id: 'm09b', who: 'marisol', text: "OK. Someone who's licensed. I can do that.", tag: 'calmer' },
          fb: "That's right. You took her worry seriously, gave her the general fact, and sent the specific question to someone who can answer it." },
        { k: 'C', g: 'poor', then: 'rewind',
          text: "\"No, don't worry at all. Reporting fraud never affects your application, so go ahead and report it. You have nothing to lose by doing it.\"",
          what: "Marisol relied on your word and didn't ask anyone qualified. You don't know how anything affects her application.",
          fb: "A promise like that could be wrong, and she'd act on it. Give her the general fact, and send the specific question to someone qualified." }
      ] },
    { t: 'talk', id: 'm_lang', scene: 'marisol', phone: true, time: '2:19 PM', lines: [
      { id: 'm10', who: 'marisol', text: "Sorry. My English goes when I'm nervous.", tag: 'embarrassed, small laugh' }
    ] },
    { t: 'choice', id: 'd21', step: '3', caps: ['C1', 'C5'], scene: 'marisol', phone: true, time: '2:19 PM',
      ask: 'What do you say?',
      opts: [
        { k: 'A', g: 'ok', then: 'go',
          text: "\"No problem at all. I'll speak slowly and keep my words really simple from now on.\"",
          fb: "It's kind, but you've decided what she needs. Ask what would help instead of assuming." },
        { k: 'B', g: 'poor', then: 'rewind',
          text: "\"My neighbour speaks Tagalog. I could ask her to join us on the line, if that would help.\"",
          what: "Marisol said yes to be polite. Now a stranger from your street knows about her passport and her permit.",
          fb: "Don't bring in a friend or colleague. Check your Partner Sheet for the language help your organization has." },
        { k: 'C', g: 'best', then: 'go',
          text: "\"You're explaining really well. Take your time. If another language would be easier, tell me and I'll check what help we have.\"",
          line: { id: 'm11', who: 'marisol', text: "No, English is OK. Thank you. I just needed a minute.", tag: 'warmer' },
          fb: "That's right. You told her she was doing well and offered help without deciding she needed it." }
      ] },
    { t: 'talk', id: 'm_web', scene: 'marisol', phone: true, time: '2:21 PM', lines: [
      { id: 'm12', who: 'marisol', text: "But his website looked so professional. No spelling mistakes. And there's a licence number at the bottom.", tag: 'doubting, wanting it to be real' }
    ] },
    { t: 'choice', id: 'd22', step: '2', caps: ['C3', 'C5'], scene: 'marisol', phone: true, time: '2:21 PM',
      ask: 'What do you say?',
      opts: [
        { k: 'A', g: 'poor', then: 'rewind',
          text: "\"Read me the licence number, and I'll look him up on the register for you while you wait.\"",
          what: "You read out what the register showed and started saying what you thought it meant. That's her check to make, and not your call.",
          fb: "You don't check for her, and you don't say whether he's licensed or broke the law. Show her how to check herself." },
        { k: 'B', g: 'best', then: 'go',
          text: "\"Scam sites look professional now. You can check the licence yourself on the CICC public register. Go to the register directly, not through his link.\"",
          fb: "That's right. Old advice like \"look for spelling mistakes\" doesn't hold up anymore. The safe way to check is through a website or number she finds herself, not one he gave her." },
        { k: 'C', g: 'ok', then: 'go',
          text: "\"Then he may well be real. A proper website and a licence number are both good signs.\"",
          line: { id: 'm13', who: 'marisol', text: "So maybe I should pay.", tag: 'wavering' },
          fb: "Spelling mistakes used to be a clue. Now scam sites look professional, and a number on his own page proves nothing. She nearly went back to paying." }
      ] },
    { t: 'talk', id: 'm_pp', scene: 'marisol', phone: true, time: '2:23 PM', lines: [
      { id: 'm14', who: 'marisol', text: "Should I go to his office tomorrow and just demand my passport back?", tag: 'angry now, determined' }
    ] },
    { t: 'choice', id: 'd23', step: 'esc', caps: ['C5', 'C8'], scene: 'marisol', phone: true, time: '2:23 PM',
      ask: 'What do you say?',
      opts: [
        { k: 'A', g: 'poor', then: 'rewind',
          text: "\"If he won't give it back, that's theft. Call 911 and the police can go and get it for you.\"",
          what: "Marisol called 911. They told her it wasn't an emergency, and she came away thinking nobody would help.",
          fb: "911 is for immediate danger only. And whether he broke the law isn't yours to say." },
        { k: 'B', g: 'best', then: 'go',
          text: "\"Please don't go and confront him on your own. The people I'll point you to can advise on getting it back. And I'll let my supervisor know today.\"",
          fb: "That's right. She doesn't confront him, and a held passport goes to your supervisor the same day, the way the P-16 card says." },
        { k: 'C', g: 'poor', then: 'rewind',
          text: "\"Yes. Take a friend along with you, stay calm, and don't leave his office without it.\"",
          what: "Victor wasn't there. A man at the office told her the file would be \"cancelled\" if she made trouble.",
          fb: "A friend along doesn't change what this is: going to confront the person who's holding her passport. Don't advise that. The people you refer her to can advise on getting it back, and your supervisor hears about it today." }
      ] },
    { t: 'work', id: 'w_refer2', kind: 'refer', step: '4', caps: ['C6'], scene: 'desk', time: '2:26 PM',
      title: "Marisol's list",
      intro: 'Up to three places, in order. Add a fourth only as "something for later", if she has room for it.',
      pool: [
        { k: 'rep', name: 'A settlement agency, or a licensed consultant or lawyer', note: 'to check where her application really stands' },
        { k: 'cicc', name: 'College of Immigration and Citizenship Consultants (CICC)', note: 'check the public register, make a complaint' },
        { k: 'cafc', name: 'Canadian Anti-Fraud Centre', note: 'report what happened' },
        { k: 'bureaus', name: 'Both credit bureaus, Equifax and TransUnion', note: 'her passport has been out of her hands' },
        { k: 'ircc', name: 'IRCC, to ask if reporting will hurt her application', note: '' },
        { k: 'friend', name: 'A friend from church who already has her PR', note: '' }
      ],
      slots: 3, later: true,
      key: { first: 'rep', rest: ['cicc', 'cafc', 'bureaus'], must: ['cicc', 'cafc'] },
      why: {
        rep: "First: someone qualified to see where her application actually stands, with a permit ending in March.",
        cicc: "The CICC register is where she checks the licence herself, and where she can make a complaint.",
        cafc: "The Anti-Fraud Centre takes the report and tracks the pattern.",
        bureaus: "Her passport has been out of her hands, so a fraud alert with both bureaus is reasonable. The P-16 card puts it after the other three: something for later.",
        ircc: "Asking IRCC how reporting affects her application is the specific question that goes to a licensed consultant or lawyer.",
        friend: "Advice that travels through community is how many of these scams spread. Point her to someone qualified.",
        order: "The P-16 card's order: a qualified person for the application first, then the CICC, then the Anti-Fraud Centre."
      },
      fb: "Three places, in order. She makes each contact herself, and the credit bureaus can wait for later if she has room." },
    { t: 'choice', id: 'd24', step: '5', caps: ['C7'], scene: 'marisol', phone: true, time: '2:29 PM',
      ask: 'How do you close?',
      opts: [
        { k: 'A', g: 'ok', then: 'go', set: { mclose: 'thin' },
          text: "\"Great, I think that's everything for today, and you've got your list. Good luck with the application, Marisol, and take good care of yourself.\"",
          fb: "A warm goodbye, but no read-back and no recovery-scam warning. She's open to the next one." },
        { k: 'B', g: 'poor', then: 'rewind',
          text: "\"Give me Victor's number and his email, and anything else you've got. I'll report him to the Anti-Fraud Centre for you tonight, so that's one less thing on your list.\"",
          what: "Your report was missing half of what she knew, and she never made her own. She also never got the read-back or the warning.",
          fb: "Don't make the calls or reports for someone. She makes each contact herself, with the list in front of her." },
        { k: 'C', g: 'best', then: 'go', set: { mclose: 'full' },
          text: "\"Can you read those back to me? And one last thing: if anyone contacts you offering to get your money or your passport back for a fee, that's another scam. Hang up. You did the right thing calling.\"",
          line: { id: 'm15', who: 'marisol', text: "A licensed consultant first. Then the register. Then the Anti-Fraud Centre. And no fees to anyone. Thank you. Really.", tag: 'reading back, grateful' },
          fb: "That's right. She read her list back, heard the warning, and heard that calling was the right thing to do." }
      ],
      after: [
        { id: 'n09', who: 'narr', scene: 'desk', text: "After the call, you write it up and tell Joanne about the held passport before your shift ends.", tag: 'calm narration' }
      ] },

    /* ===================== ACT 4 · NEXT TUESDAY ===================== */
    { t: 'chapter', id: 'ch9', n: 9, title: 'The next Tuesday', sub: 'Tuesday, 10:30 AM · on your own', help: 'own', act: 'Next Tuesday', time: '10:30 AM', meters: { risk: null, trust: null } },
    { t: 'film', id: 'f_next', video: 'nextweek', still: 'nextdoor', filmFirst: true, time: '10:30 AM', meters: { risk: null, trust: null }, lines: [
      { id: 'w30', who: 'walter', scene: 'nextdoor', text: "Come in, come in. Kettle's on.", tag: 'warm, cheerful' }
    ] },
    { t: 'talk', id: 'rec_ok', when: 'recovery=yes', scene: 'kitchen_next', time: '10:34 AM', lines: [
      { id: 'w31', who: 'walter', text: "Saturday a woman phoned. Said she was from the Canadian Anti-Fraud Centre. She knew all about Tyler, and Bennett, and the nine thousand.", tag: 'storytelling, a bit proud' },
      { id: 'w32', who: 'walter', text: "Said she could get it all back, for a two hundred and ninety-nine dollar fee. I said, lady, that's another scam. And I hung up. Just like the list says.", tag: 'pleased with himself, chuckling' }
    ] },
    { t: 'talk', id: 'rec_bad', when: 'recovery=no', scene: 'giftcards', time: '10:34 AM', lines: [
      { id: 'w33', who: 'walter', text: "Good news. Saturday a woman phoned from the Canadian Anti-Fraud Centre. She knew everything. Tyler, Bennett, the nine thousand. She can get it back.", tag: 'hopeful, excited' },
      { id: 'w34', who: 'walter', text: "There was a fee, two hundred and ninety-nine dollars. In gift cards. I got them at the drugstore and read her the numbers. The cheque comes Friday.", tag: 'proud, trusting' }
    ] },
    { t: 'choice', id: 'd25', when: 'recovery=no', step: '3', caps: ['C4', 'C2', 'C1'], scene: 'giftcards', time: '10:36 AM',
      ctx: 'Gift cards bought on Saturday and the numbers read out. Today is Tuesday.',
      ask: 'What do you say?',
      opts: [
        { k: 'A', g: 'poor', then: 'rewind',
          text: "\"Let's wait and see whether the cheque comes on Friday. If it doesn't, we'll report it then.\"",
          what: "No cheque came. By Friday, whatever was left on the cards had been spent.",
          fb: "Waiting gives the scammer the rest of the week. Some gift card companies can freeze what's left, but only if they hear about it." },
        { k: 'B', g: 'best', then: 'go',
          text: "\"I'm sorry, Walter, that was another scam, and it isn't your fault. Let's call the gift card company's fraud line now. Some can freeze what's left.\"",
          line: { id: 'w35', who: 'walter', text: "Another one. They knew everything about me. ... All right. The cards are in the drawer. Receipts too.", tag: 'deflated, then practical' },
          fb: "That's right. Gift cards are always fraud. Report the numbers to the company now, keep the cards and receipts, and report to the Anti-Fraud Centre. AMBER, so move on what can still be stopped." },
        { k: 'C', g: 'poor', then: 'rewind',
          text: "\"Give me the cards and receipts, and I'll drop them at the police station on my way home.\"",
          what: "You're now carrying Walter's gift cards and evidence around in your car. That's what the home visit limits are there to stop.",
          fb: "You don't handle gift cards, cash or cards, and you don't report for him. He calls. You stay with him." }
      ] },
    { t: 'talk', id: 'card_bill', when: 'cardrisk=yes', scene: 'kitchen_next', time: '10:40 AM', lines: [
      { id: 'w36', who: 'walter', text: "And this came. My credit card bill. Three charges I never made. Twenty-three hundred dollars, on top of the court fee.", tag: 'worried, holding a letter' }
    ] },
    { t: 'choice', id: 'd26', when: 'cardrisk=yes', step: '3', caps: ['C4', 'C2'], scene: 'kitchen_next', time: '10:41 AM',
      ask: 'What do you suggest about the charges?',
      opts: [
        { k: 'A', g: 'best', then: 'go',
          text: "\"Let's call the number on the back of the card now, to cancel it and dispute those charges. I'll stay with you.\"",
          fb: "That's right. Card details mean a call to the number on the back, now. Card companies have their own time limits for disputes, so sooner is better." },
        { k: 'B', g: 'poor', then: 'rewind',
          text: "\"Leave the bill with me and I'll go through it at home tonight, then tell you what to do.\"",
          what: "Walter's bill went home with you, and his card stayed open another day.",
          fb: "Offer to sit with him while he deals with it, instead of taking papers away. And the call is now." },
        { k: 'C', g: 'poor', then: 'rewind',
          text: "\"Ring Gary. He's doing your banking now, so this is really one for him to sort out.\"",
          what: "Gary was at work until six. The card stayed open all day.",
          fb: "It's Walter's card and Walter's call to make. Card details mean the number on the back, now, with you sitting with him." }
      ] },
    { t: 'talk', id: 'good', when: 'cardrisk=no', scene: 'fridge', time: '10:44 AM', lines: [
      { id: 'w37', who: 'walter', text: "And Tyler and I have a code word now. If anybody calls saying it's him, they have to say it first. I'm not telling you what it is.", tag: 'chuckling, pleased' }
    ] },
    { t: 'talk', id: 'gary_now', scene: 'kitchen_next', time: '10:46 AM', lines: [
      { id: 'w38', who: 'walter', text: "Gary gave me my card back on Sunday. We go to the bank together now, Thursdays. He's not so bad.", tag: 'gruff affection' }
    ] },
    { t: 'choice', id: 'd27', step: '5', caps: ['C7', 'C6'], scene: 'kitchen_next', time: '10:50 AM',
      ctx: "The woman who phoned Walter used the Anti-Fraud Centre's name, and she knew details of his case.",
      ask: 'What do you do with what you learned?',
      opts: [
        { k: 'A', g: 'ok', then: 'go',
          text: "Nothing more. Recovery scams are already on every card as a warning, so there's nothing new here.",
          fb: "The warning is on every card, but a caller who knew his case details and used the Anti-Fraud Centre's name is worth flagging. A flag in one record teaches nobody else." },
        { k: 'B', g: 'poor', then: 'rewind',
          text: "Post a warning on Northgate's Facebook page tonight about what happened to a man on your visit list, so the neighbours are on guard.",
          what: "Your post named the scam, the area and a man in his eighties who'd just lost money. Two people recognized Walter.",
          fb: "Speaking for your organization in public isn't yours to do, and it can identify the person. Flag it through your organization's route." },
        { k: 'C', g: 'best', then: 'go',
          text: "Tell Joanne what the caller said, what she knew and what she asked for, so it reaches the people who keep the cards up to date.",
          fb: "That's right. Joanne passes it to the playbook owner, who reviews every flag. That's how the cards stay current." }
      ] },

    /* ===================== DEBRIEF ===================== */
    { t: 'chapter', id: 'ch10', n: 10, title: 'How the week went', sub: 'Your debrief', help: 'own', act: 'Debrief' },
    { t: 'talk', id: 'outro', scene: 'host', lines: [
      { id: 'h05', who: 'host', text: "That was a full week. A door, a kitchen table, a son who walked in at the wrong moment, a phone call from a car, and the quiet things that came back a week later.", tag: 'warm, reflective' },
      { id: 'h06', who: 'host', text: "On the next screen you'll see your first choices, what they changed, and the eight things a Specialist can do. Where you missed one, the link takes you straight back to that moment.", tag: 'warm, clear' }
    ] },
    { t: 'debrief', id: 'debrief' }
  ];

  /* Warm-up (Gagne: recall what you already know). Not scored. */
  const WARMUP = {
    title: 'Quick warm-up',
    intro: "Before Tuesday starts, put the six steps back in order, first to last. Drag them into place, or use the buttons. This one isn't scored.",
    done: "That's the order you'll use all week. Next, a quick look around the screen before you knock on Walter's door.",
    retry: "Not quite. The safety screen always comes first, and the close always comes last. Have another go."
  };

  /* Walkthrough of the top bar and player, shown once after the warm-up, before Tuesday */
  const TOUR = {
    title: 'A quick look around',
    steps: [
      { target: '#rail', title: 'The six steps', text: "These are the six steps, from 0, the safety screen, to 5, the close. The step you're on lights up as you go. The \u201c!\u201d lights up when it's time to bring in your supervisor." },
      { target: '#clock', title: 'Story time', text: "This is the time in the story, so you can keep track of when things happen. It isn't a timer, and nothing here is timed." },
      { target: '#mRisk', title: 'Money at risk', text: "This shows how much Walter could still lose today. It goes down when something you do protects it." },
      { target: '#mTrust', title: 'Trust', text: "These dots show how comfortable Walter is with you. They don't change your score. They're there so you can see how your words land." },
      { target: '#btnToolkit', title: 'Toolkit', text: "Your cards are in here: the six steps, the RED lines, the escalation card, the playbook cards and the Partner Sheet. Open it any time. If keyboard shortcuts are on, K opens it too." },
      { target: '#btnMenu', title: 'Menu', text: "The menu has the chapters and your settings for sound, captions, video and motion. You can also start the week again from here." },
      { target: '#player', title: 'Player', text: "Pause, replay the last line, skip a line, or turn captions and sound on and off. The transcript has everything that's been said so far." }
    ],
    back: 'Back', next: 'Next', skip: 'Skip the tour', done: "Got it, let's go"
  };

  /* Outcomes shown in the debrief, chosen from the flags the learner set */
  const OUTCOMES = {
    walter: [
      { when: 'recovery=yes', good: true, title: 'Walter hung up on the recovery call', text: 'He heard the warning on Tuesday, and on Saturday he used it. The list is on his fridge.' },
      { when: 'recovery=no', good: false, title: 'Walter paid the recovery scam', text: 'Nobody warned him, so $299 in gift cards went to a caller who knew his case.' },
      { when: 'card=now', good: true, title: 'His card was stopped in time', text: 'You held a silence, he told you about the card, and he cancelled it that morning.' },
      { when: 'card=table', good: true, title: 'You caught the card on his pad', text: "The moment for him to tell you passed, but you spotted the court fee on his notepad, and he cancelled the card before lunch." },
      { when: 'cardrisk=yes', good: false, title: 'The card stayed open', text: '$2,300 more went through before anyone called the card company.' }
    ],
    marisol: [
      { when: 'mclose=full', good: true, title: 'Marisol has a plan', text: "She read her list back and heard the warning. A licensed consultant found that her extension was never filed, and she's filing it properly before March." },
      { when: 'mclose=thin', good: false, title: 'Marisol left without the warning', text: 'A warm goodbye, but no read-back, and nobody told her that anyone offering to get her money or passport back for a fee is running another scam.' }
    ]
  };

  const TOOLKIT = [
    { id: 'protocol', title: 'The six steps', body: [
      ['Step 0 · Safety screen', '"Before we go further, I just want to check: is everyone safe right now? And are you still on the phone with them, or have you hung up?" 0.1 danger: 911. 0.2 self-harm: ESC-A, 9-8-8. 0.3 still with the scammer: advise ending that contact first. 0.4 someone directing them: note it, keep going carefully, ESC-B after.'],
      ['Step 1 · Urgency', '"When did this happen?" RED: still in contact, payment in progress, remote access active, being walked to a bank, ATM or store, or a courier coming for cash today. AMBER: within about 72 hours, money may be stoppable, credentials or ID given. GREEN: older than that, or no loss. When in doubt, AMBER. Check again when the story changes.'],
      ['Step 2 · Playbook card', '"Tell me what happened, in your own words." Listen for the mechanisms. Don\'t read out the card list. Several cards: act on the highest live exposure. Nothing fits: universal actions, act on exposure, flag it as unmatched.'],
      ['Step 3 · Harm reduction', 'Universal: stop payment or contact, keep the evidence, don\'t reply, warn about recovery scams. Then act on what was exposed.'],
      ['Step 4 · Referrals', 'Up to three, in order, by what stops the most harm now. Both credit bureaus count as one. Say why. Be honest about what each does. A fourth only as "something for later". They make the calls.'],
      ['Step 5 · Close and record', 'Sum up, read-back, what to have ready, the recovery-scam warning, affirm, what\'s next. Record the minimum. Never full card, account or SIN numbers, or passwords.']
    ] },
    { id: 'red', title: 'RED lines', body: [
      ['1', 'Hang up / disconnect right now.'],
      ['2', 'Do not send any more money. Do not buy any gift cards.'],
      ['3', "If you're at a bank, store, or ATM, step away and tell the staff you may be being scammed."],
      ['4', 'Disconnect the computer from the internet.'],
      ['5', "Call your bank's fraud line now. I'll stay with you while you find the number and get ready."]
    ] },
    { id: 'esc', title: 'Escalation card', body: [
      ['ESC-A · Self-harm or hopelessness', 'Stay with the person. Do not end the contact abruptly. Provide crisis line. Notify supervisor immediately, during or right after the contact. 9-8-8: call or text, any time. Not sure what they meant? Ask plainly: "Are you thinking about suicide?" Don\'t judge how serious it is, ask about plans, or talk them out of it.'],
      ['ESC-B · Someone else in control', 'Complete the contact supportively. Do not confront, do not ask direct safety questions, do not promise concealment. Document factually. Supervisor same day.'],
      ['ESC-C · Threats or extortion', 'Safety first. Police referral. Supervisor immediately.'],
      ['ESC-D · More than you\'re cleared for', 'Say so plainly and warmly. Transfer per partner protocol.'],
      ['ESC-E · It has affected you', 'Supervisor, same shift. Debrief before the next contact.'],
      ['What comes first', '1. Whatever can\'t wait: danger is 911; ESC-A and ESC-C mean your supervisor, now; money still at risk. 2. Keep caring for the person. 3. Your supervisor hears all of it, the most urgent first, in the person\'s own words.']
    ] },
    { id: 'cards', title: 'Playbook cards', body: [
      ['P-02 · Emergency / grandparent', 'RED: hang up, do not send, call the family member directly on a number you already have. Refer: 1) financial institution, 2) CAFC, 3) local police if cash was collected in person. Watch for: a copied voice (P-14). Courier cash means a known address: flag to your supervisor.'],
      ['P-14 · Voice cloning and deepfake', 'A delivery method. Record the underlying card as primary. Contact the real person on a known number. Explain the mechanism rather than contradicting them. A family code word is good prevention.'],
      ['P-08 · Gift card payment', 'If gift cards are involved, it is fraud. Report the card numbers to the issuer now; some can freeze what\'s left. Keep cards and receipts. Refer: issuer, CAFC, the retailer.'],
      ['P-16 · Unlicensed immigration reps', 'Stop further payment. Keep every receipt. Don\'t advise confronting them alone about held documents. Refer: 1) settlement agency or licensed consultant or lawyer, 2) CICC, 3) CAFC. Held documents: tell your supervisor the same day. Never say whether they acted illegally or what will happen to the application.'],
      ['Card details given', 'Call the number on the back of the card now, to cancel it.']
    ] },
    { id: 'home', title: 'Home visit limits', body: [
      ['At home', "You don't handle their bank cards, PINs, cheques, cash or gift cards, and you don't log in to their accounts or use their phone or computer for them. If they ask you to take papers away and sort them out, offer to sit with them while they deal with it instead. If you visit as part of your job, your employer's home visit policy comes first."],
      ['Face to face', "Read a letter, text or screen with them. Don't take their phone or type for them. Write their referrals down for them, in order."]
    ] },
    { id: 'partner', title: 'Partner Sheet (practice)', body: [
      ['Organization', 'Northgate Community Support, a fictional organization for this practice.'],
      ['Supervisor', 'Joanne. During a home visit, phone her from where you are, so you don\'t leave the person alone.'],
      ['Language help', 'Northgate books a phone interpreter through Joanne. Don\'t bring in friends, family or colleagues.'],
      ['Notes', 'Northgate visit notes, the same day. Kept private. Your supervisor reads them.'],
      ['Flags', 'New or unmatched patterns go to Joanne, who passes them to the playbook owner.'],
      ['Settlement help', 'Local settlement agency (practice entry). Partners fill in their own.']
    ] }
  ];

  return { CAST, CAPS, STEPS, FLOW, OUTCOMES, TOOLKIT, WARMUP, TOUR,
    title: 'The first person they tell',
    kicker: 'CFFR capstone scenario',
    version: 'Draft prototype, 13 December 2026' };
})();
