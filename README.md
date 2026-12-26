<p align="center"><img src="assets/banner.svg" alt="RedRoad: roadside lights glow red behind a truck stopped at night" width="100%"></p>

<p align="center">
<img src="https://img.shields.io/badge/theme-Safer_Speeds_on_Rural_Roads_and_Highways-b71c1c" alt="Theme: Safer Speeds on Rural Roads and Highways">
<img src="https://img.shields.io/badge/software-working-2e7d32" alt="Software: working">
<img src="https://img.shields.io/badge/hardware-in_progress-ef6c00" alt="Hardware: in progress">
<img src="https://img.shields.io/badge/CoERS_IIT_Madras-Hackathon_2027-1565c0" alt="CoERS IIT Madras Hackathon 2027">
</p>

<h3 align="center">Roadside posts that slow drivers down before they reach a stopped vehicle</h3>

<p align="center">
<a href="https://aadithya-ram.github.io/redroad/"><b>▶ Open the live simulation</b></a> &nbsp;·&nbsp;
<a href="https://aadithya-ram.github.io/redroad/RedRoad.bat"><b>⬇ Download RedRoad.bat</b></a> &nbsp;·&nbsp;
<a href="submission/RedRoad_Pitch_Deck.pdf"><b>Pitch deck</b></a> &nbsp;·&nbsp;
<a href="submission/RedRoad_Idea_Submission.pdf"><b>Idea document</b></a>
</p>

<p align="center"><a href="https://aadithya-ram.github.io/redroad/"><img src="assets/side-by-side.gif" alt="Same traffic on two roads. The road with RedRoad turns red and has no crashes. The road without it has two." width="100%"></a></p>

<p align="center"><i>Our simulation, at double speed. Same traffic and same stopped truck on both sides.</i></p>

