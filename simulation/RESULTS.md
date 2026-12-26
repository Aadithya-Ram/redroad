# Simulation results

100 simulated nights per scenario, each run twice with the same traffic: once without RedRoad and once with it. 70% of drivers obey the lights.

| Scenario | Turned red | Still red at the end | Typical time after stopping (s) | Slowest (s) | Crashes without | Crashes with | False red alerts |
|---|---|---|---|---|---|---|---|
| Truck stops, clear night | 100 of 100 (100%) | 100 of 100 | 0.4 | 0.5 | 35 | 10 | 2 in 3 h |
| Truck stops, rain | 100 of 100 (100%) | 99 of 100 | 0.4 | 0.5 | 108 | 41 | 2 in 3 h |
| Truck stops, very heavy rain | 99 of 99 (100%) | 99 of 99 | 0.4 | 72.8 | 191 | 83 | 1 in 3 h |
| Truck stops, dense fog | 100 of 100 (100%) | 100 of 100 | 0.4 | 23.3 | 110 | 46 | 2 in 3 h |
| Truck stops, fog and very heavy rain | 100 of 100 (100%) | 100 of 100 | 0.4 | 0.5 | 58 | 22 | 0 in 3 h |
| Truck stops, daytime | 100 of 100 (100%) | 100 of 100 | 0.4 | 0.5 | 1 | 0 | 5 in 3 h |
| Truck stops, busy road | 100 of 100 (100%) | 100 of 100 | 0.4 | 94.6 | 13 | 1 | 2 in 3 h |
| Truck stops in fast lane | 100 of 100 (100%) | 100 of 100 | 0.4 | 102.8 | 62 | 7 | 2 in 3 h |
| Truck stops on shoulder | 100 of 100 (100%) | 100 of 100 | 0.4 | 0.5 | 2 | 3 | 1 in 3 h |
| Car stops | 99 of 100 (99%) | 98 of 100 | 0.4 | 86.6 | 50 | 15 | 3 in 3 h |
| Motorbike stops | 99 of 100 (99%) | 98 of 100 | 11.6 | 103.9 | 32 | 15 | 6 in 3 h |
| Motorbike stops, very heavy rain | 99 of 100 (99%) | 99 of 100 | 16.2 | 96.1 | 190 | 93 | 4 in 3 h |
| Motorbike hidden beside a truck | 84 of 99 (85%) | 77 of 99 | 30.9 | 96.9 | 66 | 40 | 1 in 3 h |
| One post is dead | 100 of 100 (100%) | 98 of 100 | 0.4 | 56.2 | 35 | 9 | 20 in 3 h |
| Nothing stops (false alarm check) | - | - | - | - | 2 | 2 | 23 in 17 h |
| Nothing stops, busy road (false alarm check) | - | - | - | - | 1 | 1 | 31 in 17 h |

These are simulation results, not road tests. Run them again with `node simulation/run-tests.js 100 100000`.
