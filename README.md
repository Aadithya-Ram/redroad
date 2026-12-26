<p align="center"><img src="assets/banner.svg" alt="RedRoad: roadside lights glow red behind a truck stopped at night" width="100%"></p>

<p align="center">
<img src="https://img.shields.io/badge/status-working_simulation-brightgreen" alt="Status: working simulation">
<img src="https://img.shields.io/badge/theme-road_infrastructure-blue" alt="Theme: road infrastructure">
<img src="https://img.shields.io/badge/hackathon-IIT_Madras_CoERS_2027-red" alt="IIT Madras CoERS Road Safety Hackathon 2027">
</p>

RedRoad is a row of solar-powered roadside posts for dangerous stretches of highway. The posts sense passing vehicles with radar and talk to each other. When a vehicle stops on the road at night, the posts behind it light up red, so drivers slow down **before they can see it**.

This repository has a live 3D simulation of the full system: the traffic, the weather, the radar, the detection and the lights.

<p align="center"><img src="assets/sim-panel.jpg" alt="The simulation: a truck has stopped at night and the posts behind it are red" width="100%"></p>

## Try it

1. Download the repository (green **Code** button, then **Download ZIP**) and unzip it.
2. Open `simulation/index.html` in Chrome or Edge on a computer. There is nothing to install.
3. Press **Play the demo**. It takes about 1 minute 45 seconds.

| You can | How |
|---|---|
| Stop any vehicle | Click it on the road. Click it again to send it off |
| Change the weather | Clear, rain, storm, fog, fog + storm, daytime |
| Compare | **Side by side** shows the same traffic with and without RedRoad |
| Feel the difference | **Drive it yourself**: one drive without RedRoad, one with it |
| Try to beat it | Hide a stopping bike behind a truck, or break a post |
| Check the numbers | **Test 40 nights** runs the current weather many times |

Press **H** to hide the panels.

## The problem

A truck breaks down on a dark highway. The next driver sees it only when it enters their headlights, and by then it can be too late to stop.

