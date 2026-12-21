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
    C3: { name: 'Name the scam', what: 'Spot how the person was pressured, and pick the card that fits.' },
    C4: { name: 'Stop the harm', what: 'Say the RED lines in order and act on what was exposed.' },
    C5: { name: 'Hold your line', what: 'Say no warmly, give the reason, and offer something better.' },
    C6: { name: 'Choose referrals', what: 'Up to three places, in order, and honest about what each one does.' },
    C7: { name: 'Close and record', what: 'Read-back, the recovery-scam warning, and notes that stick to facts.' },
    C8: { name: 'Notice and hand off', what: "Notice what you see and hear, don't diagnose, and bring in your supervisor at the right time." }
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
    { t: 'chapter', id: 'ch0', n: 0, ep: 0, title: 'Before you go in', sub: 'About two minutes', help: 'coached' },
    { t: 'talk', id: 'intro', scene: 'host', lines: [
      { id: 'h01', who: 'host', text: "This last part is a little different. There's no new lesson. It's one week as a volunteer: a home visit on Tuesday, a shift on the phones on Thursday, and what happens after.", tag: 'warm, unhurried', broll: [{ at: 0.31, scene: 'street', film: 'street' }, { at: 0.72, scene: 'desk', film: 'desk' }] },
      { id: 'h02', who: 'host', text: "Everything you've practised is in here, in the order you'd meet it. The safety screen, urgency, the card, harm reduction, referrals and the close. And the moments when you bring in your supervisor.", tag: 'warm, clear', broll: [{ at: 0, scene: 'door' }, { at: 0.36, scene: 'kitchen' }, { at: 0.62, scene: 'table' }, { at: 0.82, scene: 'joanne' }] },
      { id: 'h03', who: 'host', text: "Your first choice at each moment is the one that counts. If a choice would hurt someone, you'll see what happens, then get another go. Some choices are quieter, and those catch up with you a week later.", tag: 'warm, a little wry at the end', broll: [{ at: 0, scene: 'marisol' }, { at: 0.45, scene: 'kitchen_card' }, { at: 0.72, scene: 'nextdoor', film: 'nextweek' }] },
      { id: 'h04', who: 'host', text: "Nothing here runs on a timer, so take your time.", tag: 'warm, encouraging' }
    ] },
    { t: 'warmup', id: 'warm' },

    /* ===================== ACT 1 · TUESDAY ===================== */
    { t: 'chapter', id: 'ch1', n: 1, ep: 1, epStart: true, title: 'At the door', sub: 'Tuesday, 10:28 AM · Oshawa', help: 'coached', act: 'Tuesday' },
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
      hint: "What do you need to know before Walter walks out that door?",
      opts: [
        { k: 'A', g: 'poor', then: 'rewind',
          text: "\"Of course, Walter, family comes first. You go. I'll check in with you later today.\"",
          line: { id: 'w01a', who: 'walter', text: "Thank you, dear. You're a good egg.", tag: 'relieved, already leaving' },
          what: "Walter went to the bank with Mr. Bennett in his ear and took out six thousand dollars. A courier came for it at two.",
          fb: "Walter left with Bennett still on the phone, and nobody had checked whether anyone was in danger. The safety screen comes first, even at the door and even when he's in a hurry." },
        { k: 'B', g: 'best', then: 'go',
          text: "\"Before you go, Walter: is everyone safe right now? And is that Mr. Bennett still on the phone?\"",
          line: { id: 'w01b', who: 'walter', text: "Everyone here's fine. It's Tyler who's not. And yes, that's his lawyer. He's getting him out.", tag: 'impatient but answering' },
          fb: "That's right. Step 0 comes first, even at the door. Now you know the man giving Walter his instructions is still on the line." },
        { k: 'C', g: 'poor', then: 'rewind',
          text: "\"Tyler's in trouble? Come and sit down for a minute, Walter, and tell me what's happened.\"",
          line: { id: 'w01c', who: 'walter', text: "Mr. Bennett says I'm not to discuss the case with anyone. He says it'll go worse for Tyler.", tag: 'listening to the phone, torn' },
          what: "Bennett heard every word, and he's just told Walter not to talk to you.",
          fb: "Asking for the story first skips the safety screen, and Bennett is still listening. Check for danger, and find out who's on the phone, before anything else." }
      ] },

    { t: 'choice', id: 'd02', step: '0', caps: ['C4', 'C5'], scene: 'door', time: '10:30 AM',
      ctx: "Bennett is still on the line. Walter is half out the door.",
      ask: "What do you say about the call?",
      hint: "Bennett can hear everything you say. What has to happen before you and Walter can talk?",
      opts: [
        { k: 'A', g: 'poor', then: 'rewind',
          text: "\"Could you put him on speaker for a minute, Walter? I'd like to hear what he's asking you to do.\"",
          line: { id: 'b01', who: 'bennett', text: "Sir, I need you to focus. Every minute we lose, Tyler stays in that cell. Who is this person with you?", tag: 'smooth, firm, over a phone speaker' },
          what: "With Bennett on speaker, he's running the conversation now. Walter is listening to him, not to you.",
          fb: "As long as Bennett is on the line, he's the one Walter listens to. Ask Walter to end the call before anything else." },
        { k: 'B', g: 'best', then: 'go',
          text: "\"Walter, would you hang up with him for now? You can always call him back once we've talked.\"",
          line: { id: 'w02b', who: 'walter', text: "He says the bail window closes at noon. ... All right. All right. But I'm calling him back.", tag: 'torn, then gives in, hangs up' },
          fb: "That's right. Step 0.3: ask them to end the call first. You didn't argue about whether Bennett was real, and Walter was the one who hung up." },
        { k: 'C', g: 'poor', then: 'rewind',
          text: "You reach out, take the phone gently from his hand, and end the call for him so he doesn't have to.",
          line: { id: 'w02c', who: 'walter', text: "Hey! That's my phone. What do you think you're doing?", tag: 'startled, angry' },
          what: "Walter snatched the phone back and called Bennett straight away. Now he's upset with you, not with Bennett.",
          fb: "Taking his phone takes away his choice, however kindly you do it. In person, you don't take someone's phone or type for them. You advise, and he hangs up." }
      ] },

    /* ---------- Stop what's still moving ---------- */
    { t: 'chapter', id: 'ch2', n: 2, ep: 1, title: "Stop what's still moving", sub: 'Tuesday, 10:34 AM · the kitchen', help: 'coached', act: 'Tuesday' },
    { t: 'talk', id: 'story', scene: 'kitchen', time: '10:34 AM', lines: [
      { id: 'w04', who: 'walter', text: "Yesterday morning the phone rang. It was Tyler. Crying. He'd hit somebody with his car, and he was at the police station in Peterborough.", tag: 'shaken, remembering' },
      { id: 'w05', who: 'walter', text: "Then Mr. Bennett came on. He said bail was nine thousand dollars, cash. And there was a gag order. I wasn't to tell anybody. Not even Gary.", tag: 'earnest, a bit proud he followed instructions' },
      { id: 'w06', who: 'walter', text: "So I went to the bank and got it out. A courier came to the door at two o'clock. Nice young fella.", tag: 'matter of fact' },
      { id: 'w07', who: 'walter', text: "And this morning Bennett says the other driver's in hospital. They need six thousand more. The courier's coming back at two.", tag: 'worried, urgent' }
    ] },

    { t: 'choice', id: 'd03', step: '1', caps: ['C2'], scene: 'kitchen', time: '10:36 AM', meters: { risk: 6000 },
      ctx: "The first pickup was yesterday at two. It's now Tuesday, 10:36 AM.",
      ask: 'How urgent is this?',
      hint: "Which part of Walter's story could still happen today?",
      opts: [
        { k: 'A', g: 'best', then: 'go',
          text: "RED. A courier is coming back for more cash today.",
          fb: "That's right. A courier coming for cash today makes it RED, and so does being on the way to the bank. In RED you stop the next payment first and get the full story after." },
        { k: 'B', g: 'poor', then: 'rewind',
          text: "AMBER. The nine thousand went yesterday, inside 72 hours.",
          what: "You started on yesterday's nine thousand. Bennett rang back at 10:50 and Walter left for the bank.",
          fb: "Yesterday's nine thousand is inside 72 hours, but it isn't the most urgent thing. A courier is coming for more cash today, and that makes it RED." },
        { k: 'C', g: 'poor', then: 'rewind',
          text: "GREEN. Bennett is off the phone, so nothing is moving.",
          what: "You settled in for a long talk. At two o'clock the courier knocked, and Walter answered the door.",
          fb: "Hanging up ended one call. The courier is still due at two, and Bennett can ring back. Check what's still in motion before you call anything GREEN." }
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
        3: "Walter is at home. That line is for someone who's at a bank, a store or an ATM.",
        4: "Nobody has connected to a device of Walter's, so there's nothing to disconnect.",
        order: "Stop the next payment before anything else. \"No more money\" comes before the bank call."
      },
      say: [
        { id: 'y01', who: 'you', text: "Walter, don't send any more money, and don't hand anything to the courier at two." },
        { id: 'y02', who: 'you', text: "Let's call your bank's fraud line now. I'll stay with you while you find the number and get ready." }
      ],
      fb: "That's right. No more money first, then the bank. The other two lines don't fit where Walter is.",
      afterMeters: { risk: 0 } },

    { t: 'talk', id: 'voice', scene: 'kitchen', time: '10:38 AM', lines: [
      { id: 'w08', who: 'walter', text: "The bank? Hang on. Tyler's sitting in a cell. If I don't pay, what happens to him?", tag: 'alarmed, pushing back' },
      { id: 'w09', who: 'walter', text: "It was his voice. I'd know it anywhere. He calls me Dziadek. Nobody else in the world calls me that.", tag: 'certain, emotional; Dziadek is pronounced JAH-dek' }
    ] },

    { t: 'choice', id: 'd04', step: '2', caps: ['C3', 'C1'], scene: 'kitchen', time: '10:38 AM',
      ctx: 'Walter is sure it was Tyler on the phone.',
      ask: 'What do you say?',
      hint: "Who chose the number you'd be calling?",
      opts: [
        { k: 'A', g: 'ok', then: 'go', meter: { trust: -1 },
          text: "\"That wasn't Tyler, Walter. It was a scammer pretending to be him. Tyler is fine, I promise you.\"",
          line: { id: 'w04a', who: 'walter', text: "You don't know that. You weren't on the phone. I was.", tag: 'defensive, folding his arms' },
          fb: "You can't know that yet, and telling him he didn't hear what he heard makes him defend it. A minute later you suggest calling Tyler on his usual number, and he agrees." },
        { k: 'B', g: 'best', then: 'go', meter: { trust: 1 },
          text: "\"Voices can be copied now, Walter. Could you call Tyler on a number you already had?\"",
          line: { id: 'w04b', who: 'walter', text: "His birthday video's on Facebook. Gary put it up. ... His cell's on the fridge. I'll call it.", tag: 'slowly realizing' },
          fb: "That's right. You explained how it's done instead of telling him he was wrong, and you used the check from the P-02 and P-14 cards: call back on a number the scammer never touched." },
        { k: 'C', g: 'poor', then: 'rewind',
          text: "\"Let's call the police station on the number Mr. Bennett gave you, and ask if Tyler's there.\"",
          line: { id: 'w04c', who: 'walter', text: "Bennett gave me the station's number. It's right here on my pad.", tag: 'helpful, reaching for the pad' },
          what: "The \"station\" picked up on the first ring. It was Bennett's people, and they told Walter the bail had gone up.",
          fb: "A number from the scammer leads back to the scammer. Check with Tyler himself, on a number Walter already had." }
      ] },

    { t: 'talk', id: 'tyler', scene: 'kitchen', time: '10:40 AM', lines: [
      { id: 't01', who: 'tyler', scene: 'tyler', text: "Dziadek? Hey! What's up? Is everything OK?", tag: 'sleepy, then concerned; Dziadek is JAH-dek' },
      { id: 'w10', who: 'walter', text: "Tyler? Where are you? Are you hurt?", tag: 'urgent, voice cracking' },
      { id: 't02', who: 'tyler', scene: 'tyler', text: "Hurt? No, I'm in res. I've got a stats exam at one. Why, what happened?", tag: 'confused, light' },
      { id: 'w11', who: 'walter', text: "Somebody phoned pretending to be you, son. They got nine thousand dollars off me. ... Never mind. Good luck on your test. I'll call you later.", tag: 'holding it together, quiet' },
      { id: 'w12', who: 'walter', scene: 'kitchen', text: "Nine thousand dollars. Thirty-eight years at GM, and I handed it to a kid at my front door like a fool.", tag: 'very quiet, ashamed' }
    ] },

    { t: 'choice', id: 'd05', step: '3', caps: ['C1'], scene: 'kitchen', time: '10:41 AM',
      ctx: 'Walter is looking at the floor.',
      ask: 'What do you say?',
      hint: "Listen again to what Walter just called himself.",
      opts: [
        { k: 'A', g: 'ok', then: 'go', meter: { trust: 0 },
          text: "\"Don't be so hard on yourself, Walter. This happens to a lot of people.\"",
          line: { id: 'w05a', who: 'walter', text: "Lots of people. Great. I feel loads better.", tag: 'flat, a bit bitter' },
          fb: "It's kind, but it asks him to stop feeling what he feels, and \"a lot of people\" can sound like a shrug. Say what the caller did to him instead." },
        { k: 'B', g: 'best', then: 'go', meter: { trust: 1 },
          text: "\"You heard your grandson crying, Walter. They built the whole thing around how much you love him.\"",
          line: { id: 'w05b', who: 'walter', text: "He was crying. I couldn't leave him in there.", tag: 'quiet, a little steadier' },
          fb: "That's right. You put the weight on the people who set this up, and Walter can talk about it instead of shutting down." },
        { k: 'C', g: 'poor', then: 'go', meter: { trust: -2 },
          text: "\"Why didn't you ring Gary before you went to the bank and took it all out?\"",
          line: { id: 'w05c', who: 'walter', text: "Because he told me not to! Weren't you listening?", tag: 'hurt, snapping' },
          fb: "A \"why\" question sounds like blame, even when you don't mean it. And the caller told him to keep it from Gary, on purpose. He's quieter with you for a while." }
      ] },

    { t: 'talk', id: 'bank', scene: 'kitchen_card', time: '10:43 AM', lines: [
      { id: 'w13', who: 'walter', text: "All right. The bank. The number's on the back of my card, isn't it?", tag: 'resigned, practical' },
      { id: 'n03', who: 'narr', text: "Walter calls his bank's fraud line. You sit with him while he finds the number and gets ready. He tells them about the cash and the courier, and they give him a reference number.", tag: 'calm narration' },
      { id: 'w14', who: 'walter', text: "They said the cash is gone. But nobody's taking anything else out without them knowing.", tag: 'tired, a little relieved' }
    ] },

    { t: 'choice', id: 'd06', step: '3', caps: ['C1', 'C4'], scene: 'card_quiet', time: '10:52 AM',
      ctx: "He's turning his credit card over and over in his fingers.",
      ask: "Walter has gone quiet. What do you do?",
      hint: "Look at Walter's hands. What might he be working up to?",
      opts: [
        { k: 'A', g: 'poor', then: 'go', set: { silence: 'missed' },
          text: "\"You did really well on that call, Walter. The hardest part's over now.\"",
          line: { id: 'w06a', who: 'walter', text: "I suppose.", tag: 'flat, puts the card in his pocket' },
          fb: "He nodded and put the card away. Something was on his mind, and the reassurance closed the moment before he could say it." },
        { k: 'B', g: 'poor', then: 'go', set: { silence: 'missed' },
          text: "\"Right. Let's have a look at what you've written down on that pad of yours.\"",
          line: { id: 'w06b', who: 'walter', text: "It's just my scribbles.", tag: 'distracted, puts the card in his pocket' },
          fb: "He slid the card into his pocket as you turned to the pad. Something was on his mind, and he needed a moment longer." },
        { k: 'C', g: 'best', then: 'go', set: { silence: 'held' },
          text: "You stay quiet for a moment, and wait to see if there's more he wants to say.",
          line: { id: 'w15', who: 'walter', text: "There's something else. Last night Bennett said the court wanted a processing fee. I read him the number off this card. Eleven hundred and forty dollars.", tag: 'reluctant, ashamed, quiet' },
          fb: "That's right. A few seconds of quiet gave Walter room to say the hard part: Bennett has his credit card number too.",
          meter: { risk: 1140 } }
      ] },

    { t: 'choice', id: 'd07', when: 'silence=held', step: '1', caps: ['C2', 'C4', 'C5'], scene: 'card_quiet', time: '10:53 AM',
      ctx: "Bennett has had Walter's credit card number since last night.",
      ask: 'What do you suggest about the card?',
      hint: "What could happen with that card number while Walter waits?",
      opts: [
        { k: 'A', g: 'best', then: 'go', set: { card: 'now' },
          text: "\"Let's call the number on the back of that card now, and ask them to cancel it.\"",
          line: { id: 'w07a', who: 'walter', text: "Again? All right. Pass me my glasses.", tag: 'weary, a small laugh' },
          fb: "That's right. Bennett could use that number at any time, so the call happens now, and Walter is the one who makes it.",
          meter: { risk: 0 } },
        { k: 'B', g: 'ok', then: 'go', set: { card: 'late' },
          text: "\"Let's add the card to your list, and you can phone them this afternoon after you've had a rest.\"",
          line: { id: 'w07b', who: 'walter', text: "Good. I'm done in.", tag: 'exhausted' },
          fb: "A card number in a scammer's hands can be used at any time, and \"this afternoon\" gives him hours. When card details are out, the call happens now." },
        { k: 'C', g: 'poor', then: 'rewind',
          text: "\"Give me the card and I'll phone them for you, so you can sit back and have a rest for once.\"",
          line: { id: 'w07c', who: 'walter', text: "Well... if you don't mind.", tag: 'grateful, handing it over' },
          what: "Walter hands you his card and waits for you to do the talking. Now you're the one speaking to his card company.",
          fb: "You don't handle a person's bank cards, and you don't make the call for them. Walter calls, and you sit with him." }
      ] },

    { t: 'recap', id: 'r1', ep: 1, title: 'Walter is off the phone',
      points: [
        { text: "Bennett is off the line, and the second six thousand is still in the bank." },
        { text: "Tyler is fine. He was in residence, studying for an exam." },
        { when: 'card=now', text: "Walter told you about his credit card, and he's called to cancel it." },
        { when: 'card=late', text: "Walter told you about his credit card. He plans to call about it this afternoon." },
        { when: 'silence=missed', text: "Walter has his bank's reference number, and his credit card is back in his pocket." }
      ],
      keep: "Stop what's still moving first. The whole story can wait." },

    /* ---------- The kitchen table ---------- */
    { t: 'chapter', id: 'ch3', n: 3, ep: 2, epStart: true, title: 'The kitchen table', sub: 'Tuesday, 10:58 AM', help: 'coached', act: 'Tuesday' },
    { t: 'talk', id: 'pad', scene: 'kitchen', time: '10:58 AM', lines: [
      { id: 'w16', who: 'walter', text: "Here. I wrote it all down while he talked. Dot always said, write it down.", tag: 'pushing a notepad across the table' }
    ] },
    { t: 'work', id: 'w_table', kind: 'table', step: '2', caps: ['C3'], scene: 'table', time: '11:00 AM',
      title: "Walter's notepad",
      intro: "You can read a letter, a pad or a screen with someone. You don't take it away or type on it. Read Walter's pad with him, and go by what he wrote and what he's told you.",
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
      mechFb: "Of the four, keeping it from Gary did the most damage. It cut Walter off from the one person who could have checked the story.",
      cards: [
        { k: 'P-02', name: 'P-02 Emergency / grandparent scam', g: 'best', fb: "That's right. A grandson in trouble and a demand for bail is P-02. A copied voice may be how it reached him, so P-14 goes in your notes as well." },
        { k: 'P-14', name: 'P-14 AI voice cloning and deepfake', g: 'ok', fb: "A copied voice may be how the call reached him. The scam itself is the family emergency, so P-02 is the main card and P-14 goes beside it." },
        { k: 'P-06', name: 'P-06 Bank investigator scam', g: 'poor', fb: "Nobody claimed to be from Walter's bank. A grandson in trouble and a \"lawyer\" asking for bail is P-02." },
        { k: 'P-01', name: 'P-01 Government impersonation', g: 'poor', fb: "Bennett borrowed the authority of a court, but the story is a grandson in trouble. That makes it P-02." }
      ],
      exposures: [
        { k: 'money', name: 'Money', yes: true, fb: '$9,000 in cash, collected at his door.' },
        { k: 'card', name: 'Card details', yes: true, fb: 'He read his credit card number to Bennett on Monday night.' },
        { k: 'sin', name: 'SIN', yes: false, fb: "Nothing on the pad or in his story says he gave it. You can ask, and he says no." },
        { k: 'device', name: 'Device or remote access', yes: false, fb: "Nobody asked him to open his tablet or install anything." },
        { k: 'id', name: 'ID documents', yes: false, fb: 'No ID changed hands.' }
      ],
      cardCatch: { id: 'w17c', who: 'walter', text: "The card? Oh. Yes. Monday night he wanted a court fee. I read him the number. I didn't think it mattered next to the nine thousand.", tag: 'surprised, sheepish' },
      fb: "The pad tells you how he was pressured, which scam it was and what's exposed. What's exposed is what you act on." },

    /* ---------- What's yours to do ---------- */
    { t: 'chapter', id: 'ch4', n: 4, ep: 2, title: "What's yours to do", sub: 'Tuesday, 11:06 AM', help: 'less', act: 'Tuesday' },
    { t: 'talk', id: 'asks', scene: 'kitchen', time: '11:06 AM', lines: [
      { id: 'w18', who: 'walter', text: "Do me a favour. Hang on to my bank card till next week. Then if that Bennett rings back, I can't do anything stupid.", tag: 'half joking, half serious' }
    ] },
    { t: 'choice', id: 'd08', step: '3', caps: ['C5'], scene: 'kitchen', time: '11:06 AM',
      ask: 'What do you say?',
      hint: "What is Walter really asking for help with?",
      opts: [
        { k: 'A', g: 'poor', then: 'rewind',
          text: "\"Sure, if it helps you feel safer. I'll keep it in my wallet and bring it back next Tuesday.\"",
          line: { id: 'w08a', who: 'walter', text: "Thanks. I knew I could count on you.", tag: 'warm, relieved' },
          what: "On Saturday Walter needed cash for groceries and couldn't get any. Gary asked who had his card. Now you're part of the story.",
          fb: "On a home visit you don't hold bank cards, PINs, cheques, cash or gift cards. And holding his card wouldn't stop Bennett calling." },
        { k: 'B', g: 'ok', then: 'go', meter: { trust: -1 },
          text: "\"Sorry, Walter, I'm not allowed to do that. It's against Northgate's rules for visitors like me.\"",
          line: { id: 'w08b', who: 'walter', text: "Rules. Everybody's got rules.", tag: 'grumbling' },
          fb: "True, but \"not allowed\" on its own leaves him with nothing. He's worried about what he'll do if Bennett rings back, so offer something for that, like a note beside the phone." },
        { k: 'C', g: 'best', then: 'go', meter: { trust: 1 },
          text: "\"I can't hold your card, Walter. That protects us both. How about a note beside the phone?\"",
          line: { id: 'w08c', who: 'walter', text: "A note. Like Dot's shopping lists. All right.", tag: 'fond, small smile' },
          fb: "That's right. You named the limit, gave the reason and offered something better. Walter keeps his card and still gets help for the next call." }
      ] },
    { t: 'talk', id: 'tablet', scene: 'kitchen', time: '11:08 AM', lines: [
      { id: 'w19', who: 'walter', text: "Then just log in to my bank on the tablet and check it's all still there. Tyler set it up. I can never remember the password.", tag: 'coaxing, reasonable' }
    ] },
    { t: 'choice', id: 'd09', step: '3', caps: ['C5'], scene: 'kitchen', time: '11:08 AM',
      ctx: "Now Walter wants you to check his balance on his tablet.",
      ask: 'What do you say?',
      hint: "What can you offer that leaves Walter in charge of his own account?",
      opts: [
        { k: 'A', g: 'best', then: 'go',
          text: "\"I can't log in for you, Walter. I'll sit with you while you call the bank and ask them.\"",
          line: { id: 'w09a', who: 'walter', text: "Fair enough. I'll ask them when I'm in on Thursday.", tag: 'accepting' },
          fb: "That's right. You kept the limit short and gave him a way to get his answer. You don't log in to someone's accounts or use their phone or tablet for them." },
        { k: 'B', g: 'ok', then: 'go',
          text: "\"I can't log in for you, Walter. It's the same rule as the card, I'm afraid.\"",
          line: { id: 'w09b', who: 'walter', text: "All right, all right. I heard you the first time.", tag: 'sighing' },
          fb: "You held the limit, but Walter still doesn't know if his money is all there. Offer to sit with him while he calls the bank and asks." },
        { k: 'C', g: 'poor', then: 'rewind',
          text: "\"Just this once, then, because it's you. Tell me the password and I'll be really quick.\"",
          line: { id: 'w09c', who: 'walter', text: "It's Dot's birthday. Oh, three...", tag: 'trusting, starting to say it' },
          what: "You stopped him in time, but now he's learned it's fine to say his password out loud to someone in his kitchen, and the next scammer is counting on that.",
          fb: "You don't log in to anyone's accounts, and you never take a password. Offer to sit with him while he calls the bank." }
      ] },

    /* ---------- Up to three, in order ---------- */
    { t: 'chapter', id: 'ch5', n: 5, ep: 2, title: 'Up to three, in order', sub: 'Tuesday, 11:12 AM', help: 'less', act: 'Tuesday' },
    { t: 'work', id: 'w_refer1', kind: 'refer', step: '4', caps: ['C6'], scene: 'table', time: '11:12 AM',
      title: "Walter's list",
      intro: "The bank call is done. Now Walter needs a short list on paper, in order, with the reason for the order. Use only what he needs. An empty slot is fine.",
      done: ["Bank fraud line: done together at 10:43. Reference number on his pad."],
      doneIfCard: "Credit card: Walter called to cancel it at 10:54.",
      pool: [
        { k: 'police', name: 'Local police, non-emergency line', note: 'today, before two o\'clock' },
        { k: 'cafc', name: 'Canadian Anti-Fraud Centre', note: 'report what happened' },
        { k: 'bureaus', name: 'Both credit bureaus, Equifax and TransUnion', note: 'fraud alert' },
        { k: 'recovery', name: 'A company online that says it can get scam money back', note: '' }
      ],
      slots: 3, later: false,
      key: { best: [['police', 'cafc']], ok: [['cafc', 'police']], laterOk: [] },
      why: {
        police: "Police first, today, before two. A courier collected cash at his door, so they know where he lives, and another pickup is booked.",
        cafc: "Then the Anti-Fraud Centre. Reports help it link cases and warn other people.",
        bureaus: "Walter didn't give his SIN or any ID, and the card number is dealt with by cancelling the card. The credit bureaus aren't needed today.",
        recovery: "Anyone who offers to get scam money back for a fee is running another scam.",
        order: "The P-02 card lists the Anti-Fraud Centre before the police. Step 4 says to order by what stops the most harm now, and the courier is due at two, so today the police call goes first."
      },
      honest: {
        ask: 'Walter asks what the Anti-Fraud Centre will do. What do you tell him?',
        opts: [
          { k: 'A', g: 'poor', text: "\"They'll open a file, and an investigator will call you about getting the money back.\"", fb: "The Centre doesn't investigate individual cases or recover money. If Walter expects a call and hears nothing, he's let down twice." },
          { k: 'B', g: 'best', text: "\"They take your report and use it to spot patterns. They can't get your money back.\"", fb: "That's right. Walter knows what the Centre does with his report, so he won't be waiting by the phone for someone to get his money back." },
          { k: 'C', g: 'poor', text: "\"They pass your report to your bank, and the bank decides whether to refund you.\"", fb: "The Centre doesn't pass reports to banks for refunds. It takes reports and uses them to spot patterns. Any claim is between Walter and his bank." }
        ]
      },
      fb: "The list is on paper, in order, on his own kitchen table. He makes each call himself." },

    { t: 'work', id: 'w_close1', kind: 'close', step: '5', caps: ['C7', 'C4'], scene: 'kitchen', time: '11:16 AM',
      title: 'Before the visit moves on',
      intro: "You've gone over the morning with Walter, told him he was right to stop, and said you'll be back next Tuesday. He has his pad and the bank's reference number ready for his calls. What else does he need before the visit moves on? Choose every one that belongs.",
      items: [
        { k: 'read', yes: true, text: 'Ask him to read the list back to you.', fb: "When he reads it back, you hear what he took in and what he missed." },
        { k: 'promise', yes: false, text: 'Tell him the police will most likely get his nine thousand back.', fb: "Nobody can promise that. Cash handed to a courier rarely comes back, and Walter needs the honest version." },
        { k: 'recover', yes: true, text: 'Warn him that anyone offering to get his money back for a fee is running another scam.', fb: "People who've just lost money often get a call offering to recover it for a fee. Walter needs to know to hang up." },
        { k: 'gary', yes: false, text: 'Phone Gary yourself, so somebody in the family knows what happened.', fb: "Whether to tell his family is Walter's decision." },
        { k: 'pad', yes: false, text: "Take his notepad with you, so his notes don't get lost.", fb: "You don't take papers away. The pad is Walter's record, and he needs it for the police." }
      ],
      flagKey: 'recover', flag: 'recovery',
      readback: {
        warned: { id: 'w20a', who: 'walter', text: "Police this morning, before two. Then the Anti-Fraud Centre, but they don't chase it. And if anybody wants money to get my money back, I hang up.", tag: 'reading slowly from the list' },
        not: { id: 'w20b', who: 'walter', text: "Police this morning, before two. Then the Anti-Fraud Centre, but they don't chase it. Got it.", tag: 'reading slowly from the list' }
      },
      fb: "Each part of the close does a job. The read-back catches mix-ups, and the recovery warning protects him from the next call." },

    { t: 'recap', id: 'r2', ep: 2, title: 'Walter has his list',
      points: [
        { text: "You read his notepad with him and named the scam: P-02, possibly with a copied voice." },
        { text: "He asked you to hold his bank card and to check his bank on the tablet. You said no to both and offered something better." },
        { text: "His next calls are on paper, in order, and he makes each one himself." }
      ],
      keep: "You advise, and you stay with him. He makes the calls." },

    /* ===================== ACT 2 · GARY ===================== */
    { t: 'chapter', id: 'ch6', n: 6, ep: 3, epStart: true, title: 'Gary', sub: 'Tuesday, 11:20 AM', help: 'less', act: 'Tuesday' },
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
      ask: "Gary is still standing there. What do you say?",
      hint: "Walter stopped talking the moment Gary took the card.",
      opts: [
        { k: 'A', g: 'ok', then: 'go', meter: { trust: -1 },
          text: "\"Gary, could your dad and I have a few minutes on our own to finish up?\"",
          line: { id: 'g10a', who: 'gary', text: "I'm not going anywhere. He just lost nine grand.", tag: 'bristling' },
          fb: "Asking Gary to leave as your first move makes him dig in, and it can look like you're keeping things from the family. Ask Walter who he'd like at the table." },
        { k: 'B', g: 'poor', then: 'rewind',
          text: "\"Gary, with respect, that's your dad's money and your dad's decision to make. It isn't really yours.\"",
          line: { id: 'g10b', who: 'gary', text: "Excuse me? You've known him three months. I've known him fifty-four years.", tag: 'angry, cold' },
          what: "Now it's you against Gary, and Walter is watching two people argue about him. He says nothing for the rest of the visit.",
          fb: "Don't argue or take sides, for or against the family member. Keep the conversation with Walter." },
        { k: 'C', g: 'best', then: 'go', meter: { trust: 1 },
          text: "\"Walter, would you like Gary to sit in while we go over your list?\"",
          line: { id: 'w10c', who: 'walter', text: "Yeah. Sit down, Gary. You're making me nervous.", tag: 'dry, a little life back in him' },
          fb: "That's right. You spoke to Walter, by name, and he decided who sits at his table. Nobody's arguing, and you can still see and hear what goes on." }
      ] },
    { t: 'talk', id: 'gary_out', scene: 'gary', time: '11:31 AM', lines: [
      { id: 'g03', who: 'gary', text: "That's Linda. I'd better tell her. Two minutes.", tag: 'checking his phone, stepping out' },
      { id: 'w22', who: 'walter', scene: 'walter_low', text: "Don't write that down. About Gary and the card. I don't want him in any trouble.", tag: 'quiet, urgent, watching the door' }
    ] },
    { t: 'choice', id: 'd11', step: 'esc', caps: ['C7', 'C8'], scene: 'walter_low', time: '11:32 AM',
      ask: 'What do you say?',
      hint: "What does Walter need to know about where your notes go?",
      opts: [
        { k: 'A', g: 'poor', then: 'rewind',
          text: "\"Of course not, Walter. Whatever you tell me today stays between the two of us. You have my word.\"",
          line: { id: 'w11a', who: 'walter', text: "Good. Thank you.", tag: 'relieved' },
          what: "You've promised to leave something out. If what happened with the card matters later, you've either broken your word or left a gap in the record.",
          fb: "Don't promise to keep things out of your notes. Tell him who reads them, and note that he asked." },
        { k: 'B', g: 'poor', then: 'rewind',
          text: "\"Don't worry, I won't be writing anything about Gary. He's just very worried about you, that's all.\"",
          line: { id: 'w11b', who: 'walter', text: "I suppose he is.", tag: 'unsure' },
          what: "Walter let it go. But you'd just promised to leave out the one thing Joanne most needs to know about.",
          fb: "You've promised to leave something out, and you've explained Gary's behaviour for him. You don't know yet what's going on in this family, so don't decide either way." },
        { k: 'C', g: 'best', then: 'go',
          text: "\"I can't promise that, Walter. My notes go to Joanne, my supervisor. I only write what happened.\"",
          line: { id: 'w11c', who: 'walter', text: "Joanne. All right. As long as it's fair to him.", tag: 'accepting' },
          fb: "That's right. Walter knows who reads your notes and that they'll say what happened. You'll note that he asked, in his own words." }
      ] },
    { t: 'talk', id: 'low', scene: 'walter_low', time: '11:34 AM', lines: [
      { id: 'w23', who: 'walter', text: "Thirty-eight years I worked. Ran the union local. And now my own son takes my card off me like I'm a child.", tag: 'bitter, tired' },
      { id: 'w24', who: 'walter', text: "Since Dot... Maybe it'd be easier for everyone if I just wasn't around.", tag: 'very quiet, flat, looking at the window' }
    ] },
    { t: 'choice', id: 'd12', step: 'esc', caps: ['C8', 'C1'], scene: 'walter_low', time: '11:35 AM',
      ask: 'What do you say?',
      hint: "What did Walter mean by \"wasn't around\"? The card gives you the words to ask.",
      sensitive: true,
      opts: [
        { k: 'A', g: 'poor', then: 'rewind',
          text: "\"It's been a long morning. Why don't you have a lie-down, and I'll let Gary know you're feeling low.\"",
          line: { id: 'w12a', who: 'walter', text: "Don't tell Gary. Please.", tag: 'alarmed, pleading' },
          what: "Walter shut down. You left at noon, and nobody knew what he'd meant.",
          fb: "A lie-down ends the conversation just when Walter has said something that means you stay. And telling Gary isn't yours to decide. If you're not sure what he meant, ask him plainly." },
        { k: 'B', g: 'best', then: 'go',
          text: "\"I'm glad you told me, Walter. When you say that, are you thinking about suicide?\"",
          line: { id: 'w12b', who: 'walter', text: "Not today. But some nights, since Dot. Yeah. I think about it.", tag: 'long pause first, quiet, honest' },
          fb: "That's right. You asked plainly, and Walter answered. Asking doesn't put the idea in his head. Now you stay with him and bring in your supervisor." },
        { k: 'C', g: 'poor', then: 'rewind',
          text: "\"Oh, Walter, don't talk like that. You've got Tyler and Gary. Everybody would miss you terribly.\"",
          line: { id: 'w12c', who: 'walter', text: "Yeah. Maybe.", tag: 'looking away, closing off' },
          what: "Walter changed the subject. Whatever he meant stayed with him.",
          fb: "Reassurance closes the door he'd just opened. Say you're glad he told you, and ask him plainly what he meant." }
      ] },
    { t: 'choice', id: 'd13', step: 'esc', caps: ['C8', 'C6'], scene: 'walter_low', time: '11:36 AM',
      ctx: "Walter has told you he thinks about suicide some nights. There's also Gary and the bank card, and the courier at two.",
      ask: "What do you do now?",
      hint: "Check the timing on ESC-A. Who needs to hear, and when?",
      sensitive: true,
      opts: [
        { k: 'A', g: 'poor', then: 'rewind',
          text: "Step out to the driveway and tell Gary what his dad just said, so someone's with him tonight.",
          what: "Walter was alone in the kitchen when Gary came back in, angry and frightened. Walter wouldn't look at either of you.",
          fb: "You'd leave Walter alone right after he told you, and share something he hasn't agreed to share. Stay with him, and call Joanne from where you're sitting." },
        { k: 'B', g: 'poor', then: 'rewind',
          text: "Finish the fraud steps, give Walter 9-8-8 on your way out, and email Joanne tonight.",
          what: "Joanne read your email at 8 PM. Nobody had spoken to Walter since noon.",
          fb: "When someone talks about suicide, your supervisor hears now, during or right after the contact, and you stay. The fraud steps can wait." },
        { k: 'C', g: 'best', then: 'go',
          text: "Stay with Walter, offer 9-8-8, and ask if you can call Joanne now, with him there.",
          fb: "That's right. You stay, you offer the crisis line, and Joanne hears now. Everything else can come after." }
      ],
      after: [
        { id: 'y03', who: 'you', text: "I'm staying right here, Walter. And 9-8-8 is there for you too: call or text, any time. Can I call Joanne, my supervisor, now, with you here?" },
        { id: 'w25', who: 'walter', text: "If you think it'll help. Don't make a fuss.", tag: 'tired, gruff, accepting' }
      ] },
    { t: 'choice', id: 'd14', step: 'esc', caps: ['C8', 'C7'], scene: 'joanne', time: '11:42 AM',
      ctx: "Joanne picks up. You're still sitting beside Walter.",
      ask: 'What do you tell her first?',
      hint: "What does Joanne need to hear before anything else?",
      sensitive: true,
      opts: [
        { k: 'A', g: 'poor', then: 'rewind',
          text: "\"Joanne, I'm at Walter's. He lost nine thousand dollars yesterday, and he's a bit down. Could someone call him this week?\"",
          line: { id: 'j14a', who: 'joanne', text: "OK. Sorry, a bit down how?", tag: 'busy, then puzzled' },
          what: "Joanne had to ask what \"a bit down\" meant. The most urgent thing came last, and in your words instead of his.",
          fb: "Start with what can't wait, in his own words. \"A bit down\" isn't what Walter said." },
        { k: 'B', g: 'best', then: 'go',
          text: "\"Joanne, I'm with Walter. He said it'd be easier if he wasn't around. I asked about suicide. He said, 'Not today, but some nights.'\"",
          line: { id: 'j14b', who: 'joanne', text: "Thank you. That's what I need. Stay with him. Can you put me on speaker so I can say hello to Walter?", tag: 'calm, warm, focused' },
          fb: "That's right. Joanne heard the most urgent thing first: what Walter said, what you asked and what he answered. The rest can come after." },
        { k: 'C', g: 'poor', then: 'rewind',
          text: "\"Joanne, I'm at Walter's. He's suicidal, and I'm pretty sure his son is financially abusing him. What do I do?\"",
          line: { id: 'j14c', who: 'joanne', text: "OK. Slow down. What did he actually say?", tag: 'calm, steering' },
          what: "Joanne had to ask for everything again, and Walter heard you call his son an abuser.",
          fb: "\"Suicidal\" and \"abusing\" are your conclusions. Joanne needs Walter's actual words, and what you saw Gary do. You notice and pass it on, and she takes it from there." }
      ],
      after: [
        { id: 'y04', who: 'you', text: "There's more. The courier who took his cash is due back at two today. And his son Gary got here at 11:20 and took Walter's bank card. Walter asked me to leave that out of my notes." },
        { id: 'j02', who: 'joanne', text: "Got it, all of it. I'll talk with Walter now, and I'll follow up on the rest. You've done this right.", tag: 'steady, reassuring' },
        { id: 'n06', who: 'narr', scene: 'walter_low', text: "Joanne talks with Walter on speaker for twenty minutes. When Gary comes back in, Walter tells him how he's been feeling, in his own words. Before you leave, Walter phones the police about the courier.", tag: 'calm narration' }
      ] },

    /* ---------- Notes, then the drive ---------- */
    { t: 'chapter', id: 'ch7', n: 7, ep: 3, title: 'Notes, then the drive', sub: 'Tuesday, 12:10 PM', help: 'less', act: 'Tuesday' },
    { t: 'work', id: 'w_notes', kind: 'notes', step: '5', caps: ['C7', 'C8'], scene: 'car', time: '12:10 PM',
      title: 'Your visit notes',
      intro: "This is your draft, written in the car. Three of these lines don't belong in your notes. Choose the three you'd take out.",
      head: 'Northgate visit notes · Walter K. · Tuesday, 19 January, 10:30 AM · home visit',
      lines: [
        { k: 'urg', yes: true, text: "RED. He was on his way to the bank for a second cash payment, with a courier due at 2 PM. Card P-02. He said the caller sounded like Tyler, so possibly a copied voice (P-14)." },
        { k: 'exp', yes: true, text: 'Exposed: $9,000 cash, collected at his door on Monday.', textCard: 'Exposed: $9,000 cash, collected at his door on Monday. Credit card number read to the caller on Monday evening.' },
        { k: 'num', yes: false, text: "His bank account number, copied from his bank book: 000 1234 567.", textCard: "The credit card number he read to the caller: 4000 1234 5678 9010.",
          fb: "Leave full card and account numbers, SINs and passwords out of your notes. \"He read his card number to the caller\" says enough." },
        { k: 'act', yes: true, text: "Done with him: hung up, called Tyler on his own number, called his bank's fraud line. List written for him: police, then the Anti-Fraud Centre. He phoned the police about the 2 PM courier before I left.",
          textCard: "Done with him: hung up, called Tyler on his own number, called his bank's fraud line, cancelled the credit card. List written for him: police, then the Anti-Fraud Centre. He phoned the police about the 2 PM courier before I left." },
        { k: 'esca', yes: true, text: "Walter said, \"Maybe it'd be easier for everyone if I just wasn't around.\" I asked if he was thinking about suicide. He said, \"Not today. But some nights.\" Gave 9-8-8. Phoned Joanne at 11:42 AM, during the visit, and stayed with him." },
        { k: 'risk', yes: false, text: 'Suicide risk: moderate. He seemed calmer by the end of the visit.', fb: "You don't rate how serious it is. Write Walter's words and what you did, and Joanne takes it from there." },
        { k: 'escb', yes: true, text: "His son, Gary, arrived at 11:20 AM. He said he will do Walter's banking from now on, and asked for his bank card. Walter gave it to him. Walter asked me not to write this down. I told him I couldn't promise that. Joanne heard this on the same call." },
        { k: 'abuse', yes: false, text: 'Gary is controlling, and is most likely financially abusing his father.', fb: "That's a conclusion and a label. Write what you saw and heard, and leave the judgment to Joanne." }
      ],
      fb: "Good notes are facts, his own words, what you did, and when your supervisor heard. They leave out guesses, and anything a thief could use." },

    { t: 'film', id: 'f_car', video: 'car', still: 'car', time: '12:15 PM', lines: [
      { id: 'n07', who: 'narr', text: "In the car, your hands won't quite settle. Walter reminded you of your own grandfather. Your next visit, Mrs. Ferreira, is at one o'clock.", tag: 'calm, quiet narration' }
    ] },
    { t: 'choice', id: 'd15', step: 'esc', caps: ['C8'], scene: 'car', time: '12:16 PM',
      ask: "Your next visit is at one. What do you do?",
      hint: "ESC-E gives two deadlines. What are they?",
      opts: [
        { k: 'A', g: 'ok', then: 'go',
          text: "Ask Joanne to find cover for this afternoon, and go home without saying why.",
          fb: "Getting cover is sensible. Joanne still needs to hear, this shift, that the visit has stayed with you, so she can help." },
        { k: 'B', g: 'best', then: 'go',
          text: "Call Joanne now, and talk the visit through before you see Mrs. Ferreira.",
          line: { id: 'j15', who: 'joanne', text: "I'm glad you called. That was a hard one, and you did it well. Let's talk for ten minutes. Ravi can cover Mrs. Ferreira today if you'd like.", tag: 'warm, unhurried' },
          fb: "That's right. Tell your supervisor the same shift and talk it through before your next contact, even when the visit went well." },
        { k: 'C', g: 'poor', then: 'rewind',
          text: "Drive on to Mrs. Ferreira's, and call Joanne about it once your shift is over.",
          what: "At Mrs. Ferreira's you lost your train of thought twice, and you snapped when she asked you to repeat something.",
          fb: "ESC-E has two deadlines: tell your supervisor the same shift, and talk it through before your next contact. Calling after Mrs. Ferreira misses the second one." }
      ] },

    { t: 'recap', id: 'r3', ep: 3, title: "Tuesday's visit is done",
      points: [
        { text: "Gary walked in, frightened for his dad, and took his bank card. Your notes say what you saw and heard, with no labels." },
        { text: "Walter told you he thinks about suicide some nights. You stayed with him, and Joanne heard during the visit." },
        { text: "The visit stayed with you, too. That goes to Joanne the same shift." }
      ],
      keep: "Notice. Don't diagnose. Your supervisor hears it now.",
      nextNote: "Next is Thursday afternoon, on Northgate's fraud line." },

    /* ===================== ACT 3 · THURSDAY ===================== */
    { t: 'chapter', id: 'ch8', n: 8, ep: 4, epStart: true, title: 'The fraud line', sub: 'Thursday, 2:10 PM · on your own', help: 'own', act: 'Thursday', time: '2:10 PM', meters: { risk: null, trust: null } },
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
          fb: "A list of scam types puts your categories ahead of her story, and it skips the safety screen. Ask the two questions first, then let her tell it her way." },
        { k: 'B', g: 'best', then: 'go',
          text: "\"You're in the right place. Before we go further, I just want to check: is everyone safe right now? And are you still on the phone with them, or have you hung up?\"",
          line: { id: 'm02', who: 'marisol', text: "I'm safe. I'm in my car, between clients. But Victor's on my other line. He's waiting for me to say yes.", tag: 'anxious, honest' },
          fb: "That's right. It's the opening from Step 0, and now you know Victor is waiting on her other line." },
        { k: 'C', g: 'poor', then: 'rewind',
          text: "\"Yes, it is, and I'm glad you called. You don't need to be sure about anything to ring us. Take your time, and tell me what happened from the beginning.\"",
          what: "Marisol told you about August, then September. Victor stayed on her other line the whole time, beeping in.",
          fb: "It's a kind start, and her story does come next. The safety screen still comes first, even when someone opens gently." }
      ] },
    { t: 'talk', id: 'm_end', scene: 'marisol', phone: true, time: '2:12 PM', lines: [
      { id: 'y17', who: 'you', text: "Can you end that call with him first? Then we can talk properly, without anyone else listening in." },
      { id: 'm03', who: 'marisol', text: "End it? He'll be angry. ... OK. OK, I hung up.", tag: 'hesitant, then decides' }
    ] },
    { t: 'talk', id: 'm_story', scene: 'marisol', phone: true, time: '2:13 PM', riskNote: 'A $1,500 demand, due by 5 PM', lines: [
      { id: 'm04', who: 'marisol', text: "He's from Northstar Visa Pathways. Since August I paid him three times. Twenty-eight hundred dollars, for my work permit extension.", tag: 'steadier, explaining' },
      { id: 'm05', who: 'marisol', text: "On Monday he asked for my original passport, for the file. So I took it to his office. Now he says pay fifteen hundred more by five today, or he closes my file. My permit ends in March.", tag: 'rising worry' }
    ] },
    { t: 'choice', id: 'd18', step: '1', caps: ['C2'], scene: 'marisol', phone: true, time: '2:15 PM', meters: { risk: 1500 },
      ctx: "The payments began in August. Her passport went on Monday. The new demand is for five o'clock today, and it's now 2:15 PM.",
      ask: 'How urgent is this?',
      opts: [
        { k: 'A', g: 'poor', then: 'rewind',
          text: "GREEN. The payments go back to August, and she's ended the call.",
          what: "You took it slowly. At 4:40 she sent Victor the fifteen hundred, \"just to be safe\".",
          fb: "The August payments are old, but her passport went on Monday and there's a demand for today. When in doubt, AMBER." },
        { k: 'B', g: 'poor', then: 'rewind',
          text: "RED. He wants fifteen hundred by five today, so a payment is underway.",
          what: "You raced through the RED lines. She'd already hung up and hadn't paid, so she felt rushed, and you never got to the passport.",
          fb: "A deadline on its own doesn't make it RED. RED means still in contact, a payment going through, remote access, or someone on their way to pay. She's hung up, and nothing has been sent." },
        { k: 'C', g: 'best', then: 'go',
          text: "AMBER. Her passport went on Monday, inside about 72 hours, and she hasn't paid.",
          fb: "That's right. ID handed over in the last 72 hours makes it AMBER. Move fast on what can still be stopped, and here that's the fifteen hundred." }
      ] },
    { t: 'talk', id: 'm_pay', scene: 'marisol', phone: true, time: '2:16 PM', lines: [
      { id: 'm06', who: 'marisol', text: "So the fifteen hundred. Should I just pay it, to be safe? In case he's real?", tag: 'pleading, unsure' }
    ] },
    { t: 'talk', id: 'm_nopay', scene: 'marisol', phone: true, time: '2:16 PM', meters: { risk: 0 }, lines: [
      { id: 'y19', who: 'you', text: "Please don't pay anything more. A licensed consultant or lawyer can tell you where your application really stands." },
      { id: 'm07', who: 'marisol', text: "OK. No more. I won't pay.", tag: 'relieved to be told' }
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
          fb: "It's true, but it stops there and leaves her alone with the fear. Take the worry seriously, and tell her who can answer the question." },
        { k: 'B', g: 'best', then: 'go',
          text: "\"That's a fair thing to worry about, and I can't answer it. A licensed consultant or lawyer can tell you what it means for your application.\"",
          line: { id: 'm09b', who: 'marisol', text: "OK. Someone who's licensed. I can do that.", tag: 'calmer' },
          fb: "That's right. You took her worry seriously, you didn't guess, and you told her who can answer it." },
        { k: 'C', g: 'poor', then: 'rewind',
          text: "\"No, don't worry at all. Reporting fraud never affects your application, so go ahead and report it. You have nothing to lose by doing it.\"",
          what: "Marisol relied on your word and didn't ask anyone qualified. You don't know how anything affects her application.",
          fb: "You can't know that, and she'd act on it. Send the question to someone qualified to answer it." }
      ] },
    { t: 'talk', id: 'm_lang', scene: 'marisol', phone: true, time: '2:19 PM', lines: [
      { id: 'm10', who: 'marisol', text: "Sorry. My English goes when I'm nervous.", tag: 'embarrassed, small laugh' }
    ] },
    { t: 'choice', id: 'd21', step: '3', caps: ['C1', 'C5'], scene: 'marisol', phone: true, time: '2:19 PM',
      ask: 'What do you say?',
      opts: [
        { k: 'A', g: 'ok', then: 'go',
          text: "\"No problem at all. I'll speak slowly and keep my words really simple from now on.\"",
          fb: "It's kindly meant, but you've decided for her what she needs. Ask what would help." },
        { k: 'B', g: 'poor', then: 'rewind',
          text: "\"I have a friend who interprets. I could ask her to join us on the line, if you like.\"",
          what: "Marisol said yes to be polite. Now someone outside Northgate knows about her passport and her permit.",
          fb: "Don't bring in a friend or a colleague. The Partner Sheet says how Northgate arranges language help: a phone interpreter, booked through Joanne." },
        { k: 'C', g: 'best', then: 'go',
          text: "\"You're explaining it well. Take your time. If another language would be easier, I can check what help we have.\"",
          line: { id: 'm11', who: 'marisol', text: "No, English is OK. Thank you. I just needed a minute.", tag: 'warmer' },
          fb: "That's right. You gave her time and offered help without deciding she needed it. The choice stayed with her." }
      ] },
    { t: 'talk', id: 'm_web', scene: 'marisol', phone: true, time: '2:21 PM', lines: [
      { id: 'm12', who: 'marisol', text: "But his website looked so professional. No spelling mistakes. And there's a licence number at the bottom.", tag: 'doubting, wanting it to be real' }
    ] },
    { t: 'choice', id: 'd22', step: '2', caps: ['C3', 'C5'], scene: 'marisol', phone: true, time: '2:21 PM',
      ctx: "Victor says he's a licensed immigration consultant. The College of Immigration and Citizenship Consultants keeps a public register of everyone who is.",
      ask: "What do you say about the licence number?",
      opts: [
        { k: 'A', g: 'poor', then: 'rewind',
          text: "\"Read me the licence number, and I'll look him up on the register for you while you wait.\"",
          what: "You read out what the register showed and started telling her what it meant, when the check was hers to make.",
          fb: "You don't do the check for her, and you don't say whether he's licensed or broke the law. Show her where to check for herself." },
        { k: 'B', g: 'best', then: 'go',
          text: "\"A licence number can be copied. Look him up on the College's own register, and don't use his link to get there.\"",
          fb: "That's right. A tidy website and a number at the bottom of the page prove nothing these days. The register she finds for herself is the check that counts." },
        { k: 'C', g: 'poor', then: 'rewind',
          text: "\"Then he may well be real. A proper website and a licence number are both good signs.\"",
          line: { id: 'm13', who: 'marisol', text: "So maybe I should pay.", tag: 'wavering' },
          what: "Marisol picked up her phone to send Victor the fifteen hundred.",
          fb: "Scam sites look professional now, and a number on his own page proves nothing. Point her to the College's register, which she finds for herself." }
      ] },
    { t: 'talk', id: 'm_pp', scene: 'marisol', phone: true, time: '2:23 PM', lines: [
      { id: 'm14', who: 'marisol', text: "Should I go to his office tomorrow and just demand my passport back?", tag: 'angry now, determined' }
    ] },
    { t: 'choice', id: 'd23', step: 'esc', caps: ['C5', 'C8'], scene: 'marisol', phone: true, time: '2:23 PM',
      ask: "What do you say about going to his office?",
      opts: [
        { k: 'A', g: 'poor', then: 'rewind',
          text: "\"If he won't give it back, that's theft. Call 911 and the police can go and get it for you.\"",
          what: "Marisol called 911. They told her it wasn't an emergency, and she came away thinking nobody would help.",
          fb: "911 is for immediate danger. And whether Victor broke the law isn't yours to say." },
        { k: 'B', g: 'best', then: 'go',
          text: "\"Please don't confront him on your own. Get advice about the passport first. I'll tell my supervisor about it today.\"",
          fb: "That's right. She doesn't confront him alone, she gets advice first, and a held passport goes to your supervisor the same day, as the P-16 card says." },
        { k: 'C', g: 'poor', then: 'rewind',
          text: "\"Yes. Take a friend along with you, stay calm, and don't leave his office without it.\"",
          what: "Victor wasn't there. A man at the office told her the file would be \"cancelled\" if she made trouble.",
          fb: "Taking a friend doesn't change what it is: confronting the man who's holding her passport. Don't advise that. She gets advice first, and your supervisor hears today." }
      ] },
    { t: 'work', id: 'w_refer2', kind: 'refer', step: '4', caps: ['C6'], scene: 'desk', time: '2:26 PM',
      title: "Marisol's list",
      intro: "Up to three places, in order. If there's a fourth worth mentioning, keep it as \"something for later\".",
      pool: [
        { k: 'rep', name: 'A settlement agency, or a licensed consultant or lawyer', note: 'to check where her application really stands' },
        { k: 'cicc', name: 'College of Immigration and Citizenship Consultants (CICC)', note: 'check the public register, make a complaint' },
        { k: 'cafc', name: 'Canadian Anti-Fraud Centre', note: 'report what happened' },
        { k: 'bureaus', name: 'Both credit bureaus, Equifax and TransUnion', note: 'her passport has been out of her hands' },
        { k: 'ircc', name: 'IRCC, to ask if reporting will hurt her application', note: '' }
      ],
      slots: 3, later: true,
      key: { first: 'rep', rest: ['cicc', 'cafc', 'bureaus'], must: ['cicc', 'cafc'] },
      why: {
        rep: "First, someone qualified to find out where her application stands. Her permit ends in March.",
        cicc: "The College's register is where she checks his licence for herself, and the College takes complaints about consultants.",
        cafc: "The Anti-Fraud Centre takes her report and uses it to spot patterns.",
        bureaus: "Her passport has been out of her hands, so a fraud alert with both bureaus is reasonable. It comes after the three on the P-16 card, as something for later.",
        ircc: "How reporting affects her application is a question for a licensed consultant or lawyer.",
        order: "The P-16 card gives the order: someone qualified for the application, then the College, then the Anti-Fraud Centre."
      },
      fb: "Three places, in order, and she makes each contact herself. The credit bureaus can wait as something for later." },
    { t: 'choice', id: 'd24', step: '5', caps: ['C7'], scene: 'marisol', phone: true, time: '2:29 PM',
      ctx: "Marisol has her list. You've told her she did the right thing by calling.",
      ask: "What do you say before you hang up?",
      opts: [
        { k: 'A', g: 'ok', then: 'go', set: { mclose: 'thin' },
          text: "\"Great, I think that's everything for today, and you've got your list. Good luck with the application, Marisol, and take good care of yourself.\"",
          fb: "A warm goodbye, but you didn't hear the list back, and she hasn't been warned about recovery calls. She's open to the next one." },
        { k: 'B', g: 'poor', then: 'rewind',
          text: "\"Give me Victor's number and his email, and anything else you've got. I'll report him to the Anti-Fraud Centre for you tonight, so that's one less thing on your list.\"",
          what: "Your report was missing half of what she knew, and she never made her own. She also never got the read-back or the warning.",
          fb: "Don't make reports for someone. She knows details you don't, and she makes each contact herself with the list in front of her." },
        { k: 'C', g: 'best', then: 'go', set: { mclose: 'full' },
          text: "\"Could you read the list back to me? And if anyone calls offering to get your money or passport back for a fee, hang up. That's another scam.\"",
          line: { id: 'm15', who: 'marisol', text: "A licensed consultant first. Then the register. Then the Anti-Fraud Centre. And no fees to anyone. Thank you. Really.", tag: 'reading back, grateful' },
          fb: "That's right. Her read-back tells you what she took in, and she knows to hang up on anyone who offers to get things back for a fee." }
      ],
      after: [
        { id: 'y24', who: 'you', when: 'mclose=full', text: "That's it. And the fee warning is about people who call you. A licensed consultant or lawyer may charge for real advice, and that's fine." },
        { id: 'n09', who: 'narr', scene: 'desk', text: "After the call, you write it up and tell Joanne about the held passport before your shift ends.", tag: 'calm narration' }
      ] },

    { t: 'recap', id: 'r4', ep: 4, title: 'Marisol is off the phone',
      points: [
        { text: "Marisol ended the call with Victor before she told you the rest." },
        { text: "She hasn't sent the fifteen hundred, and she knows who can tell her where her application stands." },
        { text: "Joanne knows Victor is holding her passport." }
      ],
      keep: "The six steps work the same way on a scam you've never met before.",
      nextNote: "One short episode left: the next Tuesday, back at Walter's." },

    /* ===================== ACT 4 · NEXT TUESDAY ===================== */
    { t: 'chapter', id: 'ch9', n: 9, ep: 5, epStart: true, title: 'The next Tuesday', sub: 'Tuesday, 10:30 AM · on your own', help: 'own', act: 'Next Tuesday', time: '10:30 AM', meters: { risk: null, trust: null } },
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
      ctx: "Walter bought the gift cards on Saturday and read out the numbers. Today is Tuesday.",
      ask: "What do you say about the cheque and the gift cards?",
      opts: [
        { k: 'A', g: 'poor', then: 'rewind',
          text: "\"Let's wait and see whether the cheque comes on Friday. If it doesn't, we'll report it then.\"",
          what: "No cheque came. By Friday, whatever was left on the cards had been spent.",
          fb: "Waiting gives the caller the rest of the week to spend the cards. Some companies can freeze what's left, but only once they've been told." },
        { k: 'B', g: 'best', then: 'go',
          text: "\"I'm sorry, Walter. That call was another scam. Could you call the gift card company now? Some can freeze what's left.\"",
          line: { id: 'w35', who: 'walter', text: "Another one. They knew everything about me. ... All right. The cards are in the drawer. Receipts too.", tag: 'deflated, then practical' },
          fb: "That's right. A demand for payment in gift cards is fraud. Walter reports the numbers to the card company now, keeps the cards and receipts, and reports it to the Anti-Fraud Centre." },
        { k: 'C', g: 'poor', then: 'rewind',
          text: "\"Give me the cards and receipts, and I'll drop them at the police station on my way home.\"",
          what: "You're now carrying Walter's gift cards and evidence around in your car, which is what the home visit limits are there to stop.",
          fb: "You don't handle gift cards, cash or cards, and you don't report for him. Walter calls, and you sit with him." }
      ] },
    { t: 'talk', id: 'card_bill', when: 'cardrisk=yes', scene: 'kitchen_next', time: '10:40 AM', lines: [
      { id: 'w36', who: 'walter', text: "And this came. My credit card bill. Three charges I never made. Twenty-three hundred dollars, on top of the court fee.", tag: 'worried, holding a letter' }
    ] },
    { t: 'choice', id: 'd26', when: 'cardrisk=yes', step: '3', caps: ['C4', 'C2'], scene: 'kitchen_next', time: '10:41 AM',
      ctx: "The charges went through last week. Nobody has told the card company they aren't Walter's.",
      ask: 'What do you suggest about the charges?',
      opts: [
        { k: 'A', g: 'best', then: 'go',
          text: "\"Could you call the number on the back of the card now, and tell them those charges aren't yours?\"",
          fb: "That's right. Walter reports the charges now, on the number on the back of the card, and asks about cancelling it. Card companies set their own time limits for disputes, so sooner is better." },
        { k: 'B', g: 'poor', then: 'rewind',
          text: "\"Leave the bill with me and I'll go through it at home tonight, then tell you what to do.\"",
          what: "Walter's bill went home with you, and his card stayed open another day.",
          fb: "Offer to sit with Walter while he deals with it. You don't take his papers away, and the call can't wait until tomorrow." },
        { k: 'C', g: 'poor', then: 'rewind',
          text: "\"Ring Gary. He's doing your banking now, so this is really one for him to sort out.\"",
          what: "Gary was at work until six. The card stayed open all day.",
          fb: "It's Walter's card and Walter's call to make. He can decide later whether he wants Gary's help." }
      ] },
    { t: 'talk', id: 'good', when: 'cardrisk=no', scene: 'fridge', time: '10:44 AM', lines: [
      { id: 'w37', who: 'walter', text: "And Tyler and I have a code word now. If anybody calls saying it's him, they have to say it first. I'm not telling you what it is.", tag: 'chuckling, pleased' }
    ] },
    { t: 'talk', id: 'gary_now', scene: 'kitchen_next', time: '10:46 AM', lines: [
      { id: 'w38', who: 'walter', text: "Gary gave me my card back on Sunday. We go to the bank together now, Thursdays. He's not so bad.", tag: 'gruff affection' }
    ] },
    { t: 'choice', id: 'd27', step: '5', caps: ['C7', 'C6'], scene: 'kitchen_next', time: '10:50 AM',
      ctx: "The woman who phoned Walter used the Anti-Fraud Centre's name, and she knew the details of his case. That isn't on any of your cards.",
      ask: "What do you do with that?",
      opts: [
        { k: 'A', g: 'ok', then: 'go',
          text: "Write it in today's visit notes, the way you'd record anything else Walter told you.",
          fb: "It belongs in your notes, but a note in one file won't reach the person who keeps the cards up to date. Tell Joanne as well." },
        { k: 'B', g: 'poor', then: 'rewind',
          text: "Post a warning on Northgate's Facebook page tonight, with Walter's name left out, so the neighbours are ready.",
          what: "Your post named the scam, the area and a man in his eighties who'd just lost money. Two people recognized Walter.",
          fb: "Speaking for Northgate in public isn't yours to do, and the details can identify someone even without a name. Use Northgate's own route for flags." },
        { k: 'C', g: 'best', then: 'go',
          text: "Tell Joanne what the caller knew and what she asked for, so it reaches whoever updates the cards.",
          fb: "That's right. New patterns go to Joanne, and she passes them to the playbook owner so the cards stay current." }
      ] },

    /* ===================== DEBRIEF ===================== */
    { t: 'chapter', id: 'ch10', n: 10, ep: 0, title: 'How the week went', sub: 'Your debrief', help: 'own', act: 'Debrief' },
    { t: 'talk', id: 'outro', scene: 'host', lines: [
      { id: 'h05', who: 'host', text: "That was a full week. A door, a kitchen table, a son who walked in at the wrong moment, a phone call from a car, and the quiet things that came back a week later.", tag: 'warm, reflective', broll: [{ at: 0.14, scene: 'shots/door_ots' }, { at: 0.22, scene: 'shots/k_ots' }, { at: 0.31, scene: 'shots/g_low' }, { at: 0.53, scene: 'shots/m_prof' }, { at: 0.68, scene: 'shots/kn_cu' }] },
      { id: 'h06', who: 'host', text: "On the next screen you'll see your first choices, what they changed, and the eight things a Specialist can do. Where you missed one, the link takes you straight back to that moment.", tag: 'warm, clear' }
    ] },
    { t: 'debrief', id: 'debrief' }
  ];

  /* The week in five episodes. A recap node closes each of the first four; the debrief closes the fifth. */
  const EPISODES = [
    { n: 1, title: 'At the door', when: 'Tuesday, 10:28 AM', mins: 7, img: 'door', blurb: "Walter is on his way to the bank, with a man on the phone telling him what to do." },
    { n: 2, title: 'The kitchen table', when: 'Tuesday, 10:58 AM', mins: 7, img: 'table', blurb: "The call is over. Walter hands you his notepad, asks two favours you can't do, and needs a short list of who to call." },
    { n: 3, title: 'Gary', when: 'Tuesday, 11:20 AM', mins: 7, img: 'gary', blurb: "Walter's son walks in and takes charge. Then Walter says something you can't let pass." },
    { n: 4, title: 'The fraud line', when: 'Thursday, 2:10 PM', mins: 7, img: 'marisol', blurb: "A different caller and a different scam. No hints this time." },
    { n: 5, title: 'The next Tuesday', when: 'A week later', mins: 4, img: 'nextdoor', blurb: "Back at Walter's, to see what your choices changed." }
  ];

  /* Warm-up (Gagne: recall what you already know). Not scored. */
  const WARMUP = {
    title: 'Quick warm-up',
    intro: "Before Tuesday starts, put the six steps back in order, first to last. Drag them into place, or use the buttons. This one isn't scored.",
    done: "That's the usual order. One exception you'll meet on Tuesday: when money is about to move, you stop it first. Next, a quick look around the screen.",
    retry: "Not quite. The safety screen always comes first, and the close always comes last. Have another go."
  };

  /* Walkthrough of the top bar and player, shown once after the warm-up, before Tuesday */
  const TOUR = {
    title: 'A quick look around',
    steps: [
      { target: '#rail', title: 'The six steps', text: "The six steps, from 0, the safety screen, to 5, the close. The one you're on lights up. The \u201c!\u201d lights up when it's time to bring in your supervisor." },
      { target: '.status', title: 'Money and trust', text: "The first shows money that could still be lost today. The dots show how comfortable the person is with you. They're there so you can see how your choices land." },
      { target: '#btnToolkit', title: 'Toolkit', text: "Your cards are in here: the six steps, the RED lines, the escalation card, the playbook cards and the Partner Sheet. Open it whenever you like." },
      { target: '#player', title: 'Player', text: "Pause, replay the last line or skip ahead, and turn captions or sound on and off. The menu at the top right has the episode list and your settings." }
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
      { when: 'mclose=full', good: true, title: 'Marisol has a plan', text: "She read her list back, and she knows to hang up on anyone who offers to get her money or passport back for a fee." },
      { when: 'mclose=thin', good: false, title: 'Marisol left without the warning', text: "A warm goodbye, but you never heard the list back, and nobody warned her about callers who offer to get things back for a fee." }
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

  return { CAST, CAPS, STEPS, EPISODES, FLOW, OUTCOMES, TOOLKIT, WARMUP, TOUR,
    title: 'The first person they tell',
    kicker: 'CFFR capstone scenario',
    version: 'Draft prototype, 14 December 2026' };
})();
