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
