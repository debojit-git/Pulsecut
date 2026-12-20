export interface SampleDraft {
  id: string;
  label: string;
  badge: string;
  videoTitle: string;
  targetAudience: string;
  durationSeconds: number;
  script: string;
}

export const SAMPLE_DRAFTS: SampleDraft[] = [
  {
    id: "ai-camera",
    label: "Tech Review",
    badge: "3:15",
    videoTitle: "I Tested a $4,000 AI Camera Against My iPhone",
    targetAudience: "Solo filmmakers & YouTube creators",
    durationSeconds: 195,
    script: `[0:00] Hey guys, welcome back to the channel! If you're new here, my name is Devon and I make videos about filmmaking gear and cameras. Make sure to hit that like button and subscribe before we jump in.
[0:14] So anyway, last week I was scrolling through Twitter and saw a lot of people arguing about whether cinema cameras are even worth it anymore, which reminded me of when I bought my first DSLR back in 2019 in a tiny apartment with terrible window light.
[0:32] Before I show you the footage, let me quickly walk you through every single item inside the Pelican case. First we have the braided USB-C cable, the spare battery charger, a microfiber cloth, and two cold-shoe adapters that I might not even use today.
[0:58] Okay, let's finally look at shot number one. This is the exact same moody coffee shop lighting filmed on both the $4,000 AI camera and my iPhone 16 Pro. Can you tell which one costs four times more?
[1:22] Look closely at the shadows on the left wall. The AI camera pulls two full stops more dynamic range without turning the neon sign into white soup.
[1:40] Now I want to explain sensor readout speeds and rolling shutter physics for a minute because a lot of people get confused between CMOS and global shutters. Basically, when photons hit the photodiode array, each row scans sequentially from top to bottom unless it's a global shutter design, which costs way more silicon area to manufacture and also drains the battery noticeably faster in 4K120 mode.
[2:25] Here is where things actually broke: I took both cameras outside into harsh midday sun with zero ND filters. The AI camera's real-time neural exposure tracking completely lost its mind and pumped the highlights for four seconds straight while my phone nailed it instantly.
[2:50] So if you shoot run-and-gun YouTube videos by yourself, honestly skip the $4,000 rig. Spend $200 on lighting and audio first. Link to the exact blind test frames is pinned below—watch this next video where I fix iPhone color grading in 3 minutes.`,
  },
  {
    id: "react-perf",
    label: "Coding Tutorial",
    badge: "2:40",
    videoTitle: "Why Your React App Feels Laggy (Fix It in 60 Seconds)",
    targetAudience: "Frontend developers & indie hackers",
    durationSeconds: 160,
    script: `[0:00] What is up everybody, welcome to another tutorial. In today's video we are going to be talking about React performance optimization, which is a super important topic if you want to build production applications that scale smoothly.
[0:15] Let me share my screen and first briefly explain what the Virtual DOM is and how reconciliation works conceptually before we open our profiler. React keeps an in-memory tree of UI elements and diffs it whenever state changes.
[0:38] Right now, every time I type a single letter into this search bar, the entire dashboard freezes for 180 milliseconds. Let's open React DevTools Profiler and hit record so you can see the flame graph light up like a Christmas tree.
[1:02] Boom — see that bright yellow bar? That's our 4,000-row table re-rendering on every single keystroke even though the table isn't even reading the modal state.
[1:20] Before we wrap it in React.memo, let's pause and talk about premature optimization, my old bootcamp mentor, and how the React 19 compiler might change all of this next year.
[1:52] Actually let's apply the two-line fix right now: hoist the search input into its own isolated component so state updates stay local. Let's re-run the profiler — down from 180ms to 4ms.
[2:18] Here's the exact rule of thumb to remember: push state down first, compose children second, and only reach for memo when the flame graph proves it. Grab the starter repo in the description and I'll see you in the next one!`,
  },
  {
    id: "solo-founder",
    label: "Creator Vlog",
    badge: "2:25",
    videoTitle: "I Built an App in 36 Hours — Here's What Happened",
    targetAudience: "Aspiring builders, students & hackathon teams",
    durationSeconds: 145,
    script: `[0:00] Saturday morning, 8:12 AM. My laptop is at 94%, my coffee is lukewarm, and we have exactly 36 hours to ship a product real creators actually pay for.
[0:12] By hour four I had zero working features because I spent two hours picking the perfect font and arguing with Tailwind shadows. Classic trap.
[0:34] Then I stepped back, talked to three YouTube friends, and realized none of them wanted another script generator—they wanted to know where viewers drop off BEFORE they export.
[0:55] So let me tell you a quick side story about why my last hackathon team collapsed in Miami two years ago. We had a slide deck with forty slides, mismatched Figma colors, and nobody slept. I also lost my charger at the airport.
[1:25] Fast forward to hour 22: the very first real rough-cut video finished analyzing. Seeing the red drop-off zone light up right over my own boring intro honestly hurt my feelings—which proved it worked.
[1:50] At 4 AM I hit a wall when API latency spiked to 18 seconds, so I added a live progress pipeline and a zero-wait script fallback.
[2:12] Two hours before submission the timeline finally clicked. If you want to try building something similar this weekend, steal the blueprint linked below—and drop your hardest editing blind spot in the comments.`,
  },
];
