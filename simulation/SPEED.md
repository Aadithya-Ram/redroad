# Speed before a stopped truck

A truck stops in a lane at night. These are average speeds in km/h, after the lights came on, at four distances before the truck. The same vehicles are compared on both roads. 100 simulated nights for each kind of weather. 70% of drivers obey the lights.

| Weather | Distance before the truck | Without RedRoad | With RedRoad | Vehicles measured |
|---|---|---|---|---|
| Clear night | 300 m | 68 | 43 | 2187 |
| Clear night | 200 m | 66 | 42 | 2002 |
| Clear night | 100 m | 59 | 40 | 1805 |
| Clear night | 50 m | 54 | 37 | 1496 |
| Rain | 300 m | 60 | 41 | 2233 |
| Rain | 200 m | 58 | 41 | 2033 |
| Rain | 100 m | 53 | 39 | 1820 |
| Rain | 50 m | 48 | 36 | 1617 |
| Storm | 300 m | 52 | 41 | 2257 |
| Storm | 200 m | 51 | 41 | 2061 |
| Storm | 100 m | 46 | 39 | 1854 |
| Storm | 50 m | 41 | 36 | 1542 |
| Fog | 300 m | 52 | 42 | 2264 |
| Fog | 200 m | 51 | 41 | 2077 |
| Fog | 100 m | 47 | 39 | 1856 |
| Fog | 50 m | 41 | 35 | 1443 |

On the road without RedRoad, some vehicles are already slow close to the truck because of crashes and queues. So the 300 m row is the fairest comparison.

These are simulation results, not road tests. Run them again with `node simulation/speed-test.js 100 300000`.
