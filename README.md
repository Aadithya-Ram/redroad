<p align="center"><img src="assets/banner.svg" alt="RedRoad: roadside lights glow red behind a truck stopped at night" width="100%"></p>

<p align="center">
<img src="https://img.shields.io/badge/status-design_stage-orange" alt="Status: design stage">
<img src="https://img.shields.io/badge/theme-road_infrastructure-blue" alt="Theme: road infrastructure">
<img src="https://img.shields.io/badge/hackathon-IIT_Madras_CoERS_2027-red" alt="IIT Madras CoERS Road Safety Hackathon 2027">
</p>

RedRoad is a row of solar-powered roadside posts for dangerous stretches of highway. The posts sense passing vehicles and talk to each other. When a vehicle stops on the road at night, the posts behind it light up red, so drivers slow down **before they can see it**.

> **Where we are:** this is our first version. It covers the idea and the design. The hardware demo and the software simulation are not built yet.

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

The lights clear once traffic drives through that spot normally again. If a post stops working, its neighbours notice, report it and show amber.

**Why radar?** It works in the dark and in fog, and it does not record faces or number plates.

## What we are building

| | Hardware demo | Software simulation |
|---|---|---|
| **What it is** | A 2 m model road with real sensors and lights | A realistic, live 3D highway at night |
| **What it shows** | The detection logic working on real electronics | The system at full scale, with traffic, fog and rain |
| **Status** | Designed, not built | Planned, tool not chosen yet |

### Hardware demo

<p align="center"><img src="assets/tabletop-demo.svg" alt="Top view of the tabletop road with sensors, LED strip, ESP32 board, sensor chip and power supply" width="100%"></p>

Stop a toy truck between two sensors and the strip behind it turns red. Each lane has its own sensors, so two vehicles side by side cannot hide each other.

| Part | Quantity | Approx. cost (₹) |
|---|---|---|
| ESP32 board | 1 | 450 |
| TCRT5000 infrared sensor | 16 | 500 |
| MCP23017 chip, for extra inputs | 1 | 120 |
| WS2812B LED strip, 60 LEDs per metre | 2 m | 600 |
| 5 V 4 A power supply | 1 | 350 |
| Foam board, wires and small parts | - | 280 |
| **Total** | | **about 2,300** |

The table uses infrared sensors because radar is not suited to a 2 m road. We plan to test a real radar module separately at a roadside.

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

## What we still have to prove

We would rather list these ourselves:

- **Motorbikes are the hardest case.** They reflect less radar, and a truck beside one can hide it. The radar's datasheet gives no range for bikes, so we have to measure it.
- **Exits and roadside stops** can look like a missing vehicle. They need their own post.
- **False alarms matter.** If the lights are wrong too often, drivers will ignore them.
- **Permissions.** Red roadside lights and the radar both need official approval.

Radar is already used to find stopped vehicles on UK motorways. One reported test found 89% of them with 6% false alerts, although most of the test alerts could not be verified. [[4]](#sources)

## Roadmap

- [x] Idea and system design
- [x] Hardware demo design and parts list
- [ ] Build the tabletop demo
- [ ] Test the radar at a roadside with cars, trucks and bikes
- [ ] Build the live 3D simulation
- [ ] Publish results, including misses and false alarms
- [ ] Two-minute demo video

## Sources

1. [Deccan Herald: rear-end crashes top India's road accident chart in 2025](https://www.deccanherald.com/india/rear-end-crashes-top-indias-road-accident-chart-in-2025-claim-over-44000-lives-4251991), reporting Ministry of Road Transport data
2. [Verdictum: Supreme Court asks NHAI about tracking parked vehicles on highways](https://www.verdictum.in/amp/supreme-court/nhai-electronic-surveillance-track-parked-vehicles-on-highways-1623457)
3. [Hubtronics: HLK-LD2451 radar listing and price](https://hubtronics.in/hlk-ld2451-24ghz-radar-module)
4. [Highways Magazine: UK stopped vehicle detection results](https://www.highwaysmagazine.co.uk/Stopped-vehicle-detection-hits-target-but-85-of-testing-data-unusable-/13656)

---

<p align="center">Made for the <a href="https://unstop.com/hackathons/road-safety-innovation-challenge-and-hackathon-2027-iit-madras-1849206">IIT Madras CoERS Road Safety Hackathon 2027</a></p>