| 4,716 | 13 | 68 → 43 km/h | ₹47,000 |
|:---:|:---:|:---:|:---:|
| people died in India in 2025 in crashes with a **parked vehicle** [[1]](#sources) | such deaths **every day** | average speed 300 m before a stopped truck, without and with RedRoad, **in our simulation** | in parts for one 500 m black spot, one direction |

**Contents:** [Try it](#try-it-in-10-seconds) · [1. Theme and problem](#1-theme-and-problem) · [2. Solution overview](#2-solution-overview) · [3. How it works](#3-how-it-works) · [4. Setup and run](#4-setup-and-run) · [5. Data and components](#5-data-and-components) · [6. Results](#6-results) · [7. Demo and pitch links](#7-demo-and-pitch-links) · [8. Team](#8-team)

---

## Try it in 10 seconds

| Way | What to do |
|---|---|
| **Any computer** | Open **[aadithya-ram.github.io/redroad](https://aadithya-ram.github.io/redroad/)** in Chrome or Edge |
| **Windows, no internet needed** | Download **[RedRoad.bat](https://aadithya-ram.github.io/redroad/RedRoad.bat)** and double-click it |

**The .bat file alone is enough.** The whole simulation is packed inside that one file. You do not need the other files, a ZIP or any installation.

Then press **Play the demo**. It takes about 1 minute.

> Windows may show a warning because the file came from the internet. In the browser, choose **Keep**. If you see "Windows protected your PC", choose **More info**, then **Run anyway**. You can open the file in Notepad to see what it does. It copies itself to your temp folder as a web page and opens it. If you do not want to run it, use the online link. It is the same simulation.

---

## 1. Theme and problem

**Theme: Safer Speeds on Rural Roads and Highways**

On a dark highway, a driver often sees a stopped vehicle only when it comes into the headlights. At highway speed, that can be too late to stop. Nothing on most roads warns the drivers who are coming from behind.

| India, 2025 [[1]](#sources) | Deaths | Share of all road deaths |
|---|---:|---:|
| All road deaths | 1,84,769 | 100% |
| Linked to over-speeding | 1,30,134 | 70.4% |
| Vehicle hit from behind | 44,114 | 23.9% |
| **Crash with a parked vehicle** | **4,716** | **2.6%** |

Over-speeding is a cause and the last two are types of crash, so the rows overlap.

- Crashes with a parked vehicle: **11,691 crashes and 11,387 people injured** in 2025. About 40 people died in every 100 of these crashes. Deaths went up 5.1% in one year. [[1]](#sources)
- **71.5%** of road deaths were in rural areas, and **43%** of crashes were between 6 pm and 6 am. [[1]](#sources)
- On one Indian expressway, **49%** of fatal crashes from 2012 to 2018 were rear-end crashes. [[2]](#sources)
- Every **1%** rise in average speed raises the risk of a fatal crash by **4%**. [[3]](#sources)

### Why this is a speed problem

Speed cameras already catch fast drivers and send a challan. That controls everyday speeding. But a camera cannot tell a driver that a truck is standing in the lane 300 m ahead. A speed that was safe a minute ago is now deadly.

RedRoad works on that part. **It lowers the speed of traffic at the exact place and time where a vehicle has stopped.** It is an extra layer of safety on top of cameras, not a replacement for them.

---

## 2. Solution overview

RedRoad is a row of solar posts beside a dangerous stretch of road. When a vehicle stops, the posts behind it turn red, and drivers slow down **before they can see it**. The nearest post also shines a white light on the vehicle.

**Who uses it:** road authorities such as NHAI and state PWDs put up the posts. Drivers need no app and no device.

<p align="center"><img src="assets/how-it-works.svg" alt="Three steps: every post senses traffic, a vehicle goes missing, the road behind turns red" width="100%"></p>

**What is new**

| What we have today | What it finds | Who is told |
|---|---|---|
| Speed camera and e-challan | Speeding | The driver, by challan |
| NHAI incident cameras [[4]](#sources) | 14 kinds of incidents | Patrol vehicles or an ambulance |
| UK motorway radar [[5]](#sources) | Stopped vehicles | A control room operator |
| **RedRoad** | **Stopped and missing vehicles** | **The drivers coming from behind** |

If a vehicle passes one post but never reaches the next ones, it must have stopped in between. So RedRoad can find even a vehicle that the radar did not see stopping.

---

## 3. How it works

### From radar to red light

```mermaid
flowchart LR
    A["Radar post<br/>reads speed<br/>and distance"] --> B{"Did the<br/>vehicle stop?"}
    B -- "Yes" --> R["Posts behind it<br/>turn RED"]
    B -- "Did not see" --> C{"Did it reach<br/>the next posts?"}
    C -- "Yes" --> OK["Road is clear"]
    C -- "2 posts missed it" --> AM["AMBER"]
    AM -- "3rd post missed it too" --> R
    R --> F["White light<br/>on the vehicle"]
    R --> S["Drivers slow down<br/>to 40 km/h"]
    style R fill:#c62828,color:#fff,stroke:#7f0000
    style AM fill:#f9a825,color:#000,stroke:#b26a00
    style OK fill:#2e7d32,color:#fff,stroke:#1b5e20
    style S fill:#1565c0,color:#fff,stroke:#0d3c74
```

| Check | What happened | Light |
|---|---|---|
| **Seen stopping** | The radar watches a vehicle slow down to a stop | Red |
| **Braked and vanished** | A vehicle was braking hard and did not reach the next post in time | Red |
| **Went missing** | A vehicle passed one post but not the next two | Amber, then red if a third post misses it too |

The lights clear when the vehicle drives off, when traffic drives through that exact spot again, or when the breakdown crew presses reset. If a post stops working, the posts next to it notice and report it.

**Why radar and not a camera?** Radar works in the dark and in fog, and it does not record faces or number plates.

### On a real highway

<p align="center"><img src="assets/deployment.svg" alt="Four warning lights over 300 metres, then eight radar posts over a 500 metre black spot" width="100%"></p>

### How the simulation is built

```mermaid
flowchart TB
    subgraph E["engine.js: the road"]
        T["Traffic<br/>trucks, cars, bikes, buses"] --> RD["Radar model<br/>noisy readings only"]
        RD --> D["Detector<br/>finds stopped and missing vehicles"]
        D --> L["Lights<br/>red, amber, white"]
        L --> DR["Drivers<br/>react, brake, or ignore"]
        DR --> T
    end
    E --> SC["scene.js<br/>3D highway, weather, lights"]
    E --> TS["run-tests.js and speed-test.js<br/>100 nights per case"]
    SC --> AP["app.js<br/>buttons, cameras, demo, driving"]
    TS --> RS["RESULTS.md and SPEED.md"]
    AP --> WEB["Live website"]
    AP --> BAT["RedRoad.bat<br/>everything in one file"]
```

The detector gets only noisy radar readings. It never sees where the vehicles really are.

### Tech stack

| Part | What we used |
|---|---|
| Language | JavaScript, HTML and CSS, with no framework |
| 3D graphics | [three.js](https://threejs.org) r147 on WebGL, with a bloom effect for the lights |
| Traffic, radar and detection | Our own engine, [`engine.js`](simulation/engine.js), stepping 20 times a second |
| Tests | Node.js worker threads, running many nights at the same time |
| One-file version | [`build-bat.js`](simulation/build-bat.js) packs the page and the start script into `RedRoad.bat` |
| Website | GitHub Pages |
| Hardware, in progress | ESP32 board, infrared sensors, WS2812B LED strip |

---

## 4. Setup and run

**Run the simulation:** see [Try it in 10 seconds](#try-it-in-10-seconds). You can also download this repository and open `simulation/index.html`.

| You can | How |
|---|---|
| Watch the demo | **Play the demo**. The captions say when a part is sped up |
| Stop any vehicle | Click it on the road. Click it again to send it off |
| Change the weather | Clear, rain, storm, fog, fog with storm, daytime |
| Compare | **Side by side** shows the same traffic with and without RedRoad |
| Feel the difference | **Drive it yourself**: one drive without RedRoad, one with it |
| Try to beat it | Hide a stopping bike behind a truck, or break a post |
| Check the numbers | **Test 40 nights** runs 40 nights at high speed and counts the crashes on both roads |

<table>
<tr><td width="50%"><img src="assets/sim-panel.jpg" alt="All the controls"><br/><b>All the controls</b></td><td width="50%"><img src="assets/sim-40-nights.jpg" alt="40 nights test in fog"><br/><b>Test 40 nights, in fog</b></td></tr>
<tr><td><img src="assets/sim-driver.jpg" alt="From the driver's seat"><br/><b>From the driver's seat</b></td><td><img src="assets/sim-fog.jpg" alt="Fog"><br/><b>Fog: the red post shows first</b></td></tr>
<tr><td><img src="assets/sim-storm.jpg" alt="Storm"><br/><b>Storm</b></td><td><img src="assets/sim-missing.jpg" alt="A hidden bike is found"><br/><b>A hidden bike, found because it never arrived</b></td></tr>
<tr><td><img src="assets/sim-found.jpg" alt="Truck found at night"><br/><b>A stopped truck, found and lit up</b></td><td><img src="assets/sim-day.jpg" alt="Daytime"><br/><b>Daytime</b></td></tr>
</table>

**Run the tests again:** install [Node.js](https://nodejs.org), then

```
node simulation/run-tests.js 100 300000
node simulation/speed-test.js 100 300000
node simulation/build-bat.js
```

The first two write the result files below. The last one builds `RedRoad.bat` again.

---

## 5. Data and components

**Data.** The crash numbers come from the government's 2025 report. The simulation makes its own traffic from a fixed starting number, so anyone can repeat the same nights. All results are in [`results.json`](simulation/results.json), [`RESULTS.md`](simulation/RESULTS.md) and [`SPEED.md`](simulation/SPEED.md).

**Components for a real road**

| Part | Radar post (₹) | Light-only post (₹) |
|---|---:|---:|
| 24 GHz radar (HLK-LD2451) [[6]](#sources) | 876 | - |
| Controller with radio | 350 | 250 |
| Red and amber LED | 250 | 250 |
| White floodlight | 300 | - |
| Solar panel | 700 | 350 |
| Battery | 1,100 | 350 |
| Charger, waterproof box, mount and wiring | 1,300 | 800 |
| **Total** | **about 4,900** | **2,000** |

One 500 m black spot, in one direction, needs 8 radar posts and 4 light-only posts: **about ₹47,000 in parts**. The radar price is from a shop listing and the rest are our estimates. Poles, labour, approval and maintenance are extra.

The government has listed **13,795 black spots** on National Highways. [[7]](#sources) Parts for all of them, in both directions, would cost about ₹130 crore.

### Hardware model: in progress

<p align="center"><img src="assets/tabletop-demo.svg" alt="Top view of the tabletop road with sensors, LED strip, ESP32 board and power supply" width="85%"></p>

We are building a tabletop road. When a toy truck stops, the road behind it turns red. It needs about ₹2,300 in parts. The parts list is in [docs/hardware-demo.md](docs/hardware-demo.md).

**There was not enough time to finish it for the online round. We will show it live in the offline round.**

---

## 6. Results

We ran 100 nights for each case. Every night ran twice with the same traffic, once without RedRoad and once with it. We assumed that 70% of drivers obey the lights.

### Traffic slows down early

Average speed 300 m before a truck that has stopped in a lane:

| Weather | Without RedRoad | With RedRoad |
|---|---:|---:|
| Clear night | 68 km/h | **43 km/h** |
| Rain | 60 km/h | **41 km/h** |
| Storm | 52 km/h | **41 km/h** |
| Fog | 52 km/h | **42 km/h** |

### Fewer crashes

| What stopped | Found | Typical time to red | Crashes without | Crashes with |
|---|---|---:|---:|---:|
| Truck, clear night | 99 of 99 | 0.4 s | 129 | **3** |
| Truck, rain | 98 of 98 | 0.4 s | 147 | **5** |
| Truck, storm | 100 of 100 | 0.4 s | 159 | **7** |
| Truck, fog | 100 of 100 | 0.4 s | 171 | **5** |
| Car | 100 of 100 | 0.4 s | 109 | **0** |
| Motorbike | 100 of 100 | 5.9 s | 131 | **16** |
| Motorbike, storm | 100 of 100 | 12 s | 163 | **47** |
| Motorbike hidden beside a truck | 98 of 99 | 29.3 s | 125 | **71** |

All 16 cases are in [RESULTS.md](simulation/RESULTS.md).

**These nights are a hard case.** A dim truck stands in a lane at night with steady traffic, nobody puts out a warning triangle, and one crash often leads to more. Most real breakdowns do not end in a crash. Compare the two roads, and do not read the table as a forecast.

**Real roads point the same way.** A system in Texas that warned drivers about stopped traffic ahead cut the crash risk by 18 to 45% in a small study. [[8]](#sources)

### Where it fails

- **Hidden bikes.** If a truck hides a bike as it stops, it usually takes about 30 seconds to find. Many crashes happen before that.
- **Bikes in a storm.** Heavy rain shortens the radar's view, so these take about 12 seconds.
- **False alarms.** With nothing stopped, the posts turned red about once every 75 minutes in normal traffic and once every 25 minutes in busy traffic. That is too often for a real road.
- **Broken posts.** With one post dead, there were 17 false alarms in 3 hours.
- **Vehicles on the shoulder.** RedRoad made no difference: 1 crash without it, 1 with it.

<details>
<summary><b>How we kept it fair, and what we assumed</b></summary>

- Both roads have the same vehicles, drivers, reaction times and brakes. The only difference is the posts.
- We tuned the system on one set of nights and took these results from a different set.
- **Play the demo** uses one fixed night, picked because it shows every feature. Use the tables above for typical results.
- Drivers can see a stopped truck from 62 m on a clear night, 38 m in a storm and 34 m in fog. Its very dim lights are drawn on screen but do not add to these distances.
- Lit by a post, the truck can be seen from 160 m, 96 m and 75 m. A red post can be seen from 330 m, 198 m and 125 m.
- Drivers react in 1.2 to 2.6 seconds. Road design allows 2.5 seconds, which covers about 90% of drivers. [[9]](#sources)
- One driver in four tries to steer around something at the last moment. The rest only brake.
- Red lights make every driver more alert, so they react 40% faster, even if they do not slow down.
- Drivers who obey slow down to 40 km/h.
- Crashed vehicles stay on the road for 2 minutes. Half of them still have a light on.
- The radar sees trucks from 100 m, cars from 90 m and bikes from 45 m. Heavy rain cuts this by 17%. We found no published figure for bikes.
- Traffic on the far side of the road is only scenery. In the views from above, we thinned the fog so you can follow what happens.

</details>

### What comes next

1. **Offline round:** show the tabletop hardware model next to the simulation.
2. **Real radar test:** measure real vehicles from the roadside, starting with motorbikes.
3. **Fewer false alarms,** especially when a post is broken. Exits also need their own post.
4. **Permission** for red roadside lights and for the radar.
5. **Pilot:** one black spot for 3 months. Our target is a red light within 5 seconds, and traffic at least 10 km/h slower 300 m before the stopped vehicle. The posts' own radar will measure both.
6. **With cameras:** share the measured speeds with existing speed camera systems.

---

## 7. Demo and pitch links

| Item | Link |
|---|---|
| Live simulation | [aadithya-ram.github.io/redroad](https://aadithya-ram.github.io/redroad/) |
| One-file version for Windows | [RedRoad.bat](https://aadithya-ram.github.io/redroad/RedRoad.bat) |
| Pitch deck | [RedRoad_Pitch_Deck.pdf](submission/RedRoad_Pitch_Deck.pdf) |
| Idea document | [RedRoad_Idea_Submission.pdf](submission/RedRoad_Idea_Submission.pdf) |
| Demo video, 2 minutes | Shared as a Google Drive link in our Unstop submission |

---

## 8. Team

**Amrita Vishwa Vidyapeetham, Coimbatore**

| | Who built what |
|---|---|
| **Aadithya Ram** | Idea and simulation: the 3D highway, the detection rules and the tests |
| **Abhishek Bharati** | Hardware: the tabletop model, its parts list and wiring, now in progress |

---

## What is in the repository

| File | What it does |
|---|---|
| [`RedRoad.bat`](RedRoad.bat) | The whole simulation in one file, for Windows |
| [`simulation/engine.js`](simulation/engine.js) | Traffic, radar and detection |
| [`simulation/scene.js`](simulation/scene.js) | The 3D highway, weather and lights |
| [`simulation/app.js`](simulation/app.js) | Buttons, cameras, the demo and the driving challenge |
| [`simulation/run-tests.js`](simulation/run-tests.js) | Runs every case and writes the crash results |
| [`simulation/speed-test.js`](simulation/speed-test.js) | Measures the speed of traffic before a stopped truck |
| [`submission/`](submission) | The idea document and the pitch deck, with their LaTeX files |
| [`docs/hardware-demo.md`](docs/hardware-demo.md) | The tabletop hardware model |

three.js is included in `simulation/lib` under its MIT licence.

## Sources

1. Ministry of Road Transport and Highways, [Road Accidents in India 2025](https://morth.gov.in/backend/documents/uploaded/Road%20Accidents%20in%20India%202025.pdf), Tables 1.5, 3.1 and 7.3, and Section 7
2. Bisht and Tiwari, [Assessment of Fatal Rear-End Crash Risk Factors of an Expressway in India](https://ascelibrary.org/doi/10.1061/JTEPBS.0000767), ASCE
3. World Health Organization, [Road traffic injuries](https://www.who.int/news-room/fact-sheets/detail/road-traffic-injuries)
4. NHAI, [press release on ATMS standards](https://nhai.gov.in/nhai/sites/default/files/2023-10/Press_Release-ATMS_Policy.pdf), October 2023
5. National Highways UK, [Stopped vehicle detection upgrades](https://nationalhighways.co.uk/our-work/smart-motorways-evidence-stocktake/stopped-vehicle-detection-upgrades/)
6. Hubtronics, [HLK-LD2451 radar listing and price](https://hubtronics.in/hlk-ld2451-24ghz-radar-module)
7. Press Information Bureau, [black spots on National Highways](https://pib.gov.in/PressReleasePage.aspx?PRID=2100384)
8. Texas A&M Transportation Institute, [end-of-queue warning system](https://workzonesafety.org/publication/innovative-end-of-queue-warning-system-reduces-crashes-up-to-45/)
9. University of Idaho, [brake reaction time, from the AASHTO road design guide](https://www.webpages.uidaho.edu/niatt_labmanual/Chapters/geometricdesign/professionalpractice/BrakeReactionTime.htm)

<p align="center">Made for the <a href="https://unstop.com/hackathons/road-safety-innovation-challenge-and-hackathon-2027-iit-madras-1849206">Road Safety Innovation Challenge and Hackathon 2027</a>, CoERS, IIT Madras</p>
