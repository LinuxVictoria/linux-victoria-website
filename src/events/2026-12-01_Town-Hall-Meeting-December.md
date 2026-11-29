---
title: Linux Town Hall December
description: Our last monthly meeting of 2026, online in the Electron eVenue.
tags: ["Town Hall", "2026", "Online"]
image: "/assets/images/linux-town-hall.webp"
gallery: "/assets/images/linux-town-hall-community"
eventDate: 2026-12-01
startTime: 7:00 PM
endTime: 8:30 PM
joinUrl: "https://electronworkshop.com.au/goto/venue"
location: "Online: Electron eVenue"
---

<style>
/* Opening blurb: set apart from the event details above it by a divider,
   and a step up from body text so it reads as the lead. */
.lth-intro {
  font-size: 1.2rem;
  line-height: 1.55;
  border-top: 1px solid var(--bs-border-color);
  padding-top: 1.25rem;
  margin-top: 1.25rem;
}
.lth-intro p:last-child { margin-bottom: 0; }

.lth-section { margin: 2.5rem 0 0; }
.lth-section > h2 { margin-bottom: 1rem; }

/* Schedule: time on the left, a rail with a dot per item, details on the right */
.lth-timeline { list-style: none; padding: 0; margin: 0; }
.lth-timeline > li {
  display: grid;
  grid-template-columns: 6.5rem 1fr;
  gap: 1.25rem;
}
.lth-time {
  font-weight: 700;
  color: var(--bs-primary);
  text-align: right;
  line-height: 1.5;
}
.lth-item {
  position: relative;
  padding: 0 0 1.75rem 1.5rem;
  border-left: 3px solid rgba(var(--bs-primary-rgb), 0.3);
}
.lth-timeline > li:last-child .lth-item { border-left-color: transparent; padding-bottom: 0; }
.lth-item::before {
  content: "";
  position: absolute;
  left: -9px;
  top: 0.3rem;
  width: 15px;
  height: 15px;
  border-radius: 50%;
  background: var(--bs-primary);
  box-shadow: 0 0 0 4px var(--bs-body-bg);
}
.lth-item h3 { font-size: 1.25rem; margin: 0 0 0.25rem; }
.lth-item p { margin: 0 0 0.5rem; }

.lth-join {
  border-radius: 1rem;
  background: var(--bs-primary-bg-subtle);
  padding: 1.5rem;
  margin-bottom: 1rem;
}
.lth-join h3 { font-size: 1.35rem; display: flex; align-items: center; gap: 0.6rem; margin-bottom: 0.75rem; }
.lth-join h3 .bi { color: var(--bs-primary); }
.lth-join .btn { margin: 0.25rem 0 0; }

.lth-callout {
  margin-bottom: 2.5rem;
  border-left: 4px solid var(--bs-primary);
  padding: 0.75rem 1.25rem;
  background: var(--bs-tertiary-bg);
  border-radius: 0 0.75rem 0.75rem 0;
}
.lth-callout p:last-child { margin-bottom: 0; }

@media (max-width: 575.98px) {
  .lth-intro { font-size: 1.1rem; }
  .lth-timeline > li { grid-template-columns: 4.75rem 1fr; gap: 0.9rem; }
  .lth-item { padding-left: 1.1rem; }
  .lth-join { padding: 1.25rem; }
}
</style>

<div class="lth-intro">
<p>Join us online for the December Linux Town Hall, our last monthly meeting of 2026: community discussion, a look back at the year, and planning for the Penguin Picnic in January, which will also hold the AGM and elections.</p>
</div>

<section class="lth-section">
<h2>Schedule</h2>
<ol class="lth-timeline">
<li>
<div class="lth-time">7:00 PM</div>
<div class="lth-item">
<h3>Meet and greet</h3>
</div>
</li>
<li>
<div class="lth-time">7:30 PM</div>
<div class="lth-item">
<h3>Opening</h3>
<p>Community discussion points</p>
</div>
</li>
<li>
<div class="lth-time">8:30 PM</div>
<div class="lth-item">
<h3>Closure</h3>
</div>
</li>
</ol>
</section>

<section class="lth-section">
<h2>How to Join</h2>

<div class="lth-join">
<h3><i class="bi bi-camera-video-fill"></i>Online in the Electron eVenue</h3>
<p>The Town Hall runs on a self-hosted Big Blue Button (BBB) instance, managed by Electron Workshop and hosted by Serversaurus.</p>
<a class="btn btn-primary" href="https://electronworkshop.com.au/goto/venue"><i class="bi bi-box-arrow-up-right me-2"></i>Join online</a>
</div>
</section>

<section class="lth-section">
<h2>Key Discussion Points</h2>
<ul>
<li>Planning the Penguin Picnic in January, which will also hold our AGM and elections</li>
</ul>
<div class="lth-callout">
<p><strong>Want to speak?</strong> We welcome talks, demos, lightning talks and presentations. <a href="https://linuxvictoria.org/submissions/">Submit an idea</a></p>
</div>
</section>

## The Community That Shows Up

Beyond the talks, Town Hall is tea and biscuits, hardware swaps, book circulation, and pizza afterwards. Here's the crowd from June and July.

{% include "partials/communityGallery.njk" %}
