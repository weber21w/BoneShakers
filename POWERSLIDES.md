# Powerslides

BoneShakers powerslides use the existing one-byte race input protocol.

## Controls

- Hold B for throttle as usual.
- While moving at speed, steer and hold either SNES shoulder button (L or R) to start a powerslide.
- SELECT is an alternate powerslide button for controllers without shoulder buttons.
- Countersteer during a slide to reduce the turn rate without ending the drift.
- Release the powerslide button while still on the road to cash stored charge into a mini-turbo.

## Charge

The slide state is packed into one byte per racer. Sustained sliding builds charge; steering into the slide builds it faster. The first threshold gives a short mini-turbo and the second threshold gives a longer turbo. The turbo reuses the existing zip-strip boost timer, so it adds no second boost timer.

Leaving the road, slowing too far, or being hit cancels the slide without awarding a turbo.

## Link game

L/R/SELECT are collapsed to the existing INPUT_SELECT bit. No link packet was widened and no extra per-frame network traffic is required.
