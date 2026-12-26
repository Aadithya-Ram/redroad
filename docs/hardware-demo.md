# Next step: a tabletop hardware demo

This is designed but not built. The working part of RedRoad today is the [simulation](../README.md#try-it).

<p align="center"><img src="../assets/tabletop-demo.svg" alt="Top view of the tabletop road with sensors, LED strip, ESP32 board, sensor chip and power supply" width="100%"></p>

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

The table uses infrared sensors because radar is not suited to a 2 m road. A real radar module would be tested separately at a roadside.
