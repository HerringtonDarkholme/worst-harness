# Voice lines for Season One

Voice: a young adult woman, warm and clear, a little teasing, close to the microphone, never shouting. Use a stock or designed voice, not a copy of a real person.
Files: one per line, `assets/season/voice/<name>-en.wav` or `<name>-ja.wav`, no music, no echo, short silence at both ends.

| Name | Event | English | Japanese | Tone |
|---|---|---|---|---|
| start-1 | Session starts | Good morning! The shop is open. | おはよう！お店、開いたよ。 | bright |
| start-2 | Session starts | There you are. What are we fixing today? | 来てくれたんだ。今日は何を直そうか？ | happy to see you |
| start-3 | Session resumed | Welcome back. I kept your seat warm. | おかえり。席、あっためておいたよ。 | soft |
| done-1 | Task done | Got you, little one! | つかまえた！ | playful |
| done-2 | Task done | All done. Come and see! | できたよ。見て見て！ | proud |
| done-3 | Task done | That's that. Tea? | これでおしまい。お茶にする？ | relaxed |
| fail-1 | Several failures | Mm... that did not go as planned. | うぅ…思ったようにいかないね。 | pouting |
| fail-2 | Several failures | Don't look at me like that. One more try! | そんな目で見ないで。もう一回！ | embarrassed |
| fail-3 | Several failures | It's only rain. We'll find it. | ただの雨だよ。きっと見つかる。 | gentle |
| rest-1 | Compaction starts | Just resting my eyes... I wrote down the important parts. | ちょっとだけ…大事なことは書いておいたから。 | sleepy |
| rest-2 | Compaction starts | What a long day. To be continued... | 長い一日だったね。つづく… | sleepy, smiling |
| wake-1 | Compaction ends | Mm... good morning. Where were we? | ん…おはよう。どこまで話したっけ？ | just awake |
| goal-1 | Goal set | It's a promise, then. See you at the festival! | じゃあ、約束。お祭りで会おうね！ | determined |
| finale-1 | Goal reached | We did it. We really did it! | やったね。本当にやったんだ！ | overjoyed |
| finale-2 | Goal reached | Take my hand. Let's watch together. | 手、出して。一緒に見よう。 | tender |
| ask-1 | Permission | May I? | ねえ、いい？ | hopeful |
| ask-2 | Permission | Your call. I'll wait. | あなたが決めて。待ってるから。 | calm |
| pick-1 | Question | Which one do you like? | どっちがいい？ | curious |

When she is touched (user, 2026-12-22; recorded in Japanese, `assets/season/voice/<name>-ja.mp3`). `voice.js` picks by the beginning of the name, so the kinds are `tap-hair`, `tap-cheek` and so on.

| Name | When | English subtitle | Japanese | Tone |
|---|---|---|---|---|
| tap-hair-1 | Head and hair | Hehe, that tickles. | えへへ、くすぐったいです。 | giggling |
| tap-hair-2 | Head and hair | A pat for me? Thank you. | なでてくれるんですか？ ありがとうございます。 | happy |
| tap-cheek-1 | Cheek | Eek! You surprised me. | ひゃっ！ び、びっくりしました。 | startled |
| tap-cheek-2 | Cheek | Oh, don't look at me like that. | もう……そんなに見ないでください。 | shy |
| tap-yes-1 | Flower, glasses, anywhere else | Yes? What is it? | はい、どうしました？ | friendly |
| tap-work-1 | Only while the agent works | Shh. I'm concentrating. | しーっ。今、集中しているところです。 | whispering |
| tap-wait-1 | Only while a permission or choice waits, without subtitle | I'm waiting for your answer. | お返事、待っていますね。 | calm |
| tap-many-1 | Touched five times quickly | Mmph. That's too much poking! | むぅ……つつきすぎです！ | puffed cheeks |
| tap-many-2 | Right after it | Hehe, what am I to do with you. | ふふっ、もう、しょうがないですね。 | laughing |
| tap-done-1 | After a success | We did it! | やりましたね！ | proud |
| tap-night-1 | At night by the person's clock | Yawn. You're still up? | ふぁ……まだ起きていたんですか？ | sleepy |
| tap-wake-1 | After a long absence | Mm, oh, welcome back. | ん……あ、おかえりなさい。 | just awake |

A touch gets a line at most every third or fourth time, never over another line, and only when there is a recording. These lines never hold up the text.

Rules: never the same line twice in a row; the subtitle always shows; own volume and off switch; a key stops the line at once; a permission line plays once, never repeats; the line never holds up the agent.
