# Simulation results

100 simulated nights per scenario, each run twice with the same traffic: once without RedRoad and once with it. 70% of drivers obey the lights.

| Scenario | Turned red | Still red at the end | Typical time after stopping (s) | Slowest (s) | Crashes without | Crashes with | False red alerts |
|---|---|---|---|---|---|---|---|
| Truck stops, clear night | 99 of 99 (100%) | 98 of 99 | 0.4 | 0.5 | 129 | 3 | 1 in 3 h |
| Truck stops, rain | 98 of 98 (100%) | 98 of 98 | 0.4 | 30.4 | 147 | 5 | 4 in 3 h |
| Truck stops, very heavy rain | 100 of 100 (100%) | 100 of 100 | 0.4 | 12.4 | 159 | 7 | 3 in 3 h |
| Truck stops, dense fog | 100 of 100 (100%) | 100 of 100 | 0.4 | 1.4 | 171 | 5 | 2 in 3 h |
| Truck stops, fog and very heavy rain | 100 of 100 (100%) | 100 of 100 | 0.4 | 0.5 | 129 | 5 | 0 in 3 h |
| Truck stops, daytime | 99 of 99 (100%) | 99 of 99 | 0.4 | 0.5 | 7 | 1 | 4 in 3 h |
| Truck stops, busy road | 99 of 99 (100%) | 99 of 99 | 0.4 | 26.3 | 63 | 2 | 6 in 3 h |
| Truck stops in fast lane | 99 of 100 (99%) | 99 of 100 | 0.4 | 34.5 | 123 | 1 | 3 in 3 h |
| Truck stops on shoulder | 99 of 99 (100%) | 99 of 99 | 0.4 | 0.5 | 1 | 1 | 2 in 3 h |
| Car stops | 100 of 100 (100%) | 100 of 100 | 0.4 | 5.4 | 109 | 0 | 6 in 3 h |
| Motorbike stops | 100 of 100 (100%) | 98 of 100 | 5.9 | 60.0 | 131 | 16 | 10 in 3 h |
| Motorbike stops, very heavy rain | 100 of 100 (100%) | 100 of 100 | 12.0 | 69.6 | 163 | 47 | 3 in 3 h |
| Motorbike hidden beside a truck | 98 of 99 (99%) | 96 of 99 | 29.3 | 86.7 | 125 | 71 | 1 in 3 h |
| One post is dead | 99 of 99 (100%) | 98 of 99 | 0.5 | 68.7 | 129 | 8 | 17 in 3 h |
| Nothing stops (false alarm check) | - | - | - | - | 0 | 0 | 13 in 17 h |
| Nothing stops, busy road (false alarm check) | - | - | - | - | 0 | 0 | 44 in 17 h |

These are simulation results, not road tests. Run them again with `node simulation/run-tests.js 100 300000`.