- **44,114 people** died in India in 2025 in crashes where a vehicle was hit from behind. That is **23.9% of all road deaths**. [[1]](#sources)
- In October 2026 the Supreme Court asked the highway authority why stopped vehicles cannot be tracked electronically. [[2]](#sources)

The 44,114 figure covers every hit-from-behind crash, including ones with moving vehicles. RedRoad targets the part caused by stopped vehicles.

## How it works

<p align="center"><img src="assets/how-it-works.svg" alt="Three steps: every post senses traffic, a vehicle goes missing, the road behind turns red" width="100%"></p>

Two separate checks look for a stopped vehicle:

| Check | What happened | Response |
|---|---|---|
| **Seen stopping** | The radar watches a vehicle slow down to a stop | Red |
| **Went missing** | A vehicle passed one post but not the next two | Amber, then red if a third post misses it too |

The lights clear when the vehicle drives off, when traffic drives through that exact spot again, or when the breakdown crew presses reset. If a post stops working, its neighbours notice and report it.

**Why radar?** It works in the dark and in fog, and it does not record faces or number plates.

| Same traffic, with and without RedRoad | A hidden bike, found because it never arrived |
|---|---|
| <img src="assets/sim-side-by-side.jpg" alt="Split screen: posts are red on the left, a crash on the right"> | <img src="assets/sim-missing.jpg" alt="Posts are red behind a stopped bike"> |
| **Storm** | **Fog** |
| <img src="assets/sim-storm.jpg" alt="A red post in heavy rain"> | <img src="assets/sim-fog.jpg" alt="A red post seen through fog from the driver's seat"> |

## Results in our simulation

We ran 100 random nights for each case. Every night ran twice with the same traffic, once without RedRoad and once with it. We assumed that 70% of drivers obey the lights.

| What stopped | Found | Typical time to red | Crashes without | Crashes with |
|---|---|---|---|---|
| Truck, clear night | 100 of 100 | 0.4 s | 35 | 10 |
| Truck, rain | 100 of 100 | 0.4 s | 108 | 41 |
| Truck, storm | 99 of 99 | 0.4 s | 191 | 83 |
| Truck, fog | 100 of 100 | 0.4 s | 110 | 46 |
| Car | 99 of 100 | 0.4 s | 50 | 15 |
| Motorbike | 99 of 100 | 11.6 s | 32 | 15 |
| Motorbike hidden beside a truck | 84 of 99 | 30.9 s | 66 | 40 |

All 16 cases are in [RESULTS.md](simulation/RESULTS.md).

**Where it falls short:**

- **Hidden bikes.** It missed 15 of 99, and finding one usually takes about 30 seconds.
- **False alarms.** With nothing stopped, the posts turned red about once every 45 minutes in normal traffic and once every 30 minutes in busy traffic. That is too often for a real road.
- **Broken posts.** With one post dead, false alarms rose to 20 in 3 hours.
- **Vehicles on the shoulder.** RedRoad made no real difference: 2 crashes without it, 3 with it.
- **Not every crash is prevented.** Some drivers ignore the lights, and rain makes stopping harder.

### How we kept it fair

- The detection code gets only noisy radar readings. It never sees where the vehicles really are.
- We tuned the system on one set of nights and took these results from a different set.
- **Play the demo** uses one fixed night, picked because it shows every feature. Use the table above for typical results.

### What we assumed

These numbers are estimates, and they affect the crash counts:

- Drivers can see an unlit truck from 62 m on a clear night, 38 m in a storm and 34 m in fog. They can see a red post from 330 m, 198 m and 125 m.
- The radar sees trucks from 100 m, cars from 90 m and bikes from 45 m. Heavy rain cuts this by 17%. We found no published figure for bikes.
- Drivers who obey slow down to 40 km/h.

Traffic on the far side of the road is only scenery. In the views from above, we thinned the fog so you can follow what happens.

To run the tests again, install [Node.js](https://nodejs.org) and run:

```
node simulation/run-tests.js 100 100000
```

## On a real highway

<p align="center"><img src="assets/deployment.svg" alt="Four warning lights over 300 metres, then eight radar posts over a 500 metre black spot" width="100%"></p>

| Part | Radar post (₹) | Light-only post (₹) |
|---|---|---|
| 24 GHz radar (HLK-LD2451) [[3]](#sources) | 876 | - |
| Controller with radio | 350 | 250 |
| Red and amber LED | 250 | 250 |
| Solar panel | 700 | 350 |
| Battery | 1,100 | 350 |
| Charger, waterproof box, mount and wiring | 1,300 | 800 |
| **Total** | **about 4,600** | **2,000** |

One 500 m black spot, in one direction, needs 8 radar posts and 4 light-only posts: **about ₹45,000 in parts**. Apart from the radar price, these are our estimates. They leave out poles, labour, approvals and maintenance.

## What comes next

- **Measure a real radar** at a roadside, starting with motorbikes.
- **Cut false alarms**, especially when a post is broken.
- **Handle exits and roadside stops.** A vehicle that turns off can look like a missing one, so exits need their own post. The simulated road has no exits.
- **Get permission.** Red roadside lights and the radar both need official approval.
- **Build the hardware.** The first step is a [tabletop demo](docs/hardware-demo.md), which is designed but not built.

Radar is already used to find stopped vehicles on UK motorways. One reported test found 89% of them with 6% false alerts, although most of the test alerts could not be verified. [[4]](#sources)

## What is in the repository

| File | What it does |
|---|---|
| [`simulation/engine.js`](simulation/engine.js) | Traffic, radar and detection |
| [`simulation/scene.js`](simulation/scene.js) | The 3D highway, weather and lights |
| [`simulation/app.js`](simulation/app.js) | Buttons, cameras, the demo and the driving challenge |
| [`simulation/run-tests.js`](simulation/run-tests.js) | Runs every case and writes the results |

The 3D graphics use [three.js](https://threejs.org) (MIT licence), included in `simulation/lib`.

## Sources

1. [Deccan Herald: rear-end crashes top India's road accident chart in 2025](https://www.deccanherald.com/india/rear-end-crashes-top-indias-road-accident-chart-in-2025-claim-over-44000-lives-4251991), reporting Ministry of Road Transport data
2. [Verdictum: Supreme Court asks NHAI about tracking parked vehicles on highways](https://www.verdictum.in/amp/supreme-court/nhai-electronic-surveillance-track-parked-vehicles-on-highways-1623457)
3. [Hubtronics: HLK-LD2451 radar listing and price](https://hubtronics.in/hlk-ld2451-24ghz-radar-module)
4. [Highways Magazine: UK stopped vehicle detection results](https://www.highwaysmagazine.co.uk/Stopped-vehicle-detection-hits-target-but-85-of-testing-data-unusable-/13656)

---

<p align="center">Made for the <a href="https://unstop.com/hackathons/road-safety-innovation-challenge-and-hackathon-2027-iit-madras-1849206">IIT Madras CoERS Road Safety Hackathon 2027</a></p>
